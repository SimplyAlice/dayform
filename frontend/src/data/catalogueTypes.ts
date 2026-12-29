export type DiscoveryCategorySlug =
  | 'landmarks'
  | 'beaches_coastal'
  | 'nature_outdoors'
  | 'markets_food'
  | 'neighbourhoods_culture'
  | 'museums_galleries'
  | 'food_coffee_lifestyle'
  | 'adventure_activities'
  | 'hidden_gems';

export type DiscoveryRegion =
  | 'City Bowl & Gardens'
  | 'Atlantic Seaboard'
  | 'V&A Waterfront & Foreshore'
  | 'Woodstock & Observatory'
  | 'Southern Suburbs & Constantia'
  | 'False Bay & Kalk Bay'
  | 'South Peninsula & Cape Point'
  | 'West Coast & Blouberg'
  | 'Cultural Precincts & Cape Flats'
  | 'Winelands & Day Trips';

export type DiscoveryCostTier = 'free' | 'budget' | 'moderate' | 'splurge' | 'varies';

export type DiscoverySetting = 'indoor' | 'outdoor' | 'hybrid';

export type DiscoveryMood =
  | 'after_dark'
  | 'saturday'
  | 'coastal'
  | 'free_friendly'
  | 'slow_morning'
  | 'romantic'
  | 'girls_day'
  | 'solo'
  | 'city_nature'
  | 'sunset'
  | 'rainy_day'
  | 'under_radar'
  | 'foodie'
  | 'scenic_drive';

export type DestinationEntityKind =
  | 'operating_venue'
  | 'public_landmark'
  | 'natural_reserve'
  | 'public_beach'
  | 'neighbourhood_precinct'
  | 'guided_activity_corridor';

export type DestinationMediaKind =
  | 'verified_place_photo'
  | 'neighbourhood_context'
  | 'editorial_mood';

export interface DestinationMedia {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption: string;
  mediaKind: DestinationMediaKind;
  credit: string;
  license?: string;
  sourceUrl?: string;
}

export interface DestinationVerifiedFacts {
  address?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  recommendedDuration?: {
    minMinutes: number;
    maxMinutes: number;
    label: string;
  };
  costClassification: DiscoveryCostTier;
  isFree: boolean;
  /**
   * Grounded price note when verified from Dayform's catalog or public tariffs.
   * Never fabricated when exact commercial menu/ticket prices fluctuate.
   */
  verifiedPriceNote?: string;
  /**
   * Verified opening hours where stable/confirmed; omitted when variable so
   * users check the official source link rather than relying on guessed hours.
   */
  openingHours?: string;
  hoursSourceNote?: string;
  setting: DiscoverySetting;
  accessibilityNote?: string;
  practicalNotes: string[];
  officialUrl?: string;
  bookingUrl?: string;
  verifiedAt: string;
}

export interface DestinationEditorialContent {
  shortDescription: string;
  longDescription: string;
  atmosphere: string;
  whatToExpect: string[];
  whyWorthVisiting: string;
  bestTimeOfDay: 'morning' | 'afternoon' | 'sunset' | 'evening' | 'anytime';
  honestCaveat: string;
}

export type VisitorAccessCategory =
  | 'independent'
  | 'community_arranged'
  | 'event_led'
  | 'public_memorial_outdoor'
  | 'info_unavailable';

export interface DestinationVisitorContext {
  visitModeCategory: VisitorAccessCategory;
  visitMode: string;
  scheduleGuidance: string;
  transportAndAccess: string;
  practicalTimingNote: string;
  officialGuidanceNote?: string;
  officialGuidanceSource?: string;
  safetyInfoStatus: 'official_guidance_attributed' | 'unavailable';
}

export interface CapeTownDestination {
  id: string;
  /**
   * Deterministic UUIDs from backend PLACES_CATALOG / ACTIVITIES_CATALOG
   * when this record corresponds directly to an engine-indexed option.
   */
  backendOptionIds?: string[];
  /**
   * Verified canonical aliases for deterministic matching.
   */
  aliases?: string[];
  name: string;
  category: DiscoveryCategorySlug;
  subcategory: string;
  entityKind: DestinationEntityKind;
  region: DiscoveryRegion;
  neighbourhood: string;
  /**
   * Area label recognized by the existing Dayform planning engine.
   */
  plannerAreaToken: string;
  facts: DestinationVerifiedFacts;
  editorial: DestinationEditorialContent;
  experienceTags: string[];
  moods: DiscoveryMood[];
  media: DestinationMedia[];
  nearbyIds: string[];
  cardLayout?: 'feature_wide' | 'portrait_tall' | 'standard';
  suggestedPlanPrompt: string;
  /**
   * Optional non-discriminatory practical access & visitor context for
   * dynamically discovered destinations.
   */
  visitorContext?: DestinationVisitorContext;
}

export interface DiscoveryCategoryMeta {
  slug: DiscoveryCategorySlug;
  label: string;
  shortLabel: string;
  eyebrow: string;
  description: string;
}

export interface DiscoveryCollection {
  id: string;
  folio: string;
  title: string;
  subtitle: string;
  description: string;
  moodTag: DiscoveryMood;
  accentTone: 'sage' | 'powder' | 'blush';
  coverImage: DestinationMedia;
  destinationIds: string[];
  suggestedDestinationArea: string;
  suggestedPlanPrompt: string;
}

export interface AmbientMediaLoop {
  id: string;
  title: string;
  eyebrow: string;
  caption: string;
  videoWebmSrc?: string;
  videoMp4Src?: string;
  animatedWebpSrc?: string;
  posterSrc: string;
  posterAlt: string;
  width: number;
  height: number;
  credit: string;
  license?: string;
  sourceUrl?: string;
}
