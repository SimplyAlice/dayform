import type { CapeTownDestination } from './catalogueTypes.ts';

export interface MatchableStopInput {
  optionId?: string | null;
  name: string;
  location?: string | null;
  address?: string | null;
  category?: string | null;
}

export interface DestinationMatchResult {
  destination: CapeTownDestination;
  matchConfidence: 'exact_option_id' | 'verified_canonical_name';
}

export interface ItineraryDayChapter {
  key: 'morning' | 'afternoon' | 'evening';
  eyebrow: string;
  title: string;
  atmosphereNote: string;
}

const DISTINCT_SUBURB_TOKENS = [
  'camps bay',
  'clifton',
  'sea point',
  'green point',
  'mouille point',
  'waterfront',
  'bo-kaap',
  'gardens',
  'oranjezicht',
  'tamboerskloof',
  'woodstock',
  'salt river',
  'observatory',
  'rondebosch',
  'newlands',
  'claremont',
  'kenilworth',
  'wynberg',
  'constantia',
  'hout bay',
  'llandudno',
  'noordhoek',
  'muizenberg',
  'st james',
  'kalk bay',
  'fish hoek',
  'simon\'s town',
  'simons town',
  'boulders',
  'cape point',
  'bloubergstrand',
  'blouberg',
  'langa',
  'stellenbosch',
  'jonkershoek',
];

/**
 * Normalizes a place or activity title for deterministic canonical comparison
 * without loose substring guessing.
 */
export function normalizePlaceIdentity(raw: string): string {
  return (raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/&/g, ' and ')
    .replace(/,\s*cape town$/i, '')
    .replace(/[^a-z0-9'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractExplicitSuburbs(text?: string | null): string[] {
  if (!text) return [];
  const norm = text
    .toLowerCase()
    .replace(/[’‘`]/g, "'");
  return DISTINCT_SUBURB_TOKENS.filter((suburb) => norm.includes(suburb));
}

function isLocationCompatible(
  stop: MatchableStopInput,
  destination: CapeTownDestination
): boolean {
  const stopSuburbs = [
    ...extractExplicitSuburbs(stop.location),
    ...extractExplicitSuburbs(stop.address),
    ...extractExplicitSuburbs(stop.name),
  ];
  if (stopSuburbs.length === 0) {
    return true;
  }

  const destReference = [
    destination.neighbourhood,
    destination.region,
    destination.facts.address || '',
    destination.plannerAreaToken,
    destination.name,
    ...(destination.aliases || []),
  ]
    .join(' ')
    .toLowerCase()
    .replace(/[’‘`]/g, "'");

  // Every explicit suburb stated on a multi-branch venue must align with the
  // catalogue entry's neighbourhood/region context, preventing a branch in one
  // suburb from inheriting another suburb's photography or editorial guide.
  return stopSuburbs.some((sub) => destReference.includes(sub));
}

/**
 * Deterministically matches an itinerary stop or recommendation candidate
 * against the curated Cape Town catalogue.
 *
 * Never performs fuzzy/partial guessing and never replaces the planner's venue:
 * if a stop is an unmatched live OpenStreetMap venue, returns `null` so the UI
 * renders an honest, clean fallback using only the planner's verified fields.
 */
export function matchStopToDestination(
  stop: MatchableStopInput,
  catalogue: readonly CapeTownDestination[]
): DestinationMatchResult | null {
  if (!stop || !stop.name || !stop.name.trim()) {
    return null;
  }

  // 1. Exact backend UUID match (PLACES_CATALOG / ACTIVITIES_CATALOG)
  const cleanId = (stop.optionId || '').trim().toLowerCase();
  if (cleanId) {
    const byId = catalogue.find((dest) =>
      dest.backendOptionIds?.some((id) => id.toLowerCase() === cleanId)
    );
    if (byId) {
      return {
        destination: byId,
        matchConfidence: 'exact_option_id',
      };
    }
  }

  // 2. Exact normalized canonical name or verified alias + suburb compatibility
  const stopNorm = normalizePlaceIdentity(stop.name);
  if (!stopNorm) return null;

  for (const dest of catalogue) {
    const candidateNames = [dest.name, ...(dest.aliases || [])].map(normalizePlaceIdentity);
    if (candidateNames.includes(stopNorm) && isLocationCompatible(stop, dest)) {
      return {
        destination: dest,
        matchConfidence: 'verified_canonical_name',
      };
    }
  }

  return null;
}

/**
 * Derives an editorial time-of-day chapter from a stop's HH:MM clock string
 * so multi-stop itineraries transition naturally from morning light to evening.
 */
export function getTimeOfDayChapter(clockLabel?: string | null): ItineraryDayChapter {
  const match = /^(\d{1,2}):(\d{2})/.exec((clockLabel || '').trim());
  const hour = match ? Number(match[1]) : 12;

  if (hour < 12) {
    return {
      key: 'morning',
      eyebrow: 'Chapter I · Morning Light',
      title: 'Early hours & clear mountain air',
      atmosphereNote: 'Before the midday heat or afternoon wind picks up.',
    };
  }

  if (hour < 17) {
    return {
      key: 'afternoon',
      eyebrow: 'Chapter II · Sunlit Hours',
      title: 'Midday rhythm & unhurried wandering',
      atmosphereNote: 'Long tables, gallery shade, and walkable neighbourhood blocks.',
    };
  }

  return {
    key: 'evening',
    eyebrow: 'Chapter III · Golden Hour & After Dark',
    title: 'Atlantic dusk & warm courtyard light',
    atmosphereNote: 'As the mountain shadow stretches and evening service begins.',
  };
}
