import { normalizePlaceIdentity } from '../data/destinationMatcher.ts';
import { buildOpenDataHeaders, haversineDistanceKm } from './dynamicImageService.ts';

export type DiscoveryThemeSlug =
  | 'all'
  | 'local_food_shisanyama'
  | 'culture_heritage'
  | 'arts_creativity'
  | 'markets_community'
  | 'music_entertainment'
  | 'outdoor_activities';

export interface DiscoveryThemeOption {
  slug: DiscoveryThemeSlug;
  label: string;
  shortLabel: string;
  overpassFilter: string;
  queryHint: string;
}

export const DISCOVERY_THEME_OPTIONS: readonly DiscoveryThemeOption[] = [
  {
    slug: 'all',
    label: 'All Experiences',
    shortLabel: 'All',
    overpassFilter: '',
    queryHint: '',
  },
  {
    slug: 'local_food_shisanyama',
    label: 'Local Food & Shisanyama',
    shortLabel: 'Local Food & Shisanyama',
    overpassFilter: 'restaurant|cafe|fast_food|bar|pub',
    queryHint: 'restaurant cafe shisanyama',
  },
  {
    slug: 'culture_heritage',
    label: 'Culture & Heritage',
    shortLabel: 'Culture & Heritage',
    overpassFilter: 'museum|memorial|monument|heritage|library',
    queryHint: 'museum memorial heritage',
  },
  {
    slug: 'arts_creativity',
    label: 'Arts & Creativity',
    shortLabel: 'Arts & Creativity',
    overpassFilter: 'gallery|arts_centre|artwork|theatre|studio',
    queryHint: 'gallery arts centre theatre',
  },
  {
    slug: 'markets_community',
    label: 'Markets & Community',
    shortLabel: 'Markets & Community',
    overpassFilter: 'marketplace|community_centre|shop',
    queryHint: 'market community centre',
  },
  {
    slug: 'music_entertainment',
    label: 'Music & Entertainment',
    shortLabel: 'Music & Entertainment',
    overpassFilter: 'music_venue|theatre|cinema|bar|pub',
    queryHint: 'music theatre cinema',
  },
  {
    slug: 'outdoor_activities',
    label: 'Outdoor Activities',
    shortLabel: 'Outdoor Activities',
    overpassFilter: 'park|garden|nature_reserve|beach|viewpoint',
    queryHint: 'park garden viewpoint beach',
  },
];

export interface CommunityGazetteerRecord {
  id: string;
  osmId?: string;
  name: string;
  aliases: string[];
  category: string;
  subcategoryHint: string;
  neighbourhood: string;
  address: string;
  coordinates: { lat: number; lng: number };
  description: string;
  officialUrl?: string;
  cost?: number | null;
  openingHours?: string | null;
  wheelchair?: string;
  outdoorSeating?: string;
  scheduleNote: string;
  themes: DiscoveryThemeSlug[];
  providerLabel: string;
}

/**
 * Verified public open-data records supplementing historical OpenStreetMap POI
 * under-mapping and missing `alt_name` tags across Cape Town communities.
 *
 * Strictly factual: no fabricated ratings, prices, or unverified opening hours.
 * These are NOT added to the 85 static editorial catalogue entries.
 */
export const COMMUNITY_VERIFIED_GAZETTEER: readonly CommunityGazetteerRecord[] = [
  {
    id: 'gaz-rands-cape-town',
    name: 'Rands Cape Town',
    aliases: ['Rands', 'Rands Khayelitsha', 'Rands Cape Town Khayelitsha'],
    category: 'food',
    subcategoryHint: 'Shisanyama, Braai & Live-Music Venue',
    neighbourhood: 'Khayelitsha',
    address: '6 Makabeni Road, Khaya Bazaar, Khayelitsha, Cape Town',
    coordinates: { lat: -34.0367, lng: 18.6598 },
    description:
      'Well-known Khayelitsha shisanyama, braai, and live-music lifestyle venue at Khaya Bazaar. Programme and DJ lineups vary by day and weekend.',
    officialUrl: 'https://www.instagram.com/randscapetown/',
    cost: null,
    openingHours: null,
    scheduleNote:
      'Event-led lifestyle & shisanyama venue (commonly Thu–Sun); confirm exact hours, DJ lineups, and any cover charges before travelling.',
    themes: ['local_food_shisanyama', 'music_entertainment', 'markets_community'],
    providerLabel: 'Community open-data supplement (street geometry © OpenStreetMap)',
  },
  {
    id: 'gaz-isivivana-centre',
    name: 'Isivivana Centre',
    aliases: ['Isivivana', 'Isivivana Centre Khayelitsha', 'Bertha Movie House'],
    category: 'culture',
    subcategoryHint: 'Community Hub, Cinema & Public Library',
    neighbourhood: 'Khayelitsha',
    address: '8 Mzala Street, Khayelitsha, Cape Town',
    coordinates: { lat: -34.0491, lng: 18.6736 },
    description:
      'Multi-purpose community and social justice centre in Khayelitsha housing the 112-seat Bertha Movie House cinema, public library, courtyard amphitheatre, and gathering spaces.',
    officialUrl: 'https://isivivanacentre.org.za',
    cost: null,
    openingHours: null,
    scheduleNote:
      'Check Bertha Movie House screening times and public hall schedules ahead of visiting.',
    themes: ['culture_heritage', 'arts_creativity', 'markets_community', 'music_entertainment'],
    providerLabel: 'Community open-data supplement (official venue record)',
  },
  {
    id: 'gaz-langa-heritage-museum',
    osmId: 'way/724305882',
    name: 'Langa Heritage Museum',
    aliases: ['Old Pass Office', 'Museum (Old Pass Court)', 'Dompas Museum', 'Langa Pass Office'],
    category: 'culture',
    subcategoryHint: 'Historical Museum & Resistance Archive',
    neighbourhood: 'Langa',
    address: 'Old Pass Office, King Langalibalele Drive, Langa, Cape Town',
    coordinates: { lat: -33.9442, lng: 18.526 },
    description:
      'Historical museum inside Langa’s Old Pass Office documenting apartheid pass laws, daily civic life, and the 1960 defiance campaigns. Indexed in OpenStreetMap as Museum (Old Pass Court).',
    officialUrl: 'https://www.openstreetmap.org/way/724305882',
    cost: 0,
    openingHours: null,
    scheduleNote:
      'Verify daytime access and guided museum talks ahead; easy to combine on foot with neighbouring Guga S’Thebe Cultural Centre.',
    themes: ['culture_heritage'],
    providerLabel: '© OpenStreetMap contributors (way/724305882)',
  },
  {
    id: 'gaz-guga-sthebe-cultural-centre',
    osmId: 'way/561817993',
    name: "Guga S'Thebe Cultural Centre",
    aliases: ["Guga S'thebe", "Guga S'Thebe Arts & Cultural Centre", 'Guga S Thebe'],
    category: 'culture',
    subcategoryHint: 'Community Arts Centre, Ceramics & Theatre',
    neighbourhood: 'Langa',
    address: 'King Langalibalele Drive & Washington Street, Langa, Cape Town',
    coordinates: { lat: -33.9442, lng: 18.5244 },
    description:
      'Award-winning Langa arts, pottery, theatre, and heritage centre built with local artisans and recycled materials, hosting resident craft studios, performances, and youth workshops.',
    officialUrl: 'https://www.openstreetmap.org/way/561817993',
    cost: null,
    openingHours: null,
    scheduleNote:
      'Workshop, poetry, and jazz schedules vary; ask artists before photographing inside active studios.',
    themes: ['culture_heritage', 'arts_creativity', 'markets_community', 'music_entertainment'],
    providerLabel: '© OpenStreetMap contributors (way/561817993)',
  },
  {
    id: 'gaz-gugulethu-seven-memorial',
    name: 'Gugulethu Seven Memorial',
    aliases: ['Gugulethu 7 Memorial', 'Gugulethu Seven'],
    category: 'culture',
    subcategoryHint: 'Public Outdoor Heritage Memorial',
    neighbourhood: 'Gugulethu',
    address: 'Steve Biko Drive (NY 1), Gugulethu, Cape Town',
    coordinates: { lat: -33.9674, lng: 18.5679 },
    description:
      'Public outdoor heritage memorial along Steve Biko Drive commemorating the seven anti-apartheid activists killed in Gugulethu in March 1986.',
    officialUrl: 'https://www.openstreetmap.org/',
    cost: 0,
    openingHours: null,
    outdoorSeating: 'yes',
    scheduleNote:
      'Open-air memorial site accessible at street level; consider visiting alongside a Gugulethu resident guide for deeper oral history.',
    themes: ['culture_heritage', 'outdoor_activities'],
    providerLabel: '© OpenStreetMap contributors',
  },
];

export function matchCommunityGazetteer(params: {
  query?: string;
  locality?: string;
  theme?: DiscoveryThemeSlug;
  accessibilityOnly?: boolean;
}): CommunityGazetteerRecord[] {
  const normQ = normalizePlaceIdentity(params.query || '');
  const normLoc = normalizePlaceIdentity(params.locality || '');
  const theme = params.theme ?? 'all';

  return COMMUNITY_VERIFIED_GAZETTEER.filter((rec) => {
    if (params.accessibilityOnly && rec.wheelchair !== 'yes') {
      return false;
    }
    if (theme !== 'all' && !rec.themes.includes(theme)) {
      return false;
    }
    if (normLoc && normLoc !== 'cape town' && normLoc !== 'all') {
      const recLoc = normalizePlaceIdentity(rec.neighbourhood);
      const isCapeFlatsMatch =
        normLoc === 'cape flats' &&
        ['langa', 'gugulethu', 'khayelitsha', 'nyanga', 'philippi', 'mitchells plain', 'athlone', 'delft'].includes(
          recLoc
        );
      if (!isCapeFlatsMatch && !recLoc.includes(normLoc) && !normLoc.includes(recLoc)) {
        return false;
      }
    }
    if (!normQ) {
      return true;
    }
    const haystack = normalizePlaceIdentity(
      [
        rec.name,
        ...rec.aliases,
        rec.neighbourhood,
        rec.subcategoryHint,
        rec.description,
      ].join(' ')
    );
    const tokens = normQ.split(' ').filter((t) => t.length >= 2 && t !== 'cape' && t !== 'town');
    if (tokens.length === 0) return true;
    return tokens.every((t) => haystack.includes(t)) || haystack.includes(normQ);
  });
}

const GENERIC_OVERPASS_NAMES = new Set([
  'shebeen',
  'tavern',
  'bar',
  'pub',
  'cafe',
  'restaurant',
  'fast food',
  'fish & chips',
  'fish and chips',
  'shop',
  'store',
  'resource centre',
  'community centre',
  'library',
  'cemetery',
]);

export interface OverpassVenueItem {
  osmId: string;
  name: string;
  category: string;
  subcategoryHint: string;
  address?: string;
  coordinates: { lat: number; lng: number };
  officialUrl?: string;
  openingHours?: string;
  phone?: string;
  wheelchair?: string;
  outdoorSeating?: string;
  cuisine?: string;
  description?: string;
  wikidataId?: string;
}

const CHAIN_NOISE_PATTERN =
  /^(kfc|mcdonald|steers|debonairs|wimpy|hungry lion|pedros|spur|mugg\s*&\s*bean|primi|nando|burger king|roman|fishaways|ocean basket)(\b|['’]s$)/i;

const FALLBACK_NON_VENUE_CLASSES = new Set([
  'boundary',
  'place',
  'highway',
  'waterway',
  'administrative',
  'railway',
  'healthcare',
  'aeroway',
]);

const FALLBACK_NON_VENUE_TYPES = new Set([
  'suburb',
  'neighbourhood',
  'city',
  'town',
  'village',
  'hamlet',
  'quarter',
  'postcode',
  'residential',
  'administrative',
  'state',
  'country',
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
  /\b(school|primary|secondary|ecd|educare|cr[eè]che|cemetery|substation|hospital|clinic|police|car rentals? return|airport terminal|international airport|drug counselling)\b/i;

const FALLBACK_PHRASES_BY_THEME: Record<DiscoveryThemeSlug, string[]> = {
  all: ['cafe', 'restaurant', 'museum', 'library', 'theatre', 'garden', 'community hall', 'park'],
  local_food_shisanyama: ['cafe', 'restaurant'],
  culture_heritage: ['museum', 'memorial'],
  arts_creativity: ['theatre', 'arts centre', 'gallery'],
  markets_community: ['community centre', 'market'],
  music_entertainment: ['theatre', 'cinema', 'bar'],
  outdoor_activities: ['garden', 'park', 'environmental'],
};

function isCommunityNoiseName(name: string, address = ''): boolean {
  if (!name || name.length < 3) return true;
  if (GENERIC_OVERPASS_NAMES.has(name.toLowerCase())) return true;
  if (CHAIN_NOISE_PATTERN.test(name.trim())) return true;
  if (NOISE_NAME_OR_ADDR_RE.test(name) || (address && NOISE_NAME_OR_ADDR_RE.test(address))) {
    return true;
  }
  return false;
}

const FRONTEND_PHOTON_MIN_INTERVAL_MS = 500;
let frontendPhotonNextAllowedAt = 0;
let frontendPhotonCooldownUntil = 0;

export function resetFrontendPhotonGateForTests(): void {
  frontendPhotonNextAllowedAt = 0;
  frontendPhotonCooldownUntil = 0;
}

export async function acquireFrontendPhotonSlot(signal?: AbortSignal): Promise<boolean> {
  const now = Date.now();
  if (now < frontendPhotonCooldownUntil || signal?.aborted) return false;
  const waitMs = Math.max(0, frontendPhotonNextAllowedAt - now);
  if (waitMs > 2000) return false;
  frontendPhotonNextAllowedAt =
    Math.max(now, frontendPhotonNextAllowedAt) + FRONTEND_PHOTON_MIN_INTERVAL_MS;
  if (waitMs > 0) {
    await new Promise<void>((resolve) => {
      const t = setTimeout(resolve, waitMs);
      signal?.addEventListener(
        'abort',
        () => {
          clearTimeout(t);
          resolve();
        },
        { once: true }
      );
    });
  }
  return !signal?.aborted && Date.now() >= frontendPhotonCooldownUntil;
}

export function recordFrontendPhotonThrottled(cooldownMs = 30_000): void {
  frontendPhotonCooldownUntil = Math.max(frontendPhotonCooldownUntil, Date.now() + cooldownMs);
}

/**
 * Direct browser requests to public OpenStreetMap hosts (Photon, Nominatim, Overpass)
 * fail with CORS/HTTP 403 and bypass backend rate-limiting. In browser runtime without
 * an injected test `fetchImpl`, always disable direct external OSM calls.
 */
export function isDirectBrowserOsmDisallowed(explicitFetchImpl?: typeof fetch): boolean {
  return explicitFetchImpl === undefined && typeof window !== 'undefined';
}

export async function queryBoundedOsmFallbackVenues(params: {
  lat: number;
  lng: number;
  localityLabel: string;
  radiusKm: number;
  theme: DiscoveryThemeSlug;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}): Promise<OverpassVenueItem[]> {
  if (isDirectBrowserOsmDisallowed(params.fetchImpl)) {
    return [];
  }
  const fetchImpl = params.fetchImpl ?? globalThis.fetch;
  if (typeof fetchImpl !== 'function') return [];
  const { lat, lng, localityLabel, radiusKm, theme } = params;
  const dLat = radiusKm / 111;
  const dLng = radiusKm / 92;
  const minLat = (lat - dLat).toFixed(4);
  const maxLat = (lat + dLat).toFixed(4);
  const minLng = (lng - dLng).toFixed(4);
  const maxLng = (lng + dLng).toFixed(4);
  const bbox = `${minLng},${minLat},${maxLng},${maxLat}`;

  const phrases =
    theme === 'markets_community'
      ? [...FALLBACK_PHRASES_BY_THEME.markets_community, `${localityLabel} village`]
      : FALLBACK_PHRASES_BY_THEME[theme] || FALLBACK_PHRASES_BY_THEME.all;

  const items: OverpassVenueItem[] = [];
  const seen = new Set<string>();
  const osmTypeMap: Record<string, string> = { N: 'node', W: 'way', R: 'relation' };

  const pushIfValid = (candidate: OverpassVenueItem, osmClass: string, osmType: string): void => {
    if (isCommunityNoiseName(candidate.name, candidate.address || '')) return;
    if (candidate.name.toLowerCase() === localityLabel.toLowerCase()) return;
    const isCommunityCommercialHub =
      (osmClass === 'landuse' || osmClass === 'building') &&
      osmType === 'commercial' &&
      /\b(village|centre|center|market|precinct|walk)\b/i.test(candidate.name);
    if (FALLBACK_NON_VENUE_TYPES.has(osmType)) return;
    if (
      FALLBACK_NON_VENUE_CLASSES.has(osmClass) ||
      ((osmClass === 'landuse' || osmClass === 'building') && !isCommunityCommercialHub)
    ) {
      return;
    }
    const dist = haversineDistanceKm({ lat, lng }, candidate.coordinates);
    if (!Number.isFinite(dist) || dist > radiusKm) return;
    const normKey = normalizePlaceIdentity(candidate.name);
    if (seen.has(normKey)) return;
    seen.add(normKey);
    items.push(candidate);
  };

  // Run at most 2 paced Photon spatial queries (zero retries on 429/connection reset)
  const photonPhrases = phrases.slice(0, 2);
  for (const phrase of photonPhrases) {
    if (params.signal?.aborted || items.length >= 16) break;
    const allowed = await acquireFrontendPhotonSlot(params.signal);
    if (!allowed) break;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3200);
    const onAbort = () => controller.abort();
    params.signal?.addEventListener('abort', onAbort, { once: true });
    try {
      const sp = new URLSearchParams({
        q: `${phrase} ${localityLabel} Cape Town`,
        lat: String(lat),
        lon: String(lng),
        bbox,
        limit: '10',
        lang: 'en',
      });
      const res = await fetchImpl(`https://photon.komoot.io/api/?${sp.toString()}`, {
        method: 'GET',
        headers: buildOpenDataHeaders(),
        credentials: 'omit',
        signal: controller.signal,
      });
      if (res.status === 429 || res.status === 403) {
        recordFrontendPhotonThrottled(30_000);
        break;
      }
      if (res.ok) {
        const json = (await res.json()) as {
          features?: Array<{
            geometry?: { coordinates?: [number, number] };
            properties?: Record<string, unknown>;
          }>;
        };
        for (const feat of json.features || []) {
          const props = feat.properties || {};
          const coords = feat.geometry?.coordinates;
          if (!coords || coords.length < 2) continue;
          const elLng = Number(coords[0]);
          const elLat = Number(coords[1]);
          if (!Number.isFinite(elLat) || !Number.isFinite(elLng)) continue;

          const osmClass = String(props.osm_key || '').toLowerCase();
          const osmType = String(props.osm_value || '').toLowerCase();
          const name = String(props.name || '').trim();
          const mappedEntity = osmTypeMap[String(props.osm_type || '').toUpperCase()] || 'node';
          const street = String(props.street || '').trim();
          const houseNo = String(props.housenumber || '').trim();
          const district = String(props.district || props.locality || '').trim();
          const effSuburb =
            district && !/^cape town ward \d+$/i.test(district) ? district : '';
          const address = [street ? `${houseNo} ${street}`.trim() : '', effSuburb, 'Cape Town']
            .filter(Boolean)
            .join(', ');

          pushIfValid(
            {
              osmId: `${mappedEntity}/${props.osm_id || name}`,
              name,
              category: osmType || 'place',
              subcategoryHint: (osmType || 'place').replace(/_/g, ' '),
              address: address || undefined,
              coordinates: { lat: elLat, lng: elLng },
            },
            osmClass,
            osmType
          );
          if (items.length >= 16) break;
        }
      }
    } catch {
      // Continue with remaining phrases / Nominatim bounded lookup
    } finally {
      clearTimeout(timer);
      params.signal?.removeEventListener('abort', onAbort);
    }
  }

  // Direct production calls to nominatim.openstreetmap.org are removed from
  // frontend code to honour Nominatim's 1 req/s usage policy and CORS rules.
  // Backend-mediated lookups run via GET /api/v1/planning/options/discover.
  return items;
}

export async function queryOverpassCommunityVenues(params: {
  lat: number;
  lng: number;
  localityLabel: string;
  radiusMeters?: number;
  theme?: DiscoveryThemeSlug;
  timeoutMs?: number;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}): Promise<OverpassVenueItem[]> {
  if (isDirectBrowserOsmDisallowed(params.fetchImpl)) {
    return [];
  }
  const fetchImpl = params.fetchImpl ?? globalThis.fetch;
  if (typeof fetchImpl !== 'function') return [];

  const radius = Math.min(Math.max(params.radiusMeters ?? 2800, 1200), 4500);
  const theme = params.theme ?? 'all';
  const { lat, lng } = params;

  const clauses: string[] = [];
  if (theme === 'all' || theme === 'local_food_shisanyama') {
    clauses.push(
      `nw["amenity"~"restaurant|cafe|bar|pub|fast_food"]["name"](around:${radius},${lat},${lng});`
    );
  }
  if (theme === 'all' || theme === 'culture_heritage') {
    clauses.push(
      `nw["tourism"~"museum|attraction"]["name"](around:${radius},${lat},${lng});`,
      `nw["historic"~"memorial|monument"]["name"](around:${radius},${lat},${lng});`
    );
  }
  if (theme === 'all' || theme === 'arts_creativity') {
    clauses.push(
      `nw["tourism"~"gallery|artwork"]["name"](around:${radius},${lat},${lng});`,
      `nw["amenity"~"arts_centre|theatre"]["name"](around:${radius},${lat},${lng});`
    );
  }
  if (theme === 'all' || theme === 'markets_community') {
    clauses.push(
      `nw["amenity"~"marketplace|community_centre"]["name"](around:${radius},${lat},${lng});`
    );
  }
  if (theme === 'all' || theme === 'music_entertainment') {
    clauses.push(
      `nw["amenity"~"music_venue|theatre|cinema|pub"]["name"](around:${radius},${lat},${lng});`
    );
  }
  if (theme === 'all' || theme === 'outdoor_activities') {
    clauses.push(
      `nw["leisure"~"park|nature_reserve"]["name"](around:${radius},${lat},${lng});`,
      `nw["tourism"="viewpoint"]["name"](around:${radius},${lat},${lng});`
    );
  }

  const ovQuery = `[out:json][timeout:10];(${clauses.join('')});out center tags 80;`;
  const isLiveNetwork = params.fetchImpl === undefined;
  const ovTimeoutMs = isLiveNetwork
    ? Math.min(params.timeoutMs ?? 8000, 2500)
    : params.timeoutMs ?? 9000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ovTimeoutMs);
  const onAbort = () => controller.abort();
  params.signal?.addEventListener('abort', onAbort, { once: true });

  const headers: Record<string, string> = {
    'Content-Type': 'application/x-www-form-urlencoded',
  };
  if (typeof window === 'undefined') {
    headers['User-Agent'] = 'Dayform-CapeTown-Discovery/1.0 (https://dayform-lavo.netlify.app)';
  }

  type OverpassResponse = {
    elements?: Array<{
      type?: string;
      id?: number | string;
      lat?: number;
      lon?: number;
      center?: { lat?: number; lon?: number };
      tags?: Record<string, string>;
    }>;
  };

  let items: OverpassVenueItem[] = [];
  try {
    const res = await fetchImpl('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers,
      body: `data=${encodeURIComponent(ovQuery)}`,
      credentials: 'omit',
      signal: controller.signal,
    });
    if (res.ok) {
      const json = (await res.json()) as OverpassResponse;
      const seen = new Set<string>();

      for (const el of json.elements || []) {
        const tags = el.tags || {};
        const name = (tags.name || '').trim();
        if (isCommunityNoiseName(name)) continue;

        const elLat = Number(el.center?.lat ?? el.lat);
        const elLng = Number(el.center?.lon ?? el.lon);
        if (!Number.isFinite(elLat) || !Number.isFinite(elLng)) continue;

        const primaryType =
          tags.tourism ||
          tags.historic ||
          tags.amenity ||
          tags.leisure ||
          tags.shop ||
          'place';

        const normKey = normalizePlaceIdentity(name);
        if (seen.has(normKey)) continue;
        seen.add(normKey);

        const street = (tags['addr:street'] || '').trim();
        const houseNo = (tags['addr:housenumber'] || '').trim();
        const suburb = (tags['addr:suburb'] || '').trim();
        const effectiveSuburb =
          suburb && !/^cape town ward \d+$/i.test(suburb) ? suburb : '';
        const address = [street ? `${houseNo} ${street}`.trim() : '', effectiveSuburb, 'Cape Town']
          .filter(Boolean)
          .join(', ');

        const rawWeb = (tags.website || tags['contact:website'] || '').trim();
        const officialUrl =
          rawWeb.startsWith('https://') || rawWeb.startsWith('http://') ? rawWeb : undefined;

        items.push({
          osmId: `${el.type || 'node'}/${el.id}`,
          name,
          category: primaryType,
          subcategoryHint: primaryType.replace(/_/g, ' '),
          address: address || undefined,
          coordinates: { lat: elLat, lng: elLng },
          officialUrl,
          openingHours: tags.opening_hours?.trim() || undefined,
          phone: (tags.phone || tags['contact:phone'] || '').trim() || undefined,
          wheelchair: tags.wheelchair?.trim() || undefined,
          outdoorSeating: tags.outdoor_seating?.trim() || undefined,
          cuisine: tags.cuisine?.trim() || undefined,
          description: tags.description?.trim() || undefined,
          wikidataId: tags.wikidata?.trim() || undefined,
        });

        if (items.length >= 18) break;
      }
    }
  } catch {
    // Overpass mirror unreachable/timed out — handled by live bounded OSM fallback below
  } finally {
    clearTimeout(timer);
    params.signal?.removeEventListener('abort', onAbort);
  }

  if (items.length === 0 && isLiveNetwork && !params.signal?.aborted) {
    const radiusKm = Math.min(Math.max(radius / 1000, 1.2), 3.4);
    items = await queryBoundedOsmFallbackVenues({
      lat,
      lng,
      localityLabel: params.localityLabel,
      radiusKm,
      theme,
      signal: params.signal,
    });
  }

  return items;
}

export async function lookupFreeTextLocalityCoordinates(
  query: string,
  fetchImpl?: typeof fetch
): Promise<{ lat: number; lng: number; label: string } | null> {
  if (isDirectBrowserOsmDisallowed(fetchImpl)) {
    return null;
  }
  const fn = fetchImpl ?? globalThis.fetch;
  if (typeof fn !== 'function' || !query.trim()) return null;
  const params = new URLSearchParams({
    q: `${query.trim()} Cape Town`,
    lat: '-33.98',
    lon: '18.55',
    bbox: '18.20,-34.55,19.35,-33.35',
    limit: '3',
    lang: 'en',
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3200);
  try {
    const res = await fn(`https://photon.komoot.io/api/?${params.toString()}`, {
      method: 'GET',
      credentials: 'omit',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const j = (await res.json()) as {
      features?: Array<{
        geometry?: { coordinates?: [number, number] };
        properties?: Record<string, unknown>;
      }>;
    };
    for (const f of j.features || []) {
      const c = f.geometry?.coordinates;
      const p = f.properties || {};
      if (!c || c.length < 2) continue;
      const lng = Number(c[0]);
      const lat = Number(c[1]);
      if (lat >= -34.55 && lat <= -33.35 && lng >= 18.2 && lng <= 19.35) {
        return { lat, lng, label: String(p.name || query.trim()) };
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
