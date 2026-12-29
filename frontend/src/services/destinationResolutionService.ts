import type {
  CapeTownDestination,
  DestinationEntityKind,
  DestinationMedia,
  DestinationVisitorContext,
  DiscoveryCategorySlug,
  DiscoveryCostTier,
  DiscoveryRegion,
  DiscoverySetting,
  VisitorAccessCategory,
} from '../data/catalogueTypes.ts';
import { normalizePlaceIdentity } from '../data/destinationMatcher.ts';
import {
  haversineDistanceKm,
  isWithinGreaterCapeTown,
  lookupOpenStreetMapPlaceFacts,
  retrieveDynamicDestinationImagery,
} from './dynamicImageService.ts';
import type {
  CachedDestinationEnrichment,
  DynamicPlaceProviderFacts,
  RetrievedDestinationImage,
} from './mediaCache.ts';
import {
  buildDestinationCacheKey,
  createConcurrencyLimiter,
  getCachedDestinationEnrichment,
  resolveWithInFlightDedupe,
  setCachedDestinationEnrichment,
} from './mediaCache.ts';

export type ResolutionMatchTier =
  | 'exact_catalogue_id'
  | 'exact_provider_id'
  | 'verified_canonical_name'
  | 'dynamic_provider_enriched'
  | 'honest_unmatched_fallback';

export interface ResolvableDestinationInput {
  catalogueId?: string | null;
  optionId?: string | null;
  osmId?: string | null;
  wikidataId?: string | null;
  wikimediaCommonsTag?: string | null;
  name: string;
  category?: string | null;
  subcategoryHint?: string | null;
  location?: string | null;
  address?: string | null;
  description?: string | null;
  coordinates?: { lat: number; lng: number } | null;
  openingHours?: string | null;
  cost?: string | number | null;
  officialUrl?: string | null;
  bookingUrl?: string | null;
  phone?: string | null;
  wheelchair?: string | null;
  outdoorSeating?: string | null;
  cuisine?: string | null;
  providerSource?: string | null;
  officialGuidanceNote?: string | null;
  officialGuidanceSource?: string | null;
}

export interface DynamicVerifiedFactsSummary {
  name: string;
  categoryLabel: string;
  neighbourhood: string;
  region: DiscoveryRegion;
  address?: string;
  coordinates?: { lat: number; lng: number };
  officialUrl?: string;
  bookingUrl?: string;
  osmUrl?: string;
  wikidataUrl?: string;
  phone?: string;
  verifiedOpeningHours?: string;
  verifiedCostNote?: string;
  accessibilityTags: string[];
  providerAttribution: string;
}

export interface DynamicContextualGuidance {
  shortSummary: string;
  atmosphereLabel: string;
  whatToExpect: string[];
  typicalDurationLabel: string;
  honestVerificationNotice: string;
}

export type DynamicVisitorContext = DestinationVisitorContext;

export interface ResolvedDestinationProfile {
  cacheKey: string;
  tier: ResolutionMatchTier;
  isCurated: boolean;
  enrichmentStatus: 'curated' | 'cached' | 'enriched' | 'pending' | 'fallback';
  curatedDestination: CapeTownDestination | null;
  /**
   * Destination object compatible with `DestinationDetailModal` and shortlist flows.
   * For non-curated places, clearly carries provider provenance without ever
   * mutating the static 85-entry catalogue.
   */
  destination: CapeTownDestination;
  dynamicMedia: RetrievedDestinationImage[];
  verifiedFacts: DynamicVerifiedFactsSummary | null;
  contextualGuidance: DynamicContextualGuidance | null;
  visitorContext: DynamicVisitorContext | null;
}

const enrichmentLimiter = createConcurrencyLimiter(2);

const SUBURB_TO_REGION: Array<{
  tokens: string[];
  canonicalSuburb: string;
  region: DiscoveryRegion;
  plannerArea: string;
}> = [
  {
    tokens: ['kalk bay', 'st james'],
    canonicalSuburb: 'Kalk Bay',
    region: 'False Bay & Kalk Bay',
    plannerArea: 'Kalk Bay',
  },
  {
    tokens: ['muizenberg'],
    canonicalSuburb: 'Muizenberg',
    region: 'False Bay & Kalk Bay',
    plannerArea: 'Muizenberg',
  },
  {
    tokens: ['fish hoek', 'glencairn'],
    canonicalSuburb: 'Fish Hoek',
    region: 'False Bay & Kalk Bay',
    plannerArea: 'Fish Hoek',
  },
  {
    tokens: ["simon's town", 'simons town', 'boulders'],
    canonicalSuburb: "Simon's Town",
    region: 'South Peninsula & Cape Point',
    plannerArea: "Simon's Town",
  },
  {
    tokens: ['noordhoek'],
    canonicalSuburb: 'Noordhoek',
    region: 'South Peninsula & Cape Point',
    plannerArea: 'Noordhoek',
  },
  {
    tokens: ['scarborough'],
    canonicalSuburb: 'Scarborough',
    region: 'South Peninsula & Cape Point',
    plannerArea: 'Scarborough',
  },
  {
    tokens: ['kommetjie'],
    canonicalSuburb: 'Kommetjie',
    region: 'South Peninsula & Cape Point',
    plannerArea: 'Kommetjie',
  },
  {
    tokens: ['cape point', 'cape of good hope'],
    canonicalSuburb: 'Cape Point',
    region: 'South Peninsula & Cape Point',
    plannerArea: 'Cape Point',
  },
  {
    tokens: ['hout bay'],
    canonicalSuburb: 'Hout Bay',
    region: 'Atlantic Seaboard',
    plannerArea: 'Hout Bay',
  },
  {
    tokens: ['llandudno'],
    canonicalSuburb: 'Llandudno',
    region: 'Atlantic Seaboard',
    plannerArea: 'Llandudno',
  },
  {
    tokens: ['camps bay', 'bakoven'],
    canonicalSuburb: 'Camps Bay',
    region: 'Atlantic Seaboard',
    plannerArea: 'Camps Bay',
  },
  {
    tokens: ['clifton'],
    canonicalSuburb: 'Clifton',
    region: 'Atlantic Seaboard',
    plannerArea: 'Clifton',
  },
  {
    tokens: ['sea point', 'bantry bay', 'fresnaye'],
    canonicalSuburb: 'Sea Point',
    region: 'Atlantic Seaboard',
    plannerArea: 'Sea Point',
  },
  {
    tokens: ['green point', 'mouille point'],
    canonicalSuburb: 'Green Point',
    region: 'Atlantic Seaboard',
    plannerArea: 'Green Point',
  },
  {
    tokens: ['waterfront', 'v&a', 'foreshore'],
    canonicalSuburb: 'V&A Waterfront',
    region: 'V&A Waterfront & Foreshore',
    plannerArea: 'Waterfront',
  },
  {
    tokens: ['woodstock', 'salt river'],
    canonicalSuburb: 'Woodstock',
    region: 'Woodstock & Observatory',
    plannerArea: 'Woodstock',
  },
  {
    tokens: ['observatory', 'mowbray'],
    canonicalSuburb: 'Observatory',
    region: 'Woodstock & Observatory',
    plannerArea: 'Observatory',
  },
  {
    tokens: ['kirstenbosch', 'newlands', 'bishopscourt'],
    canonicalSuburb: 'Newlands',
    region: 'Southern Suburbs & Constantia',
    plannerArea: 'Newlands',
  },
  {
    tokens: ['bo-kaap', 'bo kaap'],
    canonicalSuburb: 'Bo-Kaap',
    region: 'City Bowl & Gardens',
    plannerArea: 'Bo-Kaap',
  },
  {
    tokens: ['gardens', 'kloof street', 'oranjezicht', 'tamboerskloof', 'higgovale', 'vredehoek'],
    canonicalSuburb: 'Gardens',
    region: 'City Bowl & Gardens',
    plannerArea: 'Gardens',
  },
  {
    tokens: ['de waterkant', 'bree street', 'long street', 'cape town cbd', 'city bowl', 'foreshore'],
    canonicalSuburb: 'City Bowl',
    region: 'City Bowl & Gardens',
    plannerArea: 'City Bowl',
  },
  {
    tokens: ['cape town international airport', 'international airport', 'airport'],
    canonicalSuburb: 'Cape Town International Airport',
    region: 'Cultural Precincts & Cape Flats',
    plannerArea: 'Airport',
  },
  {
    tokens: ['maitland', 'kensington'],
    canonicalSuburb: 'Maitland',
    region: 'Woodstock & Observatory',
    plannerArea: 'Maitland',
  },
  {
    tokens: ['constantia', 'tokai', 'steenberg'],
    canonicalSuburb: 'Constantia',
    region: 'Southern Suburbs & Constantia',
    plannerArea: 'Constantia',
  },
  {
    tokens: ['rosebank'],
    canonicalSuburb: 'Rosebank',
    region: 'Southern Suburbs & Constantia',
    plannerArea: 'Southern Suburbs',
  },
  {
    tokens: ['claremont'],
    canonicalSuburb: 'Claremont',
    region: 'Southern Suburbs & Constantia',
    plannerArea: 'Claremont',
  },
  {
    tokens: ['rondebosch'],
    canonicalSuburb: 'Rondebosch',
    region: 'Southern Suburbs & Constantia',
    plannerArea: 'Rondebosch',
  },
  {
    tokens: ['kenilworth'],
    canonicalSuburb: 'Kenilworth',
    region: 'Southern Suburbs & Constantia',
    plannerArea: 'Kenilworth',
  },
  {
    tokens: ['wynberg'],
    canonicalSuburb: 'Wynberg',
    region: 'Southern Suburbs & Constantia',
    plannerArea: 'Wynberg',
  },
  {
    tokens: ['southern suburbs'],
    canonicalSuburb: 'Southern Suburbs',
    region: 'Southern Suburbs & Constantia',
    plannerArea: 'Southern Suburbs',
  },
  {
    tokens: ['bloubergstrand', 'blouberg', 'table view', 'milnerton'],
    canonicalSuburb: 'Bloubergstrand',
    region: 'West Coast & Blouberg',
    plannerArea: 'Bloubergstrand',
  },
  {
    tokens: ['langa'],
    canonicalSuburb: 'Langa',
    region: 'Cultural Precincts & Cape Flats',
    plannerArea: 'Langa',
  },
  {
    tokens: ['gugulethu'],
    canonicalSuburb: 'Gugulethu',
    region: 'Cultural Precincts & Cape Flats',
    plannerArea: 'Gugulethu',
  },
  {
    tokens: ['khayelitsha', 'ilitha park', 'harare', 'makhaza', 'site b', 'site c', 'kuyasa'],
    canonicalSuburb: 'Khayelitsha',
    region: 'Cultural Precincts & Cape Flats',
    plannerArea: 'Khayelitsha',
  },
  {
    tokens: ['nyanga', 'crossroads'],
    canonicalSuburb: 'Nyanga',
    region: 'Cultural Precincts & Cape Flats',
    plannerArea: 'Nyanga',
  },
  {
    tokens: ['mitchells plain', 'westridge', 'rocklands', 'portlands', 'lentegeur', 'strandfontein', 'mnandi'],
    canonicalSuburb: 'Mitchells Plain',
    region: 'Cultural Precincts & Cape Flats',
    plannerArea: 'Mitchells Plain',
  },
  {
    tokens: ['athlone', 'gatesville', 'rylands', 'crawford', 'bridgetown'],
    canonicalSuburb: 'Athlone',
    region: 'Cultural Precincts & Cape Flats',
    plannerArea: 'Athlone',
  },
  {
    tokens: ['philippi east', 'philippi village', 'browns farm', 'philippi'],
    canonicalSuburb: 'Philippi',
    region: 'Cultural Precincts & Cape Flats',
    plannerArea: 'Philippi',
  },
  {
    tokens: ['delft south', 'voorbrug', 'delft'],
    canonicalSuburb: 'Delft',
    region: 'Cultural Precincts & Cape Flats',
    plannerArea: 'Delft',
  },
  {
    tokens: ['bonteheuwel', 'heideveld', 'manenberg', 'hanover park'],
    canonicalSuburb: 'Bonteheuwel',
    region: 'Cultural Precincts & Cape Flats',
    plannerArea: 'Cape Flats',
  },
  {
    tokens: ['elsies river', 'elsiesriver', 'bishop lavis', 'belhar'],
    canonicalSuburb: 'Elsies River',
    region: 'Cultural Precincts & Cape Flats',
    plannerArea: 'Belhar',
  },
  {
    tokens: ['bellville', 'parow', 'goodwood', 'kuils river', 'mfuleni', 'blue downs'],
    canonicalSuburb: 'Bellville',
    region: 'Cultural Precincts & Cape Flats',
    plannerArea: 'Bellville',
  },
  {
    tokens: ['grassy park', 'lotus river', 'ottery', 'retreat'],
    canonicalSuburb: 'Grassy Park',
    region: 'Southern Suburbs & Constantia',
    plannerArea: 'Grassy Park',
  },
  {
    tokens: ['ocean view', 'masiphumelele'],
    canonicalSuburb: 'Masiphumelele',
    region: 'South Peninsula & Cape Point',
    plannerArea: 'Noordhoek',
  },
  {
    tokens: ['imizamo yethu', 'hangberg'],
    canonicalSuburb: 'Hout Bay',
    region: 'Atlantic Seaboard',
    plannerArea: 'Hout Bay',
  },
  {
    tokens: ['stellenbosch', 'jonkershoek', 'franschhoek'],
    canonicalSuburb: 'Stellenbosch',
    region: 'Winelands & Day Trips',
    plannerArea: 'Stellenbosch',
  },
];

const CAPE_TOWN_SUBURB_CENTROIDS: Array<{
  suburb: string;
  region: DiscoveryRegion;
  plannerArea: string;
  lat: number;
  lng: number;
  maxRadiusKm: number;
}> = [
  { suburb: 'Kalk Bay', region: 'False Bay & Kalk Bay', plannerArea: 'Kalk Bay', lat: -34.1270, lng: 18.4480, maxRadiusKm: 1.8 },
  { suburb: 'St James', region: 'False Bay & Kalk Bay', plannerArea: 'St James', lat: -34.1192, lng: 18.4594, maxRadiusKm: 1.4 },
  { suburb: 'Muizenberg', region: 'False Bay & Kalk Bay', plannerArea: 'Muizenberg', lat: -34.1080, lng: 18.4710, maxRadiusKm: 2.2 },
  { suburb: 'Fish Hoek', region: 'False Bay & Kalk Bay', plannerArea: 'Fish Hoek', lat: -34.1380, lng: 18.4310, maxRadiusKm: 2.2 },
  { suburb: "Simon's Town", region: 'South Peninsula & Cape Point', plannerArea: "Simon's Town", lat: -34.1930, lng: 18.4320, maxRadiusKm: 2.8 },
  { suburb: 'Boulders', region: 'South Peninsula & Cape Point', plannerArea: 'Boulders', lat: -34.1972, lng: 18.4513, maxRadiusKm: 1.5 },
  { suburb: 'Noordhoek', region: 'South Peninsula & Cape Point', plannerArea: 'Noordhoek', lat: -34.1020, lng: 18.3765, maxRadiusKm: 3.2 },
  { suburb: 'Kommetjie', region: 'South Peninsula & Cape Point', plannerArea: 'Kommetjie', lat: -34.1408, lng: 18.3283, maxRadiusKm: 2.5 },
  { suburb: 'Scarborough', region: 'South Peninsula & Cape Point', plannerArea: 'Scarborough', lat: -34.1997, lng: 18.3739, maxRadiusKm: 2.5 },
  { suburb: 'Cape Point', region: 'South Peninsula & Cape Point', plannerArea: 'Cape Point', lat: -34.3568, lng: 18.4974, maxRadiusKm: 5.0 },
  { suburb: 'Hout Bay', region: 'Atlantic Seaboard', plannerArea: 'Hout Bay', lat: -34.0450, lng: 18.3580, maxRadiusKm: 3.2 },
  { suburb: 'Llandudno', region: 'Atlantic Seaboard', plannerArea: 'Llandudno', lat: -34.0081, lng: 18.3408, maxRadiusKm: 1.8 },
  { suburb: 'Camps Bay', region: 'Atlantic Seaboard', plannerArea: 'Camps Bay', lat: -33.9510, lng: 18.3780, maxRadiusKm: 2.2 },
  { suburb: 'Clifton', region: 'Atlantic Seaboard', plannerArea: 'Clifton', lat: -33.9380, lng: 18.3750, maxRadiusKm: 1.2 },
  { suburb: 'Sea Point', region: 'Atlantic Seaboard', plannerArea: 'Sea Point', lat: -33.9180, lng: 18.3880, maxRadiusKm: 2.0 },
  { suburb: 'Green Point', region: 'Atlantic Seaboard', plannerArea: 'Green Point', lat: -33.9070, lng: 18.4060, maxRadiusKm: 1.8 },
  { suburb: 'V&A Waterfront', region: 'V&A Waterfront & Foreshore', plannerArea: 'Waterfront', lat: -33.9036, lng: 18.4205, maxRadiusKm: 1.6 },
  { suburb: 'Bo-Kaap', region: 'City Bowl & Gardens', plannerArea: 'Bo-Kaap', lat: -33.9209, lng: 18.4143, maxRadiusKm: 0.9 },
  { suburb: 'Gardens', region: 'City Bowl & Gardens', plannerArea: 'Gardens', lat: -33.9340, lng: 18.4115, maxRadiusKm: 1.4 },
  { suburb: 'City Bowl', region: 'City Bowl & Gardens', plannerArea: 'City Bowl', lat: -33.9235, lng: 18.4205, maxRadiusKm: 1.6 },
  { suburb: 'Woodstock', region: 'Woodstock & Observatory', plannerArea: 'Woodstock', lat: -33.9285, lng: 18.4465, maxRadiusKm: 1.8 },
  { suburb: 'Observatory', region: 'Woodstock & Observatory', plannerArea: 'Observatory', lat: -33.9375, lng: 18.4715, maxRadiusKm: 1.6 },
  { suburb: 'Rosebank', region: 'Southern Suburbs & Constantia', plannerArea: 'Southern Suburbs', lat: -33.9550, lng: 18.4725, maxRadiusKm: 1.3 },
  { suburb: 'Rondebosch', region: 'Southern Suburbs & Constantia', plannerArea: 'Rondebosch', lat: -33.9635, lng: 18.4810, maxRadiusKm: 1.8 },
  { suburb: 'Newlands', region: 'Southern Suburbs & Constantia', plannerArea: 'Newlands', lat: -33.9780, lng: 18.4480, maxRadiusKm: 2.4 },
  { suburb: 'Claremont', region: 'Southern Suburbs & Constantia', plannerArea: 'Claremont', lat: -33.9815, lng: 18.4665, maxRadiusKm: 2.0 },
  { suburb: 'Kenilworth', region: 'Southern Suburbs & Constantia', plannerArea: 'Kenilworth', lat: -33.9925, lng: 18.4770, maxRadiusKm: 1.8 },
  { suburb: 'Wynberg', region: 'Southern Suburbs & Constantia', plannerArea: 'Wynberg', lat: -34.0040, lng: 18.4660, maxRadiusKm: 2.0 },
  { suburb: 'Constantia', region: 'Southern Suburbs & Constantia', plannerArea: 'Constantia', lat: -34.0268, lng: 18.4242, maxRadiusKm: 4.0 },
  { suburb: 'Bloubergstrand', region: 'West Coast & Blouberg', plannerArea: 'Bloubergstrand', lat: -33.7972, lng: 18.4616, maxRadiusKm: 3.5 },
  { suburb: 'Langa', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Langa', lat: -33.9442, lng: 18.5269, maxRadiusKm: 2.2 },
  { suburb: 'Gugulethu', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Gugulethu', lat: -33.9775, lng: 18.5715, maxRadiusKm: 3.0 },
  { suburb: 'Khayelitsha', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Khayelitsha', lat: -34.0406, lng: 18.6674, maxRadiusKm: 5.5 },
  { suburb: 'Nyanga', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Nyanga', lat: -33.9912, lng: 18.5831, maxRadiusKm: 2.8 },
  { suburb: 'Mitchells Plain', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Mitchells Plain', lat: -34.0486, lng: 18.6065, maxRadiusKm: 4.8 },
  { suburb: 'Athlone', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Athlone', lat: -33.9635, lng: 18.5065, maxRadiusKm: 3.2 },
  { suburb: 'Philippi', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Philippi', lat: -34.0050, lng: 18.5875, maxRadiusKm: 3.8 },
  { suburb: 'Delft', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Delft', lat: -33.9745, lng: 18.6415, maxRadiusKm: 3.8 },
  { suburb: 'Bonteheuwel', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Bonteheuwel', lat: -33.9495, lng: 18.5520, maxRadiusKm: 2.0 },
  { suburb: 'Manenberg', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Manenberg', lat: -33.9895, lng: 18.5540, maxRadiusKm: 2.0 },
  { suburb: 'Hanover Park', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Hanover Park', lat: -33.9920, lng: 18.5345, maxRadiusKm: 2.0 },
  { suburb: 'Elsies River', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Elsies River', lat: -33.9275, lng: 18.5735, maxRadiusKm: 2.8 },
  { suburb: 'Belhar', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Belhar', lat: -33.9420, lng: 18.6165, maxRadiusKm: 3.0 },
  { suburb: 'Bellville', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Bellville', lat: -33.8940, lng: 18.6290, maxRadiusKm: 4.5 },
  { suburb: 'Pinelands', region: 'Southern Suburbs & Constantia', plannerArea: 'Pinelands', lat: -33.9370, lng: 18.5040, maxRadiusKm: 2.2 },
  { suburb: 'Grassy Park', region: 'Southern Suburbs & Constantia', plannerArea: 'Grassy Park', lat: -34.0435, lng: 18.5045, maxRadiusKm: 2.8 },
  { suburb: 'Lotus River', region: 'Southern Suburbs & Constantia', plannerArea: 'Lotus River', lat: -34.0365, lng: 18.5175, maxRadiusKm: 1.8 },
  { suburb: 'Ottery', region: 'Southern Suburbs & Constantia', plannerArea: 'Ottery', lat: -34.0185, lng: 18.5110, maxRadiusKm: 2.0 },
  { suburb: 'Retreat', region: 'Southern Suburbs & Constantia', plannerArea: 'Retreat', lat: -34.0585, lng: 18.4760, maxRadiusKm: 2.6 },
  { suburb: 'Cape Town International Airport', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Airport', lat: -33.9715, lng: 18.6021, maxRadiusKm: 2.2 },
  { suburb: 'Cape Town CBD', region: 'City Bowl & Gardens', plannerArea: 'City Bowl', lat: -33.9215, lng: 18.4230, maxRadiusKm: 1.6 },
  { suburb: 'Foreshore', region: 'V&A Waterfront & Foreshore', plannerArea: 'Foreshore', lat: -33.9165, lng: 18.4285, maxRadiusKm: 1.2 },
  { suburb: 'Maitland', region: 'Woodstock & Observatory', plannerArea: 'Maitland', lat: -33.9230, lng: 18.4850, maxRadiusKm: 2.0 },
  { suburb: 'Gatesville', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Athlone', lat: -33.9640, lng: 18.5235, maxRadiusKm: 1.5 },
  { suburb: 'Rylands', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Athlone', lat: -33.9675, lng: 18.5285, maxRadiusKm: 1.5 },
  { suburb: 'Crawford', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Athlone', lat: -33.9755, lng: 18.5045, maxRadiusKm: 1.6 },
  { suburb: 'Heideveld', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Cape Flats', lat: -33.9630, lng: 18.5510, maxRadiusKm: 1.6 },
  { suburb: 'Ilitha Park', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Khayelitsha', lat: -34.0445, lng: 18.6605, maxRadiusKm: 1.8 },
  { suburb: 'Harare', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Khayelitsha', lat: -34.0535, lng: 18.6725, maxRadiusKm: 1.8 },
  { suburb: 'Makhaza', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Khayelitsha', lat: -34.0490, lng: 18.6980, maxRadiusKm: 2.0 },
  { suburb: 'Kuyasa', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Khayelitsha', lat: -34.0560, lng: 18.6860, maxRadiusKm: 2.0 },
  { suburb: 'Westridge', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Mitchells Plain', lat: -34.0460, lng: 18.5995, maxRadiusKm: 1.8 },
  { suburb: 'Rocklands', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Mitchells Plain', lat: -34.0640, lng: 18.6050, maxRadiusKm: 1.8 },
  { suburb: 'Lentegeur', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Mitchells Plain', lat: -34.0355, lng: 18.6145, maxRadiusKm: 1.8 },
  { suburb: 'Strandfontein', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Mitchells Plain', lat: -34.0725, lng: 18.5670, maxRadiusKm: 2.2 },
  { suburb: 'Delft South', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Delft', lat: -33.9860, lng: 18.6395, maxRadiusKm: 1.8 },
  { suburb: 'Crossroads', region: 'Cultural Precincts & Cape Flats', plannerArea: 'Nyanga', lat: -33.9960, lng: 18.5975, maxRadiusKm: 1.8 },
  { suburb: 'Ocean View', region: 'South Peninsula & Cape Point', plannerArea: 'Noordhoek', lat: -34.1485, lng: 18.3545, maxRadiusKm: 2.0 },
  { suburb: 'Masiphumelele', region: 'South Peninsula & Cape Point', plannerArea: 'Noordhoek', lat: -34.1300, lng: 18.3715, maxRadiusKm: 1.8 },
  { suburb: 'Stellenbosch', region: 'Winelands & Day Trips', plannerArea: 'Stellenbosch', lat: -33.9361, lng: 18.8600, maxRadiusKm: 6.0 },
];

export function resolveCapeTownLocalityByCoordinates(
  coords?: { lat: number; lng: number } | null
): {
  neighbourhood: string;
  region: DiscoveryRegion;
  plannerAreaToken: string;
} | null {
  if (!coords || !Number.isFinite(coords.lat) || !Number.isFinite(coords.lng)) {
    return null;
  }
  let best: (typeof CAPE_TOWN_SUBURB_CENTROIDS)[number] | null = null;
  let bestDist = Infinity;
  for (const c of CAPE_TOWN_SUBURB_CENTROIDS) {
    const d = haversineDistanceKm(coords, { lat: c.lat, lng: c.lng });
    if (d <= c.maxRadiusKm && d < bestDist) {
      best = c;
      bestDist = d;
    }
  }
  if (!best) return null;
  return {
    neighbourhood: best.suburb,
    region: best.region,
    plannerAreaToken: best.plannerArea,
  };
}

export function inferCapeTownLocality(
  ...texts: Array<string | null | undefined>
): {
  neighbourhood: string;
  region: DiscoveryRegion;
  plannerAreaToken: string;
  matchedExplicitSuburb: string | null;
} {
  const combined = texts
    .filter(Boolean)
    .join(' , ')
    .toLowerCase()
    .replace(/[’‘`]/g, "'");

  for (const entry of SUBURB_TO_REGION) {
    for (const tok of entry.tokens) {
      if (combined.includes(tok)) {
        return {
          neighbourhood: entry.canonicalSuburb,
          region: entry.region,
          plannerAreaToken: entry.plannerArea,
          matchedExplicitSuburb: tok,
        };
      }
    }
  }

  return {
    neighbourhood: 'Cape Town',
    region: 'City Bowl & Gardens',
    plannerAreaToken: 'Cape Town',
    matchedExplicitSuburb: null,
  };
}

function isGeographicMatchForCatalogueEntry(
  input: ResolvableDestinationInput,
  candidate: CapeTownDestination
): boolean {
  // 1. Coordinate proximity check when both carry coordinates
  if (
    input.coordinates &&
    candidate.facts.coordinates &&
    Number.isFinite(input.coordinates.lat) &&
    Number.isFinite(input.coordinates.lng)
  ) {
    const distanceKm = haversineDistanceKm(input.coordinates, candidate.facts.coordinates);
    if (distanceKm > 2.5) {
      return false;
    }
  }

  // 2. Explicit suburb compatibility check
  const inputLoc = inferCapeTownLocality(input.address, input.location, input.name);
  if (!inputLoc.matchedExplicitSuburb) {
    return true;
  }

  const candidateCorpus = [
    candidate.neighbourhood,
    candidate.region,
    candidate.facts.address || '',
    candidate.plannerAreaToken,
    candidate.name,
    ...(candidate.aliases || []),
  ]
    .join(' ')
    .toLowerCase()
    .replace(/[’‘`]/g, "'");

  return (
    candidateCorpus.includes(inputLoc.matchedExplicitSuburb) ||
    candidateCorpus.includes(inputLoc.neighbourhood.toLowerCase())
  );
}

function mapCategoryAndSubcategory(
  rawCategory?: string | null,
  subcategoryHint?: string | null,
  name = '',
  description = ''
): {
  category: DiscoveryCategorySlug;
  subcategory: string;
  entityKind: DestinationEntityKind;
  setting: DiscoverySetting;
  typicalDuration: { minMinutes: number; maxMinutes: number; label: string };
} {
  const combined = `${rawCategory || ''} ${subcategoryHint || ''} ${name} ${description}`.toLowerCase();

  if (
    /\b(cultural\s+cent(?:re|er)|arts?\s+cent(?:re|er)|community\s+(?:cent(?:re|er)|hub|hall|and\s+social\s+justice\s+(?:cent(?:re|er)|hub))|civic\s+(?:cent(?:re|er)|hall)|multi-?purpose\s+community)\b/.test(
      combined
    )
  ) {
    return {
      category: 'neighbourhoods_culture',
      subcategory: 'Community & Cultural Centre',
      entityKind: 'operating_venue',
      setting: 'hybrid',
      typicalDuration: { minMinutes: 60, maxMinutes: 120, label: '1–2 hrs (typical)' },
    };
  }
  if (/\b(gallery|art|ceramics|studio)\b/.test(combined)) {
    return {
      category: 'museums_galleries',
      subcategory: 'Art Gallery & Creative Space',
      entityKind: 'operating_venue',
      setting: 'indoor',
      typicalDuration: { minMinutes: 40, maxMinutes: 75, label: '40–75 mins (typical)' },
    };
  }
  if (/\b(museum|heritage|historic|memorial|monument)\b/.test(combined)) {
    return {
      category: 'museums_galleries',
      subcategory: 'Museum & Cultural Site',
      entityKind: 'operating_venue',
      setting: /\b(memorial|monument)\b/.test(combined) ? 'outdoor' : 'indoor',
      typicalDuration: { minMinutes: 60, maxMinutes: 120, label: '1–2 hrs (typical)' },
    };
  }
  if (/\b(library)\b/.test(combined)) {
    return {
      category: 'neighbourhoods_culture',
      subcategory: 'Public Library & Learning Space',
      entityKind: 'operating_venue',
      setting: 'indoor',
      typicalDuration: { minMinutes: 45, maxMinutes: 90, label: '45–90 mins (typical)' },
    };
  }
  if (/\b(bookshop|bookstore|books)\b/.test(combined)) {
    return {
      category: 'neighbourhoods_culture',
      subcategory: 'Independent Bookshop',
      entityKind: 'operating_venue',
      setting: 'indoor',
      typicalDuration: { minMinutes: 35, maxMinutes: 60, label: '35–60 mins (typical)' },
    };
  }
  if (/\b(shisanyama|chesa\s*nyama|braai|african\s+cuisine)\b/.test(combined)) {
    return {
      category: 'food_coffee_lifestyle',
      subcategory: 'Shisanyama & Local Dining',
      entityKind: 'operating_venue',
      setting: 'hybrid',
      typicalDuration: { minMinutes: 90, maxMinutes: 180, label: '1.5–3 hrs (typical)' },
    };
  }
  if (/\b(market|craft|vintage|boutique|shop|shopping)\b/.test(combined)) {
    return {
      category: 'markets_food',
      subcategory: 'Local Shop & Market Venue',
      entityKind: 'operating_venue',
      setting: 'hybrid',
      typicalDuration: { minMinutes: 45, maxMinutes: 90, label: '45–90 mins (typical)' },
    };
  }
  if (/\b(theatre|theater|cinema|aquarium|entertainment|live)\b/.test(combined)) {
    return {
      category: 'adventure_activities',
      subcategory: 'Cultural & Leisure Venue',
      entityKind: 'operating_venue',
      setting: 'indoor',
      typicalDuration: { minMinutes: 75, maxMinutes: 135, label: '1.5–2 hrs (typical)' },
    };
  }
  if (/\b(beach|cove|tidal|coast|promenade)\b/.test(combined) || (/\bbay\b/.test(rawCategory || '') && !/\b(shop|store|cafe|restaurant|theatre|gallery|centre|trading)\b/.test(combined))) {
    return {
      category: 'beaches_coastal',
      subcategory: 'Coastal Spot & Shoreline',
      entityKind: 'public_beach',
      setting: 'outdoor',
      typicalDuration: { minMinutes: 60, maxMinutes: 150, label: '1–2.5 hrs (typical)' },
    };
  }
  if (/\b(garden|park|forest|reserve|nature|trail|peak|viewpoint)\b/.test(combined)) {
    return {
      category: 'nature_outdoors',
      subcategory: 'Garden & Outdoor Space',
      entityKind: 'natural_reserve',
      setting: 'outdoor',
      typicalDuration: { minMinutes: 60, maxMinutes: 150, label: '1–2.5 hrs (typical)' },
    };
  }
  if (/\b(cafe|caffe|coffee|roastery|bakery|patisserie)\b/.test(combined)) {
    return {
      category: 'food_coffee_lifestyle',
      subcategory: 'Café, Bakery & Coffee Stop',
      entityKind: 'operating_venue',
      setting: 'hybrid',
      typicalDuration: { minMinutes: 45, maxMinutes: 80, label: '45–80 mins (typical)' },
    };
  }
  if (/\b(theatre|cinema|aquarium|entertainment|live)\b/.test(combined)) {
    return {
      category: 'adventure_activities',
      subcategory: 'Cultural & Leisure Venue',
      entityKind: 'operating_venue',
      setting: 'indoor',
      typicalDuration: { minMinutes: 75, maxMinutes: 135, label: '1.5–2 hrs (typical)' },
    };
  }
  if (/\b(food|restaurant|bistro|kitchen|dining|wine|bar|pub)\b/.test(combined)) {
    return {
      category: 'food_coffee_lifestyle',
      subcategory: 'Dining & Local Table',
      entityKind: 'operating_venue',
      setting: 'hybrid',
      typicalDuration: { minMinutes: 60, maxMinutes: 105, label: '1–1.5 hrs (typical)' },
    };
  }
  return {
    category: 'neighbourhoods_culture',
    subcategory: 'Local Cape Town Venue',
    entityKind: 'operating_venue',
    setting: 'hybrid',
    typicalDuration: { minMinutes: 45, maxMinutes: 90, label: '45–90 mins (typical)' },
  };
}

function parseVerifiedCost(cost?: string | number | null): {
  tier: DiscoveryCostTier;
  isFree: boolean;
  verifiedPriceNote?: string;
} {
  if (cost === null || cost === undefined || cost === '') {
    return {
      tier: 'varies',
      isFree: false,
      verifiedPriceNote: undefined,
    };
  }
  const num = typeof cost === 'number' ? cost : Number(cost);
  if (!Number.isFinite(num) || num < 0) {
    return { tier: 'varies', isFree: false, verifiedPriceNote: undefined };
  }
  if (num === 0) {
    return {
      tier: 'free',
      isFree: true,
      verifiedPriceNote: 'Free entry (verified from planning record)',
    };
  }
  const tier: DiscoveryCostTier =
    num <= 180 ? 'budget' : num <= 450 ? 'moderate' : 'splurge';
  return {
    tier,
    isFree: false,
    verifiedPriceNote: `From R${Math.round(num)} (verified from planning record)`,
  };
}

function convertRetrievedImageToDestinationMedia(
  img: RetrievedDestinationImage
): DestinationMedia {
  return {
    src: img.src,
    alt: img.alt,
    width: img.width,
    height: img.height,
    caption: img.caption,
    mediaKind: img.mediaKind,
    credit: img.attributionText,
    license: img.license,
    sourceUrl: img.sourceUrl,
  };
}

function buildDynamicProfile(
  input: ResolvableDestinationInput,
  cacheKey: string,
  cached: CachedDestinationEnrichment | null,
  status: 'cached' | 'enriched' | 'pending' | 'fallback'
): ResolvedDestinationProfile {
  const providerFacts = cached?.providerFacts ?? null;
  const effectiveCoords = providerFacts?.coordinates || input.coordinates || undefined;
  const textLocalityInfo = inferCapeTownLocality(
    providerFacts?.neighbourhood,
    providerFacts?.address,
    input.address,
    input.name,
    input.location
  );
  const coordLocalityInfo = effectiveCoords
    ? resolveCapeTownLocalityByCoordinates(effectiveCoords)
    : null;
  // Override misattributed OSM municipal/postal tokens (e.g. "Elsiesriver" on
  // Gugulethu Seven Memorial, or stale search-area labels) using verified GPS coordinates.
  const textCentroid = textLocalityInfo.matchedExplicitSuburb
    ? CAPE_TOWN_SUBURB_CENTROIDS.find(
        (c) =>
          c.suburb.toLowerCase() === textLocalityInfo.neighbourhood.toLowerCase()
      )
    : undefined;
  const distToTextCentroid =
    effectiveCoords && textCentroid
      ? haversineDistanceKm(effectiveCoords, { lat: textCentroid.lat, lng: textCentroid.lng })
      : null;
  const coordCentroid = coordLocalityInfo
    ? CAPE_TOWN_SUBURB_CENTROIDS.find(
        (c) => c.suburb.toLowerCase() === coordLocalityInfo.neighbourhood.toLowerCase()
      )
    : undefined;
  const distToCoordCentroid =
    effectiveCoords && coordCentroid
      ? haversineDistanceKm(effectiveCoords, { lat: coordCentroid.lat, lng: coordCentroid.lng })
      : null;
  const textLooksMisattributed = Boolean(
    textLocalityInfo.matchedExplicitSuburb &&
      coordLocalityInfo &&
      coordLocalityInfo.neighbourhood.toLowerCase() !==
        textLocalityInfo.neighbourhood.toLowerCase() &&
      (/elsies\s*river/i.test(textLocalityInfo.matchedExplicitSuburb) ||
        coordLocalityInfo.neighbourhood === 'Cape Town International Airport' ||
        (distToTextCentroid !== null &&
          textCentroid &&
          distToTextCentroid > textCentroid.maxRadiusKm + 1.2) ||
        (distToTextCentroid !== null &&
          distToCoordCentroid !== null &&
          distToCoordCentroid + 1.5 < distToTextCentroid))
  );
  const localityInfo =
    coordLocalityInfo && (!textLocalityInfo.matchedExplicitSuburb || textLooksMisattributed)
      ? {
          ...coordLocalityInfo,
          matchedExplicitSuburb: coordLocalityInfo.neighbourhood.toLowerCase(),
        }
      : textLocalityInfo;

  const mappedType = mapCategoryAndSubcategory(
    input.category,
    providerFacts?.osmCategoryLabel || input.subcategoryHint,
    input.name,
    input.description || ''
  );

  const verifiedCost = parseVerifiedCost(input.cost);
  const rawAddress =
    providerFacts?.address ||
    (input.address && input.address.trim() ? input.address.trim() : undefined);
  const effectiveAddress =
    rawAddress &&
    localityInfo.neighbourhood !== 'Cape Town' &&
    !rawAddress.toLowerCase().includes(localityInfo.neighbourhood.toLowerCase()) &&
    rawAddress.endsWith(', Cape Town')
      ? rawAddress.replace(/,\s*Cape Town$/i, `, ${localityInfo.neighbourhood}, Cape Town`)
      : rawAddress;

  const rawOfficial = providerFacts?.officialUrl || input.officialUrl || undefined;
  const isOsmReferenceLink = Boolean(
    rawOfficial && rawOfficial.includes('openstreetmap.org')
  );
  const verifiedOfficialUrl =
    rawOfficial && !isOsmReferenceLink && /^https?:\/\//i.test(rawOfficial)
      ? rawOfficial
      : undefined;
  const osmUrl =
    providerFacts?.osmUrl ||
    (isOsmReferenceLink ? rawOfficial : undefined) ||
    (input.osmId ? `https://www.openstreetmap.org/${input.osmId}` : undefined);

  const wikidataId = providerFacts?.wikidataId || input.wikidataId || undefined;
  const wikidataUrl =
    wikidataId && /^Q\d+$/i.test(wikidataId)
      ? `https://www.wikidata.org/wiki/${wikidataId.toUpperCase()}`
      : undefined;

  const verifiedHours =
    (input.openingHours && input.openingHours.trim()) ||
    providerFacts?.openingHours ||
    undefined;

  const accessibilityTags: string[] = [];
  const wheelchairVal = (input.wheelchair || providerFacts?.wheelchair || '').toLowerCase();
  if (wheelchairVal === 'yes') {
    accessibilityTags.push('Wheelchair accessible (OSM)');
  } else if (wheelchairVal === 'limited') {
    accessibilityTags.push('Limited step-free access (OSM)');
  }
  const outdoorVal = (input.outdoorSeating || providerFacts?.outdoorSeating || '').toLowerCase();
  if (outdoorVal === 'yes') {
    accessibilityTags.push('Outdoor seating');
  }
  const cuisineVal = (input.cuisine || providerFacts?.cuisine || '').trim();
  if (cuisineVal) {
    accessibilityTags.push(
      `Cuisine: ${cuisineVal.replace(/;/g, ', ').replace(/_/g, ' ')}`
    );
  }

  const hasProviderEvidence = Boolean(
    effectiveCoords ||
      effectiveAddress ||
      osmUrl ||
      wikidataUrl ||
      verifiedOfficialUrl ||
      verifiedHours ||
      (input.providerSource && input.providerSource !== 'unknown')
  );

  const tier: ResolutionMatchTier = hasProviderEvidence
    ? 'dynamic_provider_enriched'
    : 'honest_unmatched_fallback';

  // Grounded short summary: prefer Wikidata entity description or non-boilerplate provider description
  const cleanInputDesc = (input.description || '').trim();
  const wikidataDesc = (providerFacts?.wikidataDescription || '').trim();

  let shortSummary: string;
  if (wikidataDesc) {
    const capitalized = wikidataDesc.charAt(0).toUpperCase() + wikidataDesc.slice(1);
    shortSummary = capitalized.endsWith('.')
      ? `${capitalized} Located in ${localityInfo.neighbourhood}, Cape Town.`
      : `${capitalized}. Located in ${localityInfo.neighbourhood}, Cape Town.`;
  } else if (
    cleanInputDesc &&
    !cleanInputDesc.toLowerCase().startsWith('real place located in')
  ) {
    shortSummary = cleanInputDesc;
  } else {
    shortSummary = `${mappedType.subcategory} in ${localityInfo.neighbourhood} (${localityInfo.region}), resolved dynamically from live Cape Town map data.`;
  }

  const whatToExpect: string[] = [
    effectiveAddress
      ? `Verified location: ${effectiveAddress}.`
      : `Situated in ${localityInfo.neighbourhood} within ${localityInfo.region}.`,
  ];

  if (accessibilityTags.length > 0) {
    whatToExpect.push(`Open-data venue attributes: ${accessibilityTags.join(' · ')}.`);
  } else {
    whatToExpect.push(
      `Plan roughly ${mappedType.typicalDuration.label.replace(' (typical)', '')} here and pair with nearby stops in ${localityInfo.neighbourhood} to keep travel legs short.`
    );
  }

  const missingUnverifiedFields: string[] = [];
  if (!verifiedHours) missingUnverifiedFields.push('opening hours');
  if (!verifiedCost.verifiedPriceNote) missingUnverifiedFields.push('exact prices');

  const honestVerificationNotice =
    missingUnverifiedFields.length > 0
      ? `Live open-data record: ${missingUnverifiedFields.join(' and ')} are not listed in public map metadata—confirm directly with the venue before visiting.`
      : 'Verified from live open map & planner metadata.';

  whatToExpect.push(honestVerificationNotice);

  const dynamicMedia: RetrievedDestinationImage[] = [
    ...(cached?.venuePhotos || []),
    ...(cached?.venuePhotos?.length === 0 && cached?.localityContextPhoto
      ? [cached.localityContextPhoto]
      : []),
  ];

  const attributionSources = ['© OpenStreetMap contributors'];
  if (wikidataUrl) attributionSources.push('Wikidata (CC0)');
  if (dynamicMedia.length > 0) attributionSources.push('Wikimedia Commons');

  const verifiedFacts: DynamicVerifiedFactsSummary = {
    name: input.name.trim(),
    categoryLabel: mappedType.subcategory,
    neighbourhood: localityInfo.neighbourhood,
    region: localityInfo.region,
    address: effectiveAddress,
    coordinates: effectiveCoords,
    officialUrl: verifiedOfficialUrl,
    bookingUrl:
      input.bookingUrl && /^https?:\/\//i.test(input.bookingUrl)
        ? input.bookingUrl
        : undefined,
    osmUrl,
    wikidataUrl,
    phone: input.phone || providerFacts?.phone || undefined,
    verifiedOpeningHours: verifiedHours,
    verifiedCostNote: verifiedCost.verifiedPriceNote,
    accessibilityTags,
    providerAttribution: attributionSources.join(' · '),
  };

  const contextualGuidance: DynamicContextualGuidance = {
    shortSummary,
    atmosphereLabel: `${localityInfo.neighbourhood} · Live Open-Data Place`,
    whatToExpect,
    typicalDurationLabel: mappedType.typicalDuration.label,
    honestVerificationNotice,
  };

  const practicalNotes: string[] = [honestVerificationNotice];
  if (osmUrl) {
    practicalNotes.push('Source geometry and street context verified via OpenStreetMap.');
  }

  const areaPromptClause =
    localityInfo.plannerAreaToken && localityInfo.plannerAreaToken !== 'Cape Town'
      ? ` in ${localityInfo.plannerAreaToken}`
      : ' in Cape Town';

  const synthesizedDestination: CapeTownDestination = {
    id: `dynamic-${cacheKey.replace(/[^a-z0-9-]+/gi, '-')}`,
    backendOptionIds: input.optionId ? [input.optionId] : undefined,
    name: input.name.trim(),
    category: mappedType.category,
    subcategory: mappedType.subcategory,
    entityKind: mappedType.entityKind,
    region: localityInfo.region,
    neighbourhood: localityInfo.neighbourhood,
    plannerAreaToken: localityInfo.plannerAreaToken,
    facts: {
      address: effectiveAddress,
      coordinates: effectiveCoords,
      recommendedDuration: mappedType.typicalDuration,
      costClassification: verifiedCost.tier,
      isFree: verifiedCost.isFree,
      verifiedPriceNote: verifiedCost.verifiedPriceNote,
      openingHours: verifiedHours,
      hoursSourceNote: verifiedHours
        ? 'Reported in OpenStreetMap tags'
        : 'Not listed in open map data — verify directly with venue',
      setting: mappedType.setting,
      accessibilityNote:
        accessibilityTags.length > 0 ? accessibilityTags.join(' · ') : undefined,
      practicalNotes,
      officialUrl: verifiedOfficialUrl || osmUrl,
      bookingUrl: verifiedFacts.bookingUrl,
      verifiedAt: 'Live open data',
    },
    editorial: {
      shortDescription: shortSummary,
      longDescription: `${shortSummary} Dayform resolved this place dynamically beyond its 85 curated entries using ${verifiedFacts.providerAttribution}, keeping verified map facts distinct from editorial assumptions.`,
      atmosphere: `${localityInfo.neighbourhood} · ${mappedType.subcategory}`,
      whatToExpect,
      whyWorthVisiting: `Fits an outing around ${localityInfo.neighbourhood} and connects cleanly with nearby places in ${localityInfo.region}.`,
      bestTimeOfDay: 'anytime',
      honestCaveat: honestVerificationNotice,
    },
    experienceTags: [
      localityInfo.neighbourhood,
      mappedType.subcategory,
      'Live Discovered',
      ...accessibilityTags.slice(0, 1),
    ],
    moods: [],
    media: dynamicMedia.map(convertRetrievedImageToDestinationMedia),
    nearbyIds: [],
    suggestedPlanPrompt: `Visit ${input.name.trim()}${areaPromptClause} and pair it with nearby stops`,
  };

  const nameAndCatLower = `${input.name} ${input.category || ''} ${input.subcategoryHint || ''} ${cleanInputDesc}`.toLowerCase();
  const isEventOrSocialVenue = /\b(shisanyama|chesa\s*nyama|braai|live.?music|dj|lifestyle|club|theatre|cinema|amphitheatre|concert)\b/.test(
    nameAndCatLower
  );
  const isCommunityArtsOrStudio = /\b(arts?\s+cent(?:re|er)|cultural\s+cent(?:re|er)|studio|ceramics|gallery|community\s+(?:cent(?:re|er)|hub|hall|and\s+social\s+justice\s+(?:cent(?:re|er)|hub))|multi-?purpose\s+community|civic\s+(?:cent(?:re|er)|hall))\b/.test(
    nameAndCatLower
  );
  const isOutdoorMemorial = /\b(memorial|monument|park|reserve|garden|beach|viewpoint)\b/.test(
    nameAndCatLower
  );
  const hasUsefulVisitorInfo = Boolean(
    verifiedHours ||
      verifiedOfficialUrl ||
      input.officialGuidanceNote ||
      cleanInputDesc.length > 20 ||
      accessibilityTags.length > 0
  );

  const visitModeCategory: VisitorAccessCategory = isCommunityArtsOrStudio
    ? 'community_arranged'
    : isOutdoorMemorial
      ? 'public_memorial_outdoor'
      : isEventOrSocialVenue
        ? 'event_led'
        : hasUsefulVisitorInfo
          ? 'independent'
          : 'info_unavailable';

  const visitMode =
    visitModeCategory === 'community_arranged'
      ? 'Community / cultural centre (independent visit or arranged workshops & resident-led experiences)'
      : visitModeCategory === 'public_memorial_outdoor'
        ? 'Public outdoor memorial / space (independent visit; local historians add deeper context)'
        : visitModeCategory === 'event_led'
          ? 'Event-led & social venue (experience varies by programme)'
          : visitModeCategory === 'independent'
            ? 'Independently accessible destination'
            : 'Visitor access details unavailable in open data';

  const scheduleGuidance = verifiedHours
    ? `Hours listed in open map data: ${verifiedHours}. Confirm event or public-holiday variations directly with the venue.`
    : visitModeCategory === 'event_led'
      ? 'Event-led schedule — operating hours and lineups vary by day. Check official venue channels before travelling.'
      : 'Operating hours are unavailable in public open map data — confirm directly with the venue before setting out.';

  const transitHint = buildTransportAccessHint(localityInfo.neighbourhood, accessibilityTags);
  const officialGuidanceNote =
    (input.officialGuidanceNote && input.officialGuidanceNote.trim()) ||
    (providerFacts?.officialGuidanceNote && providerFacts.officialGuidanceNote.trim()) ||
    undefined;
  const officialGuidanceSource = officialGuidanceNote
    ? (input.officialGuidanceSource && input.officialGuidanceSource.trim()) ||
      (providerFacts?.officialGuidanceSource && providerFacts.officialGuidanceSource.trim()) ||
      verifiedOfficialUrl ||
      osmUrl ||
      'Venue record'
    : undefined;
  const practicalTimingNote =
    'Venue-specific safety and visitor advisories are unavailable in open data. Missing advisories are not a safety guarantee, and Dayform never assigns blanket safe/unsafe ratings to neighbourhoods.';

  const visitorContext: DynamicVisitorContext = {
    visitModeCategory,
    visitMode,
    scheduleGuidance,
    transportAndAccess: transitHint,
    practicalTimingNote,
    officialGuidanceNote,
    officialGuidanceSource,
    safetyInfoStatus: officialGuidanceNote ? 'official_guidance_attributed' : 'unavailable',
  };

  synthesizedDestination.visitorContext = visitorContext;

  return {
    cacheKey,
    tier,
    isCurated: false,
    enrichmentStatus: status,
    curatedDestination: null,
    destination: synthesizedDestination,
    dynamicMedia,
    verifiedFacts,
    contextualGuidance,
    visitorContext,
  };
}

function buildTransportAccessHint(neighbourhood: string, accessibilityTags: string[]): string {
  const low = neighbourhood.toLowerCase();
  const parts: string[] = [];
  if (['khayelitsha', 'mitchells plain'].includes(low)) {
    parts.push('Served by MyCiTi N2 Express (D01/D03), Golden Arrow, and Metrorail Central Line (check live service status before relying on rail).');
  } else if (['langa', 'bonteheuwel', 'heideveld', 'nyanga', 'philippi'].includes(low)) {
    parts.push('Served by Golden Arrow commuter bus, Metrorail Central Line corridors, and ride-hail along main arterial roads.');
  } else if (['gugulethu', 'athlone', 'delft', 'elsies river', 'belhar'].includes(low)) {
    parts.push('Accessible via Golden Arrow bus corridors, minibus taxi routes, and ride-hail along main roads.');
  } else {
    parts.push('Check Dayform’s transport leg options (walk, MyCiTi, Metrorail, Golden Arrow, or ride-hail) for your starting point.');
  }
  if (accessibilityTags.some((t) => t.toLowerCase().includes('wheelchair'))) {
    parts.push(accessibilityTags.find((t) => t.toLowerCase().includes('wheelchair'))!);
  }
  return parts.join(' ');
}

/**
 * Synchronous, zero-latency resolution following Phase 3 priority:
 * 1. Exact curated catalogue identifier (`id`)
 * 2. Exact existing backend/provider identifier (`backendOptionIds`)
 * 3. Verified canonical destination name & alias + strict locality/coordinate check
 * 4. Cached dynamic provider record (if already in memory/localStorage cache)
 * 5. Immediate non-blocking dynamic/unmatched profile while async enrichment runs
 */
export function resolveDestinationImmediate(
  input: ResolvableDestinationInput,
  catalogue: readonly CapeTownDestination[]
): ResolvedDestinationProfile {
  const cleanName = (input.name || '').trim() || 'Unnamed Stop';

  // Priority 1: Exact curated catalogue identifier
  if (input.catalogueId && input.catalogueId.trim()) {
    const byCatId = catalogue.find(
      (d) => d.id.toLowerCase() === input.catalogueId!.trim().toLowerCase()
    );
    if (byCatId) {
      return {
        cacheKey: buildDestinationCacheKey({ catalogueId: byCatId.id, name: byCatId.name }),
        tier: 'exact_catalogue_id',
        isCurated: true,
        enrichmentStatus: 'curated',
        curatedDestination: byCatId,
        destination: byCatId,
        dynamicMedia: [],
        verifiedFacts: null,
        contextualGuidance: null,
        visitorContext: null,
      };
    }
  }

  // Priority 2: Exact backend/provider option UUID in curated catalogue
  if (input.optionId && input.optionId.trim()) {
    const cleanOpt = input.optionId.trim().toLowerCase();
    const byOptionId = catalogue.find((d) =>
      d.backendOptionIds?.some((id) => id.toLowerCase() === cleanOpt)
    );
    if (byOptionId && isGeographicMatchForCatalogueEntry(input, byOptionId)) {
      return {
        cacheKey: buildDestinationCacheKey({
          catalogueId: byOptionId.id,
          name: byOptionId.name,
        }),
        tier: 'exact_provider_id',
        isCurated: true,
        enrichmentStatus: 'curated',
        curatedDestination: byOptionId,
        destination: byOptionId,
        dynamicMedia: [],
        verifiedFacts: null,
        contextualGuidance: null,
        visitorContext: null,
      };
    }
  }

  // Priority 3: Verified canonical name or alias + strict locality & coordinate verification
  const normInputName = normalizePlaceIdentity(cleanName);
  if (normInputName) {
    for (const candidate of catalogue) {
      const candidateNames = [candidate.name, ...(candidate.aliases || [])].map(
        normalizePlaceIdentity
      );
      if (
        candidateNames.includes(normInputName) &&
        isGeographicMatchForCatalogueEntry(input, candidate)
      ) {
        return {
          cacheKey: buildDestinationCacheKey({
            catalogueId: candidate.id,
            name: candidate.name,
          }),
          tier: 'verified_canonical_name',
          isCurated: true,
          enrichmentStatus: 'curated',
          curatedDestination: candidate,
          destination: candidate,
          dynamicMedia: [],
          verifiedFacts: null,
          contextualGuidance: null,
          visitorContext: null,
        };
      }
    }
  }

  // Priority 4 & 5: Out-of-catalogue destination (check cache synchronously first)
  const localityHint = inferCapeTownLocality(input.address, input.location, cleanName);
  const cacheKey = buildDestinationCacheKey({
    providerId: input.optionId,
    osmId: input.osmId,
    wikidataId: input.wikidataId,
    name: cleanName,
    locality:
      localityHint.matchedExplicitSuburb ||
      (localityHint.neighbourhood !== 'Cape Town' ? localityHint.neighbourhood : input.location),
    coordinates: input.coordinates,
  });

  const cached = getCachedDestinationEnrichment(cacheKey);
  if (cached) {
    return buildDynamicProfile(
      { ...input, name: cleanName },
      cacheKey,
      cached,
      'cached'
    );
  }

  return buildDynamicProfile(
    { ...input, name: cleanName },
    cacheKey,
    null,
    'pending'
  );
}

/**
 * Asynchronous non-blocking enrichment for destinations outside the 85-entry
 * curated catalogue. Dedupes in-flight requests, bounds external concurrency to 2,
 * queries OpenStreetMap Nominatim + Wikidata + Wikimedia Commons, and caches results.
 */
export async function enrichDestinationAsync(
  input: ResolvableDestinationInput,
  catalogue: readonly CapeTownDestination[],
  options?: {
    allowLocalityContextFallback?: boolean;
    timeoutMs?: number;
    apiBaseUrl?: string;
    signal?: AbortSignal;
    fetchImpl?: typeof fetch;
  }
): Promise<ResolvedDestinationProfile> {
  const immediate = resolveDestinationImmediate(input, catalogue);
  if (immediate.isCurated || immediate.enrichmentStatus === 'cached') {
    return immediate;
  }
  if (options?.signal?.aborted) {
    return immediate;
  }

  const cacheKey = immediate.cacheKey;
  const localityHint = inferCapeTownLocality(input.address, input.location, input.name);

  try {
    const cachedRecord = await resolveWithInFlightDedupe(cacheKey, () =>
      enrichmentLimiter(async () => {
        if (options?.signal?.aborted) {
          throw new Error('aborted');
        }
        let osmFacts: DynamicPlaceProviderFacts | null = null;
        const needsOsmLookup =
          !input.coordinates ||
          !isWithinGreaterCapeTown(input.coordinates) ||
          (!input.wikidataId && !input.officialUrl && !input.officialGuidanceNote);

        if (needsOsmLookup) {
          osmFacts = await lookupOpenStreetMapPlaceFacts({
            name: input.name,
            locality:
              localityHint.matchedExplicitSuburb ||
              (localityHint.neighbourhood !== 'Cape Town'
                ? localityHint.neighbourhood
                : input.location),
            timeoutMs: options?.timeoutMs,
            apiBaseUrl: options?.apiBaseUrl,
            fetchImpl: options?.fetchImpl,
          });
        }
        if (options?.signal?.aborted) {
          throw new Error('aborted');
        }

        const effectiveCoordinates =
          (input.coordinates && isWithinGreaterCapeTown(input.coordinates)
            ? input.coordinates
            : null) ??
          osmFacts?.coordinates ??
          null;

        const effectiveLocality =
          osmFacts?.neighbourhood ||
          (localityHint.neighbourhood !== 'Cape Town'
            ? localityHint.neighbourhood
            : input.location || 'Cape Town');

        const effectiveWikidataId = input.wikidataId || osmFacts?.wikidataId || null;

        const imageResult = await retrieveDynamicDestinationImagery({
          name: input.name,
          locality: effectiveLocality,
          address: osmFacts?.address || input.address,
          coordinates: effectiveCoordinates,
          wikidataId: effectiveWikidataId,
          wikimediaCommonsTag: input.wikimediaCommonsTag,
          allowLocalityContextFallback: options?.allowLocalityContextFallback ?? false,
          timeoutMs: options?.timeoutMs,
          signal: options?.signal,
          fetchImpl: options?.fetchImpl,
        });

        const mergedFacts: DynamicPlaceProviderFacts | null =
          osmFacts || imageResult.wikidataFacts || input.officialGuidanceNote
            ? {
                provider:
                  osmFacts && imageResult.wikidataFacts
                    ? 'combined'
                    : osmFacts
                      ? 'openstreetmap'
                      : imageResult.wikidataFacts
                        ? 'wikidata'
                        : 'dayform_api',
                osmId: osmFacts?.osmId || input.osmId || undefined,
                osmUrl: osmFacts?.osmUrl,
                wikidataId:
                  imageResult.wikidataFacts?.wikidataId ||
                  osmFacts?.wikidataId ||
                  input.wikidataId ||
                  undefined,
                wikidataDescription: imageResult.wikidataFacts?.description,
                address: osmFacts?.address || input.address || undefined,
                neighbourhood: osmFacts?.neighbourhood || effectiveLocality || undefined,
                coordinates:
                  effectiveCoordinates || imageResult.wikidataFacts?.coordinates || undefined,
                officialUrl:
                  osmFacts?.officialUrl ||
                  imageResult.wikidataFacts?.officialUrl ||
                  input.officialUrl ||
                  undefined,
                openingHours: osmFacts?.openingHours || input.openingHours || undefined,
                phone: osmFacts?.phone || input.phone || undefined,
                wheelchair: osmFacts?.wheelchair || input.wheelchair || undefined,
                outdoorSeating: osmFacts?.outdoorSeating || input.outdoorSeating || undefined,
                cuisine: osmFacts?.cuisine || input.cuisine || undefined,
                osmCategoryLabel: osmFacts?.osmCategoryLabel,
                officialGuidanceNote:
                  input.officialGuidanceNote || osmFacts?.officialGuidanceNote || undefined,
                officialGuidanceSource:
                  input.officialGuidanceSource || osmFacts?.officialGuidanceSource || undefined,
              }
            : null;

        // Never persist a 24-hour negative cache entry when MediaWiki throttled or failed.
        if (imageResult.transientFailure && imageResult.venuePhotos.length === 0) {
          return {
            cacheKey,
            status: mergedFacts ? 'resolved' : 'empty',
            venuePhotos: [],
            localityContextPhoto: imageResult.localityContextPhoto,
            providerFacts: mergedFacts,
            cachedAt: Date.now(),
            expiresAt: Date.now(),
            lastAccessedAt: Date.now(),
          };
        }

        return setCachedDestinationEnrichment({
          cacheKey,
          venuePhotos: imageResult.venuePhotos,
          localityContextPhoto: imageResult.localityContextPhoto,
          providerFacts: mergedFacts,
        });
      })
    );

    return buildDynamicProfile(
      input,
      cacheKey,
      cachedRecord,
      cachedRecord.status === 'resolved' ? 'enriched' : 'fallback'
    );
  } catch {
    return buildDynamicProfile(input, cacheKey, null, 'fallback');
  }
}

const LOCALITY_SCOPE_MEMBERS: Record<string, readonly string[]> = {
  'cape town cbd': ['cape town cbd', 'city bowl', 'cbd', 'foreshore', 'de waterkant', 'bo-kaap', 'gardens'],
  'city bowl': ['city bowl', 'cape town cbd', 'cbd', 'gardens', 'tamboerskloof', 'bo-kaap', 'de waterkant', 'foreshore', 'oranjezicht', 'vredehoek', 'higgovale'],
  khayelitsha: ['khayelitsha', 'ilitha park', 'harare', 'makhaza', 'site b', 'site c', 'kuyasa'],
  'mitchells plain': ['mitchells plain', 'westridge', 'rocklands', 'portlands', 'lentegeur', 'strandfontein', 'mnandi'],
  athlone: ['athlone', 'gatesville', 'rylands', 'crawford', 'bridgetown'],
  gugulethu: ['gugulethu'],
  langa: ['langa'],
  nyanga: ['nyanga', 'crossroads'],
  philippi: ['philippi', 'philippi east', 'philippi village', 'browns farm'],
  delft: ['delft', 'delft south', 'voorbrug'],
  bonteheuwel: ['bonteheuwel'],
  manenberg: ['manenberg'],
  'hanover park': ['hanover park'],
  heideveld: ['heideveld'],
  'grassy park': ['grassy park', 'lotus river'],
  'kalk bay': ['kalk bay', 'st james'],
  noordhoek: ['noordhoek'],
  'cape flats': [
    'cape flats', 'langa', 'gugulethu', 'khayelitsha', 'nyanga', 'crossroads',
    'mitchells plain', 'athlone', 'gatesville', 'rylands', 'philippi',
    'delft', 'bonteheuwel', 'manenberg', 'hanover park', 'heideveld',
    'elsies river', 'belhar', 'grassy park', 'lotus river',
  ],
};

/**
 * Verifies whether a resolved destination genuinely belongs inside a user-selected
 * Cape Town locality boundary — rejecting cross-border neighbours (e.g. Pinelands
 * when browsing Athlone, or Cape Town International Airport when browsing Gugulethu).
 */
export function doesDestinationMatchLocalityScope(
  dest: {
    neighbourhood: string;
    region?: string;
    facts: { address?: string; coordinates?: { lat: number; lng: number } };
  },
  requestedLocality: string,
  requestedLocalityCoords?: { lat: number; lng: number } | null
): boolean {
  const normReq = normalizePlaceIdentity(requestedLocality);
  if (!normReq || normReq === 'cape town' || normReq === 'all') {
    return true;
  }

  const destSuburb = normalizePlaceIdentity(dest.neighbourhood || '');
  const destAddr = normalizePlaceIdentity(dest.facts.address || '');
  const coords = dest.facts.coordinates;

  // Reject airport POIs unless the user explicitly asked for the airport.
  if (
    !normReq.includes('airport') &&
    (destSuburb.includes('international airport') || destAddr.includes('international airport'))
  ) {
    return false;
  }

  const members = LOCALITY_SCOPE_MEMBERS[normReq];
  if (members) {
    const memberMatch = members.some((m) => {
      const nm = normalizePlaceIdentity(m);
      return destSuburb === nm || destSuburb.includes(nm);
    });
    if (memberMatch) {
      return true;
    }
    // Check address only when destination neighbourhood itself is generic "cape town"
    if (
      (!destSuburb || destSuburb === 'cape town') &&
      members.some((m) => destAddr.includes(normalizePlaceIdentity(m)))
    ) {
      return true;
    }
    // If destination explicitly belongs to a different known suburb, reject it
    if (destSuburb && destSuburb !== 'cape town') {
      return false;
    }
  } else {
    if (destSuburb && (destSuburb === normReq || destSuburb.includes(normReq) || normReq.includes(destSuburb))) {
      return true;
    }
    if ((!destSuburb || destSuburb === 'cape town') && destAddr.includes(normReq)) {
      return true;
    }
    if (destSuburb && destSuburb !== 'cape town') {
      return false;
    }
  }

  // Fallback coordinate check only when neighbourhood is generic/missing
  if (coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lng)) {
    const anchor =
      requestedLocalityCoords ||
      CAPE_TOWN_SUBURB_CENTROIDS.find(
        (c) => normalizePlaceIdentity(c.suburb) === normReq
      );
    if (anchor) {
      const maxKm =
        'maxRadiusKm' in anchor && typeof anchor.maxRadiusKm === 'number'
          ? anchor.maxRadiusKm
          : 2.6;
      return haversineDistanceKm(coords, { lat: anchor.lat, lng: anchor.lng }) <= maxKm;
    }
  }

  return false;
}

export function getKnownCapeTownSuburbCoordinates(
  locality: string
): { lat: number; lng: number; label: string } | null {
  const norm = normalizePlaceIdentity(locality);
  if (!norm) return null;
  const hit = CAPE_TOWN_SUBURB_CENTROIDS.find(
    (c) => normalizePlaceIdentity(c.suburb) === norm
  );
  if (!hit) return null;
  return { lat: hit.lat, lng: hit.lng, label: hit.suburb };
}
