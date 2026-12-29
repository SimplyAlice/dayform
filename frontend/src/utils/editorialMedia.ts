export interface EditorialInspirationCard {
  id: string;
  folio: string;
  title: string;
  moodLabel: string;
  meta: string;
  description: string;
  prompt: string;
  imageSrc: string;
  imageAlt: string;
  accentTone: 'sage' | 'powder' | 'blush';
}

export interface EditorialMoodCover {
  imageSrc: string;
  imageAlt: string;
  caption: string;
  accentTone: 'sage' | 'powder' | 'blush';
}

export const HERO_EDITORIAL_MEDIA = {
  src: '/images/editorial/cape-town-hero-terrace.webp',
  alt: 'Morning coffee, linen notebook, and native fynbos on a sunlit Cape Town stone terrace overlooking the Atlantic coast',
  caption: 'Atlantic Seaboard · Morning light',
  width: 960,
  height: 1200,
};

export const QUICK_INSPIRATION_CARDS: EditorialInspirationCard[] = [
  {
    id: 'slow-coffee',
    folio: '01 · Morning Ritual',
    title: 'Coffee and a slow morning',
    moodLabel: 'Gardens & Oranjezicht',
    meta: '1–2 people · Under R250 · Unhurried',
    description: 'Sunlit courtyard espresso, warm pastry, and an easy neighbourhood stroll before midday.',
    prompt:
      'A slow morning over specialty coffee and pastries somewhere sunlit in Gardens or Oranjezicht under R250',
    imageSrc: '/images/editorial/inspire-slow-coffee.webp',
    imageAlt: 'Two stoneware flat whites and a flaky pastry on a sunlit wooden courtyard table beneath olive branches',
    accentTone: 'sage',
  },
  {
    id: 'coastal-afternoon',
    folio: '02 · Atlantic Air',
    title: 'A coastal afternoon',
    moodLabel: 'Sea Point & Camps Bay',
    meta: 'Solo or pair · Flexible · By the water',
    description: 'Salt air along the promenade, tidal-pool views, and something crisp to eat near the shore.',
    prompt:
      'A relaxed coastal afternoon near Sea Point or Camps Bay with a scenic walk and lunch by the sea under R450',
    imageSrc: '/images/editorial/inspire-coastal-afternoon.webp',
    imageAlt: 'Golden-hour Cape Town tidal pool and curving sandstone coastal path facing the Peninsula mountains',
    accentTone: 'powder',
  },
  {
    id: 'food-exploring',
    folio: '03 · Neighbourhood Table',
    title: 'Food and a little exploring',
    moodLabel: 'City Bowl & Southern Suburbs',
    meta: '2–4 people · Under R500 · Good food',
    description: 'A thoughtful lunch anchor paired with nearby bookshops, historic streets, or local craft.',
    prompt:
      'Lunch somewhere charming in the Southern Suburbs or City Bowl and a little afternoon exploring under R500',
    imageSrc: '/images/editorial/inspire-food-exploring.webp',
    imageAlt: 'Sunlit historic Cape Town corner bistro table set with sourdough, olives, and seasonal small plates',
    accentTone: 'sage',
  },
  {
    id: 'creative-date',
    folio: '04 · Soft Evening',
    title: 'A creative date',
    moodLabel: 'Gallery & Candlelight',
    meta: '2 people · Under R850 · Intimate',
    description: 'Contemporary art or design followed by a warm, unhurried table for two.',
    prompt:
      'A creative date in Cape Town starting with an art gallery or museum and ending with an intimate dinner under R850',
    imageSrc: '/images/editorial/inspire-creative-date.webp',
    imageAlt: 'Arched limewash courtyard framing a ceramic vase of King Protea and two glasses of chilled white wine',
    accentTone: 'blush',
  },
  {
    id: 'budget-day',
    folio: '05 · Gentle Spend',
    title: 'A budget-friendly day out',
    moodLabel: 'Under R200',
    meta: 'Solo or friends · Under R200 · Open air',
    description: 'Proof that a memorable Cape Town outing does not require a generous tab.',
    prompt:
      'A thoughtful budget-friendly afternoon out in Cape Town under R200 with fresh air and a relaxed local stop',
    imageSrc: '/images/editorial/inspire-budget-day.webp',
    imageAlt: 'Woven picnic basket with figs, citrus, and fresh baguette on a linen throw in dappled garden shade',
    accentTone: 'sage',
  },
  {
    id: 'outdoor-adventures',
    folio: '06 · Fynbos & Stone',
    title: 'Outdoor adventures',
    moodLabel: 'Slopes & Botanical Trails',
    meta: 'Active pace · Morning · Nature first',
    description: 'Fynbos trails, mountain air, and a rewarding stop once your legs have earned it.',
    prompt:
      'An outdoor morning adventure on a scenic Cape Town trail or botanical garden followed by a relaxed brunch under R400',
    imageSrc: '/images/editorial/inspire-outdoor-adventure.webp',
    imageAlt: 'Timber and sandstone boardwalk winding through blooming fynbos and proteas toward Table Mountain',
    accentTone: 'powder',
  },
];

const MOOD_COVERS: Record<string, EditorialMoodCover> = {
  coastal: {
    imageSrc: '/images/editorial/inspire-coastal-afternoon.webp',
    imageAlt: 'Editorial mood photograph of a sunlit Cape Town tidal pool and coastal path',
    caption: 'Editorial mood · Atlantic Coastline',
    accentTone: 'powder',
  },
  outdoor: {
    imageSrc: '/images/editorial/inspire-outdoor-adventure.webp',
    imageAlt: 'Editorial mood photograph of a Cape Town fynbos boardwalk beneath Table Mountain',
    caption: 'Editorial mood · Fynbos & Mountain Slopes',
    accentTone: 'powder',
  },
  romantic: {
    imageSrc: '/images/editorial/inspire-creative-date.webp',
    imageAlt: 'Editorial mood photograph of an intimate Cape Town courtyard table with proteas',
    caption: 'Editorial mood · Courtyard & Culture',
    accentTone: 'blush',
  },
  budget: {
    imageSrc: '/images/editorial/inspire-budget-day.webp',
    imageAlt: 'Editorial mood photograph of a sunlit garden picnic basket under oak shade',
    caption: 'Editorial mood · Open-Air Day Out',
    accentTone: 'sage',
  },
  coffee: {
    imageSrc: '/images/editorial/inspire-slow-coffee.webp',
    imageAlt: 'Editorial mood photograph of morning flat whites in a quiet olive courtyard',
    caption: 'Editorial mood · Slow Morning Courtyard',
    accentTone: 'sage',
  },
  evening: {
    imageSrc: '/images/editorial/cape-town-evening-courtyard.webp',
    imageAlt: 'Editorial mood photograph of a candlelit Cape Town heritage courtyard with forest-green shutters and soft bougainvillea at dusk',
    caption: 'Editorial mood · Evening Courtyard',
    accentTone: 'blush',
  },
  neighbourhood: {
    imageSrc: '/images/editorial/cape-town-neighborhood-stroll.webp',
    imageAlt: 'Editorial mood photograph of a sunlit historic Cape Town neighbourhood corner beneath Table Mountain',
    caption: 'Editorial mood · Historic Neighbourhoods',
    accentTone: 'sage',
  },
  dining: {
    imageSrc: '/images/editorial/inspire-food-exploring.webp',
    imageAlt: 'Editorial mood photograph of a sunlit Cape Town neighbourhood bistro table',
    caption: 'Editorial mood · Neighbourhood Table',
    accentTone: 'sage',
  },
};

/**
 * Selects an honest editorial mood illustration based on intention keywords,
 * categories, or time window. Always framed as an editorial mood plate rather
 * than a photograph of a specific venue.
 */
export function resolveEditorialMood(options: {
  text?: string | null;
  categories?: string[];
  timeWindow?: string | null;
}): EditorialMoodCover {
  const combined = [
    options.text || '',
    ...(options.categories || []),
    options.timeWindow || '',
  ]
    .join(' ')
    .toLowerCase();

  if (/\b(coast|beach|sea|ocean|tidal|camps bay|clifton|muizenberg|kalk bay|promenade|waterfront)\b/.test(combined)) {
    return MOOD_COVERS.coastal;
  }
  if (/\b(hike|trail|mountain|fynbos|kirstenbosch|botanical|park|nature|forest|outdoor|walk)\b/.test(combined)) {
    return MOOD_COVERS.outdoor;
  }
  if (/\b(dinner|evening|night|tonight|candle|cocktails|wine bar|bistro night)\b/.test(combined)) {
    return MOOD_COVERS.evening;
  }
  if (/\b(date|romantic|gallery|museum|art|culture|theatre)\b/.test(combined)) {
    return MOOD_COVERS.romantic;
  }
  if (/\b(street|historic|neighbourhood|neighborhood|gardens|waterkant|observatory|woodstock|bo-kaap|explore|exploring|shops|market)\b/.test(combined)) {
    return MOOD_COVERS.neighbourhood;
  }
  if (/\b(cheap|budget|free|picnic|under r1|under r2|affordable)\b/.test(combined)) {
    return MOOD_COVERS.budget;
  }
  if (/\b(coffee|cafe|espresso|pastry|breakfast|brunch|morning)\b/.test(combined)) {
    return MOOD_COVERS.coffee;
  }
  return MOOD_COVERS.dining;
}

export const CAPE_TOWN_FIELD_NOTES = [
  {
    kicker: 'Pacing',
    title: 'Leave breathing room between neighbourhoods',
    body: 'Crossing from the Atlantic Seaboard to the Southern Suburbs takes real road time; clustering two stops within walking reach makes a three-hour window feel effortless.',
  },
  {
    kicker: 'Budgets in Rand',
    title: 'State a ceiling in plain language',
    body: 'Phrases like “under R350 total” or “around R400 each” lock a clear ceiling so every stop and transport leg is checked before you commit.',
  },
  {
    kicker: 'Live hours',
    title: 'Adapt when the weather or clock shifts',
    body: 'If wind picks up on the coast or lunch runs forty minutes over, open any plan and ask Dayform to rework only the stops that need to move.',
  },
];
