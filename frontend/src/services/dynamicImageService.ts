import { normalizePlaceIdentity } from '../data/destinationMatcher.ts';
import type {
  DynamicPlaceProviderFacts,
  ImageAssociationKind,
  RetrievedDestinationImage,
} from './mediaCache.ts';
import { isMediaUrlMarkedBroken } from './mediaCache.ts';

export interface DynamicImageLookupInput {
  name: string;
  locality?: string | null;
  address?: string | null;
  coordinates?: { lat: number; lng: number } | null;
  wikidataId?: string | null;
  wikimediaCommonsTag?: string | null;
  allowLocalityContextFallback?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

export interface DynamicImageLookupResult {
  venuePhotos: RetrievedDestinationImage[];
  localityContextPhoto: RetrievedDestinationImage | null;
  wikidataFacts: {
    wikidataId?: string;
    description?: string;
    officialUrl?: string;
    coordinates?: { lat: number; lng: number };
  } | null;
  transientFailure?: boolean;
}

const DEFAULT_TIMEOUT_MS = 3800;

// Greater Cape Town & Cape Winelands bounding envelope
const CAPE_REGION_BOUNDS = {
  minLat: -34.55,
  maxLat: -33.35,
  minLng: 18.20,
  maxLng: 19.35,
};

const NON_PHOTO_FILENAME_PATTERN =
  /\b(logo|icon|map|locator|coat[ _]of[ _]arms|flag|signature|symbol|diagram|chart|seal|emblem|banner|wordmark|silhouette|placeholder)\b/i;

const ACCEPTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const STOPWORDS = new Set([
  'the',
  'and',
  'of',
  'in',
  'at',
  'on',
  'to',
  'for',
  'cape',
  'town',
  'south',
  'africa',
  'cafe',
  'caffe',
  'coffee',
  'restaurant',
  'bar',
  'bistro',
  'kitchen',
  'shop',
  'store',
  'gallery',
  'art',
  'museum',
  'park',
  'garden',
  'gardens',
  'beach',
  'market',
  'hotel',
  'street',
  'road',
]);

export function haversineDistanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function isWithinGreaterCapeTown(coords: { lat: number; lng: number }): boolean {
  return (
    Number.isFinite(coords.lat) &&
    Number.isFinite(coords.lng) &&
    coords.lat >= CAPE_REGION_BOUNDS.minLat &&
    coords.lat <= CAPE_REGION_BOUNDS.maxLat &&
    coords.lng >= CAPE_REGION_BOUNDS.minLng &&
    coords.lng <= CAPE_REGION_BOUNDS.maxLng
  );
}

export function stripHtmlToPlainText(raw?: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&copy;/gi, '©')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isOpenCommonsLicense(
  licenseShortName: string,
  usageTerms: string,
  nonFreeFlag: string
): boolean {
  if (nonFreeFlag.trim().toLowerCase() === 'true') {
    return false;
  }
  const combined = `${licenseShortName} ${usageTerms}`.toLowerCase();
  if (!combined.trim()) return false;
  if (combined.includes('fair use') || combined.includes('all rights reserved')) {
    return false;
  }
  return (
    combined.includes('cc by') ||
    combined.includes('cc-by') ||
    combined.includes('cc0') ||
    combined.includes('public domain') ||
    combined.startsWith('pd') ||
    combined.includes('creative commons attribution')
  );
}

function getDistinctiveVenueTokens(venueName: string): string[] {
  const norm = normalizePlaceIdentity(venueName);
  const allTokens = norm.split(' ').filter((t) => t.length >= 2);
  const distinctive = allTokens.filter((t) => !STOPWORDS.has(t) && t.length >= 3);
  return distinctive.length > 0 ? distinctive : allTokens.filter((t) => t.length >= 3);
}

/**
 * Verifies whether a Wikimedia Commons file title / description genuinely depicts
 * the specific target destination rather than an unrelated nearby building or street.
 */
export function doesCommonsFileMatchDestination(
  venueName: string,
  fileTitle: string,
  objectName: string,
  description: string
): boolean {
  const normVenue = normalizePlaceIdentity(venueName);
  if (!normVenue) return false;

  const combinedText = normalizePlaceIdentity(`${fileTitle} ${objectName} ${description}`);
  if (combinedText.includes(normVenue)) {
    return true;
  }

  const distinctive = getDistinctiveVenueTokens(venueName);
  if (distinctive.length === 0) return false;

  // Require ALL distinctive proper-name tokens for 1-2 token names (e.g. ["ink", "box"]),
  // or at least 2 distinctive tokens when there are 3+.
  const matchedCount = distinctive.filter((tok) => combinedText.includes(tok)).length;
  if (distinctive.length <= 2) {
    return matchedCount === distinctive.length;
  }
  return matchedCount >= 2;
}

export function buildOpenDataHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (typeof window === 'undefined') {
    headers['User-Agent'] =
      'Dayform-CapeTownDiscovery/1.0 (https://github.com/SimplyAlice/dayform; dev@dayform.local)';
  }
  return headers;
}

class MediaWikiRequestGate {
  private nextAllowedAt = 0;
  private cooldownUntil = 0;
  private readonly minIntervalMs: number;

  constructor(minIntervalMs = 350) {
    this.minIntervalMs = minIntervalMs;
  }

  async acquire(signal?: AbortSignal): Promise<boolean> {
    const now = Date.now();
    if (now < this.cooldownUntil || signal?.aborted) {
      return false;
    }
    const waitMs = Math.max(0, this.nextAllowedAt - now);
    if (waitMs > 1500) {
      return false;
    }
    this.nextAllowedAt = Math.max(now, this.nextAllowedAt) + this.minIntervalMs;
    if (waitMs > 0) {
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, waitMs);
        signal?.addEventListener(
          'abort',
          () => {
            clearTimeout(timer);
            resolve();
          },
          { once: true }
        );
      });
    }
    return !signal?.aborted && Date.now() >= this.cooldownUntil;
  }

  recordThrottled(cooldownMs = 45_000): void {
    this.cooldownUntil = Math.max(this.cooldownUntil, Date.now() + cooldownMs);
  }
}

const mediaWikiGate = new MediaWikiRequestGate(350);

interface FetchOutcome {
  data: unknown | null;
  transientFailure: boolean;
  throttled: boolean;
}

async function fetchJsonWithOutcome(
  url: string,
  timeoutMs: number,
  fetchImpl: typeof fetch,
  signal?: AbortSignal
): Promise<FetchOutcome> {
  const isMediaWikiLive =
    fetchImpl === globalThis.fetch &&
    (url.includes('commons.wikimedia.org') || url.includes('wikidata.org'));
  if (isMediaWikiLive) {
    const ok = await mediaWikiGate.acquire(signal);
    if (!ok) {
      return {
        data: null,
        transientFailure: true,
        throttled: true,
      };
    }
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    // Privacy discipline: zero credentials, cookies, or user tokens are ever sent
    const res = await fetchImpl(url, {
      method: 'GET',
      headers: buildOpenDataHeaders(),
      credentials: 'omit',
      signal: controller.signal,
    });
    if (res.status === 429 || res.status === 403) {
      if (isMediaWikiLive) mediaWikiGate.recordThrottled(45_000);
      return { data: null, transientFailure: true, throttled: true };
    }
    if (!res.ok) {
      return { data: null, transientFailure: res.status >= 500, throttled: false };
    }
    const json = (await res.json()) as { error?: { code?: string } } | null;
    if (json && typeof json === 'object' && json.error?.code === 'ratelimited') {
      if (isMediaWikiLive) mediaWikiGate.recordThrottled(45_000);
      return { data: null, transientFailure: true, throttled: true };
    }
    return { data: json, transientFailure: false, throttled: false };
  } catch {
    return { data: null, transientFailure: !signal?.aborted, throttled: false };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

async function fetchJsonWithTimeout(
  url: string,
  timeoutMs: number,
  fetchImpl: typeof fetch
): Promise<unknown | null> {
  const out = await fetchJsonWithOutcome(url, timeoutMs, fetchImpl);
  return out.data;
}

interface CommonsPageRecord {
  title?: string;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    thumbwidth?: number;
    thumbheight?: number;
    width?: number;
    height?: number;
    mime?: string;
    descriptionurl?: string;
    extmetadata?: Record<string, { value?: string }>;
  }>;
}

export function parseCommonsImagePage(
  page: CommonsPageRecord,
  options: {
    destinationName: string;
    locality?: string | null;
    association: ImageAssociationKind;
    requireDestinationTokenMatch: boolean;
  }
): RetrievedDestinationImage | null {
  const title = (page.title || '').trim();
  if (!title || NON_PHOTO_FILENAME_PATTERN.test(title)) {
    return null;
  }
  const info = page.imageinfo?.[0];
  if (!info) return null;

  const mime = (info.mime || '').toLowerCase();
  if (mime && !ACCEPTED_MIME_TYPES.has(mime)) {
    return null;
  }

  const src = (info.thumburl || info.url || '').trim();
  if (!src || !src.startsWith('https://') || isMediaUrlMarkedBroken(src)) {
    return null;
  }

  const width = Number(info.thumbwidth || info.width || 0);
  const height = Number(info.thumbheight || info.height || 0);
  if (width < 320 || height < 200) {
    return null;
  }

  const ext = info.extmetadata || {};
  const licenseShort = stripHtmlToPlainText(ext.LicenseShortName?.value);
  const usageTerms = stripHtmlToPlainText(ext.UsageTerms?.value);
  const nonFree = stripHtmlToPlainText(ext.NonFree?.value);

  if (!isOpenCommonsLicense(licenseShort, usageTerms, nonFree)) {
    return null;
  }

  const objectName = stripHtmlToPlainText(ext.ObjectName?.value);
  const rawDescription = stripHtmlToPlainText(ext.ImageDescription?.value);

  if (
    options.requireDestinationTokenMatch &&
    !doesCommonsFileMatchDestination(options.destinationName, title, objectName, rawDescription)
  ) {
    return null;
  }

  const creatorRaw =
    stripHtmlToPlainText(ext.Artist?.value) ||
    stripHtmlToPlainText(ext.Credit?.value) ||
    'Wikimedia Commons contributor';
  const creator = creatorRaw.length > 80 ? `${creatorRaw.slice(0, 77)}…` : creatorRaw;
  const licenseLabel = licenseShort || usageTerms || 'CC Licensed';
  const licenseUrl = stripHtmlToPlainText(ext.LicenseUrl?.value) || undefined;
  const sourceUrl =
    (info.descriptionurl || '').trim() ||
    `https://commons.wikimedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`;

  const isLocalityContext = options.association === 'commons_locality_context';
  const mediaKind = isLocalityContext ? 'neighbourhood_context' : 'verified_place_photo';

  const cleanFileLabel = title
    .replace(/^File:/i, '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim();

  const localityLabel = (options.locality || 'Cape Town').trim();
  const caption = isLocalityContext
    ? `Neighbourhood context around ${localityLabel} (area view, not a verified photograph of ${options.destinationName})`
    : rawDescription && rawDescription.length <= 150
      ? rawDescription
      : `${options.destinationName}, ${localityLabel}`;

  const alt = isLocalityContext
    ? `Neighbourhood scene in ${localityLabel} near ${options.destinationName}`
    : `${options.destinationName} in ${localityLabel} (${cleanFileLabel})`;

  const credit = `Wikimedia Commons · ${creator}`;
  const attributionText = `Photo: ${creator} · Wikimedia Commons (${licenseLabel})`;

  return {
    src,
    alt,
    width,
    height,
    caption,
    mediaKind,
    credit,
    creator,
    license: licenseLabel,
    licenseUrl,
    sourceUrl,
    attributionText,
    destinationAssociation: options.association,
    retrievedAt: new Date().toISOString(),
  };
}

async function fetchCommonsFilesByTitles(
  fileTitles: string[],
  options: {
    destinationName: string;
    locality?: string | null;
    association: ImageAssociationKind;
    requireDestinationTokenMatch: boolean;
    timeoutMs: number;
    fetchImpl: typeof fetch;
  }
): Promise<RetrievedDestinationImage[]> {
  const normalizedTitles = fileTitles
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => (t.toLowerCase().startsWith('file:') ? t : `File:${t}`));

  if (normalizedTitles.length === 0) return [];

  const params = new URLSearchParams({
    action: 'query',
    titles: normalizedTitles.slice(0, 4).join('|'),
    prop: 'imageinfo',
    iiprop: 'url|extmetadata|dimensions|mime',
    iiurlwidth: '960',
    format: 'json',
    origin: '*',
  });

  const payload = (await fetchJsonWithTimeout(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`,
    options.timeoutMs,
    options.fetchImpl
  )) as { query?: { pages?: Record<string, CommonsPageRecord> } } | null;

  const pages = payload?.query?.pages;
  if (!pages) return [];

  const results: RetrievedDestinationImage[] = [];
  for (const page of Object.values(pages)) {
    const parsed = parseCommonsImagePage(page, options);
    if (parsed) {
      results.push(parsed);
    }
  }
  return results;
}

interface WikidataEntity {
  id?: string;
  labels?: Record<string, { value?: string }>;
  descriptions?: Record<string, { value?: string }>;
  claims?: Record<
    string,
    Array<{
      mainsnak?: {
        datavalue?: {
          value?: unknown;
        };
      };
    }>
  >;
  sitelinks?: Record<string, { title?: string }>;
}

function extractWikidataClaimString(entity: WikidataEntity, prop: string): string | undefined {
  const val = entity.claims?.[prop]?.[0]?.mainsnak?.datavalue?.value;
  return typeof val === 'string' && val.trim() ? val.trim() : undefined;
}

function extractWikidataCoordinates(
  entity: WikidataEntity
): { lat: number; lng: number } | undefined {
  const val = entity.claims?.P625?.[0]?.mainsnak?.datavalue?.value as
    | { latitude?: number; longitude?: number }
    | undefined;
  if (
    val &&
    typeof val.latitude === 'number' &&
    typeof val.longitude === 'number' &&
    Number.isFinite(val.latitude) &&
    Number.isFinite(val.longitude)
  ) {
    return { lat: val.latitude, lng: val.longitude };
  }
  return undefined;
}

async function resolveVerifiedWikidataEntity(
  input: DynamicImageLookupInput,
  timeoutMs: number,
  fetchImpl: typeof fetch
): Promise<{
  wikidataId: string;
  description?: string;
  officialUrl?: string;
  imageFilename?: string;
  coordinates?: { lat: number; lng: number };
} | null> {
  const explicitQid =
    input.wikidataId && /^Q\d+$/i.test(input.wikidataId.trim())
      ? input.wikidataId.trim().toUpperCase()
      : null;

  let candidateIds: string[] = [];
  if (explicitQid) {
    candidateIds = [explicitQid];
  } else {
    const searchParams = new URLSearchParams({
      action: 'wbsearchentities',
      search: input.name.trim(),
      language: 'en',
      limit: '5',
      format: 'json',
      origin: '*',
    });
    const searchJson = (await fetchJsonWithTimeout(
      `https://www.wikidata.org/w/api.php?${searchParams.toString()}`,
      timeoutMs,
      fetchImpl
    )) as { search?: Array<{ id?: string }> } | null;

    candidateIds = (searchJson?.search || [])
      .map((item) => (item.id || '').trim().toUpperCase())
      .filter((id) => /^Q\d+$/.test(id));
  }

  if (candidateIds.length === 0) return null;

  const entityParams = new URLSearchParams({
    action: 'wbgetentities',
    ids: candidateIds.slice(0, 5).join('|'),
    props: 'labels|descriptions|claims|sitelinks',
    languages: 'en',
    format: 'json',
    origin: '*',
  });
  const entitiesJson = (await fetchJsonWithTimeout(
    `https://www.wikidata.org/w/api.php?${entityParams.toString()}`,
    timeoutMs,
    fetchImpl
  )) as { entities?: Record<string, WikidataEntity> } | null;

  const entities = entitiesJson?.entities;
  if (!entities) return null;

  const targetNorm = normalizePlaceIdentity(input.name);
  const localityNorm = normalizePlaceIdentity(input.locality || '');

  for (const qid of candidateIds) {
    const entity = entities[qid];
    if (!entity) continue;

    const coords = extractWikidataCoordinates(entity);
    const label = entity.labels?.en?.value || '';
    const desc = entity.descriptions?.en?.value || '';
    const enwikiTitle = entity.sitelinks?.enwiki?.title || '';

    if (explicitQid && qid === explicitQid) {
      if (coords && !isWithinGreaterCapeTown(coords)) {
        continue;
      }
      const website = extractWikidataClaimString(entity, 'P856');
      return {
        wikidataId: qid,
        description: desc || undefined,
        officialUrl:
          website && (website.startsWith('https://') || website.startsWith('http://'))
            ? website
            : undefined,
        imageFilename: extractWikidataClaimString(entity, 'P18'),
        coordinates: coords,
      };
    }

    // For name-searched Wikidata entities, enforce strict geographic + identity verification
    if (coords) {
      if (!isWithinGreaterCapeTown(coords)) {
        continue;
      }
      if (input.coordinates) {
        const distKm = haversineDistanceKm(input.coordinates, coords);
        if (distKm > 2.2) {
          continue;
        }
      }
    } else {
      // Without coordinates, only accept if label matches AND description mentions Cape Town / locality
      const labelNorm = normalizePlaceIdentity(label);
      const contextNorm = normalizePlaceIdentity(`${desc} ${enwikiTitle}`);
      const mentionsCapeContext =
        contextNorm.includes('cape town') ||
        contextNorm.includes('western cape') ||
        (localityNorm.length >= 4 && contextNorm.includes(localityNorm));
      if (labelNorm !== targetNorm || !mentionsCapeContext) {
        continue;
      }
    }

    // Verify name similarity even when coordinates are close so an adjacent building isn't picked
    const labelAndWiki = `${label} ${enwikiTitle}`;
    if (!doesCommonsFileMatchDestination(input.name, labelAndWiki, label, desc)) {
      continue;
    }

    const website = extractWikidataClaimString(entity, 'P856');
    return {
      wikidataId: qid,
      description: desc || undefined,
      officialUrl:
        website && (website.startsWith('https://') || website.startsWith('http://'))
          ? website
          : undefined,
      imageFilename: extractWikidataClaimString(entity, 'P18'),
      coordinates: coords,
    };
  }

  return null;
}

async function searchCommonsLocalityContextPhoto(
  input: DynamicImageLookupInput,
  timeoutMs: number,
  fetchImpl: typeof fetch
): Promise<RetrievedDestinationImage | null> {
  if (!input.coordinates || !isWithinGreaterCapeTown(input.coordinates)) {
    return null;
  }

  const params = new URLSearchParams({
    action: 'query',
    generator: 'geosearch',
    ggsnamespace: '6',
    ggscoord: `${input.coordinates.lat}|${input.coordinates.lng}`,
    ggsradius: '250',
    ggslimit: '5',
    prop: 'imageinfo',
    iiprop: 'url|extmetadata|dimensions|mime',
    iiurlwidth: '960',
    format: 'json',
    origin: '*',
  });

  const payload = (await fetchJsonWithTimeout(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`,
    timeoutMs,
    fetchImpl
  )) as { query?: { pages?: Record<string, CommonsPageRecord> } } | null;

  const pages = payload?.query?.pages;
  if (!pages) return null;

  // First check if any geosearched photo within 250m actually names the venue itself!
  for (const page of Object.values(pages)) {
    const exactMatch = parseCommonsImagePage(page, {
      destinationName: input.name,
      locality: input.locality,
      association: 'commons_exact_title_geo',
      requireDestinationTokenMatch: true,
    });
    if (exactMatch) {
      return exactMatch;
    }
  }

  if (!input.allowLocalityContextFallback) {
    return null;
  }

  for (const page of Object.values(pages)) {
    const contextMatch = parseCommonsImagePage(page, {
      destinationName: input.name,
      locality: input.locality,
      association: 'commons_locality_context',
      requireDestinationTokenMatch: false,
    });
    if (contextMatch) {
      return contextMatch;
    }
  }

  return null;
}

/**
 * Retrieves destination-specific, openly licensed imagery and Wikidata facts
 * for out-of-catalogue Cape Town destinations.
 *
 * Strict guarantees:
 * - Never scrapes Google Images or hotlinks unlicensed search thumbnails.
 * - Classifies photos strictly as `verified_place_photo` ONLY when the specific
 *   destination entity or verified title+locality matches.
 * - Preserves photographer/creator, license, source URL, dimensions, and retrieval timestamp.
 */
export async function retrieveDynamicDestinationImagery(
  input: DynamicImageLookupInput
): Promise<DynamicImageLookupResult> {
  const fetchImpl = input.fetchImpl ?? globalThis.fetch;
  if (typeof fetchImpl !== 'function' || !input.name.trim()) {
    return { venuePhotos: [], localityContextPhoto: null, wikidataFacts: null };
  }

  const timeoutMs = input.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const venuePhotos: RetrievedDestinationImage[] = [];
  const seenSrc = new Set<string>();
  let transientFailure = false;

  // 1. Direct OSM `wikimedia_commons` File: tag if present
  if (input.wikimediaCommonsTag && input.wikimediaCommonsTag.toLowerCase().startsWith('file:')) {
    const fromOsmTag = await fetchCommonsFilesByTitles([input.wikimediaCommonsTag], {
      destinationName: input.name,
      locality: input.locality,
      association: 'osm_wikimedia_commons',
      requireDestinationTokenMatch: false,
      timeoutMs,
      fetchImpl,
    });
    for (const img of fromOsmTag) {
      if (!seenSrc.has(img.src)) {
        venuePhotos.push(img);
        seenSrc.add(img.src);
      }
    }
  }

  // 2. Verified Wikidata entity lookup (`P18` image + `P856` official website + short description)
  let wikidataEntity: {
    wikidataId: string;
    description?: string;
    officialUrl?: string;
    imageFilename?: string;
    coordinates?: { lat: number; lng: number };
  } | null = null;
  if (!input.signal?.aborted) {
    // Quick probe on Wikidata / Commons gate failure tracking
    const wdOutcome = input.wikidataId && /^Q\d+$/i.test(input.wikidataId.trim())
      ? await fetchJsonWithOutcome(
          `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(input.wikidataId.trim().toUpperCase())}&props=labels|descriptions|claims|sitelinks&languages=en&format=json&origin=*`,
          timeoutMs,
          fetchImpl,
          input.signal
        )
      : null;
    if (wdOutcome?.transientFailure) {
      transientFailure = true;
    } else if (wdOutcome?.data) {
      const qid = input.wikidataId!.trim().toUpperCase();
      const entity = ((wdOutcome.data as { entities?: Record<string, WikidataEntity> }).entities || {})[qid];
      if (entity) {
        const coords = extractWikidataCoordinates(entity);
        if (!coords || isWithinGreaterCapeTown(coords)) {
          const website = extractWikidataClaimString(entity, 'P856');
          wikidataEntity = {
            wikidataId: qid,
            description: entity.descriptions?.en?.value || undefined,
            officialUrl:
              website && (website.startsWith('https://') || website.startsWith('http://'))
                ? website
                : undefined,
            imageFilename: extractWikidataClaimString(entity, 'P18'),
            coordinates: coords,
          };
        }
      }
    } else if (!input.wikidataId) {
      wikidataEntity = await resolveVerifiedWikidataEntity(input, timeoutMs, fetchImpl);
    }
  }
  if (wikidataEntity?.imageFilename && !input.signal?.aborted) {
    const fromWikidata = await fetchCommonsFilesByTitles([wikidataEntity.imageFilename], {
      destinationName: input.name,
      locality: input.locality,
      association: 'wikidata_p18',
      requireDestinationTokenMatch: false,
      timeoutMs,
      fetchImpl,
    });
    for (const img of fromWikidata) {
      if (!seenSrc.has(img.src)) {
        venuePhotos.push(img);
        seenSrc.add(img.src);
      }
    }
  }

  // 3. Exact destination title + Cape Town/locality search on Wikimedia Commons
  if (venuePhotos.length === 0 && !transientFailure && !input.signal?.aborted) {
    const cleanName = input.name.replace(/"/g, '').trim();
    const cleanLoc = (input.locality || 'Cape Town').replace(/"/g, '').trim();
    const searchQuery =
      cleanLoc.toLowerCase() === 'cape town'
        ? `"${cleanName}" "Cape Town"`
        : `"${cleanName}" ("${cleanLoc}" OR "Cape Town")`;
    const sp = new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrnamespace: '6',
      gsrsearch: searchQuery,
      gsrlimit: '6',
      prop: 'imageinfo',
      iiprop: 'url|extmetadata|dimensions|mime',
      iiurlwidth: '960',
      format: 'json',
      origin: '*',
    });
    const out = await fetchJsonWithOutcome(
      `https://commons.wikimedia.org/w/api.php?${sp.toString()}`,
      timeoutMs,
      fetchImpl,
      input.signal
    );
    if (out.transientFailure) {
      transientFailure = true;
    } else {
      const pages = (out.data as { query?: { pages?: Record<string, CommonsPageRecord> } } | null)?.query?.pages;
      if (pages) {
        for (const page of Object.values(pages)) {
          const parsed = parseCommonsImagePage(page, {
            destinationName: input.name,
            locality: input.locality,
            association: 'commons_exact_title_geo',
            requireDestinationTokenMatch: true,
          });
          if (parsed && !seenSrc.has(parsed.src)) {
            venuePhotos.push(parsed);
            seenSrc.add(parsed.src);
            if (venuePhotos.length >= 3) break;
          }
        }
      }
    }
  }

  // 4. Optional 250m coordinate geosearch — only when explicitly requested
  //    (avoids an extra MediaWiki call for every unphotographed venue).
  let localityContextPhoto: RetrievedDestinationImage | null = null;
  const effectiveCoords = input.coordinates ?? wikidataEntity?.coordinates ?? null;
  if (
    venuePhotos.length === 0 &&
    !transientFailure &&
    !input.signal?.aborted &&
    effectiveCoords &&
    input.allowLocalityContextFallback
  ) {
    const geoCandidate = await searchCommonsLocalityContextPhoto(
      { ...input, coordinates: effectiveCoords },
      timeoutMs,
      fetchImpl
    );
    if (geoCandidate) {
      if (geoCandidate.mediaKind === 'verified_place_photo') {
        venuePhotos.push(geoCandidate);
      } else {
        localityContextPhoto = geoCandidate;
      }
    }
  }

  return {
    venuePhotos,
    localityContextPhoto,
    wikidataFacts: wikidataEntity
      ? {
          wikidataId: wikidataEntity.wikidataId,
          description: wikidataEntity.description,
          officialUrl: wikidataEntity.officialUrl,
          coordinates: wikidataEntity.coordinates,
        }
      : null,
    transientFailure,
  };
}

function resolveEffectiveApiBaseUrl(explicit?: string): string {
  if (explicit !== undefined) {
    return explicit.trim().replace(/\/+$/, '');
  }
  if (typeof window === 'undefined') {
    return '';
  }
  const envBase =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL
      ? String(import.meta.env.VITE_API_BASE_URL)
      : '/api/v1';
  return envBase.trim().replace(/\/+$/, '');
}

/**
 * Resolves exact Cape Town place metadata (coordinates, suburb, street address,
 * official website, opening hours, Wikidata ID) when enriching a stop that lacks
 * structured provider metadata.
 *
 * In browser runtime (or whenever `apiBaseUrl` is explicitly provided), lookups
 * are strictly mediated through the Dayform backend `/planning/options/discover`
 * endpoint and NEVER emit direct requests to `nominatim.openstreetmap.org` or
 * `photon.komoot.io`.
 */
export async function lookupOpenStreetMapPlaceFacts(
  params: {
    name: string;
    locality?: string | null;
    timeoutMs?: number;
    apiBaseUrl?: string;
    fetchImpl?: typeof fetch;
  }
): Promise<DynamicPlaceProviderFacts | null> {
  const fetchImpl = params.fetchImpl ?? globalThis.fetch;
  if (typeof fetchImpl !== 'function' || !params.name.trim()) {
    return null;
  }
  const timeoutMs = params.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const cleanLoc = (params.locality || '').trim();
  const isRegionalUmbrella = new Set([
    'cape town',
    'southern suburbs',
    'city bowl',
    'atlantic seaboard',
    'false bay',
    'south peninsula',
  ]);

  const useBackendMediation =
    params.fetchImpl === undefined || params.apiBaseUrl !== undefined;

  if (useBackendMediation) {
    const effectiveApiBase = resolveEffectiveApiBaseUrl(params.apiBaseUrl);
    if (!effectiveApiBase) {
      return null;
    }

    const discoverParams = new URLSearchParams({
      query: params.name.trim(),
    });
    if (cleanLoc && cleanLoc.toLowerCase() !== 'cape town') {
      discoverParams.set('location', cleanLoc);
    }

    const discoverUrl = `${effectiveApiBase}/planning/options/discover?${discoverParams.toString()}`;
    const backendTimeoutMs = Math.min(timeoutMs, 8000);
    const data = (await fetchJsonWithTimeout(
      discoverUrl,
      backendTimeoutMs,
      fetchImpl
    )) as { items?: Array<Record<string, unknown>> } | null;

    const items = Array.isArray(data?.items) ? data.items : [];
    for (const item of items) {
      const itemName = String(item.name || '').trim();
      const itemAddress = String(item.address || '').trim();
      if (
        !itemName ||
        !doesCommonsFileMatchDestination(params.name, itemName, itemName, itemAddress)
      ) {
        continue;
      }

      const latNum = item.latitude != null ? Number(item.latitude) : NaN;
      const lngNum = item.longitude != null ? Number(item.longitude) : NaN;
      const coords =
        Number.isFinite(latNum) &&
        Number.isFinite(lngNum) &&
        isWithinGreaterCapeTown({ lat: latNum, lng: lngNum })
          ? { lat: latNum, lng: lngNum }
          : undefined;

      const meta =
        item.metadata && typeof item.metadata === 'object'
          ? (item.metadata as Record<string, string>)
          : {};
      const suburb = String(meta.suburb || '').trim();
      if (
        cleanLoc &&
        !isRegionalUmbrella.has(cleanLoc.toLowerCase()) &&
        suburb &&
        !normalizePlaceIdentity(`${suburb} ${itemAddress}`).includes(
          normalizePlaceIdentity(cleanLoc)
        )
      ) {
        continue;
      }

      const rawWeb = String(item.source_url || '').trim();
      const officialUrl =
        rawWeb.startsWith('https://') || rawWeb.startsWith('http://') ? rawWeb : undefined;
      const osmId = String(meta.osm_id || '').trim() || undefined;
      const osmUrl =
        String(meta.osm_url || '').trim() ||
        (osmId ? `https://www.openstreetmap.org/${osmId}` : undefined);
      const scheduleNote = String(meta.schedule_note || '').trim() || undefined;

      const rawProvider = String(item.source || meta.provider || 'openstreetmap')
        .trim()
        .toLowerCase();
      const provider: DynamicPlaceProviderFacts['provider'] =
        rawProvider === 'wikidata'
          ? 'wikidata'
          : rawProvider === 'combined'
            ? 'combined'
            : rawProvider === 'openstreetmap'
              ? 'openstreetmap'
              : 'dayform_api';

      return {
        provider,
        osmId,
        osmUrl,
        wikidataId: String(meta.wikidata || '').trim() || undefined,
        address: itemAddress || undefined,
        neighbourhood: suburb || cleanLoc || 'Cape Town',
        coordinates: coords,
        officialUrl,
        openingHours: String(item.opening_hours || '').trim() || undefined,
        phone: String(item.phone || '').trim() || undefined,
        wheelchair: String(meta.wheelchair || '').trim() || undefined,
        outdoorSeating: String(meta.outdoor_seating || '').trim() || undefined,
        cuisine: String(meta.cuisine || '').trim() || undefined,
        osmCategoryLabel: meta.osm_type
          ? String(meta.osm_type).replace(/_/g, ' ')
          : undefined,
        officialGuidanceNote: scheduleNote,
        officialGuidanceSource: scheduleNote
          ? officialUrl || osmUrl || 'Venue record'
          : undefined,
      };
    }

    return null;
  }

  const locClause =
    cleanLoc && cleanLoc.toLowerCase() !== 'cape town'
      ? `${cleanLoc}, Cape Town`
      : 'Cape Town';

  const queryParams = new URLSearchParams({
    q: `${params.name.trim()}, ${locClause}`,
    format: 'jsonv2',
    limit: '5',
    addressdetails: '1',
    extratags: '1',
    namedetails: '1',
    viewbox: '18.20,-33.35,19.35,-34.55',
    bounded: '1',
  });

  const regionalUmbrellas = isRegionalUmbrella;

  const nonVenueClasses = new Set([
    'boundary',
    'place',
    'highway',
    'waterway',
    'landuse',
    'administrative',
  ]);

  const data = (await fetchJsonWithTimeout(
    `https://nominatim.openstreetmap.org/search?${queryParams.toString()}`,
    timeoutMs,
    fetchImpl
  )) as Array<Record<string, unknown>> | null;

  if (Array.isArray(data) && data.length > 0) {
    for (const item of data) {
      const categoryClass = String(item.category || item.class || '').toLowerCase();
      const itemType = String(item.type || '').toLowerCase();
      if (
        nonVenueClasses.has(categoryClass) ||
        (categoryClass === 'natural' && !['beach', 'peak', 'bay', 'cape'].includes(itemType))
      ) {
        continue;
      }

      const lat = Number(item.lat);
      const lng = Number(item.lon);
      if (!isWithinGreaterCapeTown({ lat, lng })) {
        continue;
      }

      const itemName = String(item.name || '').trim();
      const displayName = String(item.display_name || '').trim();
      if (
        !doesCommonsFileMatchDestination(
          params.name,
          itemName || displayName,
          itemName,
          displayName
        )
      ) {
        continue;
      }

      const addr = (item.address as Record<string, string> | undefined) || {};
      const extratags = (item.extratags as Record<string, string> | undefined) || {};

      const rawSuburb = (
        addr.suburb ||
        addr.neighbourhood ||
        addr.quarter ||
        addr.village ||
        addr.town ||
        ''
      ).trim();
      const suburb = /^cape town ward \d+$/i.test(rawSuburb) ? '' : rawSuburb;

      if (
        cleanLoc &&
        !regionalUmbrellas.has(cleanLoc.toLowerCase()) &&
        suburb &&
        !normalizePlaceIdentity(`${suburb} ${displayName}`).includes(
          normalizePlaceIdentity(cleanLoc)
        )
      ) {
        continue;
      }

      const road = (addr.road || addr.pedestrian || '').trim();
      const houseNo = (addr.house_number || '').trim();
      const streetPart = road ? `${houseNo} ${road}`.trim() : '';
      const effectiveSuburb = suburb || (cleanLoc && !regionalUmbrellas.has(cleanLoc.toLowerCase()) ? cleanLoc : '');
      const formattedAddress =
        [streetPart, effectiveSuburb, 'Cape Town'].filter(Boolean).join(', ') ||
        displayName ||
        undefined;

      const osmType = String(item.osm_type || '').toLowerCase();
      const osmNumericId = String(item.osm_id || '');
      const osmId = osmType && osmNumericId ? `${osmType}/${osmNumericId}` : undefined;
      const osmUrl = osmId ? `https://www.openstreetmap.org/${osmId}` : undefined;

      const rawWeb = (
        extratags.website ||
        extratags['contact:website'] ||
        extratags.url ||
        ''
      ).trim();
      const officialUrl =
        rawWeb.startsWith('https://') || rawWeb.startsWith('http://') ? rawWeb : undefined;

      return {
        provider: 'openstreetmap',
        osmId,
        osmUrl,
        wikidataId: extratags.wikidata?.trim() || undefined,
        address: formattedAddress,
        neighbourhood: suburb || cleanLoc || 'Cape Town',
        coordinates: { lat, lng },
        officialUrl,
        openingHours: extratags.opening_hours?.trim() || undefined,
        phone: (extratags.phone || extratags['contact:phone'] || '').trim() || undefined,
        wheelchair: extratags.wheelchair?.trim() || undefined,
        outdoorSeating: extratags.outdoor_seating?.trim() || undefined,
        cuisine: extratags.cuisine?.trim() || undefined,
        osmCategoryLabel: itemType ? itemType.replace(/_/g, ' ') : undefined,
      };
    }
  }

  // Fallback to Photon OpenStreetMap Search API (free, zero-key, CORS-enabled OSM index)
  const photonParams = new URLSearchParams({
    q: `${params.name.trim()} ${cleanLoc || 'Cape Town'}`.trim(),
    lat: '-33.98',
    lon: '18.43',
    bbox: '18.20,-34.55,19.35,-33.35',
    limit: '6',
    lang: 'en',
  });
  const photonJson = (await fetchJsonWithTimeout(
    `https://photon.komoot.io/api/?${photonParams.toString()}`,
    timeoutMs,
    fetchImpl
  )) as {
    features?: Array<{
      geometry?: { coordinates?: [number, number] };
      properties?: Record<string, unknown>;
    }>;
  } | null;

  const osmTypeMap: Record<string, string> = { N: 'node', W: 'way', R: 'relation' };
  for (const feature of photonJson?.features || []) {
    const props = feature.properties || {};
    const coords = feature.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const lng = Number(coords[0]);
    const lat = Number(coords[1]);
    if (!isWithinGreaterCapeTown({ lat, lng })) continue;

    const osmKey = String(props.osm_key || '').toLowerCase();
    const osmVal = String(props.osm_value || '').toLowerCase();
    if (nonVenueClasses.has(osmKey)) continue;

    const featName = String(props.name || '').trim();
    if (!featName || !doesCommonsFileMatchDestination(params.name, featName, featName, '')) {
      continue;
    }

    const suburb = String(props.district || props.locality || props.suburb || '').trim();
    if (
      cleanLoc &&
      !regionalUmbrellas.has(cleanLoc.toLowerCase()) &&
      suburb &&
      !normalizePlaceIdentity(suburb).includes(normalizePlaceIdentity(cleanLoc))
    ) {
      continue;
    }

    const street = String(props.street || '').trim();
    const houseNo = String(props.housenumber || '').trim();
    const streetPart = street ? `${houseNo} ${street}`.trim() : '';
    const formattedAddress =
      [streetPart, suburb, 'Cape Town'].filter(Boolean).join(', ') || undefined;

    const rawOsmType = osmTypeMap[String(props.osm_type || '').toUpperCase()] || '';
    const rawOsmId = String(props.osm_id || '');
    const osmId = rawOsmType && rawOsmId ? `${rawOsmType}/${rawOsmId}` : undefined;

    return {
      provider: 'openstreetmap',
      osmId,
      osmUrl: osmId ? `https://www.openstreetmap.org/${osmId}` : undefined,
      address: formattedAddress,
      neighbourhood: suburb || cleanLoc || 'Cape Town',
      coordinates: { lat, lng },
      osmCategoryLabel: osmVal ? osmVal.replace(/_/g, ' ') : undefined,
    };
  }

  return null;
}
