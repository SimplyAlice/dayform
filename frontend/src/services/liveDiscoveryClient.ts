import type {
  CapeTownDestination,
  DiscoveryCategorySlug,
  DiscoveryRegion,
} from '../data/catalogueTypes.ts';
import { normalizePlaceIdentity } from '../data/destinationMatcher.ts';
import {
  DISCOVERY_THEME_OPTIONS,
  acquireFrontendPhotonSlot,
  isDirectBrowserOsmDisallowed,
  lookupFreeTextLocalityCoordinates,
  matchCommunityGazetteer,
  queryOverpassCommunityVenues,
  recordFrontendPhotonThrottled,
  resetFrontendPhotonGateForTests,
} from './communityDiscoverySupplement.ts';
import type { DiscoveryThemeSlug } from './communityDiscoverySupplement.ts';
import {
  buildOpenDataHeaders,
  haversineDistanceKm,
  isWithinGreaterCapeTown,
} from './dynamicImageService.ts';
import type { ResolvedDestinationProfile } from './destinationResolutionService.ts';
import {
  doesDestinationMatchLocalityScope,
  getKnownCapeTownSuburbCoordinates,
  inferCapeTownLocality,
  resolveCapeTownLocalityByCoordinates,
  resolveDestinationImmediate,
} from './destinationResolutionService.ts';

export type LiveDiscoveryStatus =
  | 'ok'
  | 'cached'
  | 'genuine_empty'
  | 'throttled'
  | 'timeout'
  | 'provider_error'
  | 'aborted';

export interface LiveDiscoverySearchQuery {
  query: string;
  category?: DiscoveryCategorySlug | 'all';
  region?: DiscoveryRegion | 'all';
  locality?: string;
  theme?: DiscoveryThemeSlug;
  accessibilityOnly?: boolean;
  timeoutMs?: number;
  retryDelayMs?: number;
  apiBaseUrl?: string;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

export const BACKEND_DISCOVERY_TIMEOUT_MS = 35_000;
export const BACKEND_DISCOVERY_RETRY_DELAY_MS = 1_500;

export interface LiveDiscoverySearchResponse {
  results: ResolvedDestinationProfile[];
  matchedCuratedCount: number;
  providerAttribution: string;
  fromCache: boolean;
  status?: LiveDiscoveryStatus;
  fallbackUsed?: boolean;
  errorMessage?: string;
}

interface InternalDiscoveryResult {
  results: ResolvedDestinationProfile[];
  matchedCuratedCount: number;
  status: LiveDiscoveryStatus;
  fallbackUsed: boolean;
  errorMessage?: string;
}

const LIVE_SEARCH_POSITIVE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const LIVE_SEARCH_EMPTY_TTL_MS = 5 * 60 * 1000; // 5 minutes
const liveSearchCache = new Map<
  string,
  {
    expiresAt: number;
    results: ResolvedDestinationProfile[];
    matchedCuratedCount: number;
    status: 'ok' | 'genuine_empty';
  }
>();
const inFlightSearches = new Map<
  string,
  {
    promise: Promise<InternalDiscoveryResult>;
    controller: AbortController;
    subscribers: number;
  }
>();

const CATEGORY_SEARCH_HINT: Record<DiscoveryCategorySlug, string> = {
  landmarks: 'landmark viewpoint heritage',
  beaches_coastal: 'beach tidal pool bay',
  nature_outdoors: 'garden park nature reserve',
  markets_food: 'market food hall bakery',
  neighbourhoods_culture: 'bookshop cultural centre precinct',
  museums_galleries: 'art gallery museum',
  food_coffee_lifestyle: 'cafe coffee restaurant',
  adventure_activities: 'kayak surf outdoor activity',
  hidden_gems: 'gallery cafe garden courtyard',
};

const REGION_SEARCH_LOCALITY: Record<DiscoveryRegion, string> = {
  'City Bowl & Gardens': 'Gardens, Cape Town',
  'Atlantic Seaboard': 'Sea Point, Cape Town',
  'V&A Waterfront & Foreshore': 'V&A Waterfront, Cape Town',
  'Woodstock & Observatory': 'Woodstock, Cape Town',
  'Southern Suburbs & Constantia': 'Newlands, Cape Town',
  'False Bay & Kalk Bay': 'Kalk Bay, Cape Town',
  'South Peninsula & Cape Point': 'Noordhoek, Cape Town',
  'West Coast & Blouberg': 'Bloubergstrand, Cape Town',
  'Cultural Precincts & Cape Flats': 'Langa, Cape Town',
  'Winelands & Day Trips': 'Stellenbosch',
};

const NON_VENUE_OSM_CLASSES = new Set([
  'boundary',
  'place',
  'highway',
  'waterway',
  'landuse',
  'administrative',
  'railway',
  'healthcare',
  'aeroway',
]);

const NON_VENUE_OSM_TYPES = new Set([
  'suburb',
  'neighbourhood',
  'city',
  'town',
  'postcode',
  'residential',
  'administrative',
  'state',
  'country',
  'village',
  'hamlet',
  'quarter',
  'bus_stop',
  'station',
  'parking',
  'fuel',
  'atm',
  'toilets',
  'bench',
  'waste_basket',
  'hospital',
  'clinic',
  'doctors',
  'dentist',
  'pharmacy',
  'veterinary',
  'school',
  'kindergarten',
  'college',
  'university',
  'police',
  'fire_station',
  'post_office',
  'bank',
  'supermarket',
  'convenience',
  'wholesale',
  'hardware',
  'social_facility',
  'counselling',
  'place_of_worship',
  'courthouse',
  'prison',
  'townhall',
  'government',
  'car_rental',
  'car_repair',
  'car_wash',
  'cemetery',
  'grave_yard',
  'crematorium',
  'childcare',
  'nursing_home',
  'aerodrome',
  'airport',
  'terminal',
  'industrial',
  'wood',
  'scrub',
  'grassland',
  'sand',
  'stadium',
]);

const NOISE_NAME_OR_ADDR_RE =
  /\b(car rentals? return|airport terminal|international airport|drug counselling|educare|primary school|secondary school|high school|ecd|cr[eè]che|cemetery|substation|hospital|clinic|police)\b|\b(primary|high|station|dc)$/i;

const QUERY_STOP_TOKENS = new Set([
  'cape', 'town', 'in', 'at', 'the', 'of', 'and', 'for', 'near', 'around', 'south', 'africa',
  'visit', 'explore', 'find', 'show', 'me', 'a', 'an',
]);

function matchesNonLocalityQueryTokens(
  rawQuery: string,
  locality: string,
  resolved: ResolvedDestinationProfile
): boolean {
  const normQuery = normalizePlaceIdentity(rawQuery);
  if (!normQuery) return true;
  const locTokens = new Set(normalizePlaceIdentity(locality).split(' ').filter(Boolean));
  const queryTokens = normQuery
    .split(' ')
    .filter((t) => t.length >= 3 && !QUERY_STOP_TOKENS.has(t) && !locTokens.has(t));
  if (queryTokens.length === 0) return true;

  const dest = resolved.destination;
  const hay = normalizePlaceIdentity(
    [
      dest.name,
      dest.subcategory,
      dest.category,
      dest.editorial.shortDescription,
      ...(resolved.verifiedFacts?.accessibilityTags || []),
    ].join(' ')
  );
  // Require at least one meaningful query token — and for multi-token specific names
  // (e.g. "Nonexistent Shisanyama Palace"), require >= ceil(tokens/2) matching tokens
  // so generic single words never trigger silent substitution.
  const matched = queryTokens.filter((t) => hay.includes(t)).length;
  const required = queryTokens.length >= 2 ? Math.ceil(queryTokens.length / 2) : 1;
  return matched >= required;
}

/**
 * Searches OpenStreetMap Nominatim live across Greater Cape Town & Winelands
 * for real venues beyond the 85 static curated entries, deduplicating any place
 * already present in `CAPE_TOWN_DESTINATIONS` via `resolveDestinationImmediate`.
 */
export async function searchLiveCapeTownDestinations(
  params: LiveDiscoverySearchQuery,
  curatedCatalogue: readonly CapeTownDestination[]
): Promise<LiveDiscoverySearchResponse> {
  const rawQuery = (params.query || '').trim();
  const category = params.category ?? 'all';
  const region = params.region ?? 'all';
  const locality = (params.locality || '').trim();
  const theme: DiscoveryThemeSlug = params.theme ?? 'all';
  const accessibilityOnly = Boolean(params.accessibilityOnly);

  if (!rawQuery && category === 'all' && region === 'all' && !locality && theme === 'all') {
    return {
      results: [],
      matchedCuratedCount: 0,
      providerAttribution: '© OpenStreetMap contributors',
      fromCache: true,
      status: 'genuine_empty',
      fallbackUsed: false,
    };
  }

  if (params.signal?.aborted) {
    return {
      results: [],
      matchedCuratedCount: 0,
      providerAttribution: '© OpenStreetMap contributors',
      fromCache: false,
      status: 'aborted',
      fallbackUsed: false,
    };
  }

  const cacheKey = `${normalizePlaceIdentity(rawQuery)}::${category}::${region}::${normalizePlaceIdentity(locality)}::${theme}::${accessibilityOnly}`;
  const now = Date.now();
  const cached = liveSearchCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return {
      results: cached.results,
      matchedCuratedCount: cached.matchedCuratedCount,
      providerAttribution: '© OpenStreetMap contributors',
      fromCache: true,
      status: 'cached',
      fallbackUsed: false,
    };
  }

  const fetchImpl = params.fetchImpl ?? globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    return {
      results: [],
      matchedCuratedCount: 0,
      providerAttribution: '© OpenStreetMap contributors',
      fromCache: false,
      status: 'provider_error',
      fallbackUsed: false,
      errorMessage: 'Live open map data is unavailable in this environment.',
    };
  }

  const effectiveApiBase =
    params.fetchImpl === undefined
      ? params.apiBaseUrl ||
        (typeof window !== 'undefined'
          ? (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || '/api/v1'
          : '')
      : '';

  // In-flight coalescing across identical concurrent callers, with independent
  // per-caller AbortSignal handling (underlying request aborts only when all cancel).
  const canCoalesce = params.fetchImpl === undefined;
  let sharedEntry = canCoalesce ? inFlightSearches.get(cacheKey) : undefined;
  const localAbortController = new AbortController();

  if (!sharedEntry) {
    const controller = canCoalesce ? new AbortController() : localAbortController;
    const timeoutMs =
      params.timeoutMs ??
      (effectiveApiBase ? BACKEND_DISCOVERY_TIMEOUT_MS + 10_000 : rawQuery ? 5500 : 7500);
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let sharedRefForCleanup:
      | {
          promise: Promise<InternalDiscoveryResult>;
          controller: AbortController;
          subscribers: number;
        }
      | undefined;
    const execPromise = executeLiveDiscoverySearch(
      params,
      curatedCatalogue,
      {
        rawQuery,
        category,
        region,
        locality,
        theme,
        accessibilityOnly,
        cacheKey,
        fetchImpl,
        effectiveApiBase,
        controller,
      }
    ).finally(() => {
      clearTimeout(timer);
      if (canCoalesce && sharedRefForCleanup && inFlightSearches.get(cacheKey) === sharedRefForCleanup) {
        inFlightSearches.delete(cacheKey);
      }
    });

    sharedEntry = {
      promise: execPromise,
      controller,
      subscribers: 0,
    };
    sharedRefForCleanup = sharedEntry;
    if (canCoalesce) {
      inFlightSearches.set(cacheKey, sharedEntry);
    }
  }

  sharedEntry.subscribers += 1;
  const entryRef = sharedEntry;

  return new Promise<LiveDiscoverySearchResponse>((resolve) => {
    let settled = false;
    const onCallerAbort = () => {
      if (settled) return;
      settled = true;
      entryRef.subscribers = Math.max(0, entryRef.subscribers - 1);
      if (entryRef.subscribers === 0) {
        if (canCoalesce && inFlightSearches.get(cacheKey) === entryRef) {
          inFlightSearches.delete(cacheKey);
        }
        entryRef.controller.abort();
      }
      resolve({
        results: [],
        matchedCuratedCount: 0,
        providerAttribution: '© OpenStreetMap contributors',
        fromCache: false,
        status: 'aborted',
        fallbackUsed: false,
      });
    };

    params.signal?.addEventListener('abort', onCallerAbort, { once: true });

    entryRef.promise.then((res) => {
      params.signal?.removeEventListener('abort', onCallerAbort);
      if (settled) return;
      settled = true;
      entryRef.subscribers = Math.max(0, entryRef.subscribers - 1);
      resolve({
        results: res.results,
        matchedCuratedCount: res.matchedCuratedCount,
        providerAttribution: '© OpenStreetMap contributors',
        fromCache: false,
        status: res.status,
        fallbackUsed: res.fallbackUsed,
        errorMessage: res.errorMessage,
      });
    });
  });
}

function mapBackendCategoryParam(
  category: DiscoveryCategorySlug | 'all',
  theme: DiscoveryThemeSlug
): string | null {
  if (category === 'food_coffee_lifestyle' || theme === 'local_food_shisanyama') return 'food';
  if (category === 'nature_outdoors' || category === 'beaches_coastal' || theme === 'outdoor_activities') {
    return 'nature';
  }
  return null;
}

function discoveryErrorMessageForStatus(status: LiveDiscoveryStatus): string | undefined {
  if (status === 'throttled') {
    return 'Open map provider rate limit reached — pausing briefly. Curated places remain available below, and you can retry shortly.';
  }
  if (status === 'timeout') {
    return 'Live Cape Town map search timed out — curated guide places remain available below.';
  }
  if (status === 'provider_error') {
    return 'Live open map service is temporarily unreachable — curated guide places remain available below.';
  }
  return undefined;
}

async function executeLiveDiscoverySearch(
  params: LiveDiscoverySearchQuery,
  curatedCatalogue: readonly CapeTownDestination[],
  ctx: {
    rawQuery: string;
    category: DiscoveryCategorySlug | 'all';
    region: DiscoveryRegion | 'all';
    locality: string;
    theme: DiscoveryThemeSlug;
    accessibilityOnly: boolean;
    cacheKey: string;
    fetchImpl: typeof fetch;
    effectiveApiBase: string;
    controller: AbortController;
  }
): Promise<InternalDiscoveryResult> {
  const {
    rawQuery,
    category,
    region,
    locality,
    theme,
    accessibilityOnly,
    cacheKey,
    fetchImpl,
    effectiveApiBase,
    controller,
  } = ctx;

  const themeMeta = DISCOVERY_THEME_OPTIONS.find((t) => t.slug === theme);
  const regionHint = locality
    ? `${locality}, Cape Town`
    : region !== 'all'
      ? REGION_SEARCH_LOCALITY[region]
      : 'Cape Town';
  const catHint =
    themeMeta?.queryHint ||
    (category !== 'all' ? CATEGORY_SEARCH_HINT[category].split(' ')[0] : '');

  const queryParts: string[] = [];
  if (rawQuery) {
    queryParts.push(rawQuery);
  } else if (catHint) {
    queryParts.push(catHint);
  }
  const lowerRaw = rawQuery.toLowerCase();
  if (!lowerRaw.includes('cape town') && !lowerRaw.includes('stellenbosch') && !lowerRaw.includes('franschhoek')) {
    queryParts.push(regionHint);
  }
  const fullQuery = queryParts.join(', ');

  const searchParams = new URLSearchParams({
    q: fullQuery,
    format: 'jsonv2',
    limit: '16',
    addressdetails: '1',
    extratags: '1',
    namedetails: '1',
    viewbox: '18.20,-33.35,19.35,-34.55',
    bounded: '1',
  });

  try {
    const dynamicResults: ResolvedDestinationProfile[] = [];
    const seenKeys = new Set<string>();
    const seenNormNames = new Set<string>();
    const seenOsmIds = new Set<string>();
    let matchedCuratedCount = 0;
    let nominatimOk = false;
    let photonOk = false;
    let backendOk = false;
    let fallbackUsed = false;
    let lastErrorStatus: LiveDiscoveryStatus | null = null;
    let backendReportedStatus: LiveDiscoveryStatus | null = null;

    const addDynamicIfUnique = (
      resolved: ResolvedDestinationProfile,
      osmId?: string | null,
      maxCount = 12
    ): boolean => {
      if (resolved.isCurated) {
        matchedCuratedCount++;
        return false;
      }
      if (dynamicResults.length >= maxCount) {
        return false;
      }
      if (accessibilityOnly && !resolved.verifiedFacts?.accessibilityTags?.some((t) => t.toLowerCase().includes('wheelchair'))) {
        return false;
      }
      const d = resolved.destination;
      if (
        NOISE_NAME_OR_ADDR_RE.test(d.name) ||
        (d.facts.address && NOISE_NAME_OR_ADDR_RE.test(d.facts.address))
      ) {
        return false;
      }
      if (locality && !doesDestinationMatchLocalityScope(d, locality)) {
        return false;
      }
      if (rawQuery && !matchesNonLocalityQueryTokens(rawQuery, locality, resolved)) {
        return false;
      }
      if (osmId && seenOsmIds.has(osmId)) {
        return false;
      }
      const normName = normalizePlaceIdentity(d.name);
      const normDedupe = `${normName}::${normalizePlaceIdentity(d.neighbourhood || 'ct')}`;
      if (seenKeys.has(resolved.cacheKey) || seenNormNames.has(normDedupe)) {
        return false;
      }
      // Cross-provider proximity + name deduplication (<= 0.25 km with matching/contained name)
      const coords = d.facts.coordinates;
      if (coords) {
        const isDuplicateNearby = dynamicResults.some((existing) => {
          const exCoords = existing.destination.facts.coordinates;
          if (!exCoords) return false;
          if (haversineDistanceKm(coords, exCoords) > 0.25) return false;
          const exNorm = normalizePlaceIdentity(existing.destination.name);
          return (
            exNorm === normName ||
            (exNorm.includes(normName) && normName.length >= 6) ||
            (normName.includes(exNorm) && exNorm.length >= 6)
          );
        });
        if (isDuplicateNearby) {
          return false;
        }
      }
      if (osmId) seenOsmIds.add(osmId);
      seenKeys.add(resolved.cacheKey);
      seenNormNames.add(normDedupe);
      dynamicResults.push(resolved);
      return true;
    };

    // 0. Backend-mediated discovery endpoint (rate-limited, coalesced, cached).
    // When configured, this is the sole network path for browser discovery — tolerating
    // Render Free cold starts via a bounded timeout and single 502/503/504 wake-up retry,
    // without ever falling through to unrestricted direct browser Photon/Overpass calls.
    const backendConfigured = params.fetchImpl === undefined && Boolean(effectiveApiBase);
    if (backendConfigured) {
      const backendParams = new URLSearchParams();
      if (rawQuery) backendParams.set('query', rawQuery);
      if (locality) backendParams.set('location', locality);
      const backendCat = mapBackendCategoryParam(category, theme);
      if (backendCat) backendParams.set('category', backendCat);
      const backendAttemptTimeoutMs = params.timeoutMs
        ? Math.min(params.timeoutMs, BACKEND_DISCOVERY_TIMEOUT_MS)
        : BACKEND_DISCOVERY_TIMEOUT_MS;
      const retryDelayMs = params.retryDelayMs ?? BACKEND_DISCOVERY_RETRY_DELAY_MS;
      const discoverUrl = `${effectiveApiBase}/planning/options/discover?${backendParams.toString()}`;

      for (let attempt = 0; attempt < 2; attempt += 1) {
        if (params.signal?.aborted) {
          return {
            results: [],
            matchedCuratedCount: 0,
            status: 'aborted',
            fallbackUsed: false,
          };
        }
        if (controller.signal.aborted) {
          lastErrorStatus = 'timeout';
          break;
        }

        const bController = new AbortController();
        let attemptTimedOut = false;
        const bTimer = setTimeout(() => {
          attemptTimedOut = true;
          bController.abort();
        }, backendAttemptTimeoutMs);
        const onParentAbort = () => bController.abort();
        controller.signal.addEventListener('abort', onParentAbort, { once: true });
        let shouldRetryWakeup = false;

        try {
          const bRes = await fetchImpl(discoverUrl, {
            method: 'GET',
            credentials: 'omit',
            signal: bController.signal,
          });
          if (bRes.ok) {
            backendOk = true;
            const bData = (await bRes.json()) as {
              provider_status?: string;
              items?: Array<Record<string, unknown>>;
            };
            const ps = String(bData.provider_status || '').toLowerCase();
            if (
              ps === 'ok' ||
              ps === 'cached' ||
              ps === 'genuine_empty' ||
              ps === 'throttled' ||
              ps === 'timeout' ||
              ps === 'provider_error'
            ) {
              backendReportedStatus = ps;
            }
            for (const it of bData.items || []) {
              const meta = (it.metadata as Record<string, string> | undefined) || {};
              const lat = Number(it.latitude);
              const lng = Number(it.longitude);
              const coords =
                Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)
                  ? { lat, lng }
                  : undefined;
              const resolved = resolveDestinationImmediate(
                {
                  optionId: it.id ? String(it.id) : undefined,
                  osmId: meta.osm_id || undefined,
                  wikidataId: meta.wikidata || undefined,
                  name: String(it.name || ''),
                  category: String(it.category || ''),
                  subcategoryHint: meta.osm_type ? meta.osm_type.replace(/_/g, ' ') : undefined,
                  location: meta.suburb || undefined,
                  address: it.address ? String(it.address) : undefined,
                  description: it.description ? String(it.description) : undefined,
                  coordinates: coords,
                  openingHours: it.opening_hours ? String(it.opening_hours) : undefined,
                  cost: it.price_from as string | number | null,
                  officialUrl: it.source_url ? String(it.source_url) : undefined,
                  phone: it.phone ? String(it.phone) : undefined,
                  wheelchair: meta.wheelchair || undefined,
                  outdoorSeating: meta.outdoor_seating || undefined,
                  cuisine: meta.cuisine || undefined,
                  providerSource: meta.provider || String(it.source || 'openstreetmap'),
                  officialGuidanceNote: meta.schedule_note || undefined,
                  officialGuidanceSource: it.source_url ? String(it.source_url) : undefined,
                },
                curatedCatalogue
              );
              addDynamicIfUnique(resolved, meta.osm_id || null, 12);
            }
          } else if (bRes.status === 429 || bRes.status === 403) {
            lastErrorStatus = 'throttled';
          } else if (
            attempt === 0 &&
            (bRes.status === 502 || bRes.status === 503 || bRes.status === 504)
          ) {
            lastErrorStatus = 'provider_error';
            shouldRetryWakeup = true;
          } else {
            lastErrorStatus = 'provider_error';
          }
        } catch (err) {
          if (params.signal?.aborted) {
            return {
              results: [],
              matchedCuratedCount: 0,
              status: 'aborted',
              fallbackUsed: false,
            };
          }
          lastErrorStatus =
            attemptTimedOut ||
            controller.signal.aborted ||
            (err instanceof Error && err.name === 'AbortError')
              ? 'timeout'
              : 'provider_error';
        } finally {
          clearTimeout(bTimer);
          controller.signal.removeEventListener('abort', onParentAbort);
        }

        if (backendOk || !shouldRetryWakeup) {
          break;
        }

        if (retryDelayMs > 0) {
          await new Promise<void>((resolve) => {
            const delayTimer = setTimeout(resolve, retryDelayMs);
            controller.signal.addEventListener(
              'abort',
              () => {
                clearTimeout(delayTimer);
                resolve();
              },
              { once: true }
            );
          });
        }
      }
    }

    // Supplement with zero-network community open-data gazetteer records AFTER
    // backend results so authoritative backend `metadata` always takes precedence.
    if (params.fetchImpl === undefined) {
      const gazLocality =
        locality ||
        (region === 'Cultural Precincts & Cape Flats' ? 'cape flats' : '');
      const gazMatches = matchCommunityGazetteer({
        query: rawQuery,
        locality: gazLocality,
        theme,
        accessibilityOnly,
      });
      for (const rec of gazMatches) {
        const resolved = resolveDestinationImmediate(
          {
            osmId: rec.osmId,
            name: rec.name,
            category: rec.category,
            subcategoryHint: rec.subcategoryHint,
            location: rec.neighbourhood,
            address: rec.address,
            description: rec.description,
            coordinates: rec.coordinates,
            openingHours: rec.openingHours,
            cost: rec.cost,
            officialUrl: rec.officialUrl,
            wheelchair: rec.wheelchair,
            outdoorSeating: rec.outdoorSeating,
            providerSource: rec.providerLabel,
            officialGuidanceNote: rec.scheduleNote,
            officialGuidanceSource: rec.officialUrl || rec.providerLabel,
          },
          curatedCatalogue
        );
        addDynamicIfUnique(resolved, rec.osmId, 12);
      }
    }

    // If the backend `/planning/options/discover` responded HTTP 200 OK, return directly
    // without firing redundant browser requests against public Photon or Overpass hosts!
    if (backendOk) {
      const status: LiveDiscoveryStatus =
        dynamicResults.length > 0 || matchedCuratedCount > 0
          ? backendReportedStatus === 'cached'
            ? 'cached'
            : 'ok'
          : backendReportedStatus === 'throttled' ||
              backendReportedStatus === 'timeout' ||
              backendReportedStatus === 'provider_error'
            ? backendReportedStatus
            : 'genuine_empty';

      if (status === 'ok' || status === 'genuine_empty') {
        liveSearchCache.set(cacheKey, {
          expiresAt:
            Date.now() +
            (status === 'ok' ? LIVE_SEARCH_POSITIVE_TTL_MS : LIVE_SEARCH_EMPTY_TTL_MS),
          results: dynamicResults,
          matchedCuratedCount,
          status,
        });
      }

      return {
        results: dynamicResults,
        matchedCuratedCount,
        status,
        fallbackUsed: false,
        errorMessage:
          dynamicResults.length === 0 && matchedCuratedCount === 0
            ? discoveryErrorMessageForStatus(status)
            : undefined,
      };
    }

    // Strict backend-primary boundary: when a backend API base is configured and it failed
    // (timeout, cold-start 502/503/504 after retry, 429, or network error), never fall through
    // to unmediated browser Photon/Overpass requests. Return any zero-network community
    // gazetteer matches honestly alongside the failure status without caching the failure.
    if (backendConfigured && !backendOk) {
      const failStatus: LiveDiscoveryStatus = lastErrorStatus || 'provider_error';
      return {
        results: dynamicResults,
        matchedCuratedCount,
        status: failStatus,
        fallbackUsed: false,
        errorMessage: discoveryErrorMessageForStatus(failStatus),
      };
    }

    // 1. Direct Nominatim search ONLY when unit tests inject a mock `fetchImpl`.
    // Production lookups are mediated via the rate-limited backend endpoint above.
    const canCallNominatimDirectly = params.fetchImpl !== undefined;
    let response: Response | null = null;
    if (canCallNominatimDirectly) {
      try {
        response = await fetchImpl(
          `https://nominatim.openstreetmap.org/search?${searchParams.toString()}`,
          {
            method: 'GET',
            headers: buildOpenDataHeaders(),
            credentials: 'omit',
            signal: controller.signal,
          }
        );
        nominatimOk = response.ok;
        if (!response.ok) {
          lastErrorStatus = response.status === 429 || response.status === 403 ? 'throttled' : 'provider_error';
        }
      } catch (err) {
        nominatimOk = false;
        response = null;
        lastErrorStatus =
          err instanceof Error && err.name === 'AbortError' ? 'timeout' : 'provider_error';
      }
    }

    if (response && response.ok) {
      const items = (await response.json()) as Array<Record<string, unknown>>;
      if (Array.isArray(items)) {
        for (const item of items) {
          const osmClass = String(item.category || item.class || '').toLowerCase();
          const osmType = String(item.type || '').toLowerCase();

          if (NON_VENUE_OSM_TYPES.has(osmType)) continue;
    // Allow named community hubs (e.g. Philippi Village) when Nominatim labels them commercial landuse/building
    if (
      NON_VENUE_OSM_CLASSES.has(osmClass) &&
      !(osmClass === 'natural' && ['beach', 'peak', 'bay', 'cape'].includes(osmType)) &&
      !(['landuse', 'building'].includes(osmClass) && osmType === 'commercial')
    ) {
      continue;
    }

          const lat = Number(item.lat);
          const lng = Number(item.lon);
          if (!isWithinGreaterCapeTown({ lat, lng })) continue;

          const addr = (item.address as Record<string, string> | undefined) || {};
          const extratags = (item.extratags as Record<string, string> | undefined) || {};
          const namedetails = (item.namedetails as Record<string, string> | undefined) || {};
          const displayName = String(item.display_name || '').trim();

          const rawName = (
            namedetails['name:en'] ||
            namedetails.name ||
            String(item.name || '') ||
            (displayName ? displayName.split(',')[0] : '')
          ).trim();

          if (!rawName || rawName.length < 2) continue;

          const rawSuburb = (
            addr.suburb ||
            addr.neighbourhood ||
            addr.quarter ||
            addr.village ||
            addr.town ||
            ''
          ).trim();
          const cleanedSuburb = /^cape town ward \d+$/i.test(rawSuburb) ? '' : rawSuburb;
          const inferredSuburb = inferCapeTownLocality(cleanedSuburb, displayName);
          const coordSuburb = resolveCapeTownLocalityByCoordinates({ lat, lng });
          const suburb =
            cleanedSuburb ||
            (inferredSuburb.neighbourhood !== 'Cape Town'
              ? inferredSuburb.neighbourhood
              : coordSuburb?.neighbourhood || '');

          if (suburb && normalizePlaceIdentity(rawName) === normalizePlaceIdentity(suburb)) {
            continue;
          }

          const road = (addr.road || addr.pedestrian || '').trim();
          const houseNo = (addr.house_number || '').trim();
          const streetLine = road ? `${houseNo} ${road}`.trim() : '';
          const formattedAddress =
            [streetLine, suburb, 'Cape Town'].filter(Boolean).join(', ') ||
            displayName ||
            undefined;

          const osmEntityType = String(item.osm_type || '').toLowerCase();
          const osmEntityId = String(item.osm_id || '');
          const osmId =
            osmEntityType && osmEntityId ? `${osmEntityType}/${osmEntityId}` : undefined;

          const rawWeb = (
            extratags.website ||
            extratags['contact:website'] ||
            extratags.url ||
            ''
          ).trim();
          const officialUrl =
            rawWeb.startsWith('https://') || rawWeb.startsWith('http://')
              ? rawWeb
              : undefined;

          const resolved = resolveDestinationImmediate(
            {
              osmId,
              wikidataId: extratags.wikidata?.trim() || undefined,
              wikimediaCommonsTag: extratags.wikimedia_commons?.trim() || undefined,
              name: rawName,
              category: osmType,
              subcategoryHint: osmType.replace(/_/g, ' '),
              location: suburb || 'Cape Town',
              address: formattedAddress,
              description: extratags.description?.trim() || undefined,
              coordinates: { lat, lng },
              openingHours: extratags.opening_hours?.trim() || undefined,
              officialUrl,
              phone: (extratags.phone || extratags['contact:phone'] || '').trim() || undefined,
              wheelchair: extratags.wheelchair?.trim() || undefined,
              outdoorSeating: extratags.outdoor_seating?.trim() || undefined,
              cuisine: extratags.cuisine?.trim() || undefined,
              providerSource: 'openstreetmap',
            },
            curatedCatalogue
          );

          addDynamicIfUnique(resolved, osmId || null, 9);
        }
      }
    }

    // 2. OpenStreetMap search via Photon (free, CORS-enabled OSM geocoder).
    // Runs directly when Nominatim is not invoked or yielded sparse results.
    // 2. Paced, circuit-breaker-protected Photon fallback ONLY in standalone
    //    Node/offline mode (never in browser runtime and never when backend returned 200 OK).
    const allowDirectExternalOsm =
      !backendConfigured && !isDirectBrowserOsmDisallowed(params.fetchImpl);
    const shouldQueryPhoton =
      params.fetchImpl === undefined &&
      allowDirectExternalOsm &&
      !backendOk &&
      (!canCallNominatimDirectly || dynamicResults.length < 3);
    if (shouldQueryPhoton && (rawQuery || catHint || locality || region !== 'all')) {
      const slotAllowed = await acquireFrontendPhotonSlot(controller.signal);
      if (!slotAllowed) {
        lastErrorStatus = controller.signal.aborted ? 'timeout' : 'throttled';
      } else {
        fallbackUsed = true;
        const lowerHint = regionHint.toLowerCase();
        const firstLocToken = (locality || '').trim().toLowerCase();
        const photonQuery =
          rawQuery && firstLocToken && rawQuery.toLowerCase().includes(firstLocToken)
            ? `${rawQuery} Cape Town`.trim()
            : rawQuery && lowerHint.includes('cape town') && rawQuery.toLowerCase().includes('cape town')
              ? rawQuery
              : `${rawQuery || catHint} ${regionHint}`.trim();
        const photonParams = new URLSearchParams({
          q: photonQuery,
          lat: '-33.98',
          lon: '18.43',
          bbox: '18.20,-34.55,19.35,-33.35',
          limit: '16',
          lang: 'en',
        });
        try {
          const photonRes = await fetchImpl(
            `https://photon.komoot.io/api/?${photonParams.toString()}`,
            {
              method: 'GET',
              headers: buildOpenDataHeaders(),
              credentials: 'omit',
              signal: controller.signal,
            }
          );
          if (photonRes.status === 429 || photonRes.status === 403) {
            recordFrontendPhotonThrottled(30_000);
            lastErrorStatus = 'throttled';
          } else if (photonRes.ok) {
            photonOk = true;
            const photonData = (await photonRes.json()) as {
              features?: Array<{
                geometry?: { coordinates?: [number, number] };
                properties?: Record<string, unknown>;
              }>;
            };
            const osmTypeMap: Record<string, string> = {
              N: 'node',
              W: 'way',
              R: 'relation',
            };
            for (const feat of photonData.features || []) {
              const props = feat.properties || {};
              const coords = feat.geometry?.coordinates;
              if (!coords || coords.length < 2) continue;
              const lng = Number(coords[0]);
              const lat = Number(coords[1]);
              if (!isWithinGreaterCapeTown({ lat, lng })) continue;

              const osmClass = String(props.osm_key || '').toLowerCase();
              const osmType = String(props.osm_value || '').toLowerCase();
              if (NON_VENUE_OSM_TYPES.has(osmType)) continue;
              if (
                NON_VENUE_OSM_CLASSES.has(osmClass) &&
                !(osmClass === 'natural' && ['beach', 'peak', 'bay', 'cape'].includes(osmType)) &&
                !(['landuse', 'building'].includes(osmClass) && osmType === 'commercial')
              ) {
                continue;
              }

              const rawName = String(props.name || '').trim();
              if (!rawName || rawName.length < 2) continue;

              const suburbRaw = String(props.district || props.locality || '').trim();
              const suburb = /^cape town ward \d+$/i.test(suburbRaw) ? '' : suburbRaw;
              if (suburb && normalizePlaceIdentity(rawName) === normalizePlaceIdentity(suburb)) {
                continue;
              }

              const street = String(props.street || '').trim();
              const houseNo = String(props.housenumber || '').trim();
              const streetLine = street ? `${houseNo} ${street}`.trim() : '';
              const formattedAddress =
                [streetLine, suburb, 'Cape Town'].filter(Boolean).join(', ') || undefined;

              const mappedType = osmTypeMap[String(props.osm_type || '').toUpperCase()] || '';
              const mappedId = String(props.osm_id || '');
              const osmId = mappedType && mappedId ? `${mappedType}/${mappedId}` : undefined;

              const resolved = resolveDestinationImmediate(
                {
                  osmId,
                  name: rawName,
                  category: osmType,
                  subcategoryHint: osmType.replace(/_/g, ' '),
                  location: suburb || 'Cape Town',
                  address: formattedAddress,
                  coordinates: { lat, lng },
                  providerSource: 'openstreetmap',
                },
                curatedCatalogue
              );

              addDynamicIfUnique(resolved, osmId || null, 9);
            }
          } else {
            lastErrorStatus = 'provider_error';
          }
        } catch (err) {
          lastErrorStatus =
            err instanceof Error && err.name === 'AbortError' ? 'timeout' : 'provider_error';
        }
      }
    }

    // Tertiary Overpass / bounded spatial fallback ONLY in standalone/offline Node mode
    // when browsing a community or theme with empty free-text query (never in browser).
    if (
      params.fetchImpl === undefined &&
      allowDirectExternalOsm &&
      !backendOk &&
      !rawQuery &&
      lastErrorStatus !== 'throttled' &&
      dynamicResults.length < 6 &&
      (locality || region !== 'all' || theme !== 'all')
    ) {
      const areaLabel = locality || (region !== 'all' ? REGION_SEARCH_LOCALITY[region].split(',')[0] : 'Cape Town');
      const localCoords = getKnownCapeTownSuburbCoordinates(areaLabel);
      const resolvedAreaCoords =
        localCoords ?? (await lookupFreeTextLocalityCoordinates(areaLabel, params.fetchImpl));
      if (resolvedAreaCoords) {
        fallbackUsed = true;
        const ovItems = await queryOverpassCommunityVenues({
          lat: resolvedAreaCoords.lat,
          lng: resolvedAreaCoords.lng,
          localityLabel: areaLabel,
          radiusMeters: 3000,
          theme,
          timeoutMs: 5500,
          signal: controller.signal,
          fetchImpl: params.fetchImpl,
        });
        for (const item of ovItems) {
          if (accessibilityOnly && item.wheelchair !== 'yes') continue;
          const resolved = resolveDestinationImmediate(
            {
              osmId: item.osmId,
              wikidataId: item.wikidataId,
              name: item.name,
              category: item.category,
              subcategoryHint: item.subcategoryHint,
              location: 'Cape Town',
              address: item.address,
              description: item.description,
              coordinates: item.coordinates,
              openingHours: item.openingHours,
              officialUrl: item.officialUrl,
              phone: item.phone,
              wheelchair: item.wheelchair,
              outdoorSeating: item.outdoorSeating,
              cuisine: item.cuisine,
              providerSource: 'openstreetmap',
            },
            curatedCatalogue
          );
          addDynamicIfUnique(resolved, item.osmId || null, 12);
        }
      }
    }

    if (
      !nominatimOk &&
      !photonOk &&
      !backendOk &&
      dynamicResults.length === 0 &&
      matchedCuratedCount === 0
    ) {
      const failStatus: LiveDiscoveryStatus = lastErrorStatus || 'provider_error';
      return {
        results: [],
        matchedCuratedCount: 0,
        status: failStatus,
        fallbackUsed,
        errorMessage: discoveryErrorMessageForStatus(failStatus),
      };
    }

    const finalStatus: LiveDiscoveryStatus =
      dynamicResults.length > 0 || matchedCuratedCount > 0 ? 'ok' : 'genuine_empty';

    // Only cache genuine successes or genuine HTTP 200 empties — never cache failures/throttling!
    liveSearchCache.set(cacheKey, {
      expiresAt:
        Date.now() +
        (finalStatus === 'ok' ? LIVE_SEARCH_POSITIVE_TTL_MS : LIVE_SEARCH_EMPTY_TTL_MS),
      results: dynamicResults,
      matchedCuratedCount,
      status: finalStatus,
    });

    return {
      results: dynamicResults,
      matchedCuratedCount,
      status: finalStatus,
      fallbackUsed,
    };
  } catch (err) {
    if (controller.signal.aborted && params.signal?.aborted) {
      return {
        results: [],
        matchedCuratedCount: 0,
        status: 'aborted',
        fallbackUsed: false,
      };
    }
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    const failStatus: LiveDiscoveryStatus = isTimeout ? 'timeout' : 'provider_error';
    return {
      results: [],
      matchedCuratedCount: 0,
      status: failStatus,
      fallbackUsed: false,
      errorMessage: discoveryErrorMessageForStatus(failStatus),
    };
  }
}

export function clearLiveDiscoveryCacheForTests(): void {
  liveSearchCache.clear();
  inFlightSearches.clear();
  resetFrontendPhotonGateForTests();
}
