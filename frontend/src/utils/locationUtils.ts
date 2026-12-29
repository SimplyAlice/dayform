/**
 * Utilities for handling Dayform's two distinct location inputs:
 *   1. Current location / starting point (`origin`) -> sent directly in `origin`
 *   2. Destination / intended area (`destinationArea`) -> reflected in the UI and
 *      synthesized deterministically into the natural-language `request` so
 *      `DeterministicUnderstandingEngine._extract_location()` applies the
 *      exact geographic constraint without altering existing API contracts.
 */

export interface DestinationAreaPreset {
  id: string;
  label: string;
  /**
   * Canonical token recognized by backend `NAMED_AREAS` or `NEIGHBORHOODS`
   * in `DeterministicUnderstandingEngine._extract_location`.
   */
  engineToken: string;
  regionHint: string;
  /**
   * Whether the backend's deterministic `resolve_area_scope` has an explicit
   * polygon/suburb scope for this area (`scoped`) vs broad city-wide search (`city_wide`).
   */
  engineSupport: 'scoped' | 'city_wide';
}

export const DESTINATION_AREA_PRESETS: DestinationAreaPreset[] = [
  {
    id: 'anywhere',
    label: 'Anywhere in Cape Town',
    engineToken: '',
    regionHint: 'City-wide · Best match across neighbourhoods',
    engineSupport: 'city_wide',
  },
  {
    id: 'gardens',
    label: 'Gardens & Kloof Street',
    engineToken: 'Gardens',
    regionHint: 'City Bowl · Cafés, courtyards & galleries',
    engineSupport: 'scoped',
  },
  {
    id: 'city-bowl',
    label: 'City Bowl & Bree Street',
    engineToken: 'City Bowl',
    regionHint: 'Central · Roasteries, bookshops & dining',
    engineSupport: 'scoped',
  },
  {
    id: 'waterfront',
    label: 'V&A Waterfront',
    engineToken: 'Waterfront',
    regionHint: 'Harbour · Zeitz MOCAA, markets & oceanfront',
    engineSupport: 'scoped',
  },
  {
    id: 'bo-kaap',
    label: 'Bo-Kaap',
    engineToken: 'Bo-Kaap',
    regionHint: 'Signal Hill slopes · Heritage & Cape Malay spice',
    engineSupport: 'scoped',
  },
  {
    id: 'sea-point',
    label: 'Sea Point & Green Point',
    engineToken: 'Sea Point',
    regionHint: 'Atlantic Seaboard · Promenade, parks & tidal pools',
    engineSupport: 'scoped',
  },
  {
    id: 'camps-bay',
    label: 'Camps Bay & Clifton',
    engineToken: 'Camps Bay',
    regionHint: 'Atlantic Coast · White-sand coves & sunset terraces',
    engineSupport: 'scoped',
  },
  {
    id: 'woodstock',
    label: 'Woodstock',
    engineToken: 'Woodstock',
    regionHint: 'Creative District · Galleries, markets & roasteries',
    engineSupport: 'scoped',
  },
  {
    id: 'observatory',
    label: 'Observatory',
    engineToken: 'Observatory',
    regionHint: 'Bohemian · Indie bookshops, cafés & live arts',
    engineSupport: 'scoped',
  },
  {
    id: 'southern-suburbs',
    label: 'Southern Suburbs & Newlands',
    engineToken: 'Southern Suburbs',
    regionHint: 'Leafy foothills · Kirstenbosch, forests & gardens',
    engineSupport: 'scoped',
  },
  {
    id: 'constantia',
    label: 'Constantia',
    engineToken: 'Constantia',
    regionHint: 'Constantia Valley · Vineyards, greenbelts & fine dining',
    engineSupport: 'scoped',
  },
  {
    id: 'kalk-bay',
    label: 'Kalk Bay & Muizenberg',
    engineToken: 'Kalk Bay',
    regionHint: 'False Bay · Working harbour, galleries, surf & tidal pools',
    engineSupport: 'scoped',
  },
  {
    id: 'simons-town',
    label: "Simon's Town & Boulders",
    engineToken: "Simon's Town",
    regionHint: 'False Bay · Historic naval village, penguin coves & calm bays',
    engineSupport: 'scoped',
  },
  {
    id: 'noordhoek',
    label: 'Noordhoek & Kommetjie',
    engineToken: 'Noordhoek',
    regionHint: 'South Peninsula · Farm villages, bakeries, surf & long beaches',
    engineSupport: 'scoped',
  },
  {
    id: 'scarborough',
    label: 'Scarborough & Cape Point',
    engineToken: 'Scarborough',
    regionHint: 'Deep South · Fynbos reserve coast, quiet cafés & ocean cliffs',
    engineSupport: 'scoped',
  },
  {
    id: 'hout-bay',
    label: 'Hout Bay & Llandudno',
    engineToken: 'Hout Bay',
    regionHint: 'Atlantic Valley · Harbour markets, Chapman’s Peak & granite coves',
    engineSupport: 'scoped',
  },
  {
    id: 'bloubergstrand',
    label: 'Bloubergstrand',
    engineToken: 'Bloubergstrand',
    regionHint: 'Table Bay · Classic Table Mountain postcard shoreline & kitesurfing',
    engineSupport: 'scoped',
  },
  {
    id: 'langa',
    label: 'Langa',
    engineToken: 'Langa',
    regionHint: 'Community arts, Guga S’Thebe, jazz heritage & Old Pass Office museum',
    engineSupport: 'scoped',
  },
  {
    id: 'gugulethu',
    label: 'Gugulethu',
    engineToken: 'Gugulethu',
    regionHint: 'Shisanyama, local cuisine, Steve Biko Drive & Gugulethu Seven Memorial',
    engineSupport: 'scoped',
  },
  {
    id: 'khayelitsha',
    label: 'Khayelitsha',
    engineToken: 'Khayelitsha',
    regionHint: 'Rands Cape Town, Isivivana Centre, independent cafés & Lookout Hill',
    engineSupport: 'scoped',
  },
  {
    id: 'athlone',
    label: 'Athlone & Gatesville',
    engineToken: 'Athlone',
    regionHint: 'Joseph Stone Theatre, Cape Malay eateries, roadhouses & spice markets',
    engineSupport: 'scoped',
  },
  {
    id: 'mitchells-plain',
    label: 'Mitchells Plain',
    engineToken: 'Mitchells Plain',
    regionHint: 'False Bay coastline, Westridge Gardens, local food & community hubs',
    engineSupport: 'scoped',
  },
  {
    id: 'philippi',
    label: 'Philippi',
    engineToken: 'Philippi',
    regionHint: 'Philippi Village, community gardens, sports & creative enterprises',
    engineSupport: 'scoped',
  },
  {
    id: 'nyanga',
    label: 'Nyanga',
    engineToken: 'Nyanga',
    regionHint: 'Local food spots, urban gardens & community gathering centres',
    engineSupport: 'scoped',
  },
  {
    id: 'delft',
    label: 'Delft',
    engineToken: 'Delft',
    regionHint: 'Community halls, public libraries, local businesses & neighbourhood parks',
    engineSupport: 'scoped',
  },
  {
    id: 'bellville',
    label: 'Bellville & Northern Suburbs',
    engineToken: 'Bellville',
    regionHint: 'Tygerberg cafés, diverse eateries, music venues & civic precincts',
    engineSupport: 'scoped',
  },
];

export const STARTING_POINT_PRESETS: string[] = [
  'Cape Town CBD',
  'Khayelitsha',
  'Langa',
  'Gugulethu',
  'Athlone',
  'Mitchells Plain',
  'Observatory',
  'Gardens',
  'Sea Point',
  'Newlands',
  'Bellville',
  'Kalk Bay',
];

const KNOWN_ENGINE_AREAS: Array<{ pattern: RegExp; canonical: string }> = [
  { pattern: /\bsouthern suburbs\b/i, canonical: 'Southern Suburbs' },
  { pattern: /\batlantic seaboard\b/i, canonical: 'Atlantic Seaboard' },
  { pattern: /\bfalse bay\b/i, canonical: 'False Bay' },
  { pattern: /\bsouth peninsula\b/i, canonical: 'South Peninsula' },
  { pattern: /\bcity bowl\b/i, canonical: 'City Bowl' },
  { pattern: /\bkirstenbosch\b/i, canonical: 'Kirstenbosch' },
  { pattern: /\bsea point\b/i, canonical: 'Sea Point' },
  { pattern: /\bcamps bay\b/i, canonical: 'Camps Bay' },
  { pattern: /\bclifton\b/i, canonical: 'Clifton' },
  { pattern: /\bbantry bay\b/i, canonical: 'Bantry Bay' },
  { pattern: /\bmouille point\b/i, canonical: 'Mouille Point' },
  { pattern: /\bllandudno\b/i, canonical: 'Llandudno' },
  { pattern: /\bhout bay\b/i, canonical: 'Hout Bay' },
  { pattern: /\b(?:v&a\s+waterfront|waterfront)\b/i, canonical: 'Waterfront' },
  { pattern: /\bbo-kaap\b|\bbo kaap\b/i, canonical: 'Bo-Kaap' },
  { pattern: /\bde waterkant\b/i, canonical: 'De Waterkant' },
  { pattern: /\bgardens\b/i, canonical: 'Gardens' },
  { pattern: /\boranjezicht\b/i, canonical: 'Oranjezicht' },
  { pattern: /\btamboerskloof\b/i, canonical: 'Tamboerskloof' },
  { pattern: /\bvredehoek\b/i, canonical: 'Vredehoek' },
  { pattern: /\bkloof street\b/i, canonical: 'Kloof Street' },
  { pattern: /\bbree street\b/i, canonical: 'Bree Street' },
  { pattern: /\blong street\b/i, canonical: 'Long Street' },
  { pattern: /\bconstantia\b/i, canonical: 'Constantia' },
  { pattern: /\bgreen point\b/i, canonical: 'Green Point' },
  { pattern: /\bnewlands\b/i, canonical: 'Newlands' },
  { pattern: /\bwoodstock\b/i, canonical: 'Woodstock' },
  { pattern: /\bkalk bay\b/i, canonical: 'Kalk Bay' },
  { pattern: /\bst james\b/i, canonical: 'St James' },
  { pattern: /\bfish hoek\b/i, canonical: 'Fish Hoek' },
  { pattern: /\bglencairn\b/i, canonical: 'Glencairn' },
  { pattern: /\bsimon'?s town\b/i, canonical: "Simon's Town" },
  { pattern: /\bboulders(?:\s+beach)?\b/i, canonical: 'Boulders' },
  { pattern: /\bnoordhoek\b/i, canonical: 'Noordhoek' },
  { pattern: /\bkommetjie\b/i, canonical: 'Kommetjie' },
  { pattern: /\bscarborough\b/i, canonical: 'Scarborough' },
  { pattern: /\bcape point\b/i, canonical: 'Cape Point' },
  { pattern: /\bobservatory\b/i, canonical: 'Observatory' },
  { pattern: /\bclaremont\b/i, canonical: 'Claremont' },
  { pattern: /\bkenilworth\b/i, canonical: 'Kenilworth' },
  { pattern: /\bwynberg\b/i, canonical: 'Wynberg' },
  { pattern: /\btokai\b/i, canonical: 'Tokai' },
  { pattern: /\bsteenberg\b/i, canonical: 'Steenberg' },
  { pattern: /\brondebosch\b/i, canonical: 'Rondebosch' },
  { pattern: /\bmuizenberg\b/i, canonical: 'Muizenberg' },
  { pattern: /\bsalt river\b/i, canonical: 'Salt River' },
  { pattern: /\bblouberg(?:strand)?\b/i, canonical: 'Bloubergstrand' },
  { pattern: /\btable view\b/i, canonical: 'Table View' },
  { pattern: /\blanga\b/i, canonical: 'Langa' },
  { pattern: /\bgugulethu\b/i, canonical: 'Gugulethu' },
  { pattern: /\bkhayelitsha\b/i, canonical: 'Khayelitsha' },
  { pattern: /\bilitha park\b/i, canonical: 'Ilitha Park' },
  { pattern: /\bharare\b/i, canonical: 'Harare' },
  { pattern: /\bmakhaza\b/i, canonical: 'Makhaza' },
  { pattern: /\bnyanga\b/i, canonical: 'Nyanga' },
  { pattern: /\bcrossroads\b/i, canonical: 'Crossroads' },
  { pattern: /\bmitchells plain\b/i, canonical: 'Mitchells Plain' },
  { pattern: /\bwestridge\b/i, canonical: 'Westridge' },
  { pattern: /\bstrandfontein\b/i, canonical: 'Strandfontein' },
  { pattern: /\bathlone\b/i, canonical: 'Athlone' },
  { pattern: /\bgatesville\b/i, canonical: 'Gatesville' },
  { pattern: /\brylands\b/i, canonical: 'Rylands' },
  { pattern: /\bcrawford\b/i, canonical: 'Crawford' },
  { pattern: /\bphilippi(?:\s+east|\s+village)?\b/i, canonical: 'Philippi' },
  { pattern: /\bdelft(?:\s+south)?\b/i, canonical: 'Delft' },
  { pattern: /\bbonteheuwel\b/i, canonical: 'Bonteheuwel' },
  { pattern: /\bmanenberg\b/i, canonical: 'Manenberg' },
  { pattern: /\bhanover park\b/i, canonical: 'Hanover Park' },
  { pattern: /\bheideveld\b/i, canonical: 'Heideveld' },
  { pattern: /\belsies\s*river\b/i, canonical: 'Elsies River' },
  { pattern: /\bbelhar\b/i, canonical: 'Belhar' },
  { pattern: /\bbellville\b/i, canonical: 'Bellville' },
  { pattern: /\bparow\b/i, canonical: 'Parow' },
  { pattern: /\bgoodwood\b/i, canonical: 'Goodwood' },
  { pattern: /\bpinelands\b/i, canonical: 'Pinelands' },
  { pattern: /\bgrassy park\b/i, canonical: 'Grassy Park' },
  { pattern: /\bretreat\b/i, canonical: 'Retreat' },
  { pattern: /\bkuils river\b/i, canonical: 'Kuils River' },
  { pattern: /\bmfuleni\b/i, canonical: 'Mfuleni' },
  { pattern: /\bcape flats\b/i, canonical: 'Cape Flats' },
  { pattern: /\bstellenbosch\b/i, canonical: 'Stellenbosch' },
  { pattern: /\bfranschhoek\b/i, canonical: 'Franschhoek' },
];

const ORIGIN_CLAUSE_PATTERNS: RegExp[] = [
  /\b(?:starting|start|starts|leaving|leave|setting off|setting out|based)\s+(?:from|in|at|out\s+of)\s+[^.,;!?]+/gi,
  /\bi(?:'m|\s+am)\s+(?:currently\s+)?(?:in|at|based in)\s+[^.,;!?]+/gi,
  /\bi\s+live\s+in\s+[^.,;!?]+/gi,
];

function stripOriginClauses(text: string): string {
  let cleaned = text;
  for (const rx of ORIGIN_CLAUSE_PATTERNS) {
    cleaned = cleaned.replace(rx, ' ');
  }
  return cleaned;
}

/**
 * Detects if the natural-language intention already names a Cape Town
 * destination area (ignoring origin clauses and venue proper names).
 */
export function detectDestinationFromIntent(intent: string): string {
  if (!intent || !intent.trim()) return '';
  const withoutOrigin = stripOriginClauses(intent).replace(
    /\bkloof\s+street\s+house\b|\b(?:the\s+)?bungalow\s+camps\s+bay\b/gi,
    ' '
  );

  for (const entry of KNOWN_ENGINE_AREAS) {
    if (entry.pattern.test(withoutOrigin)) {
      return entry.canonical;
    }
  }
  return '';
}

/**
 * Normalizes a user-typed or preset destination into a clean area label,
 * or empty string when city-wide / unspecified.
 */
export function normalizeDestinationInput(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^(?:anywhere|anywhere in cape town|cape town|all areas|flexible)$/i.test(trimmed)) {
    return '';
  }
  const preset = DESTINATION_AREA_PRESETS.find(
    (p) =>
      p.label.toLowerCase() === trimmed.toLowerCase() ||
      (p.engineToken && p.engineToken.toLowerCase() === trimmed.toLowerCase())
  );
  if (preset) {
    return preset.engineToken;
  }
  return trimmed;
}

/**
 * Synthesizes the request string sent to `POST /api/v1/planning/requests` so
 * the user's chosen Destination / Intended Area is unambiguously parsed by
 * `DeterministicUnderstandingEngine._extract_location`, even if the prompt
 * originally mentioned a different example suburb.
 */
export function composeRequestWithDestination(
  rawIntent: string,
  destinationInput: string
): {
  synthesizedRequest: string;
  effectiveDestination: string | null;
  isEngineScopedArea: boolean;
} {
  const base = rawIntent.trim();
  const normalizedDest = normalizeDestinationInput(destinationInput);

  if (!normalizedDest) {
    const detected = detectDestinationFromIntent(base);
    return {
      synthesizedRequest: base,
      effectiveDestination: detected || null,
      isEngineScopedArea: Boolean(detected),
    };
  }

  const isKnownScoped = KNOWN_ENGINE_AREAS.some(
    (a) => a.canonical.toLowerCase() === normalizedDest.toLowerCase()
  );

  // If the user explicitly selected a destination area that differs from an
  // earlier area in a template prompt (e.g. changing "Gardens" to "Woodstock"),
  // replace the earlier area phrase cleanly so the backend's dictionary-order
  // scan cannot pick the old suburb over the newly selected destination.
  let updated = base;
  const existingArea = detectDestinationFromIntent(base);

  if (existingArea && existingArea.toLowerCase() !== normalizedDest.toLowerCase()) {
    const replaceWithPrep = new RegExp(
      `\\b(in|near|around)\\s+(?:the\\s+)?${existingArea.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\s+or\\s+[A-Za-z\\s]+)?\\b`,
      'i'
    );
    if (replaceWithPrep.test(updated)) {
      updated = updated.replace(replaceWithPrep, `$1 ${normalizedDest}`);
    } else {
      const bareArea = new RegExp(
        `\\b${existingArea.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`,
        'i'
      );
      updated = updated.replace(bareArea, normalizedDest);
    }
  } else if (!existingArea) {
    // Strip trailing punctuation before appending " in <Destination>"
    const stripped = updated.replace(/[.!?]+$/, '').trim();
    const hasCapeTownPhrase = /\b(?:in|near|around)\s+cape\s+town\b/i.test(stripped);
    if (hasCapeTownPhrase) {
      updated = stripped.replace(/\b(in|near|around)\s+cape\s+town\b/i, `$1 ${normalizedDest}`);
    } else {
      updated = `${stripped} in ${normalizedDest}`;
    }
  }

  return {
    synthesizedRequest: updated,
    effectiveDestination: normalizedDest,
    isEngineScopedArea: isKnownScoped,
  };
}

export interface TwoLocationValidation {
  isSameArea: boolean;
  isUnscopedCustomDestination: boolean;
  helperNote: string | null;
}

export function evaluateTwoLocationInputs(
  originInput: string,
  destinationInput: string
): TwoLocationValidation {
  const originClean = (originInput || '').trim();
  const destNorm = normalizeDestinationInput(destinationInput);

  if (!originClean && !destNorm) {
    return {
      isSameArea: false,
      isUnscopedCustomDestination: false,
      helperNote: null,
    };
  }

  const isSameArea =
    Boolean(originClean && destNorm) &&
    (originClean.toLowerCase() === destNorm.toLowerCase() ||
      originClean.toLowerCase().includes(destNorm.toLowerCase()) ||
      destNorm.toLowerCase().includes(originClean.toLowerCase()));

  const isUnscopedCustomDestination =
    Boolean(destNorm) &&
    !KNOWN_ENGINE_AREAS.some((a) => a.canonical.toLowerCase() === destNorm.toLowerCase());

  if (isSameArea) {
    return {
      isSameArea: true,
      isUnscopedCustomDestination,
      helperNote: `Starting and exploring within ${destNorm} — Dayform will keep stops local and prioritise short walking legs.`,
    };
  }

  if (isUnscopedCustomDestination) {
    return {
      isSameArea: false,
      isUnscopedCustomDestination: true,
      helperNote: `Dayform will resolve “${destNorm}” dynamically via live Cape Town map data and keep stops anchored to that locality where available.`,
    };
  }

  return {
    isSameArea: false,
    isUnscopedCustomDestination: false,
    helperNote: null,
  };
}
