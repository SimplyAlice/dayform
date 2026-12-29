import type {
  CapeTownDestination,
  DestinationEntityKind,
  DiscoveryCategoryMeta,
  DiscoveryCategorySlug,
  DiscoveryCollection,
  DiscoveryCostTier,
  DiscoveryMood,
  DiscoveryRegion,
  DiscoverySetting,
} from './catalogueTypes.ts';
import { moodPhoto, placePhoto } from './capeTownMediaRegistry.ts';
import { DESTINATIONS_PART_A } from './destinationsPartA.ts';
import { DESTINATIONS_PART_B } from './destinationsPartB.ts';

export const CAPE_TOWN_DESTINATIONS: readonly CapeTownDestination[] = [
  ...DESTINATIONS_PART_A,
  ...DESTINATIONS_PART_B,
];

const DESTINATION_BY_ID: ReadonlyMap<string, CapeTownDestination> = new Map(
  CAPE_TOWN_DESTINATIONS.map((d) => [d.id, d])
);

export const DISCOVERY_CATEGORIES: readonly DiscoveryCategoryMeta[] = [
  {
    slug: 'landmarks',
    label: 'Landmarks & Iconic Experiences',
    shortLabel: 'Landmarks',
    eyebrow: '01 · Peninsula Icons',
    description: 'Table Mountain summits, historic gardens, cliff-carved passes, and working harbours.',
  },
  {
    slug: 'beaches_coastal',
    label: 'Beaches & Coastal Experiences',
    shortLabel: 'Beaches & Coast',
    eyebrow: '02 · Two Oceans',
    description: 'Wind-sheltered Clifton granite coves, stone tidal pools, penguin sanctuaries, and surf beaches.',
  },
  {
    slug: 'nature_outdoors',
    label: 'Nature & Outdoor Experiences',
    shortLabel: 'Nature & Trails',
    eyebrow: '03 · Fynbos & Forest',
    description: 'Botanical slopes, treetop canopy walkways, shaded afrotemperate forests, and mountain dams.',
  },
  {
    slug: 'markets_food',
    label: 'Markets & Food Experiences',
    shortLabel: 'Markets',
    eyebrow: '04 · Growers & Makers',
    description: 'Oceanfront Saturday farm stalls, industrial biscuit-mill kitchens, and harbour food halls.',
  },
  {
    slug: 'neighbourhoods_culture',
    label: 'Neighbourhoods & Culture',
    shortLabel: 'Neighbourhoods',
    eyebrow: '05 · Living Streets',
    description: 'Cobbled spice quarters, bohemian Main Roads, fishing villages, and community arts precincts.',
  },
  {
    slug: 'museums_galleries',
    label: 'Museums, Galleries & Creative Spaces',
    shortLabel: 'Museums & Art',
    eyebrow: '06 · Art & Memory',
    description: 'Carved concrete grain-silo museums, oral-history archives, sculpture wetlands, and free galleries.',
  },
  {
    slug: 'food_coffee_lifestyle',
    label: 'Food, Coffee & Lifestyle',
    shortLabel: 'Food, Coffee & Wine',
    eyebrow: '07 · Tables & Cellars',
    description: 'Single-origin roasteries, fairy-lit courtyards, sourdough counters, and Constantia wine estates.',
  },
  {
    slug: 'adventure_activities',
    label: 'Adventure & Activities',
    shortLabel: 'Adventure',
    eyebrow: '08 · Salt & Stone',
    description: 'Morning sea kayaking, gentle False Bay surf, mountain contour traverses, and kelp-forest life.',
  },
  {
    slug: 'hidden_gems',
    label: 'Hidden Gems & Lesser-Known Experiences',
    shortLabel: 'Hidden Gems',
    eyebrow: '09 · Off the Checklist',
    description: '1949 indie cinema velvet, champion-tree arboretums, windless rock pools, and indie bookshops.',
  },
];

export const DISCOVERY_REGIONS: readonly DiscoveryRegion[] = [
  'City Bowl & Gardens',
  'Atlantic Seaboard',
  'V&A Waterfront & Foreshore',
  'Woodstock & Observatory',
  'Southern Suburbs & Constantia',
  'False Bay & Kalk Bay',
  'South Peninsula & Cape Point',
  'West Coast & Blouberg',
  'Cultural Precincts & Cape Flats',
  'Winelands & Day Trips',
];

export const DISCOVERY_MOOD_LABELS: Record<DiscoveryMood, string> = {
  slow_morning: 'Slow mornings & coffee',
  saturday: 'Perfect Saturday',
  coastal: 'Ocean-side escapes',
  free_friendly: 'Free & gentle spend',
  romantic: 'Romantic Cape Town',
  girls_day: "Girls' day out",
  solo: 'Solo adventures',
  city_nature: 'Nature in the city',
  sunset: 'Best sunsets',
  rainy_day: 'Rainy-day discoveries',
  under_radar: 'Under-the-radar',
  foodie: 'Food worth travelling for',
  after_dark: 'Cape Town after dark',
  scenic_drive: 'Coastal & peninsula drives',
};

/**
 * 14 Curated Editorial Collections required by Phase 3B, each linking real
 * destinations and providing a direct jump into the two-location planner.
 */
export const CURATED_COLLECTIONS: readonly DiscoveryCollection[] = [
  {
    id: 'slow-mornings-coffee',
    folio: 'Collection 01',
    title: 'Slow mornings and good coffee',
    subtitle: 'Single-origin pour-overs, warm laminated pastry, and sunlit leaves before 10:30.',
    description:
      'Start while the mountain shadow is still long: dialled-in roasteries, secret suburban garden courtyards, and coastal bakeries followed by an unhurried walk.',
    moodTag: 'slow_morning',
    accentTone: 'sage',
    coverImage: moodPhoto(
      'slowCoffee',
      'Editorial plate · Morning coffee in a sunlit Cape courtyard',
      'Stoneware flat whites and pastry on a wooden table under dappled olive shade'
    ),
    destinationIds: [
      'rosetta-roastery-woodstock',
      'truth-coffee-roasting',
      'jason-bakery-green-point',
      'olympia-cafe-kalk-bay',
      'starlings-cafe',
      'montebello-design-centre',
      'companys-garden',
    ],
    suggestedDestinationArea: 'Gardens',
    suggestedPlanPrompt:
      'A slow morning over specialty coffee and warm pastries followed by a gentle garden or bookshop walk under R250',
  },
  {
    id: 'the-perfect-saturday',
    folio: 'Collection 02',
    title: 'The perfect Saturday',
    subtitle: 'Oceanfront farmers’ stalls, gallery hopping, and long afternoon tables.',
    description:
      'Built around Saturday-only rhythms — armfuls of proteas and sourdough at Granger Bay or Woodstock, contemporary art rooms, and nowhere urgent to be by three.',
    moodTag: 'saturday',
    accentTone: 'sage',
    coverImage: moodPhoto(
      'weekendMarket',
      'Editorial plate · Saturday farmers market produce and King Proteas',
      'Outdoor weekend farmers market tables with sourdough loaves, figs, tomatoes, and protea bouquets'
    ),
    destinationIds: [
      'oranjezicht-city-farm-market',
      'neighbourgoods-market',
      'kalk-bay-village',
      'kirstenbosch-botanical-garden',
      'zeitz-mocaa',
      'groot-constantia-estate',
    ],
    suggestedDestinationArea: 'Waterfront',
    suggestedPlanPrompt:
      'A vibrant Saturday morning at a farmers or food market followed by an afternoon gallery or coastal walk under R500',
  },
  {
    id: 'ocean-side-escapes',
    folio: 'Collection 03',
    title: 'Ocean-side escapes',
    subtitle: 'Granite coves, stone-walled tidal pools, and cold turquoise plunges.',
    description:
      'Whether the southeaster calls for Clifton’s sheltered coves or False Bay’s warmer morning surf, these stops put salt water at the centre of the day.',
    moodTag: 'coastal',
    accentTone: 'powder',
    coverImage: placePhoto(
      'clifton-beaches',
      'Clifton’s four wind-sheltered granite coves',
      'Turquoise water and white-sand coves separated by granite boulders at Clifton, Cape Town'
    ),
    destinationIds: [
      'clifton-beaches',
      'camps-bay-beach-tidal-pool',
      'kalk-bay-coastline',
      'boulders-beach',
      'llandudno-beach',
      'saunders-rocks-tidal-pool',
      'atlantic-sea-kayaking',
    ],
    suggestedDestinationArea: 'Camps Bay',
    suggestedPlanPrompt:
      'A relaxed ocean-side afternoon with a tidal pool or beach stop and lunch near the water under R500',
  },
  {
    id: 'free-things-to-do',
    folio: 'Collection 04',
    title: 'Free things to do',
    subtitle: 'Zero-ticket trails, champion-tree arboretums, galleries, and tidal pools.',
    description:
      'Cape Town’s richest experiences rarely sit behind velvet ropes. Every place in this collection carries free entry so your Rand budget goes strictly to coffee or transport.',
    moodTag: 'free_friendly',
    accentTone: 'sage',
    coverImage: placePhoto(
      'arderne-gardens',
      'Champion Norfolk Pine inside free-entry Arderne Gardens',
      'Towering Norfolk Pine and green arboretum lawns at Arderne Gardens, Claremont'
    ),
    destinationIds: [
      'sea-point-promenade',
      'lions-head',
      'companys-garden',
      'green-point-urban-park',
      'arderne-gardens',
      'goodman-gallery',
      'stevenson-gallery',
      'kalk-bay-coastline',
      'newlands-forest',
    ],
    suggestedDestinationArea: 'Sea Point',
    suggestedPlanPrompt:
      'A budget-friendly day out built around free parks, coastal walks, or galleries with just a small coffee stop under R150',
  },
  {
    id: 'cape-town-after-dark',
    folio: 'Collection 05',
    title: 'Cape Town after dark',
    subtitle: '1949 velvet cinema seats, hidden fynbos-gin courtyards, and chalkboard bistros.',
    description:
      'Evenings focused on warm neighbourhood blocks — Orange Street art-house screenings, candlelit Victorian palms on Kloof Street, and unmarked Wale Street doors.',
    moodTag: 'after_dark',
    accentTone: 'blush',
    coverImage: moodPhoto(
      'eveningCourtyard',
      'Editorial plate · Candlelit Gardens courtyard after dark',
      'Warm evening light in a heritage Cape Town courtyard with shutters and greenery'
    ),
    destinationIds: [
      'kloof-street-house',
      'the-gin-bar',
      'the-labia-theatre',
      'black-sheep-restaurant',
      'marias-greek-cafe',
      'clarkes-bar-dining-room',
      'the-pot-luck-club',
      'mojo-market',
    ],
    suggestedDestinationArea: 'Gardens',
    suggestedPlanPrompt:
      'An atmospheric evening out with indie cinema or pre-dinner drinks followed by courtyard dining in Gardens under R750',
  },
  {
    id: 'romantic-cape-town',
    folio: 'Collection 06',
    title: 'Romantic Cape Town',
    subtitle: 'Intimate squares, sunset granite ledges, and unhurried vineyard afternoons.',
    description:
      'Outings paced for conversation rather than checklists — wetland sculpture walks, rose-lined valleys, Dunkley Square carafes, and golden dusk over Bantry Bay.',
    moodTag: 'romantic',
    accentTone: 'blush',
    coverImage: moodPhoto(
      'intimateDate',
      'Editorial plate · Intimate arched courtyard table for two',
      'Arched limewash courtyard with King Protea and two glasses of chilled white wine'
    ),
    destinationIds: [
      'kloof-street-house',
      'norval-foundation',
      'beau-constantia',
      'saunders-rocks-tidal-pool',
      'marias-greek-cafe',
      'the-labia-theatre',
      'kirstenbosch-boomslang-walkway',
      'chapmans-peak-drive',
    ],
    suggestedDestinationArea: 'Gardens',
    suggestedPlanPrompt:
      'A thoughtful date for two combining an afternoon gallery or garden walk with an intimate dinner under R850',
  },
  {
    id: 'girls-day-out',
    folio: 'Collection 07',
    title: "Girls' day out",
    subtitle: 'Pick-your-own roses, Constantia tasting decks, Saturday markets, and Clifton sun.',
    description:
      'Designed for catching up properly over three stops — morning market flowers, boutique wine terraces, ceramic studios, or ocean-edge seafood.',
    moodTag: 'girls_day',
    accentTone: 'blush',
    coverImage: moodPhoto(
      'constantiaWine',
      'Editorial plate · Constantia Valley vineyard terrace afternoon',
      'Chilled white wine glasses and olives on an oak terrace overlooking green Constantia vines'
    ),
    destinationIds: [
      'oranjezicht-city-farm-market',
      'beau-constantia',
      'groot-constantia-estate',
      'chart-farm-wynberg',
      'clifton-beaches',
      'the-bungalow-clifton',
      'honest-chocolate-cafe',
      'montebello-design-centre',
    ],
    suggestedDestinationArea: 'Constantia',
    suggestedPlanPrompt:
      'A relaxed afternoon out with friends in Constantia or Gardens with wine or market treats and lunch under R750',
  },
  {
    id: 'solo-adventures',
    folio: 'Collection 08',
    title: 'Solo adventures',
    subtitle: 'Bookshop armchairs, museum architecture, and safe, sociable coastal paths.',
    description:
      'Places where going alone feels liberating rather than awkward — counter seats with single-origin V60s, deep art halls, and lively morning promenades.',
    moodTag: 'solo',
    accentTone: 'powder',
    coverImage: placePhoto(
      'zeitz-mocaa',
      'Sculptural Silo District facade of Zeitz MOCAA',
      'Geometric pillowed glass windows and concrete silo towers of Zeitz MOCAA'
    ),
    destinationIds: [
      'the-book-lounge',
      'zeitz-mocaa',
      'sea-point-promenade',
      'kalk-bay-books',
      'obz-books',
      'rosetta-roastery-woodstock',
      'district-six-museum',
      'pipe-track-mountain-hike',
    ],
    suggestedDestinationArea: 'City Bowl',
    suggestedPlanPrompt:
      'A restorative solo day with specialty coffee, an independent bookshop or museum, and a scenic walk under R300',
  },
  {
    id: 'nature-without-leaving-city',
    folio: 'Collection 09',
    title: 'Nature without leaving the city',
    subtitle: 'Canopy bridges, afrotemperate forest streams, and wetland parks fifteen minutes away.',
    description:
      'You never need a two-hour highway drive for real wildness here: Table Mountain’s forests, fynbos contours, and botanical slopes begin where the avenues end.',
    moodTag: 'city_nature',
    accentTone: 'sage',
    coverImage: placePhoto(
      'kirstenbosch-boomslang',
      'Boomslang Tree Canopy Walkway curving above Kirstenbosch',
      'Curving timber and steel canopy bridge floating above lush green forest crowns'
    ),
    destinationIds: [
      'kirstenbosch-botanical-garden',
      'kirstenbosch-boomslang-walkway',
      'newlands-forest',
      'green-point-urban-park',
      'pipe-track-mountain-hike',
      'constantia-greenbelt',
      'cecilia-forest',
      'arderne-gardens',
    ],
    suggestedDestinationArea: 'Southern Suburbs',
    suggestedPlanPrompt:
      'A leafy morning in Kirstenbosch or Newlands Forest followed by a relaxed garden lunch in the Southern Suburbs under R450',
  },
  {
    id: 'best-sunset-experiences',
    folio: 'Collection 10',
    title: 'The best sunset experiences',
    subtitle: 'West-facing sandstone ridges, windless granite boulders, and Table Bay skylines.',
    description:
      'Timed for the last ninety minutes of daylight when the Twelve Apostles turn copper and the South Atlantic swallows the sun.',
    moodTag: 'sunset',
    accentTone: 'powder',
    coverImage: placePhoto(
      'camps-bay',
      'Golden-hour surf and mountain amphitheatre at Camps Bay',
      'Camps Bay shoreline and Lion’s Head bathed in late-afternoon coastal light'
    ),
    destinationIds: [
      'signal-hill',
      'saunders-rocks-tidal-pool',
      'camps-bay-beach-tidal-pool',
      'chapmans-peak-drive',
      'llandudno-beach',
      'bloubergstrand',
      'sea-point-promenade',
      'grand-pavilion-camps-bay',
    ],
    suggestedDestinationArea: 'Camps Bay',
    suggestedPlanPrompt:
      'A golden-hour coastal walk and sunset dinner along Camps Bay or Sea Point under R650',
  },
  {
    id: 'rainy-day-discoveries',
    folio: 'Collection 11',
    title: 'Rainy-day discoveries',
    subtitle: 'Warm roasteries, kelp-forest tunnels, carved concrete museums, and indie film.',
    description:
      'When a cold front rolls off the Atlantic, swap exposed beaches for roaring coffee roasters, monumental art silos, bean-to-bar drinking chocolate, and afternoon matinees.',
    moodTag: 'rainy_day',
    accentTone: 'blush',
    coverImage: moodPhoto(
      'contemporaryGallery',
      'Editorial plate · Sheltered contemporary Cape gallery rooms',
      'Warm architectural gallery interior with whitewashed brick arches and natural stone sculptures'
    ),
    destinationIds: [
      'zeitz-mocaa',
      'two-oceans-aquarium',
      'truth-coffee-roasting',
      'the-labia-theatre',
      'the-book-lounge',
      'honest-chocolate-cafe',
      'district-six-museum',
      'iziko-sa-museum-planetarium',
      'bay-harbour-market',
    ],
    suggestedDestinationArea: 'City Bowl',
    suggestedPlanPrompt:
      'A cosy sheltered rainy-day itinerary with indoor museums or cinema, hot chocolate or coffee, and lunch under R500',
  },
  {
    id: 'under-the-radar-cape-town',
    folio: 'Collection 12',
    title: 'Under-the-radar Cape Town',
    subtitle: 'Secret suburban gardens, ceramic studios, secondhand stacks, and local tidal pools.',
    description:
      'Skip the tour-bus circuit entirely: community ceramic hubs, nineteenth-century champion trees hidden behind Main Road, and unmarked Victorian courtyards.',
    moodTag: 'under_radar',
    accentTone: 'sage',
    coverImage: placePhoto(
      'arderne-gardens',
      'Quiet pathways beneath Arderne Gardens’ historic trees',
      'Mature Norfolk Pine and shaded lawn paths at Arderne Gardens'
    ),
    destinationIds: [
      'montebello-design-centre',
      'arderne-gardens',
      'saunders-rocks-tidal-pool',
      'starlings-cafe',
      'langa-guga-sthebe',
      'obz-books',
      'kalk-bay-books',
      'cecilia-forest',
      'the-gin-bar',
    ],
    suggestedDestinationArea: 'Observatory',
    suggestedPlanPrompt:
      'An under-the-radar Cape Town afternoon discovering independent studios, bookshops, and hidden garden cafés under R350',
  },
  {
    id: 'food-worth-travelling-for',
    folio: 'Collection 13',
    title: 'Food worth travelling for',
    subtitle: 'From R45 flaky harbour croissants and Cape Malay spice to forest-canopy tasting menus.',
    description:
      'Places defined by real culinary conviction — daily-rewritten Kloof Street blackboards, Kalk Bay mussels across from the boats, and Constantia Nek gastronomy.',
    moodTag: 'foodie',
    accentTone: 'blush',
    coverImage: moodPhoto(
      'neighbourhoodTable',
      'Editorial plate · Seasonal Cape bistro table',
      'Sunlit bistro table set with crusty sourdough, olives, and seasonal small plates'
    ),
    destinationIds: [
      'olympia-cafe-kalk-bay',
      'black-sheep-restaurant',
      'oranjezicht-city-farm-market',
      'the-pot-luck-club',
      'la-colombe',
      'bo-kaap-quarter',
      'jason-bakery-green-point',
      'marias-greek-cafe',
    ],
    suggestedDestinationArea: 'Gardens',
    suggestedPlanPrompt:
      'A food-lover’s day in Gardens or Woodstock with specialty coffee, market bites, and a memorable dinner under R850',
  },
  {
    id: 'a-day-along-the-coast',
    folio: 'Collection 14',
    title: 'A day along the coast',
    subtitle: 'Stitching fishing harbours, cliff passes, penguin coves, and sea walls into one arc.',
    description:
      'Follow the shoreline south: morning Dalebrook plunges and Kalk Bay trawlers across to Boulders’ granite lagoons, Cape Point cliffs, and Chapman’s Peak.',
    moodTag: 'scenic_drive',
    accentTone: 'powder',
    coverImage: placePhoto(
      'chapmans-peak',
      "Chapman's Peak Drive suspended above the South Atlantic",
      "Cliffside coastal highway of Chapman's Peak Drive curving above deep blue ocean"
    ),
    destinationIds: [
      'kalk-bay-village',
      'muizenberg-surfers-corner',
      'boulders-beach',
      'simons-town-historic-mile',
      'cape-point',
      'cape-of-good-hope',
      'chapmans-peak-drive',
    ],
    suggestedDestinationArea: 'Kalk Bay',
    suggestedPlanPrompt:
      'A scenic coastal day out around Kalk Bay and False Bay with harbour walks, tidal pools, and seafood lunch under R600',
  },
];

export function getDestinationById(id: string): CapeTownDestination | undefined {
  return DESTINATION_BY_ID.get(id);
}

export function getNearbyDestinations(
  destination: CapeTownDestination,
  limit = 3
): CapeTownDestination[] {
  const results: CapeTownDestination[] = [];
  for (const id of destination.nearbyIds) {
    const found = DESTINATION_BY_ID.get(id);
    if (found && found.id !== destination.id) {
      results.push(found);
    }
    if (results.length >= limit) break;
  }
  return results;
}

export function getCategoryMeta(slug: DiscoveryCategorySlug): DiscoveryCategoryMeta {
  return (
    DISCOVERY_CATEGORIES.find((c) => c.slug === slug) ?? {
      slug,
      label: slug,
      shortLabel: slug,
      eyebrow: 'Cape Town',
      description: '',
    }
  );
}

export interface DiscoveryFilterState {
  query: string;
  category: DiscoveryCategorySlug | 'all';
  region: DiscoveryRegion | 'all';
  costTier: DiscoveryCostTier | 'all';
  mood: DiscoveryMood | 'all';
  setting: DiscoverySetting | 'all';
  freeOnly: 'all' | 'free' | 'paid';
  collectionId: string | null;
}

export const DEFAULT_DISCOVERY_FILTERS: DiscoveryFilterState = {
  query: '',
  category: 'all',
  region: 'all',
  costTier: 'all',
  mood: 'all',
  setting: 'all',
  freeOnly: 'all',
  collectionId: null,
};

export function filterDestinations(
  filters: DiscoveryFilterState,
  catalogue: readonly CapeTownDestination[] = CAPE_TOWN_DESTINATIONS
): CapeTownDestination[] {
  const activeCollection = filters.collectionId
    ? CURATED_COLLECTIONS.find((c) => c.id === filters.collectionId) ?? null
    : null;
  const collectionSet = activeCollection ? new Set(activeCollection.destinationIds) : null;
  const q = filters.query.trim().toLowerCase();

  return catalogue.filter((dest) => {
    if (collectionSet && !collectionSet.has(dest.id)) {
      return false;
    }
    if (filters.category !== 'all' && dest.category !== filters.category) {
      return false;
    }
    if (filters.region !== 'all' && dest.region !== filters.region) {
      return false;
    }
    if (filters.costTier !== 'all' && dest.facts.costClassification !== filters.costTier) {
      return false;
    }
    if (filters.mood !== 'all' && !dest.moods.includes(filters.mood)) {
      return false;
    }
    if (filters.setting !== 'all') {
      if (filters.setting === 'indoor' && dest.facts.setting === 'outdoor') return false;
      if (filters.setting === 'outdoor' && dest.facts.setting === 'indoor') return false;
      if (filters.setting === 'hybrid' && dest.facts.setting !== 'hybrid') return false;
    }
    if (filters.freeOnly === 'free' && !dest.facts.isFree) {
      return false;
    }
    if (filters.freeOnly === 'paid' && dest.facts.isFree) {
      return false;
    }

    if (q) {
      const haystack = [
        dest.name,
        ...(dest.aliases || []),
        dest.subcategory,
        dest.neighbourhood,
        dest.region,
        dest.editorial.shortDescription,
        dest.editorial.atmosphere,
        ...dest.experienceTags,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) {
        return false;
      }
    }

    return true;
  });
}

export function getCategoryCounts(
  catalogue: readonly CapeTownDestination[] = CAPE_TOWN_DESTINATIONS
): Record<DiscoveryCategorySlug, number> {
  const counts: Record<DiscoveryCategorySlug, number> = {
    landmarks: 0,
    beaches_coastal: 0,
    nature_outdoors: 0,
    markets_food: 0,
    neighbourhoods_culture: 0,
    museums_galleries: 0,
    food_coffee_lifestyle: 0,
    adventure_activities: 0,
    hidden_gems: 0,
  };
  for (const dest of catalogue) {
    counts[dest.category] += 1;
  }
  return counts;
}

export function formatEntityKindLabel(kind: DestinationEntityKind): string {
  switch (kind) {
    case 'operating_venue':
      return 'Verified venue';
    case 'public_landmark':
      return 'Public landmark';
    case 'natural_reserve':
      return 'Nature reserve & trail';
    case 'public_beach':
      return 'Public coast & tidal pool';
    case 'neighbourhood_precinct':
      return 'Neighbourhood precinct';
    case 'guided_activity_corridor':
      return 'Outdoor activity route';
  }
}

export function formatCostTierBadge(destination: CapeTownDestination): string {
  if (destination.facts.isFree) return 'Free entry';
  switch (destination.facts.costClassification) {
    case 'free':
      return 'Free entry';
    case 'budget':
      return 'Gentle spend · $';
    case 'moderate':
      return 'Moderate · $$';
    case 'splurge':
      return 'Special occasion · $$$';
    case 'varies':
      return 'Flexible spend';
  }
}

export function formatSettingLabel(setting: CapeTownDestination['facts']['setting']): string {
  if (setting === 'indoor') return 'Indoor';
  if (setting === 'outdoor') return 'Outdoor';
  return 'Indoor & Outdoor';
}
