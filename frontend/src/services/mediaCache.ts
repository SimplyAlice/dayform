import type { DestinationMediaKind } from '../data/catalogueTypes.ts';

export type ImageAssociationKind =
  | 'wikidata_p18'
  | 'osm_wikimedia_commons'
  | 'commons_exact_title_geo'
  | 'commons_locality_context';

export interface RetrievedDestinationImage {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption: string;
  mediaKind: DestinationMediaKind;
  credit: string;
  creator: string;
  license: string;
  licenseUrl?: string;
  sourceUrl: string;
  attributionText: string;
  destinationAssociation: ImageAssociationKind;
  retrievedAt: string;
}

export interface DynamicPlaceProviderFacts {
  provider: 'openstreetmap' | 'wikidata' | 'dayform_api' | 'combined';
  osmId?: string;
  osmUrl?: string;
  wikidataId?: string;
  wikidataDescription?: string;
  address?: string;
  neighbourhood?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  officialUrl?: string;
  openingHours?: string;
  phone?: string;
  wheelchair?: string;
  outdoorSeating?: string;
  cuisine?: string;
  osmCategoryLabel?: string;
  officialGuidanceNote?: string;
  officialGuidanceSource?: string;
}

export interface CachedDestinationEnrichment {
  cacheKey: string;
  status: 'resolved' | 'empty';
  venuePhotos: RetrievedDestinationImage[];
  localityContextPhoto: RetrievedDestinationImage | null;
  providerFacts: DynamicPlaceProviderFacts | null;
  cachedAt: number;
  expiresAt: number;
  lastAccessedAt: number;
}

export interface CacheKeyInput {
  catalogueId?: string | null;
  providerId?: string | null;
  osmId?: string | null;
  wikidataId?: string | null;
  name: string;
  locality?: string | null;
  coordinates?: { lat: number; lng: number } | null;
}

const STORAGE_KEY = 'dayform_dynamic_destination_cache_v1';
const BROKEN_URLS_STORAGE_KEY = 'dayform_broken_media_urls_v1';
const MAX_PERSISTED_ENTRIES = 150;

export const POSITIVE_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const NEGATIVE_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const BROKEN_URL_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

const memoryCache = new Map<string, CachedDestinationEnrichment>();
const brokenUrlExpiries = new Map<string, number>();
const inFlightRequests = new Map<string, Promise<CachedDestinationEnrichment>>();
let hydratedFromStorage = false;

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore storage access errors in restricted/SSR/test contexts
  }
  return null;
}

function normalizeKeyToken(value?: string | null): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z0-9'/:-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Builds a deterministic, locality-aware cache key so:
 * 1. Exact catalogue or provider identifiers hit directly.
 * 2. Out-of-catalogue venues key on canonical name + locality + ~110m coordinate bucket,
 *    preventing cross-suburb multi-branch collisions.
 */
export function buildDestinationCacheKey(input: CacheKeyInput): string {
  if (input.catalogueId && input.catalogueId.trim()) {
    return `cat:${normalizeKeyToken(input.catalogueId)}`;
  }
  if (input.osmId && input.osmId.trim()) {
    return `osm:${normalizeKeyToken(input.osmId)}`;
  }
  if (input.wikidataId && /^Q\d+$/i.test(input.wikidataId.trim())) {
    return `wd:${input.wikidataId.trim().toUpperCase()}`;
  }
  if (input.providerId && input.providerId.trim()) {
    const prov = normalizeKeyToken(input.providerId);
    const nameTok = normalizeKeyToken(input.name);
    return `prov:${prov}:${nameTok}`;
  }
  const nameToken = normalizeKeyToken(input.name) || 'unknown';
  const locToken = normalizeKeyToken(input.locality) || 'cape-town';
  if (
    input.coordinates &&
    Number.isFinite(input.coordinates.lat) &&
    Number.isFinite(input.coordinates.lng)
  ) {
    const latBucket = input.coordinates.lat.toFixed(3);
    const lngBucket = input.coordinates.lng.toFixed(3);
    return `place:${nameToken}:${locToken}:${latBucket},${lngBucket}`;
  }
  return `place:${nameToken}:${locToken}`;
}

function hydrateIfNeeded(now = Date.now()): void {
  if (hydratedFromStorage) return;
  hydratedFromStorage = true;
  const storage = getSafeLocalStorage();
  if (!storage) return;

  try {
    const rawBroken = storage.getItem(BROKEN_URLS_STORAGE_KEY);
    if (rawBroken) {
      const parsedBroken = JSON.parse(rawBroken) as Record<string, number>;
      if (parsedBroken && typeof parsedBroken === 'object') {
        for (const [url, exp] of Object.entries(parsedBroken)) {
          if (typeof exp === 'number' && exp > now) {
            brokenUrlExpiries.set(url, exp);
          }
        }
      }
    }
  } catch {
    // Ignore malformed broken URL storage
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as CachedDestinationEnrichment[];
    if (!Array.isArray(parsed)) return;
    for (const entry of parsed) {
      if (
        entry &&
        typeof entry.cacheKey === 'string' &&
        typeof entry.expiresAt === 'number' &&
        entry.expiresAt > now
      ) {
        memoryCache.set(entry.cacheKey, entry);
      }
    }
  } catch {
    // Ignore malformed cache payload
  }
}

function persistToStorage(now = Date.now()): void {
  const storage = getSafeLocalStorage();
  if (!storage) return;

  try {
    const validEntries = Array.from(memoryCache.values())
      .filter((entry) => entry.expiresAt > now)
      .sort((a, b) => b.lastAccessedAt - a.lastAccessedAt)
      .slice(0, MAX_PERSISTED_ENTRIES);

    // Keep memory cache bounded too
    if (memoryCache.size > MAX_PERSISTED_ENTRIES * 2) {
      const keepKeys = new Set(validEntries.map((e) => e.cacheKey));
      for (const k of memoryCache.keys()) {
        if (!keepKeys.has(k)) {
          memoryCache.delete(k);
        }
      }
    }

    storage.setItem(STORAGE_KEY, JSON.stringify(validEntries));
  } catch {
    // Never fail runtime rendering on storage quota errors
  }
}

function persistBrokenUrls(now = Date.now()): void {
  const storage = getSafeLocalStorage();
  if (!storage) return;
  try {
    const serialized: Record<string, number> = {};
    for (const [url, exp] of brokenUrlExpiries.entries()) {
      if (exp > now) {
        serialized[url] = exp;
      } else {
        brokenUrlExpiries.delete(url);
      }
    }
    storage.setItem(BROKEN_URLS_STORAGE_KEY, JSON.stringify(serialized));
  } catch {
    // Ignore quota errors
  }
}

export function isMediaUrlMarkedBroken(url: string, now = Date.now()): boolean {
  if (!url) return true;
  hydrateIfNeeded(now);
  const expiry = brokenUrlExpiries.get(url);
  if (expiry === undefined) return false;
  if (expiry <= now) {
    brokenUrlExpiries.delete(url);
    return false;
  }
  return true;
}

export function markMediaUrlBroken(url: string, now = Date.now()): void {
  if (!url) return;
  hydrateIfNeeded(now);
  brokenUrlExpiries.set(url, now + BROKEN_URL_TTL_MS);

  // Evict broken URL from any active cached entries so subsequent renders fall back cleanly
  for (const [key, entry] of memoryCache.entries()) {
    const filteredVenue = entry.venuePhotos.filter((img) => img.src !== url);
    const filteredLocality =
      entry.localityContextPhoto && entry.localityContextPhoto.src === url
        ? null
        : entry.localityContextPhoto;
    if (
      filteredVenue.length !== entry.venuePhotos.length ||
      filteredLocality !== entry.localityContextPhoto
    ) {
      memoryCache.set(key, {
        ...entry,
        venuePhotos: filteredVenue,
        localityContextPhoto: filteredLocality,
      });
    }
  }
  persistBrokenUrls(now);
  persistToStorage(now);
}

function sanitizeCachedImages(
  entry: CachedDestinationEnrichment,
  now: number
): CachedDestinationEnrichment {
  const venuePhotos = entry.venuePhotos.filter((img) => !isMediaUrlMarkedBroken(img.src, now));
  const localityContextPhoto =
    entry.localityContextPhoto && !isMediaUrlMarkedBroken(entry.localityContextPhoto.src, now)
      ? entry.localityContextPhoto
      : null;
  if (
    venuePhotos.length === entry.venuePhotos.length &&
    localityContextPhoto === entry.localityContextPhoto
  ) {
    return entry;
  }
  return {
    ...entry,
    venuePhotos,
    localityContextPhoto,
  };
}

export function getCachedDestinationEnrichment(
  cacheKey: string,
  now = Date.now()
): CachedDestinationEnrichment | null {
  hydrateIfNeeded(now);
  const entry = memoryCache.get(cacheKey);
  if (!entry) return null;
  if (entry.expiresAt <= now) {
    memoryCache.delete(cacheKey);
    return null;
  }
  entry.lastAccessedAt = now;
  return sanitizeCachedImages(entry, now);
}

export function setCachedDestinationEnrichment(
  params: {
    cacheKey: string;
    venuePhotos: RetrievedDestinationImage[];
    localityContextPhoto?: RetrievedDestinationImage | null;
    providerFacts?: DynamicPlaceProviderFacts | null;
    ttlMs?: number;
  },
  now = Date.now()
): CachedDestinationEnrichment {
  hydrateIfNeeded(now);
  const hasUsefulContent =
    params.venuePhotos.length > 0 ||
    Boolean(params.localityContextPhoto) ||
    Boolean(params.providerFacts);
  const effectiveTtl =
    params.ttlMs ?? (hasUsefulContent ? POSITIVE_CACHE_TTL_MS : NEGATIVE_CACHE_TTL_MS);

  const record: CachedDestinationEnrichment = sanitizeCachedImages(
    {
      cacheKey: params.cacheKey,
      status: hasUsefulContent ? 'resolved' : 'empty',
      venuePhotos: params.venuePhotos,
      localityContextPhoto: params.localityContextPhoto ?? null,
      providerFacts: params.providerFacts ?? null,
      cachedAt: now,
      expiresAt: now + effectiveTtl,
      lastAccessedAt: now,
    },
    now
  );

  memoryCache.set(params.cacheKey, record);
  persistToStorage(now);
  return record;
}

/**
 * Coalesces concurrent enrichment lookups for the same destination key
 * into a single in-flight promise so parallel itinerary cards never fire
 * duplicate requests.
 */
export function resolveWithInFlightDedupe(
  cacheKey: string,
  loader: () => Promise<CachedDestinationEnrichment>,
  now = Date.now()
): Promise<CachedDestinationEnrichment> {
  const cached = getCachedDestinationEnrichment(cacheKey, now);
  if (cached) {
    return Promise.resolve(cached);
  }
  const existingPromise = inFlightRequests.get(cacheKey);
  if (existingPromise) {
    return existingPromise;
  }
  const promise = loader().finally(() => {
    inFlightRequests.delete(cacheKey);
  });
  inFlightRequests.set(cacheKey, promise);
  return promise;
}

/**
 * Bounded concurrency queue for external open-data requests (Wikimedia / Wikidata / OSM).
 */
export function createConcurrencyLimiter(maxConcurrent = 2) {
  let activeCount = 0;
  const queue: Array<() => void> = [];

  const next = () => {
    activeCount--;
    const pending = queue.shift();
    if (pending) {
      pending();
    }
  };

  return async function runLimited<T>(task: () => Promise<T>): Promise<T> {
    if (activeCount >= maxConcurrent) {
      await new Promise<void>((resolve) => {
        queue.push(resolve);
      });
    }
    activeCount++;
    try {
      return await task();
    } finally {
      next();
    }
  };
}

/**
 * Test helper to clear in-memory and storage caches deterministically.
 */
export function clearDynamicMediaCacheForTests(): void {
  memoryCache.clear();
  brokenUrlExpiries.clear();
  inFlightRequests.clear();
  hydratedFromStorage = true;
  const storage = getSafeLocalStorage();
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
      storage.removeItem(BROKEN_URLS_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
}
