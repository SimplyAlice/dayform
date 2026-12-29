import type { CapeTownDestination } from './catalogueTypes.ts';
import { moodPhoto, placePhoto } from './capeTownMediaRegistry.ts';

/**
 * Curated Cape Town destinations — Part A (Categories 1–5):
 *   1. Landmarks & Iconic Experiences (8)
 *   2. Beaches & Coastal Experiences (9)
 *   3. Nature & Outdoor Experiences (10)
 *   4. Markets & Food Experiences (5)
 *   5. Neighbourhoods & Culture (9)
 */
export const DESTINATIONS_PART_A: CapeTownDestination[] = [
  // =========================================================================
  // 1. LANDMARKS & ICONIC EXPERIENCES (8)
  // =========================================================================
  {
    id: 'table-mountain-cableway',
    backendOptionIds: ['30000000-0000-0000-0000-000000000002'],
    aliases: ['Table Mountain', 'Table Mountain Aerial Cableway'],
    name: 'Table Mountain & Aerial Cableway',
    category: 'landmarks',
    subcategory: 'Sandstone Summit & Rotating Cableway',
    entityKind: 'public_landmark',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Tafelberg Road · Table Mountain',
    plannerAreaToken: 'City Bowl',
    cardLayout: 'feature_wide',
    facts: {
      address: '5821 Tafelberg Rd, Table Mountain, Cape Town',
      coordinates: { lat: -33.9484, lng: 18.4033 },
      recommendedDuration: { minMinutes: 120, maxMinutes: 180, label: '2–3 hours' },
      costClassification: 'moderate',
      isFree: false,
      verifiedPriceNote:
        'Dayform catalog reference from R430 return cableway; walking up via Platteklip Gorge is free (confirm live seasonal & SA ID tariffs online).',
      openingHours: '08:00 - 20:00',
      hoursSourceNote: 'First and last car shift seasonally and suspend whenever summit winds are unsafe.',
      setting: 'outdoor',
      accessibilityNote:
        'Rotating cable cars and primary upper-station viewing decks are wheelchair accessible; outer rocky trails toward Maclear’s Beacon are uneven.',
      practicalNotes: [
        'Book timed online tickets ahead on clear summer mornings to skip the lower-station queue.',
        'Pack a windproof layer even on a 30°C City Bowl afternoon — summit temperatures sit 6–10°C cooler.',
        'Check the live wind status at tablemountain.net before taking a ride up Tafelberg Road.',
      ],
      officialUrl: 'https://www.tablemountain.net',
      bookingUrl: 'https://www.tablemountain.net',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A five-minute ascent up sheer Ordovician sandstone onto a 1,086-metre fynbos plateau overlooking two oceans.',
      longDescription:
        'Standing on the western plateau of Table Mountain reorients your entire mental map of Cape Town: the City Bowl curves neatly toward Table Bay on one side, the Twelve Apostles march south toward Hout Bay on the other, and cloud ribbons form in real time along the cliff edge. Step five minutes past the main deck onto the Dassie or Agama boardwalks and the crowd drops away into wind, restios, and rock hyraxes.',
      atmosphere: 'Expansive, wind-scoured, elemental alpine fynbos',
      whatToExpect: [
        '360-degree rotating cabin floor during the steep climb past granite and sandstone faces',
        'Waymarked flat boardwalks suitable for casual shoes alongside longer ridge walks toward Maclear’s Beacon',
        'Sudden cloud shifts when the southeaster drapes the famous tablecloth over the eastern cliffs',
      ],
      whyWorthVisiting:
        'Few cities anywhere have a protected national-park plateau rising a vertical kilometre directly behind their central streets.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'High winds shut the cableway down at short notice; never rely on riding down if you hike up late in the afternoon when a southeaster is forecast.',
    },
    experienceTags: ['Panoramic views', 'Fynbos biome', 'Cableway', 'Photography', 'Iconic'],
    moods: ['sunset', 'solo', 'romantic', 'city_nature'],
    media: [
      placePhoto(
        'table-mountain-cableway',
        'Table Mountain Aerial Cableway ascending above the City Bowl',
        'Table Mountain Aerial Cableway cabin climbing toward the upper sandstone cliff station in Cape Town'
      ),
      placePhoto(
        'table-mountain',
        'Table Mountain massif viewed across Table Bay',
        'Full north face of Table Mountain, Devil’s Peak, and Lion’s Head under clear blue Cape Town sky'
      ),
    ],
    nearbyIds: ['lions-head', 'signal-hill', 'kloof-street-house'],
    suggestedPlanPrompt:
      'A clear morning trip up Table Mountain Aerial Cableway followed by a relaxed lunch in Gardens under R750',
  },
  {
    id: 'lions-head',
    backendOptionIds: ['30000000-0000-0000-0000-000000000005'],
    aliases: ["Lion's Head", "Lion's Head Trail", 'Lions Head'],
    name: "Lion's Head",
    category: 'landmarks',
    subcategory: 'Spiral Mountain Trail & 360° Peak',
    entityKind: 'natural_reserve',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Signal Hill Road · Between City Bowl & Camps Bay',
    plannerAreaToken: 'City Bowl',
    facts: {
      address: 'Signal Hill Rd, Signal Hill, Cape Town',
      coordinates: { lat: -33.9365, lng: 18.3894 },
      recommendedDuration: { minMinutes: 120, maxMinutes: 180, label: '2–3 hours return' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free open-access SANParks trail.',
      openingHours: '05:00 - 20:00',
      setting: 'outdoor',
      accessibilityNote:
        'Steep gravel jeep track transitioning to rocky steps, optional steel staples/chains, and an exposed boulder scramble near the 669m summit.',
      practicalNotes: [
        'Hike in a small group at dawn or late afternoon rather than alone after dark, and carry a headlamp if staying for sunset.',
        'Take the signed roundabout detour path near the upper ridge if you prefer avoiding the vertical chain ladders.',
        'Carry at least 1 litre of water per person — there are no taps on the mountain.',
      ],
      officialUrl: 'https://www.sanparks.org/parks/table-mountain',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Cape Town’s favourite spiral climb, winding from silver trees and proteas above Sea Point to a rocky 669-metre pinnacle.',
      longDescription:
        'Because the path corkscrews completely around the peak as it climbs, Lion’s Head gives you every angle of the peninsula in a single two-hour outing: first the white coves of Clifton and Camps Bay straight below, then Robben Island floating out in Table Bay, and finally the sheer western amphitheatre of Table Mountain towering behind you.',
      atmosphere: 'Active, social at golden hour, dramatic coastal exposure',
      whatToExpect: [
        'Wide gravel warm-up slope above Sea Point before single-track sandstone steps',
        'Uninterrupted aerial sightlines down onto Clifton’s four beaches and the Twelve Apostles',
        'A lively local ritual on full-moon and clear summer mornings',
      ],
      whyWorthVisiting:
        'It delivers true mountain summit exhilaration and complete 360-degree views within fifteen minutes of downtown.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Parking along Signal Hill Road fills before 06:30 on sunny weekends, and the final rocky pitch requires grippy trainers and steady footing.',
    },
    experienceTags: ['Summit hike', 'Free outdoor', 'Sunrise & sunset', '360° views'],
    moods: ['sunset', 'free_friendly', 'solo', 'city_nature'],
    media: [
      placePhoto(
        'lions-head',
        "Lion's Head peak framed by fynbos and silver trees",
        "Lion's Head rocky peak rising above indigenous fynbos slopes in Cape Town"
      ),
      placePhoto(
        'signal-hill',
        "Lion's Head and Signal Hill ridge above the Atlantic",
        "Profile of Lion's Head and Signal Hill ridge overlooking Cape Town"
      ),
    ],
    nearbyIds: ['signal-hill', 'camps-bay-beach-tidal-pool', 'jason-bakery-green-point'],
    suggestedPlanPrompt:
      "An early morning hike up Lion's Head followed by specialty coffee and pastry in Gardens or Green Point under R220",
  },
  {
    id: 'signal-hill',
    aliases: ['Signal Hill', 'Signal Hill Viewpoint'],
    name: 'Signal Hill Ridge',
    category: 'landmarks',
    subcategory: 'Drive-Up Sunset Ridge & City Overlook',
    entityKind: 'public_landmark',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Signal Hill',
    plannerAreaToken: 'City Bowl',
    facts: {
      address: 'Signal Hill Rd, Cape Town',
      coordinates: { lat: -33.9172, lng: 18.4039 },
      recommendedDuration: { minMinutes: 45, maxMinutes: 90, label: '45–90 minutes' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free public viewpoint and parking area.',
      hoursSourceNote: 'Open public road; busiest 60 minutes before sunset.',
      setting: 'outdoor',
      accessibilityNote: 'Paved top viewing terrace adjacent to the car park is step-free.',
      practicalNotes: [
        'Arrive at least 45 minutes before sunset on Fridays and Saturdays before traffic backs up along Kloof Nek.',
        'Keep valuables out of sight and leave shortly after dusk once the main sunset crowd disperses.',
      ],
      officialUrl: 'https://www.capetown.travel',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A low fynbos spine connecting Lion’s Head to Bo-Kaap where locals bring flasks and picnic blankets to watch the Atlantic swallow the sun.',
      longDescription:
        'If you want golden-hour views across Sea Point, Green Point Stadium, and Table Bay without a climb, Signal Hill is the effortless answer. Paragliders launch off the grassy western slope on calm afternoons while the lights of the City Bowl switch on one block at a time below.',
      atmosphere: 'Breezy, golden-lit, relaxed picnic energy',
      whatToExpect: [
        'Effortless road access straight onto a 350-metre coastal ridge',
        'Tandem paragliders lifting off toward the Sea Point Promenade when winds are gentle',
        'Wide sunset horizon over the open South Atlantic',
      ],
      whyWorthVisiting:
        'Zero hiking required for one of the finest dusk panoramas in the city.',
      bestTimeOfDay: 'sunset',
      honestCaveat:
        'Traffic exiting the single dead-end ridge road right after sunset can stall for 20–30 minutes.',
    },
    experienceTags: ['Sunset viewpoint', 'Picnic', 'Free', 'Paragliding watch'],
    moods: ['sunset', 'free_friendly', 'romantic'],
    media: [
      placePhoto(
        'signal-hill',
        'Signal Hill and Lion’s Head spine above the Atlantic Seaboard',
        'Sunlit ridge of Signal Hill and Lion’s Head overlooking Cape Town neighbourhoods'
      ),
    ],
    nearbyIds: ['lions-head', 'bo-kaap-quarter', 'sea-point-promenade'],
    suggestedPlanPrompt:
      'A sunset picnic stop near Signal Hill followed by casual dinner in Gardens or Bo-Kaap under R450',
  },
  {
    id: 'cape-point',
    aliases: ['Cape Point', 'Cape Point Lighthouse'],
    name: 'Cape Point',
    category: 'landmarks',
    subcategory: 'Dramatic Ocean Promontory & Historic Lighthouse',
    entityKind: 'public_landmark',
    region: 'South Peninsula & Cape Point',
    neighbourhood: 'Cape Peninsula · Table Mountain National Park',
    plannerAreaToken: 'Cape Town',
    cardLayout: 'portrait_tall',
    facts: {
      coordinates: { lat: -34.3568, lng: 18.4974 },
      recommendedDuration: { minMinutes: 120, maxMinutes: 210, label: '2–3.5 hours' },
      costClassification: 'moderate',
      isFree: false,
      verifiedPriceNote:
        'SANParks Cape of Good Hope conservation gate tariff applies (tiered for SA residents with ID, SADC, and international visitors); optional Flying Dutchman Funicular ticket extra.',
      hoursSourceNote: 'Gate opens 06:00–18:00 (Oct–Mar) and 07:00–17:00 (Apr–Sep) — verify on SANParks.',
      setting: 'outdoor',
      accessibilityNote:
        'The Flying Dutchman Funicular provides accessible transport close to the upper lighthouse terrace; the final summit steps remain steep.',
      practicalNotes: [
        'Keep car doors locked and never carry food openly in the car park — Chacma baboons raid bags aggressively.',
        'Allow at least 75–90 minutes of driving each way from central Cape Town.',
      ],
      officialUrl: 'https://capepoint.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Two-hundred-metre sea cliffs plunging straight into churning turquoise swells at the dramatic tip of the Cape Peninsula.',
      longDescription:
        'Nothing about Cape Point feels tame. Even on a calm day in the city, wind rushes across the narrow rocky spine climbing toward the old 1859 lighthouse, while kelp beds and white surf crash against Diaz Beach far below. Walk out past the main lighthouse terrace onto the narrow cliff path toward the real lower lighthouse viewpoint to feel the full scale of the Southern Ocean.',
      atmosphere: 'Wild, cinematic, salt-whipped cliffside grandeur',
      whatToExpect: [
        'Steep paved lighthouse path (or short funicular ride) ending above 200-metre vertical sea cliffs',
        'Views across False Bay toward Hangklip on clear mornings',
        'Ostriches, bontebok, and coastal fynbos across the surrounding peninsula reserve',
      ],
      whyWorthVisiting:
        'It feels genuinely like the edge of a continent — raw ocean geography rather than a manicured monument.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Tour coaches peak between 11:00 and 14:30; enter the reserve gate before 09:00 for quiet paths.',
    },
    experienceTags: ['Peninsula day trip', 'Sea cliffs', 'Lighthouse', 'Coastal wildlife'],
    moods: ['scenic_drive', 'coastal', 'solo'],
    media: [
      placePhoto(
        'cape-point',
        'Cape Point sea cliffs jutting into the Atlantic and False Bay swells',
        'Steep rocky promontory of Cape Point rising above deep blue ocean water'
      ),
    ],
    nearbyIds: ['cape-of-good-hope', 'boulders-beach', 'simons-town-historic-mile'],
    suggestedPlanPrompt:
      'A scenic South Peninsula day out visiting Kalk Bay harbour and coastal stops for two under R900',
  },
  {
    id: 'cape-of-good-hope',
    aliases: ['Cape of Good Hope'],
    name: 'Cape of Good Hope',
    category: 'landmarks',
    subcategory: 'South-Westernmost Headland & Coastal Boardwalk',
    entityKind: 'natural_reserve',
    region: 'South Peninsula & Cape Point',
    neighbourhood: 'Cape Peninsula · Table Mountain National Park',
    plannerAreaToken: 'Cape Town',
    facts: {
      coordinates: { lat: -34.3581, lng: 18.4722 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 120, label: '1–2 hours' },
      costClassification: 'moderate',
      isFree: false,
      verifiedPriceNote: 'Included within the SANParks Cape of Good Hope conservation entry fee.',
      hoursSourceNote: 'Follows SANParks Cape of Good Hope seasonal gate hours (06:00/07:00 to 17:00/18:00).',
      setting: 'outdoor',
      practicalNotes: [
        'Instead of queueing only at the wooden sign by the car park, take the 45-minute cliff-top boardwalk linking Cape of Good Hope to Diaz Beach.',
        'Swimming is hazardous due to cold rip currents and heavy shore break.',
      ],
      officialUrl: 'https://www.sanparks.org/parks/table-mountain',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Wave-battered quartzite shelves, fur seals hauling out on dark rock ledges, and the historic maritime corner of the African continent.',
      longDescription:
        'Five minutes west of the Cape Point lighthouse tower lies the low, boulder-strewn headland that fifteenth-century navigators called the Cape of Storms. The real reward here is not the painted wooden latitude sign in the parking bay — it is climbing the rocky ridge path directly behind it, where Diaz Beach curves in a pale crescent of untouched white sand.',
      atmosphere: 'Untamed, historic, bracing sea spray',
      whatToExpect: [
        'Low coastal boardwalks and rocky ridge scrambles overlooking crashing Atlantic rollers',
        'Cape fur seals, cormorants, and occasional southern right whales offshore between July and October',
        'Direct hiking link across to Diaz Beach and Cape Point',
      ],
      whyWorthVisiting:
        'Walking the connecting cliff trail between Cape of Good Hope and Cape Point turns a quick photo stop into one of South Africa’s great short coastal walks.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Zero shade and strong UV reflection off the sea — bring sun protection and wind layers.',
    },
    experienceTags: ['Historic headland', 'Cliff walk', 'Marine wildlife', 'Peninsula'],
    moods: ['scenic_drive', 'coastal', 'city_nature'],
    media: [
      placePhoto(
        'cape-of-good-hope',
        'Rocky Atlantic shoreline at the Cape of Good Hope',
        'Waves breaking over coastal boulders at the Cape of Good Hope headland'
      ),
    ],
    nearbyIds: ['cape-point', 'cape-point-nature-reserve', 'boulders-beach'],
    suggestedPlanPrompt:
      'An outdoor coastal adventure along False Bay and the peninsula with a seafood lunch stop under R700',
  },
  {
    id: 'chapmans-peak-drive',
    aliases: ["Chapman's Peak Drive", "Chapman's Peak", 'Chappies'],
    name: "Chapman's Peak Drive",
    category: 'landmarks',
    subcategory: 'Cliff-Carved Coastal Toll Route',
    entityKind: 'public_landmark',
    region: 'South Peninsula & Cape Point',
    neighbourhood: 'Between Hout Bay & Noordhoek',
    plannerAreaToken: 'Cape Town',
    facts: {
      coordinates: { lat: -34.0867, lng: 18.3596 },
      recommendedDuration: { minMinutes: 30, maxMinutes: 75, label: '30–75 minutes with pull-offs' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote:
        'Standard toll tariff applies for motor vehicles; free day-pass turnaround up to the designated picnic viewpoints from the Hout Bay side (confirm live status & tariff at chapmanspeakdrive.co.za).',
      hoursSourceNote: 'Open 24 hours subject to rockfall or high-wind weather closures.',
      setting: 'outdoor',
      practicalNotes: [
        'Always check chapmanspeakdrive.co.za before setting off — heavy winter rain or gale winds temporarily close the pass.',
        'Drive north-to-south (Hout Bay toward Noordhoek) to sit on the ocean-side lane with easiest pull-off access.',
      ],
      officialUrl: 'https://www.chapmanspeakdrive.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Nine kilometres and 114 curves engineered straight into red sandstone cliffs suspended above the Atlantic.',
      longDescription:
        'Locals simply call it Chappies. Cut into near-vertical rock faces between Hout Bay’s fishing harbour and the wide white sweep of Noordhoek Beach, every stone lay-by opens a wider frame of deep indigo water below and overhanging rock canopies above. Stop at the main midpoint lookout an hour before sunset when the red cliffs glow copper.',
      atmosphere: 'Cinematic coastal engineering, dramatic vertical drop-offs',
      whatToExpect: [
        'Stone-walled viewing bays overlooking Hout Bay, the Sentinel peak, and Noordhoek’s 8km shoreline',
        'Road cyclists and classic cars cruising the curves on calm weekend mornings',
        'Seamless link between Hout Bay markets and Noordhoek’s farm village',
      ],
      whyWorthVisiting:
        'Even if you have lived in Cape Town for years, rounding the midpoint bend toward Noordhoek still catches your breath.',
      bestTimeOfDay: 'sunset',
      honestCaveat:
        'Closures after heavy winter storms are non-negotiable; keep Ou Kaapse Weg in mind as the inland detour.',
    },
    experienceTags: ['Scenic drive', 'Sunset pull-offs', 'Coastal cliffs', 'Cycling'],
    moods: ['scenic_drive', 'sunset', 'romantic', 'coastal'],
    media: [
      placePhoto(
        'chapmans-peak',
        "Chapman's Peak Drive cut into the cliff face above the Atlantic",
        "Curving coastal road of Chapman's Peak Drive carved into steep mountainside above blue ocean"
      ),
      placePhoto(
        'hout-bay',
        'View back across Hout Bay and the Sentinel from Chapman’s Peak',
        'Bay and mountain panorama looking over Hout Bay from Chapman’s Peak slopes'
      ),
    ],
    nearbyIds: ['bay-harbour-market', 'noordhoek-long-beach', 'llandudno-beach'],
    suggestedPlanPrompt:
      'A late-afternoon coastal drive and oceanfront dinner along the Atlantic Seaboard for two under R950',
  },
  {
    id: 'companys-garden',
    backendOptionIds: ['30000000-0000-0000-0000-000000000004'],
    aliases: ["Company's Garden", 'Companys Garden'],
    name: "Company's Garden",
    category: 'landmarks',
    subcategory: 'Historic Heritage Park & Museum Avenue',
    entityKind: 'public_landmark',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Central City Bowl / Gardens',
    plannerAreaToken: 'Gardens',
    facts: {
      address: '19 Queen Victoria St, Cape Town City Centre',
      coordinates: { lat: -33.9275, lng: 18.4167 },
      recommendedDuration: { minMinutes: 45, maxMinutes: 90, label: '45–90 minutes' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free public park entry.',
      openingHours: '07:00 - 18:00',
      setting: 'outdoor',
      accessibilityNote: 'Broad, flat, paved oak-lined central avenue suitable for wheelchairs and strollers.',
      practicalNotes: [
        'Pairs effortlessly with the Iziko South African National Gallery and South African Museum directly on its lawns.',
        'Best visited during daylight hours when museum visitors, office workers, and students fill the benches.',
      ],
      officialUrl: 'https://www.capetown.gov.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A seventeenth-century pear-tree and oak avenue creating a quiet green spine right through civic Cape Town.',
      longDescription:
        'Originally planted in the 1650s as a watering and produce garden, Company’s Garden is today the calmest pedestrian shortcut between downtown Bree Street and leafy Gardens. Squirrels dart across brick paths beneath towering trees, rose beds frame views up toward Table Mountain, and three major museums sit directly along its edges.',
      atmosphere: 'Dappled oak shade, historic civic calm, easy walking',
      whatToExpect: [
        'Centuries-old botanical specimens including South Africa’s oldest cultivated Saffron Pear tree',
        'Direct step-free access to Iziko galleries, rose garden, aviary, and outdoor tea terrace',
        'Framed sightlines straight up toward Table Mountain behind historic gables',
      ],
      whyWorthVisiting:
        'An effortless, zero-cost breathing space that stitches downtown coffee stops to Gardens’ museum precinct.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Stick to daytime opening hours (07:00–18:00); the surrounding civic streets empty out after business hours.',
    },
    experienceTags: ['Free park', 'Heritage trees', 'Walkable', 'Museum precinct'],
    moods: ['free_friendly', 'slow_morning', 'solo', 'city_nature'],
    media: [
      placePhoto(
        'companys-garden',
        "Tree-lined paths inside Company's Garden looking toward Table Mountain",
        "Sunlit botanical lawns and mature trees in Company's Garden, Cape Town"
      ),
    ],
    nearbyIds: ['iziko-sa-national-gallery', 'iziko-sa-museum-planetarium', 'the-book-lounge'],
    suggestedPlanPrompt:
      "A relaxed morning walk through Company's Garden and a museum visit with coffee in Gardens under R250",
  },
  {
    id: 'va-waterfront',
    aliases: ['The V&A Waterfront', 'V&A Waterfront', 'Victoria & Alfred Waterfront'],
    name: 'The V&A Waterfront Precinct',
    category: 'landmarks',
    subcategory: 'Working Harbour, Quaysides & Silo District',
    entityKind: 'neighbourhood_precinct',
    region: 'V&A Waterfront & Foreshore',
    neighbourhood: 'V&A Waterfront',
    plannerAreaToken: 'Waterfront',
    facts: {
      address: '19 Dock Rd, Victoria & Alfred Waterfront, Cape Town',
      coordinates: { lat: -33.9036, lng: 18.4205 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 210, label: '1.5–3.5 hours' },
      costClassification: 'varies',
      isFree: true,
      verifiedPriceNote: 'Free open quayside and Silo District walking; individual museums, cruises, and markets priced separately.',
      hoursSourceNote: 'Harbour walkways open early morning until late evening; shops typically 09:00–21:00.',
      setting: 'hybrid',
      accessibilityNote: 'Level quaysides, bascule Swing Bridge, lifts, and accessible restrooms throughout.',
      practicalNotes: [
        'Skip the indoor shopping mall corridors and walk the outer harbour edge from the Silo District across the Swing Bridge toward Nobel Square.',
        'Cape fur seals regularly sun themselves on the timber decks beside the Clock Tower.',
      ],
      officialUrl: 'https://www.waterfront.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A genuinely active Atlantic harbour where tugboats, seal platforms, grain-silo architecture, and Table Mountain share the same water.',
      longDescription:
        'Unlike sterile redeveloped docks elsewhere, the V&A still smells of sea salt and working marine rope: dry-dock cranes tower over fishing trawlers while Table Mountain rises unobstructed across the basin. Focus your time around the architectural Silo District, Watershed local design stalls, and the outer breakwaters.',
      atmosphere: 'Bustling maritime energy, safe evening strolling, harbour views',
      whatToExpect: [
        'Unobstructed views of Table Mountain mirrored in the Victoria Basin harbour water',
        'Pedestrian bascule bridge opening for passing yachts and harbour vessels',
        'Easy walking links to Zeitz MOCAA, Two Oceans Aquarium, and Oranjezicht Market at Granger Bay',
      ],
      whyWorthVisiting:
        'One of the safest, best-connected places in Cape Town for an evening harbour stroll or rainy-day combination of art and food.',
      bestTimeOfDay: 'anytime',
      honestCaveat:
        'Victoria Wharf’s indoor mall gets crowded and commercial on weekends; the Silo District and Granger Bay edge feel far more distinctive.',
    },
    experienceTags: ['Working harbour', 'Walkable', 'Evening safe', 'Architecture'],
    moods: ['after_dark', 'saturday', 'rainy_day', 'free_friendly'],
    media: [
      placePhoto(
        'va-waterfront',
        'Signal Hill and harbour quaysides at the V&A Waterfront',
        'Harbour basin, boats, Cape Wheel, and Signal Hill seen from the V&A Waterfront in Cape Town'
      ),
    ],
    nearbyIds: ['zeitz-mocaa', 'oranjezicht-city-farm-market', 'two-oceans-aquarium'],
    suggestedPlanPrompt:
      'An afternoon at the V&A Waterfront visiting Zeitz MOCAA followed by casual harbour food under R550',
  },

  // =========================================================================
  // 2. BEACHES & COASTAL EXPERIENCES (9)
  // =========================================================================
  {
    id: 'camps-bay-beach-tidal-pool',
    backendOptionIds: ['30000000-0000-0000-0000-000000000039'],
    aliases: ['Camps Bay', 'Camps Bay Beach', 'Camps Bay Tidal Pool'],
    name: 'Camps Bay Beach & Tidal Pool',
    category: 'beaches_coastal',
    subcategory: 'Palm-Lined White Sand & Granite Tidal Pool',
    entityKind: 'public_beach',
    region: 'Atlantic Seaboard',
    neighbourhood: 'Camps Bay',
    plannerAreaToken: 'Camps Bay',
    cardLayout: 'feature_wide',
    facts: {
      address: 'Victoria Rd, Camps Bay, Cape Town',
      coordinates: { lat: -33.9532, lng: 18.3773 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 150, label: '1–2.5 hours' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free public beach and tidal pool.',
      openingHours: '05:00 - 22:00',
      setting: 'outdoor',
      accessibilityNote: 'Level beachfront promenade along Victoria Road; sloped sand ramps lead onto the beach.',
      practicalNotes: [
        'Atlantic water here sits around 11–15°C even in midsummer — invigorating plunges rather than long swims.',
        'Walk to the southern end of the bay for the walled stone tidal pool, where waves break cleanly over the outer wall.',
      ],
      officialUrl: 'https://www.capetown.gov.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A wide arc of quartz sand and cold turquoise surf backed directly by the fluted buttresses of the Twelve Apostles.',
      longDescription:
        'Camps Bay’s drama comes from looking inland as much as out to sea: twelve towering sandstone buttresses catch every shift of afternoon light right behind the palm-lined lawn. Head down to the southern tidal pool in the morning for calm laps against granite boulders, or claim a low rock at dusk when the entire mountain wall turns rose-gold.',
      atmosphere: 'Sun-bleached glamour, cold Atlantic plunge, golden-hour theatre',
      whatToExpect: [
        'Broad white-sand beach with grassy picnic lawns and a historic ocean-fed tidal pool at the southern corner',
        'Direct mountain backdrop of Lion’s Head and the Twelve Apostles',
        ' lively pavement cafés across Victoria Road for post-swim coffee or sundowners',
      ],
      whyWorthVisiting:
        'Nowhere else on the peninsula pairs wide sandy beach space with such an immediate amphitheatre of sheer mountain rock.',
      bestTimeOfDay: 'sunset',
      honestCaveat:
        'When the summer southeaster blows hard, sand whips across Camps Bay; duck five minutes north to Clifton 4th for wind shelter.',
    },
    experienceTags: ['Tidal pool', 'White sand', 'Sunset', 'Twelve Apostles view'],
    moods: ['coastal', 'sunset', 'free_friendly', 'girls_day'],
    media: [
      placePhoto(
        'camps-bay',
        'Camps Bay shoreline beneath Lion’s Head and Table Mountain',
        'White-sand beach and turquoise Atlantic surf at Camps Bay with Lion’s Head rising behind'
      ),
      placePhoto(
        'twelve-apostles',
        'The Twelve Apostles mountain chain rising above Camps Bay',
        'Sandstone buttresses of the Twelve Apostles overlooking the Atlantic coastline'
      ),
    ],
    nearbyIds: ['clifton-beaches', 'grand-pavilion-camps-bay', 'pipe-track-mountain-hike'],
    suggestedPlanPrompt:
      'A sunny coastal afternoon in Camps Bay with a tidal pool swim and beachfront lunch under R500',
  },
  {
    id: 'clifton-beaches',
    aliases: ['Clifton', 'Clifton Beaches', 'Clifton 4th Beach', 'Clifton 1st to 4th'],
    name: 'Clifton Beaches (1st–4th Coves)',
    category: 'beaches_coastal',
    subcategory: 'Wind-Sheltered Granite Coves',
    entityKind: 'public_beach',
    region: 'Atlantic Seaboard',
    neighbourhood: 'Clifton',
    plannerAreaToken: 'Camps Bay',
    facts: {
      address: 'Victoria Rd, Clifton, Cape Town',
      coordinates: { lat: -33.9391, lng: 18.3771 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 180, label: '1.5–3 hours' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free public beach access via cliffside stairways.',
      hoursSourceNote: 'Open public coastline; lifeguards on duty seasonally on Clifton 4th.',
      setting: 'outdoor',
      accessibilityNote:
        'Steep narrow staircases descend from Victoria Road down to 1st, 2nd, and 3rd beaches; 4th Beach has the gentlest path via The Ridge Road but still involves steps.',
      practicalNotes: [
        'Take MyCiTi bus route 106/107/109 or ride-hail in summer — roadside parking along Victoria Road is notoriously scarce.',
        'Clifton is naturally shielded from Cape Town’s prevailing southeasterly wind by Lion’s Head.',
      ],
      officialUrl: 'https://www.capetown.travel',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Four granite-divided crescents of shell-white sand tucked below cliffside bungalows where the summer wind miraculously drops to stillness.',
      longDescription:
        'Each numbered cove at Clifton has its own personality: 1st and 2nd feel quieter and local, 3rd sits tucked tightly between giant rounded boulders, and Blue-Flag 4th Beach spreads out into calm azure water where yachts drop anchor offshore. When the rest of Cape Town is battling a 40-knot southeaster, Clifton often sits completely glassy.',
      atmosphere: 'Sheltered Mediterranean-clear coves, icy Benguela water, late golden sun',
      whatToExpect: [
        'Wind-protected white sand separated by massive sculpted Cape granite boulders',
        'Narrow garden stairways winding down between whitewashed cliffside cottages',
        'Long summer twilight lasting past 20:00 in December and January',
      ],
      whyWorthVisiting:
        'Cape Town’s single best wind-shelter hack on blustery summer beach days.',
      bestTimeOfDay: 'afternoon',
      honestCaveat:
        'No shops sit directly on the sand (aside from occasional beach vendors) and climbing back up the Victoria Road stairs takes real legwork.',
    },
    experienceTags: ['Wind-sheltered', 'Granite coves', 'Blue Flag beach', 'Free'],
    moods: ['coastal', 'sunset', 'romantic', 'girls_day', 'free_friendly'],
    media: [
      placePhoto(
        'clifton-beaches',
        'Granite boulders dividing Clifton’s four turquoise coves',
        'Aerial coastal view of Clifton beaches and rounded granite boulders in Cape Town'
      ),
    ],
    nearbyIds: ['camps-bay-beach-tidal-pool', 'the-bungalow-clifton', 'saunders-rocks-tidal-pool'],
    suggestedPlanPrompt:
      'A beach afternoon near Clifton and Camps Bay followed by sunset drinks by the ocean under R600',
  },
  {
    id: 'muizenberg-surfers-corner',
    aliases: ['Muizenberg', 'Muizenberg Beach', "Surfer's Corner"],
    name: "Muizenberg Beach & Surfer's Corner",
    category: 'beaches_coastal',
    subcategory: 'Warmer False Bay Surf & Heritage Beach Huts',
    entityKind: 'public_beach',
    region: 'False Bay & Kalk Bay',
    neighbourhood: 'Muizenberg',
    plannerAreaToken: 'Muizenberg',
    facts: {
      address: 'Beach Rd, Muizenberg, Cape Town',
      coordinates: { lat: -34.1087, lng: 18.4702 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 210, label: '1.5–3.5 hours' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free public beach; surf rentals and beachfront cafés along Surfer’s Corner priced separately.',
      setting: 'outdoor',
      accessibilityNote: 'Flat paved promenade and beachfront plaza directly behind Surfer’s Corner.',
      practicalNotes: [
        'False Bay water sits 4–6°C warmer than the Atlantic Seaboard, making Muizenberg far friendlier for actual swimming.',
        'Watch the official Shark Spotters flag system posted prominently above the promenade.',
      ],
      officialUrl: 'https://sharkspotters.org.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Long, forgiving lines of rolling False Bay whitewater, primary-coloured timber bathing boxes, and salt-stained surf cafés.',
      longDescription:
        'Muizenberg carries none of the posed polish of the Atlantic Seaboard, and that is its magic. Barefoot longboarders carry boards across the railway crossing at dawn, beginners catch sixty-metre gentle rides in warmer water, and the historic coastal walkway leads straight south along the rocks toward St James and Kalk Bay.',
      atmosphere: 'Laid-back surf village, democratic, salt-haired and friendly',
      whatToExpect: [
        'Gentle sandy-bottomed waves ideal for longboarding, bodyboarding, and swimming',
        'Row of bright red, yellow, green, and blue Victorian timber beach huts',
        'Casual coffee bars, bakeries, and surf schools lining Beach Road',
      ],
      whyWorthVisiting:
        'The warmest, friendliest beach energy in Cape Town — and the start of a memorable coastal walk to Kalk Bay.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Afternoon onshore winds chop up the surf; aim for morning glass before 11:30.',
    },
    experienceTags: ['Warmest swim', 'Surf culture', 'Beach huts', 'Coastal walk'],
    moods: ['coastal', 'saturday', 'solo', 'free_friendly'],
    media: [
      placePhoto(
        'muizenberg-beach',
        'Iconic painted Victorian beach huts on Muizenberg Beach',
        'Row of brightly painted primary-coloured wooden beach huts on the sand at Muizenberg, Cape Town'
      ),
    ],
    nearbyIds: ['muizenberg-surf-session', 'kalk-bay-coastline', 'olympia-cafe-kalk-bay'],
    suggestedPlanPrompt:
      'A relaxed morning in Muizenberg and Kalk Bay with a coastal walk and bakery lunch under R350',
  },
  {
    id: 'boulders-beach',
    aliases: ['Boulders Beach', 'Boulders Penguin Colony'],
    name: 'Boulders Beach Penguin Colony',
    category: 'beaches_coastal',
    subcategory: 'African Penguin Sanctuary & Sheltered Granite Coves',
    entityKind: 'natural_reserve',
    region: 'False Bay & Kalk Bay',
    neighbourhood: "Simon's Town",
    plannerAreaToken: 'Kalk Bay',
    facts: {
      address: "Kleintuin Rd, Simon's Town, Cape Town",
      coordinates: { lat: -34.1972, lng: 18.4513 },
      recommendedDuration: { minMinutes: 75, maxMinutes: 135, label: '1.25–2.25 hours' },
      costClassification: 'moderate',
      isFree: false,
      verifiedPriceNote:
        'SANParks Boulders conservation fee applies (bring South African ID/driver’s licence if eligible for local resident tariff; confirm live rates on SANParks).',
      hoursSourceNote: 'Seasonal SANParks hours roughly 08:00–17:00 (winter) to 07:00–19:30 (peak summer).',
      setting: 'outdoor',
      accessibilityNote:
        'Foxy Beach elevated timber viewing boardwalks are wheelchair accessible; the adjacent swimming cove involves boulders and sand.',
      practicalNotes: [
        'Your single SANParks ticket covers both the Foxy Beach viewing boardwalks AND the sheltered Boulders swimming beach next door.',
        'Check tide tables before going to swim — high tide shrinks the sandy cove between the granite rocks.',
        'Never crowd, touch, or block endangered African penguins commuting to the sea.',
      ],
      officialUrl: 'https://www.sanparks.org/parks/table-mountain',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Ancient 540-million-year-old granite boulders sheltering translucent False Bay pools and a mainland colony of endangered African penguins.',
      longDescription:
        'Between Foxy Beach and Boulders Cove, coastal milkwood thickets open onto raised boardwalks where African penguins nest, preen, and waddle down into calm jade-blue shallows. Walk the quiet Willis Walk path connecting the viewing deck to the swimming cove, where giant granite spheres block the swell and create crystal-clear tidal lagoons.',
      atmosphere: 'Crystal-clear cove water, wildlife wonder, family-friendly calm',
      whatToExpect: [
        'Close-range, barrier-protected boardwalk views of endangered African penguins at Foxy Beach',
        'Sheltered turquoise swimming coves enclosed by massive smooth granite boulders',
        'Shaded coastal milkwood footpath connecting both entrances',
      ],
      whyWorthVisiting:
        'One of very few places on earth where you can respectfully observe wild penguins along a mainland coast beneath coastal forest.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Boulders Cove reaches capacity quickly around midday in December–February, and penguins must be given wide, quiet berth.',
    },
    experienceTags: ['African penguins', 'Granite lagoon', 'SANParks', 'Marine wildlife'],
    moods: ['coastal', 'scenic_drive', 'saturday'],
    media: [
      placePhoto(
        'boulders-beach',
        'African penguins on the granite boulders of Boulders Beach',
        'African penguins standing on rounded coastal granite boulders beside turquoise water at Boulders Beach'
      ),
    ],
    nearbyIds: ['simons-town-historic-mile', 'cape-point', 'kalk-bay-village'],
    suggestedPlanPrompt:
      'A False Bay coastal day exploring Kalk Bay and nearby seaside spots with lunch under R600',
  },
  {
    id: 'llandudno-beach',
    aliases: ['Llandudno', 'Llandudno Beach'],
    name: 'Llandudno Cove',
    category: 'beaches_coastal',
    subcategory: 'Uncommercialised Amphitheatre Surf Cove',
    entityKind: 'public_beach',
    region: 'Atlantic Seaboard',
    neighbourhood: 'Llandudno',
    plannerAreaToken: 'Camps Bay',
    facts: {
      coordinates: { lat: -34.0081, lng: 18.3408 },
      recommendedDuration: { minMinutes: 75, maxMinutes: 150, label: '1.25–2.5 hours' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free public beach; zero commercial shops or restaurants in Llandudno.',
      setting: 'outdoor',
      practicalNotes: [
        'Bring your own water, coffee, and snacks — Llandudno is strictly residential with zero shops or cafés.',
        'Strong shore break and rip currents make Llandudno better for experienced surfers, boulder-hopping, and sunset picnics than casual deep swimming.',
      ],
      officialUrl: 'https://www.capetown.travel',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A secluded horseshoe of powder-fine sand framed by Little Lion’s Head, Apostle cliffs, and giant climbable granite boulders — without a single shop in sight.',
      longDescription:
        'Fifteen minutes south of Camps Bay, Victoria Road dips down into a steep residential valley with no streetlights and no retail strip. That absence of commerce keeps Llandudno feeling wonderfully unhurried: surfers wax boards by the lifeguard clubhouse, teenagers scramble through boulder caves at the northern end, and sunsets drop clean into the Atlantic.',
      atmosphere: 'Quiet, local, wild surf and sculptural boulders',
      whatToExpect: [
        'Dramatic mountain-wrapped cove completely free of beachfront billboards or traffic noise',
        'Hollow, punchy Atlantic beach-break waves watched closely by local surfers',
        'Boulder clusters at both ends that hold warm afternoon sun',
      ],
      whyWorthVisiting:
        'All the raw coastal beauty of the Atlantic Seaboard with none of the commercial bustle.',
      bestTimeOfDay: 'sunset',
      honestCaveat:
        'The lower beach car park is tiny; arrive early or use ride-hail, and respect rip-current flags.',
    },
    experienceTags: ['Secluded cove', 'Zero shops', 'Sunset boulders', 'Free'],
    moods: ['coastal', 'sunset', 'under_radar', 'romantic', 'free_friendly'],
    media: [
      placePhoto(
        'llandudno-beach',
        'Llandudno cove framed by coastal mountains and granite boulders',
        'White sandy cove and turquoise surf at Llandudno Beach surrounded by steep mountain slopes'
      ),
    ],
    nearbyIds: ['chapmans-peak-drive', 'bay-harbour-market', 'camps-bay-beach-tidal-pool'],
    suggestedPlanPrompt:
      'A quiet late-afternoon coastal escape near Camps Bay followed by relaxed dinner under R650',
  },
  {
    id: 'noordhoek-long-beach',
    aliases: ['Noordhoek Beach', 'Long Beach Noordhoek', 'Noordhoek'],
    name: 'Noordhoek Long Beach',
    category: 'beaches_coastal',
    subcategory: 'Eight-Kilometre Wild White Shoreline',
    entityKind: 'public_beach',
    region: 'South Peninsula & Cape Point',
    neighbourhood: 'Noordhoek',
    plannerAreaToken: 'Cape Town',
    facts: {
      coordinates: { lat: -34.1066, lng: 18.3536 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 150, label: '1–2.5 hours' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free public beach access.',
      setting: 'outdoor',
      practicalNotes: [
        'Walk along the busier northern access below Chapman’s Peak Drive rather than isolated central dunes late in the day.',
        'Pair with roasted coffee or bakery pastries five minutes inland at Noordhoek Farm Village.',
      ],
      officialUrl: 'https://www.capetown.travel',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'An immense, wind-swept expanse of blinding white sand stretching all the way from Chapman’s Peak to Kommetjie.',
      longDescription:
        'After the intimate coves of Clifton, Noordhoek’s sheer horizontal scale feels surreal. Sea mist drifts off wide Atlantic rollers, horses trot along the hard wet sand at low tide, and the rusting ribs of the 1900 Kakapo steamship wreck still jut quietly out of the southern dunes.',
      atmosphere: 'Vast, misty, cinematic wilderness',
      whatToExpect: [
        'Kilometres of wide open shoreline beneath the southern cliffs of Chapman’s Peak',
        'Frequent sightings of guided horse riders and surfers at the Hoek',
        'Easy pairing with Noordhoek’s leafy village cafés',
      ],
      whyWorthVisiting:
        'For pure, wide-angle coastal breathing room where city noise disappears completely.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Cold currents and heavy surf make it a walking and horse-riding beach rather than a swimming beach; stick to busier northern stretches in groups.',
    },
    experienceTags: ['Wild beach', 'Long walks', 'Shipwreck dunes', 'Free'],
    moods: ['coastal', 'scenic_drive', 'solo', 'free_friendly'],
    media: [
      placePhoto(
        'noordhoek-beach',
        'Vast white-sand sweep of Noordhoek Long Beach below Chapman’s Peak',
        'Wide white sand beach and rolling Atlantic surf at Noordhoek, Cape Town'
      ),
    ],
    nearbyIds: ['chapmans-peak-drive', 'noordhoek-beach-horse-riding', 'silvermine-nature-reserve'],
    suggestedPlanPrompt:
      'A scenic morning coastal outing and relaxed country lunch in the Southern Peninsula under R550',
  },
  {
    id: 'bloubergstrand',
    aliases: ['Bloubergstrand', 'Big Bay', 'Blouberg Beach'],
    name: 'Bloubergstrand & Big Bay',
    category: 'beaches_coastal',
    subcategory: 'Postcard Table Bay Skyline & Kitesurfing Coast',
    entityKind: 'public_beach',
    region: 'West Coast & Blouberg',
    neighbourhood: 'Bloubergstrand',
    plannerAreaToken: 'Cape Town',
    facts: {
      coordinates: { lat: -33.7972, lng: 18.4616 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 135, label: '1–2.25 hours' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free public beach and coastal walkway.',
      setting: 'outdoor',
      accessibilityNote: 'Paved beachfront walkways at Big Bay and Kleinbaai offer step-free Table Mountain views.',
      practicalNotes: [
        'Reachable directly via the dedicated MyCiTi T01 bus trunk route from Civic Centre and Waterfront.',
        'Summer afternoon southeasters fill the sky with hundreds of international kitesurfers.',
      ],
      officialUrl: 'https://www.capetown.travel',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Looking straight back across Table Bay at the classic, symmetrical silhouette of Table Mountain, Devil’s Peak, and Lion’s Head.',
      longDescription:
        'You cannot appreciate Table Mountain’s full horizontal profile while standing directly underneath it. Twenty-five minutes north along Table Bay, Bloubergstrand pulls the camera back across twelve kilometres of open ocean: rocky tidal pools frame the skyline in the foreground while kitesurfers launch ten metres into the air on windy summer afternoons.',
      atmosphere: 'Bracing sea breeze, kitesurfing spectacle, classic skyline light',
      whatToExpect: [
        'The famous across-the-bay view of Table Mountain and Robben Island',
        'World-class kitesurfing action at Dolphin Beach and Big Bay whenever the southeaster blows',
        'Sunset light painting the entire north face of Table Mountain warm orange',
      ],
      whyWorthVisiting:
        'Late afternoon light from Blouberg hits the front of Table Mountain rather than silhouetting it.',
      bestTimeOfDay: 'sunset',
      honestCaveat:
        'Summer afternoons are famously windy — bring a windbreaker if walking the beach.',
    },
    experienceTags: ['Table Mountain skyline', 'Kitesurfing', 'MyCiTi accessible', 'Free'],
    moods: ['coastal', 'sunset', 'free_friendly'],
    media: [
      placePhoto(
        'bloubergstrand',
        'Table Mountain viewed across Table Bay from Bloubergstrand',
        'Classic view of Table Mountain across ocean waves from Bloubergstrand beach'
      ),
    ],
    nearbyIds: ['sea-point-promenade', 'va-waterfront'],
    suggestedPlanPrompt:
      'A late-afternoon coastal walk and casual seafood dinner by the water in Cape Town under R500',
  },
  {
    id: 'kalk-bay-coastline',
    aliases: ['Kalk Bay Coastline', 'Dalebrook Tidal Pool', 'St James Walkway'],
    name: 'Kalk Bay Coastline & Dalebrook Tidal Pool',
    category: 'beaches_coastal',
    subcategory: 'Morning Sun Tidal Pools & Railway Sea Wall',
    entityKind: 'public_beach',
    region: 'False Bay & Kalk Bay',
    neighbourhood: 'Kalk Bay & St James',
    plannerAreaToken: 'Kalk Bay',
    facts: {
      address: 'Main Rd, Kalk Bay, Cape Town',
      coordinates: { lat: -34.1246, lng: 18.4519 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 150, label: '1–2.5 hours' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free public tidal pools and coastal walkway.',
      setting: 'outdoor',
      practicalNotes: [
        'Dalebrook faces east across False Bay, meaning sun rises directly out of the ocean over the pool wall.',
        'Use the stone underpass beneath the railway line onto Dalebrook beach, then cross Main Road for hot filter coffee and croissants.',
      ],
      officialUrl: 'https://www.capetown.gov.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'East-facing stone tidal pools where False Bay swells spill over low concrete walls while commuter trains rattle past right behind you.',
      longDescription:
        'Morning swims at Dalebrook or St James are one of Cape Town’s purest daily rituals. Because False Bay faces east, golden dawn light hits the water first here: year-round cold-water swimmers chat on the warm stone wall while waves wash clean sea water over the lip, and bakeries open two minutes away up cobbled lanes.',
      atmosphere: 'Restorative morning ritual, salt spray, historic seaside charm',
      whatToExpect: [
        'Protected stone-walled ocean swimming at Dalebrook and neighbouring St James tidal pools',
        'Flat coastal path hugging the sea wall between Muizenberg, St James, and Kalk Bay harbour',
        'Immediate proximity to independent bakeries, bookshops, and fish-and-chips counters',
      ],
      whyWorthVisiting:
        'Nothing resets a week faster than a ten-minute Dalebrook dip followed by warm sourdough across the road.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'High spring swells occasionally crash hard over the outer tidal-pool wall — check wave height before swimming.',
    },
    experienceTags: ['Tidal pool', 'Sunrise swim', 'Coastal walkway', 'Free'],
    moods: ['slow_morning', 'coastal', 'free_friendly', 'solo', 'under_radar'],
    media: [
      placePhoto(
        'kalk-bay-harbour',
        'Working fishing boats and sea wall along the Kalk Bay coastline',
        'Colourful wooden fishing boats moored inside Kalk Bay harbour against coastal mountains'
      ),
    ],
    nearbyIds: ['kalk-bay-village', 'olympia-cafe-kalk-bay', 'kalk-bay-books', 'muizenberg-surfers-corner'],
    suggestedPlanPrompt:
      'A slow morning tidal pool swim and bakery breakfast in Kalk Bay under R250',
  },
  {
    id: 'sea-point-promenade',
    backendOptionIds: [
      '30000000-0000-0000-0000-000000000003',
      '40000000-0000-0000-0000-000000000002',
    ],
    aliases: ['Sea Point Promenade', 'Sea Point Sunset Coastal Walk', 'Mouille Point Promenade'],
    name: 'Sea Point Promenade',
    category: 'beaches_coastal',
    subcategory: 'Paved Oceanfront Esplanade & Public Art Walk',
    entityKind: 'public_landmark',
    region: 'Atlantic Seaboard',
    neighbourhood: 'Sea Point & Mouille Point',
    plannerAreaToken: 'Sea Point',
    facts: {
      address: 'Beach Rd, Sea Point, Cape Town',
      coordinates: { lat: -33.918, lng: 18.385 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 120, label: '1–2 hours' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free public coastal promenade; Sea Point Pavilion swimming pool next door is ticketed.',
      openingHours: '05:00 - 22:00',
      setting: 'outdoor',
      accessibilityNote: 'Completely flat, wide paved path from Mouille Point Lighthouse to Bantry Bay — ideal for wheelchairs, strollers, and cruisers.',
      practicalNotes: [
        'Walk south-west from the red-and-white Green Point Lighthouse toward Saunders’ Rocks for the best late-afternoon light.',
        'Dozens of coffee kiosks, gelato counters, and Mojo Market sit one block inland along Regent and Beach Roads.',
      ],
      officialUrl: 'https://www.capetown.gov.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Cape Town’s liveliest shared front lawn — four flat kilometres of Atlantic sea wall where half the city walks off the afternoon.',
      longDescription:
        'More than any square or park, the Promenade is where Capetonians actually cross paths every day. Waves hammer the dolosse and kelp beds three metres from the path, dogs trot beside joggers and grandparents, public sculptures frame Lion’s Head, and the red-striped 1824 lighthouse flashes as dusk settles over the water.',
      atmosphere: 'Democratic, breezy, sociable coastal rhythm',
      whatToExpect: [
        'Four kilometres of level oceanfront path linking Mouille Point, Three Anchor Bay, Sea Point, and Bantry Bay',
        'Rotating outdoor public art installations and grassy picnic lawns',
        'Direct Atlantic sunset views with zero admission cost',
      ],
      whyWorthVisiting:
        'Effortless, free, wheelchair-friendly, and genuinely alive with local neighbourhood energy from 06:00 until dusk.',
      bestTimeOfDay: 'sunset',
      honestCaveat:
        'Little natural shade along the seawall itself — wear a cap during midday summer sun.',
    },
    experienceTags: ['Oceanfront walk', 'Wheelchair accessible', 'Free', 'Sunset'],
    moods: ['coastal', 'sunset', 'free_friendly', 'solo', 'slow_morning'],
    media: [
      placePhoto(
        'sea-point-coast',
        'Sea Point’s curving Atlantic shoreline below Signal Hill',
        'Curving coastline and promenade of Sea Point hugging the Atlantic Ocean in Cape Town'
      ),
    ],
    nearbyIds: ['green-point-urban-park', 'saunders-rocks-tidal-pool', 'mojo-market', 'atlantic-sea-kayaking'],
    suggestedPlanPrompt:
      'A sunset walk along the Sea Point Promenade followed by casual food in Sea Point under R300',
  },

  // =========================================================================
  // 3. NATURE & OUTDOOR EXPERIENCES (10)
  // =========================================================================
  {
    id: 'kirstenbosch-botanical-garden',
    backendOptionIds: ['30000000-0000-0000-0000-000000000001'],
    aliases: ['Kirstenbosch', 'Kirstenbosch Botanical Garden', 'Kirstenbosch National Botanical Garden'],
    name: 'Kirstenbosch National Botanical Garden',
    category: 'nature_outdoors',
    subcategory: 'UNESCO Cape Floristic Kingdom Slope Garden',
    entityKind: 'operating_venue',
    region: 'Southern Suburbs & Constantia',
    neighbourhood: 'Newlands / Kirstenbosch',
    plannerAreaToken: 'Kirstenbosch',
    cardLayout: 'feature_wide',
    facts: {
      address: 'Rhodes Dr, Newlands, Cape Town',
      coordinates: { lat: -33.9875, lng: 18.4327 },
      recommendedDuration: { minMinutes: 120, maxMinutes: 210, label: '2–3.5 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote:
        'Dayform catalog reference from R100 SANBI adult local tariff (tiered pricing for SA residents with ID, students, and international visitors; Boomslang walkway included in garden entry).',
      openingHours: '08:00 - 19:00',
      hoursSourceNote: 'Summer hours 08:00–19:00 (Sep–Mar); winter hours 08:00–18:00 (Apr–Aug).',
      setting: 'outdoor',
      accessibilityNote:
        'Lower gardens, Conservatory, Fragrance Garden, and the Boomslang Tree Canopy Walkway have paved wheelchair-accessible routes; upper mountain contour paths are steep.',
      practicalNotes: [
        'Picnics are welcome on the rolling lawns — pick up supplies beforehand or grab tea at the garden tearoom.',
        'Enter via Gate 1 or Gate 2 early in the morning when sunbirds and sugarbirds feed actively in the protea beds.',
      ],
      officialUrl: 'https://www.sanbi.org/gardens/kirstenbosch/',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Five hundred hectares of indigenous fynbos, ancient cycad amphitheatres, and forested ravines rising directly into the eastern cliffs of Table Mountain.',
      longDescription:
        'Set on the lush, rain-catching eastern flank of Table Mountain, Kirstenbosch feels less like a formal botanical display and more like walking straight into the Cape Floristic Kingdom. Camphor avenues planted by Cecil Rhodes open onto protea slopes alive with long-tailed sugarbirds, mountain streams run cold beneath tree ferns, and Castle Rock towers overhead.',
      atmosphere: 'Lush, tranquil, bird-filled mountain sanctuary',
      whatToExpect: [
        'Sweeping lawns for unhurried picnics beneath sheer eastern mountain buttresses',
        'Indigenous protea, restio, erica, and ancient cycad collections',
        'Included access to the curved Boomslang Tree Canopy Walkway',
      ],
      whyWorthVisiting:
        'Arguably one of the world’s great botanical settings — seamlessly blending manicured picnic lawns into wild mountain forest.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Eastern mountain shadows fall across the garden earlier than on the Atlantic coast; arrive by mid-morning or early afternoon for warm sun.',
    },
    experienceTags: ['Botanical garden', 'Picnic lawns', 'Fynbos', 'Birdlife'],
    moods: ['city_nature', 'romantic', 'slow_morning', 'saturday', 'solo'],
    media: [
      placePhoto(
        'kirstenbosch-garden',
        'Indigenous beds and eastern Table Mountain cliffs at Kirstenbosch',
        'Lush botanical beds and lawn backed by steep Table Mountain cliffs at Kirstenbosch National Botanical Garden'
      ),
      placePhoto(
        'kirstenbosch-boomslang',
        'The curved Boomslang Tree Canopy Walkway inside Kirstenbosch',
        'Curved steel and timber Boomslang canopy walkway winding above the treetops at Kirstenbosch'
      ),
    ],
    nearbyIds: ['kirstenbosch-boomslang-walkway', 'newlands-forest', 'montebello-design-centre', 'cecilia-forest'],
    suggestedPlanPrompt:
      'A peaceful morning exploring Kirstenbosch Botanical Garden followed by lunch in Newlands under R450',
  },
  {
    id: 'kirstenbosch-boomslang-walkway',
    backendOptionIds: ['40000000-0000-0000-0000-000000000001'],
    aliases: ['Kirstenbosch Boomslang Canopy Walk', 'Centenary Tree Canopy Walkway', 'Boomslang Walkway'],
    name: 'Kirstenbosch Boomslang Canopy Walk',
    category: 'nature_outdoors',
    subcategory: 'Elevated Arboretum Treetop Bridge',
    entityKind: 'public_landmark',
    region: 'Southern Suburbs & Constantia',
    neighbourhood: 'Kirstenbosch · Newlands',
    plannerAreaToken: 'Kirstenbosch',
    facts: {
      address: 'Enchanted Forest Arboretum, Kirstenbosch National Botanical Garden, Rhodes Dr, Newlands',
      coordinates: { lat: -33.9888, lng: 18.4316 },
      recommendedDuration: { minMinutes: 30, maxMinutes: 60, label: '30–60 minutes' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'No extra ticket beyond standard Kirstenbosch garden admission (from R100 local adult guide).',
      openingHours: '08:00 - 19:00',
      setting: 'outdoor',
      accessibilityNote: 'Gently graded, step-free timber crescent accessible to wheelchairs and prams.',
      practicalNotes: [
        'The 130-metre steel-and-timber bridge flexes gently underfoot by design, inspired by a snake skeleton.',
        'Go within the first hour after Gate 1 opens for quiet photography before school and tour groups arrive.',
      ],
      officialUrl: 'https://www.sanbi.org/gardens/kirstenbosch/',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A slender 130-metre serpent of curved steel and timber lifting you gently from the forest floor into the crowns of Cape holly and yellowwoods.',
      longDescription:
        'Designed to touch the arboretum with minimal ecological footprint, the Boomslang curves silently out over the canopy up to twelve metres above the ground. Halfway across, the leaves part to reveal both the Hottentots Holland peaks across the Cape Flats and the vertical cliffs of Table Mountain right behind you.',
      atmosphere: 'Weightless treetop vantage, architectural elegance',
      whatToExpect: [
        'Eye-level encounters with forest birds, sunbirds, and flowering tree crowns',
        'Step-free panoramic bays looking east toward the Winelands mountains',
        'Subtle, engineered sway that makes the walkway feel alive in the canopy',
      ],
      whyWorthVisiting:
        'Rare architecture that amplifies nature rather than competing with it — and completely included in your Kirstenbosch entry.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Because the walkway is narrow, midday queues can make it feel rushed; walk it early.',
    },
    experienceTags: ['Canopy walk', 'Wheelchair accessible', 'Architecture', 'Forest'],
    moods: ['city_nature', 'romantic', 'solo'],
    media: [
      placePhoto(
        'kirstenbosch-boomslang',
        'Elevated timber arc of the Boomslang Tree Canopy Walkway',
        'Curving timber deck of the Boomslang canopy bridge floating through green treetops at Kirstenbosch'
      ),
    ],
    nearbyIds: ['kirstenbosch-botanical-garden', 'newlands-forest', 'arderne-gardens'],
    suggestedPlanPrompt:
      'A botanical morning walking the Kirstenbosch Boomslang Canopy Walk and garden trails with lunch under R450',
  },
  {
    id: 'green-point-urban-park',
    backendOptionIds: ['30000000-0000-0000-0000-000000000041'],
    aliases: ['Green Point Urban Park', 'Green Point Park'],
    name: 'Green Point Urban Park',
    category: 'nature_outdoors',
    subcategory: 'Landscaped Wetlands & Biodiversity Showcase',
    entityKind: 'public_landmark',
    region: 'Atlantic Seaboard',
    neighbourhood: 'Green Point',
    plannerAreaToken: 'Green Point',
    facts: {
      address: '1 Fritz Sonnenberg Rd, Green Point, Cape Town',
      coordinates: { lat: -33.9068, lng: 18.4072 },
      recommendedDuration: { minMinutes: 45, maxMinutes: 105, label: '45–105 minutes' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free public park entry.',
      openingHours: '07:00 - 19:00',
      setting: 'outdoor',
      accessibilityNote: 'Smooth, level paved loops, ramps, and accessible restrooms across the park.',
      practicalNotes: [
        'Don’t miss the gated Biodiversity Showcase Garden inside the park — its labelled fynbos and Khoi heritage plant displays are superb.',
        'Sits five minutes on foot from Mouille Point’s beachfront cafés and the Sea Point Promenade.',
      ],
      officialUrl: 'https://www.capetown.gov.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Mountain-spring streams, reed wetlands, and an indigenous biodiversity garden tucked calmly beside Cape Town Stadium and the Atlantic.',
      longDescription:
        'Fed by fresh water piped all the way from Table Mountain’s subterranean springs, Green Point Urban Park transformed old common land into winding timber bridges, waterwheels, picnic lawns, and over 300 species of Cape flora. Signal Hill rises directly behind the palms while sea air drifts across from Mouille Point.',
      atmosphere: 'Clean, family-friendly, sunlit urban oasis',
      whatToExpect: [
        'Educational Cape Biodiversity Garden illustrating indigenous fynbos and traditional medicinal plants',
        'Flat running/strolling loops around wetland ponds with ducks and weavers',
        'Easy picnic lawns five minutes from the oceanfront',
      ],
      whyWorthVisiting:
        'One of the best-kept free public parks in South Africa — ideal for an unhurried picnic or morning walk near the coast.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Closes promptly at 19:00 (18:00 in mid-winter), and dogs are permitted only in designated perimeter sections on leads.',
    },
    experienceTags: ['Free park', 'Picnic', 'Wheelchair accessible', 'Indigenous plants'],
    moods: ['free_friendly', 'city_nature', 'slow_morning', 'saturday'],
    media: [
      placePhoto(
        'green-point-park',
        'Green Point Urban Park wetlands, stadium precinct, and Mouille Point coastline',
        'Aerial view of Green Point Urban Park lawns and ponds beside the Atlantic coast in Cape Town'
      ),
    ],
    nearbyIds: ['sea-point-promenade', 'jason-bakery-green-point', 'oranjezicht-city-farm-market'],
    suggestedPlanPrompt:
      'A budget-friendly morning picnic in Green Point Urban Park and a coastal coffee walk under R180',
  },
  {
    id: 'newlands-forest',
    backendOptionIds: ['30000000-0000-0000-0000-000000000035'],
    aliases: ['Newlands Forest'],
    name: 'Newlands Forest',
    category: 'nature_outdoors',
    subcategory: 'Shaded Indigenous & Pine Mountain Trails',
    entityKind: 'natural_reserve',
    region: 'Southern Suburbs & Constantia',
    neighbourhood: 'Newlands',
    plannerAreaToken: 'Newlands',
    facts: {
      address: 'M3 Union Ave, Newlands, Cape Town',
      coordinates: { lat: -33.9722, lng: 18.4439 },
      recommendedDuration: { minMinutes: 75, maxMinutes: 150, label: '1.25–2.5 hours' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free open pedestrian trail access from the Newlands Fire Base entrance.',
      openingHours: '05:30 - 19:00',
      setting: 'outdoor',
      accessibilityNote: 'Timber boardwalks and gravel contour tracks include steps, tree roots, and moderate climbs.',
      practicalNotes: [
        'Ideal on hot summer days when open fynbos trails are too exposed — dense canopy keeps the paths cool.',
        'Hike in pairs or groups during peak morning/afternoon hours and carry a offline trail map.',
      ],
      officialUrl: 'https://www.sanparks.org/parks/table-mountain',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Cool, fern-lined boardwalks and rushing mountain streams winding through indigenous afrotemperate forest on Table Mountain’s eastern slopes.',
      longDescription:
        'Step ten minutes off the M3 highway and the sound of traffic disappears under clear streams, mossy boulders, and towering yellowwoods. Lower boardwalks offer gentle shaded loops for a conversational morning walk, while higher contour paths climb out above the treeline toward Woodhead Contour and Kirstenbosch.',
      atmosphere: 'Cool dappled shade, damp earth, quiet forest canopy',
      whatToExpect: [
        'Raised timber boardwalks crossing clear mountain streams',
        'Mix of indigenous forest gorges and historic pine avenues leading up to the contour path',
        'Direct walking connection toward Rhodes Memorial or Kirstenbosch for longer hikes',
      ],
      whyWorthVisiting:
        'Cape Town’s best shaded woodland walk when the midday sun is fierce.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Steps and wooden slats get slippery after winter rain; wear proper trail shoes.',
    },
    experienceTags: ['Shaded hike', 'Forest boardwalks', 'Free', 'Mountain streams'],
    moods: ['city_nature', 'free_friendly', 'slow_morning', 'solo'],
    media: [
      placePhoto(
        'newlands-forest',
        'Dappled forest canopy and trail inside Newlands Forest',
        'Tall trees and shaded woodland trail filtering morning sunlight in Newlands Forest, Cape Town'
      ),
    ],
    nearbyIds: ['kirstenbosch-botanical-garden', 'montebello-design-centre', 'rhodes-memorial-viewpoint'],
    suggestedPlanPrompt:
      'A shaded morning forest walk in Newlands followed by brunch in the Southern Suburbs under R350',
  },
  {
    id: 'silvermine-nature-reserve',
    aliases: ['Silvermine', 'Silvermine Nature Reserve', 'Silvermine Reservoir'],
    name: 'Silvermine Nature Reserve',
    category: 'nature_outdoors',
    subcategory: 'High-Altitude Mountain Dam & Fynbos Ridges',
    entityKind: 'natural_reserve',
    region: 'South Peninsula & Cape Point',
    neighbourhood: 'Ou Kaapse Weg · Between Constantia & Noordhoek',
    plannerAreaToken: 'Constantia',
    facts: {
      coordinates: { lat: -34.0752, lng: 18.4237 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 180, label: '1.5–3 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote:
        'SANParks Gate 1 conservation fee applies (tiered SA resident ID vs international tariff — verify current SANParks tariff table).',
      hoursSourceNote: 'Gate 1 opens 07:00–18:00 (Oct–Apr) and 08:00–17:00 (May–Sep).',
      setting: 'outdoor',
      accessibilityNote:
        'The 1km timber boardwalk circling Silvermine Reservoir at Gate 1 is flat and wheelchair/stroller accessible.',
      practicalNotes: [
        'Pack swimming gear in summer — swimming in the tannin-amber mountain reservoir is refreshing and legal.',
        'For panoramic False Bay and Noordhoek views, hike the 75-minute Elephant’s Eye Cave trail from the upper car park.',
      ],
      officialUrl: 'https://www.sanparks.org/parks/table-mountain',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'An amber-clear 1898 mountain reservoir ringed by a flat fynbos boardwalk and ridge trails overlooking both False Bay and the Atlantic.',
      longDescription:
        'Perched atop Ou Kaapse Weg pass, Silvermine gives you instant high-mountain air without a long approach climb. You can stroll the level wooden boardwalk around the dark, tea-coloured dam in twenty minutes, swim in soft freshwater surrounded by sandstone crags, or climb up to Elephant’s Eye Cave for views across the entire Southern Suburbs.',
      atmosphere: 'Fresh mountain-pass air, tannin freshwater swims, quiet fynbos ridges',
      whatToExpect: [
        'Wheelchair-friendly wooden boardwalk circling a tranquil mountain dam',
        'Freshwater wild swimming away from ocean surf and salt',
        'Well-marked trails to Noordhoek Peak and Elephant’s Eye Cave',
      ],
      whyWorthVisiting:
        'Combines an accessible lakeside stroll with serious peninsula ridge hikes — plus easy pairing with Constantia wine farms down the pass.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Gate 1 parking reaches capacity early on warm Sundays; arrive before 08:30.',
    },
    experienceTags: ['Mountain reservoir', 'Wild swimming', 'Accessible boardwalk', 'Hiking'],
    moods: ['city_nature', 'saturday', 'coastal'],
    media: [
      placePhoto(
        'silvermine-reserve',
        'Silvermine Nature Reserve fynbos ridges and mountain dam',
        'Fynbos-covered sandstone slopes and calm water in Silvermine Nature Reserve, Cape Town'
      ),
    ],
    nearbyIds: ['constantia-greenbelt', 'groot-constantia-estate', 'noordhoek-long-beach'],
    suggestedPlanPrompt:
      'An outdoor morning nature walk near Constantia followed by a relaxed vineyard or garden lunch under R650',
  },
  {
    id: 'cecilia-forest',
    aliases: ['Cecilia Forest', 'Cecilia Waterfall'],
    name: 'Cecilia Forest & Ravine',
    category: 'nature_outdoors',
    subcategory: 'Quiet Foothill Trails & Seasonal Waterfall',
    entityKind: 'natural_reserve',
    region: 'Southern Suburbs & Constantia',
    neighbourhood: 'Constantia Nek / Rhodes Drive',
    plannerAreaToken: 'Constantia',
    facts: {
      address: 'Rhodes Dr, Hohenort, Cape Town',
      coordinates: { lat: -34.0005, lng: 18.4239 },
      recommendedDuration: { minMinutes: 75, maxMinutes: 150, label: '1.25–2.5 hours' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free public SANParks trailhead parking off Rhodes Drive.',
      setting: 'outdoor',
      practicalNotes: [
        'Quieter than Newlands Forest on weekends, with direct links along the contour path into Kirstenbosch (bring garden fee if entering Kirstenbosch) or Constantia Nek.',
        'Cecilia Waterfall flows strongest between May and October after winter rains.',
      ],
      officialUrl: 'https://www.sanparks.org/parks/table-mountain',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Rolling open fynbos slopes and shaded indigenous ravines linking Kirstenbosch to Constantia Nek with sweeping views across False Bay.',
      longDescription:
        'Just south of Kirstenbosch along Rhodes Drive, Cecilia blends open jeep tracks — where recovering indigenous fynbos frames wide eastern horizons — with damp, fern-hung kloofs climbing toward Cecilia Waterfall. Local dog-walkers and trail runners treat it as their quiet alternative to busier city trailheads.',
      atmosphere: 'Open eastern views, local dog-walking calm, misty ravines',
      whatToExpect: [
        'Steady gravel climbs opening onto broad views over Constantia Valley toward False Bay',
        'Shaded ravine steps up to a seasonal mountain waterfall',
        'Easy five-minute drive down to Constantia wine estates or Newlands cafés afterward',
      ],
      whyWorthVisiting:
        'A genuinely local Southern Suburbs trailhead that escapes tourist crowds while sitting minutes from Constantia.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Parts of the lower jeep track are exposed to morning sun where plantation pines were cleared for fynbos restoration.',
    },
    experienceTags: ['Local trail', 'Free', 'Waterfall hike', 'Dog-friendly'],
    moods: ['city_nature', 'under_radar', 'free_friendly', 'slow_morning'],
    media: [
      moodPhoto(
        'fynbosTrail',
        'Editorial mood · Eastern Table Mountain fynbos contour trails',
        'Timber and sandstone trail winding through blooming Cape fynbos and proteas toward mountain cliffs'
      ),
    ],
    nearbyIds: ['kirstenbosch-botanical-garden', 'constantia-greenbelt', 'beau-constantia'],
    suggestedPlanPrompt:
      'A quiet morning walk in Constantia followed by coffee and lunch in the Southern Suburbs under R450',
  },
  {
    id: 'cape-point-nature-reserve',
    aliases: ['Cape Point Nature Reserve', 'Cape of Good Hope Nature Reserve'],
    name: 'Cape of Good Hope Nature Reserve Trails',
    category: 'nature_outdoors',
    subcategory: '7,750-Hectare Coastal Fynbos & Shipwreck Wilderness',
    entityKind: 'natural_reserve',
    region: 'South Peninsula & Cape Point',
    neighbourhood: 'Southern Cape Peninsula',
    plannerAreaToken: 'Cape Town',
    facts: {
      coordinates: { lat: -34.295, lng: 18.438 },
      recommendedDuration: { minMinutes: 150, maxMinutes: 300, label: '2.5–5 hours' },
      costClassification: 'moderate',
      isFree: false,
      verifiedPriceNote: 'SANParks Cape of Good Hope conservation entry fee applies at main gate.',
      setting: 'outdoor',
      practicalNotes: [
        'Explore Buffelsfontein Visitor Centre, Olifantsbos shipwreck trail (Atlantic side), or Buffels Bay tidal pool (False Bay side) to escape the main lighthouse crowd.',
        'Fill up fuel and buy picnic supplies in Simon’s Town or Scarborough before entering the gate.',
      ],
      officialUrl: 'https://www.sanparks.org/parks/table-mountain',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Beyond the lighthouse car park lies miles of empty beaches, shipwreck walks, eland herds, and turquoise tidal pools.',
      longDescription:
        'Most visitors drive straight down the spine road to the Cape Point funicular and drive straight out again — missing ninety percent of the reserve. Turn west onto the side road to Olifantsbos for white sand, bontebok grazing beside coastal restios, and rusting shipwreck hulls, or turn east to Buffels Bay for sheltered False Bay tidal-pool picnics.',
      atmosphere: 'Vast coastal fynbos plain, wildlife encounters, zero urban horizon',
      whatToExpect: [
        'Flat coastal shipwreck trails at Olifantsbos with frequent bontebok, ostrich, and bird sightings',
        'Grassy seaside picnic lawns and a tidal pool at Buffels Bay',
        'Dramatic isolation despite being within municipal Cape Town',
      ],
      whyWorthVisiting:
        'Turning off onto Olifantsbos or Buffels Bay makes the reserve entrance fee feel ten times more worthwhile.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Mobile reception is patchy across the reserve and baboons patrol picnic tables — pack food strictly inside locked boots until seated safely.',
    },
    experienceTags: ['Shipwreck trail', 'Coastal wildlife', 'Tidal pool', 'Wilderness'],
    moods: ['scenic_drive', 'city_nature', 'under_radar', 'coastal'],
    media: [
      placePhoto(
        'cape-of-good-hope',
        'Wild coastal fynbos shoreline inside the Cape of Good Hope reserve',
        'Rocky Atlantic shoreline and clear surf inside the Cape of Good Hope section of Table Mountain National Park'
      ),
    ],
    nearbyIds: ['cape-point', 'cape-of-good-hope', 'boulders-beach'],
    suggestedPlanPrompt:
      'An outdoor nature and coastal day exploring False Bay and the South Peninsula under R750',
  },
  {
    id: 'constantia-greenbelt',
    aliases: ['Constantia Greenbelt', 'Alphen Trail', 'Klaasenbosch Trail'],
    name: 'Constantia Greenbelt (Alphen & Klaasenbosch)',
    category: 'nature_outdoors',
    subcategory: 'Oak-Canopied Riverine & Vineyard Footpaths',
    entityKind: 'public_landmark',
    region: 'Southern Suburbs & Constantia',
    neighbourhood: 'Constantia',
    plannerAreaToken: 'Constantia',
    facts: {
      address: 'Alphen Dr, Constantia, Cape Town',
      coordinates: { lat: -34.0151, lng: 18.4502 },
      recommendedDuration: { minMinutes: 45, maxMinutes: 90, label: '45–90 minutes' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free public greenbelt trails.',
      setting: 'outdoor',
      accessibilityNote: 'Gentle compacted-earth paths with small wooden bridges over the Diep River; mostly flat along the Alphen section.',
      practicalNotes: [
        'Park near Alphen Common on Constantia Main Road for an easy flat loop beneath giant oaks.',
        'Pairs naturally with coffee, bakery stops, or wine tasting five minutes up the valley.',
      ],
      officialUrl: 'https://www.capetown.gov.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Ribbons of shaded riverbank paths weaving past historic whitewashed homestead walls, weeping willows, and Constantia paddocks.',
      longDescription:
        'Constantia maintains a network of public greenbelt corridors following clear mountain streams down through the valley. The Alphen Trail is the gentlest and liveliest: dappled morning light filters through giant oaks onto soft earth tracks where locals walk dogs before lingering over flat whites or long vineyard lunches nearby.',
      atmosphere: 'Leafy country-lane calm, birdsong, gentle valley pace',
      whatToExpect: [
        'Level, shaded riverside walking suitable for casual shoes',
        'Timber footbridges, wild arum lilies in winter/spring, and glimpses of Constantiaberg mountains',
        'Seamless proximity to Groot Constantia, Chart Farm, and Constantia cafés',
      ],
      whyWorthVisiting:
        'Gives you the leafy pastoral feel of the Winelands just twenty minutes from central Cape Town — for free.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Popular with off-lead dogs on weekend mornings; paths can be muddy right after winter downpours.',
    },
    experienceTags: ['River walk', 'Leafy shade', 'Free', 'Easy terrain'],
    moods: ['slow_morning', 'free_friendly', 'city_nature', 'under_radar'],
    media: [
      placePhoto(
        'constantia-valley',
        'Vineyard slopes and leafy greenbelt corridors in Constantia Valley',
        'Lush green Constantia Valley slopes framed by Cape Fold mountains'
      ),
    ],
    nearbyIds: ['groot-constantia-estate', 'chart-farm-wynberg', 'la-colombe', 'beau-constantia'],
    suggestedPlanPrompt:
      'A gentle morning walk in Constantia followed by a long sunlit lunch in Constantia under R700',
  },
  {
    id: 'jonkershoek-nature-reserve',
    aliases: ['Jonkershoek', 'Jonkershoek Nature Reserve'],
    name: 'Jonkershoek Nature Reserve',
    category: 'nature_outdoors',
    subcategory: 'Alpine Waterfall Valley & Winelands Day Trip',
    entityKind: 'natural_reserve',
    region: 'Winelands & Day Trips',
    neighbourhood: 'Jonkershoek Valley · Near Stellenbosch',
    plannerAreaToken: 'Cape Town',
    facts: {
      coordinates: { lat: -33.9912, lng: 18.9547 },
      recommendedDuration: { minMinutes: 180, maxMinutes: 300, label: '3–5 hours (half-day outing)' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'CapeNature conservation permit fee applies — book day permits online via CapeNature.',
      hoursSourceNote: 'CapeNature gate typically 07:30–16:00 (exit by 18:00); verify seasonal trail status online.',
      setting: 'outdoor',
      practicalNotes: [
        'Roughly 55–65 minutes’ drive east of Cape Town just past Stellenbosch — best planned as a dedicated morning day trip.',
        'The Tweede Waterval trail (6.4km return) gives dramatic waterfall gorge scenery without requiring full-day mountaineering.',
      ],
      officialUrl: 'https://www.capenature.co.za/reserves/jonkershoek-nature-reserve',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Towering twin peaks, crystal Eerste River pools, and cascading mountain waterfalls tucked behind oak-lined Stellenbosch.',
      longDescription:
        'When you want big Cape Fold mountain drama beyond the peninsula, Jonkershoek is the locals’ gold standard. A gravel valley loop follows the clear Eerste River deep into an amphitheatre of 1,500-metre quartzite crags, where fynbos trails climb past cold plunge pools to twin waterfalls.',
      atmosphere: 'Pure alpine valley grandeur, rushing river water, serious mountain scale',
      whatToExpect: [
        'Choice of scenic 10km gravel valley cycling/walking loop or steeper waterfall hikes',
        'Crystal mountain rock pools along the Eerste River',
        'Easy post-hike lunch or coffee stop in nearby Stellenbosch on the drive back',
      ],
      whyWorthVisiting:
        'Delivers true Boland mountain wilderness less than an hour from central Cape Town.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Outside central Cape Town municipal transit — requires a car and an early start, especially in summer heat.',
    },
    experienceTags: ['Winelands day trip', 'Waterfalls', 'Mountain gorge', 'CapeNature'],
    moods: ['city_nature', 'saturday', 'solo'],
    media: [
      placePhoto(
        'jonkershoek-reserve',
        'Towering Boland peaks framing the Jonkershoek Nature Reserve valley',
        'Steep rugged mountain peaks rising above green fynbos slopes in Jonkershoek Nature Reserve'
      ),
    ],
    nearbyIds: ['kirstenbosch-botanical-garden', 'silvermine-nature-reserve'],
    suggestedPlanPrompt:
      'An active outdoor morning hike and rewarding lunch out in nature near Cape Town under R500',
  },
  {
    id: 'chart-farm-wynberg',
    backendOptionIds: ['30000000-0000-0000-0000-000000000037'],
    aliases: ['Chart Farm'],
    name: 'Chart Farm',
    category: 'nature_outdoors',
    subcategory: 'Pick-Your-Own Rose Farm & Valley Veranda',
    entityKind: 'operating_venue',
    region: 'Southern Suburbs & Constantia',
    neighbourhood: 'Wynberg Park / Klaassens Road',
    plannerAreaToken: 'Southern Suburbs',
    facts: {
      address: 'Klaassens Rd, Wynberg, Cape Town',
      coordinates: { lat: -33.9985, lng: 18.4485 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 105, label: '1–1.75 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote:
        'Dayform catalog guide from R100 (rose picking charged per stem during flowering season; café menu priced separately).',
      openingHours: '09:00 - 16:30',
      setting: 'outdoor',
      practicalNotes: [
        'Rose fields bloom richest from mid-October through May; winter months are quieter following pruning.',
        'Secateurs and buckets are lent out at the farm stall for snipping your own bouquet.',
      ],
      officialUrl: 'https://chartfarm.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Terraced rows of fragrant garden roses overlooking Constantia’s green hills, with secateurs in hand and scones waiting on the veranda.',
      longDescription:
        'Tucked just above Wynberg Park, Chart Farm is a charming pocket of old-Cape agricultural life inside the suburbs. You borrow a bucket and shears, wander hillside rows of hybrid teas and floribundas choosing stems at your own pace, and finish with coffee on a wide deck looking out toward the Constantiaberg.',
      atmosphere: 'Nostalgic country-garden calm, floral scent, unhurried',
      whatToExpect: [
        'Hands-on rose picking across open hillside rows in flowering months',
        'Panoramic valley terrace cafe serving breakfast, cake, and tea',
        'Five-minute drive from Kirstenbosch and Constantia Greenbelt',
      ],
      whyWorthVisiting:
        'A disarmingly wholesome, tactile outing that costs very little and leaves you holding fresh garden roses.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Flowering depends strictly on season — late winter (July–September) is pruning dormancy for the rose beds.',
    },
    experienceTags: ['Rose picking', 'Country terrace', 'Gentle pace', 'Southern Suburbs'],
    moods: ['slow_morning', 'romantic', 'girls_day', 'under_radar'],
    media: [
      moodPhoto(
        'gardenPicnic',
        'Editorial mood · Sunlit Southern Suburbs garden morning',
        'Sunlit Cape garden setting under mature trees with woven basket and seasonal produce'
      ),
    ],
    nearbyIds: ['kirstenbosch-botanical-garden', 'constantia-greenbelt', 'arderne-gardens'],
    suggestedPlanPrompt:
      'A gentle morning at Chart Farm and Kirstenbosch in the Southern Suburbs under R400',
  },

  // =========================================================================
  // 4. MARKETS & FOOD EXPERIENCES (5)
  // =========================================================================
  {
    id: 'oranjezicht-city-farm-market',
    backendOptionIds: [
      '30000000-0000-0000-0000-000000000019',
      '40000000-0000-0000-0000-000000000010',
    ],
    aliases: ['Oranjezicht City Farm Market', 'OZCF Market', 'Farmers Market Food & Craft Tasting'],
    name: 'Oranjezicht City Farm Market',
    category: 'markets_food',
    subcategory: 'Oceanfront Weekend Farmers & Artisanal Food Market',
    entityKind: 'operating_venue',
    region: 'V&A Waterfront & Foreshore',
    neighbourhood: 'Granger Bay · V&A Waterfront',
    plannerAreaToken: 'Waterfront',
    cardLayout: 'feature_wide',
    facts: {
      address: 'Haul Rd, Granger Bay Blvd, Victoria & Alfred Waterfront, Cape Town',
      coordinates: { lat: -33.9012, lng: 18.4148 },
      recommendedDuration: { minMinutes: 75, maxMinutes: 135, label: '1.25–2.25 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote:
        'Free market entry; Dayform catalog food/pastry spend guide around R120–R220 per person (card/snapscan only — cashless market).',
      openingHours: '08:15 - 14:00',
      hoursSourceNote:
        'Operates Saturdays, Sundays, and seasonal Wednesday evening night markets (Oct–Mar) — confirm exact seasonal dates on ozcf.co.za.',
      setting: 'outdoor',
      accessibilityNote: 'Step-free paved and decked aisles under tented canopies right beside the ocean.',
      practicalNotes: [
        'Arrive before 09:30 on Saturdays if you want short queues at the sourdough, crêpe, and espresso stalls.',
        'Completely cashless and very dog-friendly.',
      ],
      officialUrl: 'https://ozcf.co.za/market-day/',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Heirloom organic produce, buckets of wild fynbos stems, wood-fired pastries, and espresso right beside crashing Granger Bay waves.',
      longDescription:
        'What began as a neighbourhood heritage farm project in upper Oranjezicht has grown into Cape Town’s benchmark weekend ritual at Granger Bay. Beneath canvas canopies five metres from the Atlantic sea wall, small-scale Boland growers stack heritage tomatoes, wild mushrooms, raw honey, and protea bunches alongside dozens of independent cooked-to-order breakfast stalls.',
      atmosphere: 'Vibrant Saturday buzz, ocean spray, armfuls of proteas and sourdough',
      whatToExpect: [
        'Fresh seasonal farm produce from small Western Cape growers alongside specialty coffee and bakes',
        'Oceanfront wooden seating decks watching waves break against the Granger Bay boulders',
        'Seasonal Wednesday summer night markets for casual sunset suppers',
      ],
      whyWorthVisiting:
        'Captures modern Cape Town food culture in a single hour — celebratory, agricultural, and right on the water.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Strictly weekend days (plus summer Wednesday nights); do not plan a Tuesday or Thursday visit expecting it open.',
    },
    experienceTags: ['Weekend market', 'Organic produce', 'Oceanfront', 'Artisan bakes'],
    moods: ['saturday', 'slow_morning', 'foodie', 'girls_day'],
    media: [
      moodPhoto(
        'weekendMarket',
        'Editorial mood · Cape Town weekend farmers market produce, sourdough, and proteas',
        'Outdoor farmers market tables laden with sourdough bread, figs, heritage tomatoes, and King Protea bouquets'
      ),
    ],
    nearbyIds: ['va-waterfront', 'green-point-urban-park', 'zeitz-mocaa'],
    suggestedPlanPrompt:
      'A Saturday morning at Oranjezicht City Farm Market followed by a coastal walk near the Waterfront under R350',
  },
  {
    id: 'neighbourgoods-market',
    aliases: ['Neighbourgoods Market', 'The Old Biscuit Mill Market', 'Old Biscuit Mill'],
    name: 'Neighbourgoods Market at The Old Biscuit Mill',
    category: 'markets_food',
    subcategory: 'Industrial Courtyard Food, Design & Music Market',
    entityKind: 'operating_venue',
    region: 'Woodstock & Observatory',
    neighbourhood: 'Woodstock',
    plannerAreaToken: 'Woodstock',
    facts: {
      address: '373-375 Albert Rd, Woodstock, Cape Town',
      coordinates: { lat: -33.9273, lng: 18.4578 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 150, label: '1.5–2.5 hours' },
      costClassification: 'moderate',
      isFree: false,
      verifiedPriceNote: 'Free entry; street-food plates, craft drinks, and local fashion stalls priced individually.',
      hoursSourceNote: 'Weekend market (Saturdays & Sundays, typically 09:00–15:00/16:00) — check neighbourgoodsmarket.co.za.',
      setting: 'hybrid',
      practicalNotes: [
        'Use Uber/Bolt to the main Albert Road entrance rather than hunting street parking on back lanes.',
        'Combine with The Pot Luck Club upstairs (requires booking weeks ahead) or Woodstock’s contemporary galleries.',
      ],
      officialUrl: 'https://neighbourgoodsmarket.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Brick mill courtyards packed with smoky global street food, Cape natural wines, independent fashion studios, and DJ sets.',
      longDescription:
        'Housed inside Woodstock’s nineteenth-century Pyott’s biscuit factory, Neighbourgoods pioneered Cape Town’s modern market revival. One hall steams with bao, paella, oysters, and wood-fired flatbreads; another opens onto sunlit brick cobbles, DJ decks, and local ceramicists and clothing designers.',
      atmosphere: 'High-energy creative crowd, DJ beats, brick-warehouse buzz',
      whatToExpect: [
        'Dozens of independent culinary traders under historic industrial skylights',
        'Curated South African slow-fashion, jewellery, and leather studios around the courtyard',
        'Lively social atmosphere stretching from late morning into mid-afternoon',
      ],
      whyWorthVisiting:
        'Where food, music, and local Cape Town design culture collide at full Saturday energy.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Gets densely packed and loud after 12:30; arrive around 09:30–10:30 if you prefer room to browse.',
    },
    experienceTags: ['Street food', 'Local design', 'Weekend market', 'Industrial courtyard'],
    moods: ['saturday', 'foodie', 'girls_day', 'rainy_day'],
    media: [
      placePhoto(
        'woodstock-precinct',
        'Historic red-brick industrial architecture in Woodstock',
        'Historic brick architecture and urban streetscape in Woodstock, Cape Town'
      ),
      moodPhoto(
        'weekendMarket',
        'Editorial mood · Weekend artisan food and craft stalls',
        'Artisan food market display with fresh bread, produce, and flowers'
      ),
    ],
    nearbyIds: ['the-pot-luck-club', 'rosetta-roastery-woodstock', 'goodman-gallery', 'woodstock-exchange'],
    suggestedPlanPrompt:
      'A Saturday food and gallery outing in Woodstock for two people under R550',
  },
  {
    id: 'bay-harbour-market',
    aliases: ['Bay Harbour Market', 'Hout Bay Market'],
    name: 'Bay Harbour Market',
    category: 'markets_food',
    subcategory: 'Indoor Harbour Fish-Factory Market & Live Music',
    entityKind: 'operating_venue',
    region: 'South Peninsula & Cape Point',
    neighbourhood: 'Hout Bay Harbour',
    plannerAreaToken: 'Cape Town',
    facts: {
      address: '31 Harbour Rd, Hout Bay, Cape Town',
      coordinates: { lat: -34.0531, lng: 18.3474 },
      recommendedDuration: { minMinutes: 75, maxMinutes: 135, label: '1.25–2.25 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Free market admission; casual seafood, craft food, and drinks priced by stall.',
      hoursSourceNote: 'Open Friday evenings (17:00–21:00) and Saturday/Sunday daytime (09:30–16:00) — check bayharbour.co.za.',
      setting: 'indoor',
      practicalNotes: [
        'Friday night live music makes it a warm, sheltered start to the weekend after driving down from Camps Bay.',
        'Sits right on the working Hout Bay fishing pier across from the Sentinel peak.',
      ],
      officialUrl: 'https://bayharbour.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A converted Hout Bay fish factory buzzing with grilled seafood, craft stalls, wood-burning stoves, and live acoustic sets.',
      longDescription:
        'Right at the water’s edge of Hout Bay’s working fishing harbour, Bay Harbour Market turns an authentic industrial shed into a cosy weekend gathering spot. Because it is fully roofed — with fireplaces blazing in winter — it shines just as brightly on rainy July Sundays as after a summer drive over Chapman’s Peak.',
      atmosphere: 'Warm, unpretentious, live local bands, harbour grit and charm',
      whatToExpect: [
        'Freshly grilled calamari, snoek, dim sum, and Cape bakes eaten at shared timber tables',
        'Live South African musicians on the central soundstage every weekend',
        'Over 80 local craft, art, and vintage stalls under one roof',
      ],
      whyWorthVisiting:
        'One of Cape Town’s best rainy-weekend or Friday-evening markets, right before or after Chapman’s Peak Drive.',
      bestTimeOfDay: 'afternoon',
      honestCaveat:
        'Closed Monday to Thursday; stick to the main harbour market parking lot with official marshals.',
    },
    experienceTags: ['Indoor market', 'Live music', 'Harbour seafood', 'Rainy-day friendly'],
    moods: ['rainy_day', 'saturday', 'after_dark', 'foodie'],
    media: [
      placePhoto(
        'hout-bay',
        'Hout Bay harbour basin and surrounding mountain amphitheatre',
        'Scenic view of Hout Bay harbour and mountain peaks along the Atlantic peninsula'
      ),
    ],
    nearbyIds: ['chapmans-peak-drive', 'hout-bay-duiker-island-boat', 'llandudno-beach'],
    suggestedPlanPrompt:
      'A sheltered rainy-day market and food outing in Cape Town with friends under R450',
  },
  {
    id: 'mojo-market',
    aliases: ['Mojo Market', 'Mojo Market Sea Point'],
    name: 'Mojo Market',
    category: 'markets_food',
    subcategory: 'Seven-Day Indoor Coastal Food Hall & Live Stage',
    entityKind: 'operating_venue',
    region: 'Atlantic Seaboard',
    neighbourhood: 'Sea Point',
    plannerAreaToken: 'Sea Point',
    facts: {
      address: '30 Regent Rd, Sea Point, Cape Town',
      coordinates: { lat: -33.9178, lng: 18.3871 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 120, label: '1–2 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Free entry seven days a week; individual food stalls typically R85–R190 per dish.',
      hoursSourceNote: 'Open daily from morning until late evening — check mojomarket.co.za for daily band schedules.',
      setting: 'indoor',
      accessibilityNote: 'Level Regent Road entrance and open-plan ground-floor dining hall.',
      practicalNotes: [
        'Unlike weekend-only farmers markets, Mojo is open every day of the week — handy when groups cannot agree on one cuisine.',
        'Grab window seats looking toward the Atlantic one block away.',
      ],
      officialUrl: 'https://www.mojomarket.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Thirty-plus global street-food kitchens, tap bars, and daily live music one block back from the Sea Point Promenade.',
      longDescription:
        'When four friends want four completely different dinners after a sunset walk on the Promenade — poke bowls, Mexican tacos, smash burgers, mussel pots — Mojo Market solves the argument effortlessly. Wide sea-facing windows pull Atlantic breezes into a lively, casual food hall.',
      atmosphere: 'Casual, bustling, group-friendly coastal food hall',
      whatToExpect: [
        'Open seven days a week from breakfast coffee right through late-evening live bands',
        'Over two dozen independent food counters plus wide local tap lists',
        'Two-minute walk from the Sea Point Pavilion and Promenade',
      ],
      whyWorthVisiting:
        'Zero booking stress, open every night, and effortlessly solves mixed-diet group outings.',
      bestTimeOfDay: 'evening',
      honestCaveat:
        'Evening live bands and sports screenings get loud — not the spot for a whispered candlelit conversation.',
    },
    experienceTags: ['7-day food hall', 'Live music', 'Group-friendly', 'Indoor'],
    moods: ['after_dark', 'rainy_day', 'foodie'],
    media: [
      placePhoto(
        'sea-point-coast',
        'Sea Point neighbourhood and Atlantic coastline one block from Regent Road',
        'Coastal neighbourhood of Sea Point beside the Atlantic Ocean'
      ),
    ],
    nearbyIds: ['sea-point-promenade', 'saunders-rocks-tidal-pool', 'sea-point-atlantic-strip'],
    suggestedPlanPrompt:
      'An easy evening walk on the Sea Point Promenade and casual market food in Sea Point under R350',
  },
  {
    id: 'va-waterfront-food-market',
    backendOptionIds: ['30000000-0000-0000-0000-000000000013'],
    aliases: ['V&A Waterfront Food Market', 'Makers Landing', 'Time Out Market Cape Town'],
    name: 'V&A Waterfront Food Market',
    category: 'markets_food',
    subcategory: 'Harbourside Culinary Hall & Local Kitchens',
    entityKind: 'operating_venue',
    region: 'V&A Waterfront & Foreshore',
    neighbourhood: 'V&A Waterfront',
    plannerAreaToken: 'Waterfront',
    facts: {
      address: 'Dock Rd, Victoria & Alfred Waterfront, Cape Town',
      coordinates: { lat: -33.9061, lng: 18.4214 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 105, label: '1–1.75 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Free entry; Dayform catalog dish guide from R120.',
      openingHours: '10:00 - 20:00',
      setting: 'indoor',
      accessibilityNote: 'Step-free harbourside access and wide indoor seating.',
      practicalNotes: [
        'Ideal sheltered lunch anchor between Zeitz MOCAA and a harbour boat trip when weather turns blustery.',
      ],
      officialUrl: 'https://www.waterfront.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Historic dockside brick halls showcasing Cape Malay spices, artisanal charcuterie, fresh harbour seafood, and local craft kitchens.',
      longDescription:
        'Set right beside the old Power Station and harbour basins of the V&A, the Waterfront’s food market spaces gather local Cape flavours under high industrial timber trusses — letting you graze from samoosas and biltong to fresh West Coast oysters without committing to a formal sit-down restaurant.',
      atmosphere: 'Sheltered dockside buzz, grazing-friendly, relaxed',
      whatToExpect: [
        'Daily indoor food counters spanning South African heritage dishes, seafood, and pastries',
        'Harbourside outdoor seating when the sun is out, warm brick shelter when rain rolls in',
        'Easy walking reach of every Waterfront museum and quay',
      ],
      whyWorthVisiting:
        'A reliable, weather-proof culinary stop right in the middle of the harbour precinct.',
      bestTimeOfDay: 'afternoon',
      honestCaveat:
        'Lunchtime seating between 12:30 and 14:00 fills fast on cruise-ship and holiday afternoons.',
    },
    experienceTags: ['Indoor food hall', 'Harbourside', 'Daily market', 'Rainy-day friendly'],
    moods: ['rainy_day', 'foodie', 'solo'],
    media: [
      placePhoto(
        'va-waterfront',
        'Dockside precinct of the V&A Waterfront',
        'Harbour quaysides and historic waterfront buildings at the V&A Waterfront'
      ),
    ],
    nearbyIds: ['va-waterfront', 'zeitz-mocaa', 'two-oceans-aquarium'],
    suggestedPlanPrompt:
      'An indoor museum and food-market afternoon at the Waterfront under R450',
  },

  // =========================================================================
  // 5. NEIGHBOURHOODS & CULTURE (9)
  // =========================================================================
  {
    id: 'bo-kaap-quarter',
    backendOptionIds: ['40000000-0000-0000-0000-000000000004'],
    aliases: ['Bo-Kaap', 'Bo-Kaap Cultural & Spice Walk', 'Schotsche Kloof'],
    name: 'Bo-Kaap Heritage Quarter',
    category: 'neighbourhoods_culture',
    subcategory: 'Living Cape Malay Neighbourhood, Kramats & Spice Shops',
    entityKind: 'neighbourhood_precinct',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Bo-Kaap',
    plannerAreaToken: 'Bo-Kaap',
    cardLayout: 'feature_wide',
    facts: {
      address: 'Wale St & Chiappini St, Bo-Kaap, Cape Town',
      coordinates: { lat: -33.9209, lng: 18.4143 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 120, label: '1–2 hours' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote:
        'Walking the public streets is free; spice merchants, Cape Malay home kitchens/cafés, and Iziko Bo-Kaap Museum (R60 guide) are priced modestly.',
      setting: 'outdoor',
      accessibilityNote: 'Steep hills and historic uneven river-stone cobbles along Chiappini, Rose, and Wale Streets.',
      practicalNotes: [
        'Bo-Kaap is a close-knit residential community, not an open-air film set — never climb onto private stoeps (porches) or peer into windows for photos.',
        'Step into Atlas Trading on Wale Street for freshly ground masala, cardamom, and rosewater, and taste warm koesisters dusted in coconut.',
      ],
      officialUrl: 'https://www.iziko.org.za/museums/bo-kaap-museum',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Cobbled slopes below Signal Hill where Cape Dutch and Georgian terraces blaze in lime, cobalt, and saffron — rooted in centuries of Cape Muslim history and spice craft.',
      longDescription:
        'Formerly known as the Malay Quarter, Bo-Kaap is home to descendants of enslaved artisans, scholars, and political exiles brought from Indonesia, Malaysia, India, and East Africa, as well as the Auwal Mosque (founded 1794, South Africa’s oldest mosque). Beyond the famous painted facades, the real reward is hearing the midday adhan echo off Signal Hill, buying roasted spices on Wale Street, and understanding the resilience that kept this community intact.',
      atmosphere: 'Historic cobbles, warm spice aroma, living community pride',
      whatToExpect: [
        'Flat-roofed Cape Georgian terraces painted in vivid celebratory colours originally linked to Eid and freedom',
        'Family-run spice merchants, Cape Malay curry cafés, and freshly fried domingo koesisters',
        'Immediate access to the Iziko Bo-Kaap Museum on Wale Street for historical context',
      ],
      whyWorthVisiting:
        'Essential to understanding Cape Town’s culinary, linguistic, and liberation history — best experienced slowly and respectfully on foot.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Friday midday (around Jumu’ah prayers, ~12:30–14:00) sees many local Muslim-owned businesses pause temporarily; dress and photograph respectfully.',
    },
    experienceTags: ['Living heritage', 'Cape Malay cuisine', 'Spice shops', 'Cobbled walk'],
    moods: ['free_friendly', 'slow_morning', 'foodie', 'solo'],
    media: [
      placePhoto(
        'bo-kaap',
        'Brightly painted Georgian and Cape Dutch homes along Bo-Kaap’s cobbled slopes',
        'Row of brightly painted pink, green, yellow, and blue heritage houses on a cobbled street in Bo-Kaap, Cape Town'
      ),
    ],
    nearbyIds: ['bo-kaap-museum', 'signal-hill', 'clarkes-bar-dining-room'],
    suggestedPlanPrompt:
      'A cultural morning walking Bo-Kaap with museum context and Cape Malay food or coffee under R300',
  },
  {
    id: 'woodstock-creative-quarter',
    aliases: ['Woodstock', 'Woodstock Creative District'],
    name: 'Woodstock Creative & Foundry Quarter',
    category: 'neighbourhoods_culture',
    subcategory: 'Galleries, Roasteries & Industrial Heritage',
    entityKind: 'neighbourhood_precinct',
    region: 'Woodstock & Observatory',
    neighbourhood: 'Woodstock',
    plannerAreaToken: 'Woodstock',
    facts: {
      address: 'Albert Rd & Sir Lowry Rd, Woodstock, Cape Town',
      coordinates: { lat: -33.927, lng: 18.4485 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 180, label: '1.5–3 hours' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free gallery entry along Sir Lowry/Albert Road; coffee and dining priced by venue.',
      setting: 'hybrid',
      practicalNotes: [
        'Best explored during daytime gallery and roastery hours (09:00–16:30 Tuesday to Saturday).',
        'Focus around the Woodstock Exchange, Goodman/Stevenson galleries, and The Old Biscuit Mill clusters, and use ride-hail between distant blocks after dusk.',
      ],
      officialUrl: 'https://www.capetown.travel',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Saw-tooth brick factories and Victorian terraces housing some of Africa’s leading contemporary art galleries and specialty coffee roasteries.',
      longDescription:
        'Sitting where Devil’s Peak drops toward Table Bay docks, Woodstock bypassed demolition during apartheid and retained a layered working-class and industrial fabric. Today textile warehouses along Albert and Sir Lowry Roads hold museum-calibre galleries like Stevenson and Goodman alongside micro-roasteries, ceramic studios, and bold large-scale street murals.',
      atmosphere: 'Grit and craft, museum-grade contemporary art, roasted espresso',
      whatToExpect: [
        'Free admission to major contemporary African art galleries',
        ' Precision filter coffee and bakery counters inside converted industrial courtyards',
        'Complex, real urban Cape Town texture rather than a polished tourist enclave',
      ],
      whyWorthVisiting:
        'For serious contemporary art and third-wave coffee, no two kilometres in Cape Town match Woodstock.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Stay street-aware on quieter side lanes, visit during active daytime trading hours, and recognise the real gentrification tensions shaping the suburb.',
    },
    experienceTags: ['Contemporary art', 'Coffee roasteries', 'Street murals', 'Design studios'],
    moods: ['solo', 'saturday', 'rainy_day', 'under_radar'],
    media: [
      placePhoto(
        'woodstock-precinct',
        'Woodstock terraces and industrial rooftops below Devil’s Peak',
        'Neighbourhood rooftops and historic streets of Woodstock in Cape Town'
      ),
    ],
    nearbyIds: ['goodman-gallery', 'stevenson-gallery', 'rosetta-roastery-woodstock', 'woodstock-exchange'],
    suggestedPlanPrompt:
      'A contemporary art gallery and specialty coffee morning in Woodstock under R250',
  },
  {
    id: 'kalk-bay-village',
    aliases: ['Kalk Bay', 'Kalk Bay Harbour'],
    name: 'Kalk Bay Village & Working Harbour',
    category: 'neighbourhoods_culture',
    subcategory: 'Bohemian Seaside Village, Bookshops & Fishing Pier',
    entityKind: 'neighbourhood_precinct',
    region: 'False Bay & Kalk Bay',
    neighbourhood: 'Kalk Bay',
    plannerAreaToken: 'Kalk Bay',
    facts: {
      address: 'Main Rd, Kalk Bay, Cape Town',
      coordinates: { lat: -34.1282, lng: 18.4481 },
      recommendedDuration: { minMinutes: 120, maxMinutes: 240, label: '2–4 hours' },
      costClassification: 'varies',
      isFree: true,
      verifiedPriceNote: 'Free harbour pier and village browsing; fish-and-chips, cafés, and vintage shops vary.',
      setting: 'hybrid',
      practicalNotes: [
        'Walk out onto the working harbour wall around midday when painted wooden hand-line boats land fresh snoek and yellowtail.',
        'Main Road narrows to two busy lanes — park once at the harbour or St James end and explore everything on foot.',
      ],
      officialUrl: 'https://www.capetown.travel',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A single walkable mile wedged tightly between sandstone crags and breaking False Bay surf — packed with antique stores, indie booksellers, tidal pools, and wooden fishing boats.',
      longDescription:
        'Kalk Bay has resisted chain stores with quiet stubbornness. On one side of Main Road, waves burst over the railway wall and fishermen mend lines beside snoek counters at Kalky’s; on the other, cobbled alleys climb past independent bookshops, vinyl racks, ice-cream parlours, and Olympia Cafe’s red walls.',
      atmosphere: 'Salt-weathered bohemian village, eccentric, deeply walkable',
      whatToExpect: [
        'Working fishing harbour with resident fur seals and parcel-wrapped fish and chips on the pier',
        'Independent bookshop, antique glass, local clothing studios, and bakery cafés within five minutes’ walk',
        'Direct access to Dalebrook and Wooley’s tidal pools',
      ],
      whyWorthVisiting:
        'You can spend four rich hours in Kalk Bay without once getting back into a car.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Sunny Sunday lunch traffic through Kalk Bay crawls; arrive before 10:00 for effortless parking and pastry queues.',
    },
    experienceTags: ['Seaside village', 'Independent shops', 'Working harbour', 'Walkable'],
    moods: ['coastal', 'saturday', 'slow_morning', 'solo', 'girls_day'],
    media: [
      placePhoto(
        'kalk-bay-harbour',
        'Painted wooden fishing trawlers moored in Kalk Bay Harbour',
        'Brightly painted traditional wooden fishing boats in Kalk Bay Harbour with False Bay behind'
      ),
    ],
    nearbyIds: ['kalk-bay-coastline', 'olympia-cafe-kalk-bay', 'kalk-bay-books', 'boulders-beach'],
    suggestedPlanPrompt:
      'A full morning exploring Kalk Bay harbour, bookshops, and seafood or bakery lunch under R400',
  },
  {
    id: 'simons-town-historic-mile',
    aliases: ["Simon's Town", 'Simons Town', "Simon's Town Historic Mile"],
    name: "Simon's Town Historic Mile",
    category: 'neighbourhoods_culture',
    subcategory: 'Victorian Naval Port, Museums & False Bay Quays',
    entityKind: 'neighbourhood_precinct',
    region: 'False Bay & Kalk Bay',
    neighbourhood: "Simon's Town",
    plannerAreaToken: 'Kalk Bay',
    facts: {
      address: "St George's St, Simon's Town, Cape Town",
      coordinates: { lat: -34.1932, lng: 18.4335 },
      recommendedDuration: { minMinutes: 75, maxMinutes: 150, label: '1.25–2.5 hours' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free historic street and Jubilee Square walk; small community museums and harbour cafés priced modestly.',
      setting: 'hybrid',
      practicalNotes: [
        'Don’t miss the Simon’s Town Museum and Heritage Museum (Noorul Islam precinct) for the honest story of forced removals alongside naval history.',
        'Pairs naturally with Boulders Beach just five minutes south along the coast road.',
      ],
      officialUrl: 'https://www.simonstown.com',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Cast-iron Victorian balconies, naval dockyards, and quiet maritime museums overlooking False Bay’s sheltered anchorage.',
      longDescription:
        'For more than two centuries Simon’s Town served as the winter anchorage of the southern seas, leaving St George’s Street lined with intact nineteenth-century stone buildings and wide harbour verandas. Look past the playful Just Nuisance Great Dane statue on Jubilee Square to explore its small, deeply personal local heritage museums.',
      atmosphere: 'Maritime heritage, quiet False Bay harbour light, unhurried',
      whatToExpect: [
        'Preserved Victorian architecture stretching along the Historic Mile',
        'Jubilee Square waterfront views over yachts and South African Navy vessels',
        'Easy walking or five-minute hop onward to Boulders Beach and Seaforth Cove',
      ],
      whyWorthVisiting:
        'Turns a quick trip to see the Boulders penguins into a proper, storied coastal afternoon.',
      bestTimeOfDay: 'afternoon',
      honestCaveat:
        'Many smaller heritage museums and cafés close by 16:00–16:30.',
    },
    experienceTags: ['Maritime history', 'Victorian streetscape', 'Harbour walk', 'False Bay'],
    moods: ['coastal', 'scenic_drive', 'under_radar'],
    media: [
      placePhoto(
        'simons-town',
        "Simon's Town harbour and St George's Street tucked beneath the peninsula hills",
        "Coastal view of Simon's Town harbour, naval dockyard, and hillside homes on False Bay"
      ),
    ],
    nearbyIds: ['boulders-beach', 'cape-point', 'kalk-bay-village'],
    suggestedPlanPrompt:
      'A relaxed False Bay afternoon around Kalk Bay and nearby coastal towns with lunch under R500',
  },
  {
    id: 'observatory-lower-main',
    aliases: ['Observatory', 'Obz', 'Lower Main Road Observatory'],
    name: 'Observatory (Lower Main Road)',
    category: 'neighbourhoods_culture',
    subcategory: 'Bohemian Student Quarter, Indie Books & Live Arts',
    entityKind: 'neighbourhood_precinct',
    region: 'Woodstock & Observatory',
    neighbourhood: 'Observatory',
    plannerAreaToken: 'Observatory',
    facts: {
      address: 'Lower Main Rd, Observatory, Cape Town',
      coordinates: { lat: -33.9378, lng: 18.4704 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 180, label: '1.5–3 hours' },
      costClassification: 'budget',
      isFree: true,
      verifiedPriceNote: 'Free neighbourhood browsing; one of Cape Town’s most budget-friendly dining and coffee strips.',
      setting: 'hybrid',
      practicalNotes: [
        'Great for under-R250 outings: vintage clothing rails, secondhand bookshops, and generous café plates cluster along three walkable blocks.',
        'At night, stick to active lit blocks along Lower Main Road and use direct door-to-door ride-hail.',
      ],
      officialUrl: 'https://www.capetown.travel',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Victorian stoep verandas, secondhand book stacks, vintage thrift rails, and unpretentious courtyard cafés at the foot of Devil’s Peak.',
      longDescription:
        'Affectionately shortened to Obz, Observatory has been Cape Town’s offbeat student, artist, and activist hangout for generations. You come here when you want mismatched wooden chairs, dog-eared novels at Obz Books, vinyl records, and long conversations over affordable coffee or craft beer inside Victorian houses.',
      atmosphere: 'Eclectic, intellectual, thrift-and-espresso bohemian',
      whatToExpect: [
        'Compact three-block strip of vintage boutiques, record stores, and independent booksellers',
        'Student-friendly prices across cafés, bakeries, and evening bars',
        'Leafy residential side streets like Trill and Lower Wrench with secret garden courtyards',
      ],
      whyWorthVisiting:
        'Refreshing antidote to glossy tourist precincts — relaxed, creative, and genuinely affordable.',
      bestTimeOfDay: 'afternoon',
      honestCaveat:
        'Keep normal urban awareness around quiet side streets and station approaches after dark.',
    },
    experienceTags: ['Vintage & thrift', 'Secondhand books', 'Budget-friendly', 'Bohemian'],
    moods: ['under_radar', 'solo', 'after_dark', 'free_friendly'],
    media: [
      moodPhoto(
        'neighbourhoodCorner',
        'Editorial mood · Victorian stoep architecture beneath Table Mountain’s eastern slopes',
        'Sunlit historic Cape Town corner building with verandas beneath mountain slopes'
      ),
    ],
    nearbyIds: ['obz-books', 'ground-art-caffe', 'a-touch-of-madness', 'starlings-cafe'],
    suggestedPlanPrompt:
      'A relaxed budget-friendly afternoon in Observatory browsing bookshops and cafés under R250',
  },
  {
    id: 'sea-point-atlantic-strip',
    aliases: ['Sea Point', 'Regent Road Sea Point'],
    name: 'Sea Point Neighbourhood Strip',
    category: 'neighbourhoods_culture',
    subcategory: 'High-Density Walkable Coastal Urbanism',
    entityKind: 'neighbourhood_precinct',
    region: 'Atlantic Seaboard',
    neighbourhood: 'Sea Point',
    plannerAreaToken: 'Sea Point',
    facts: {
      address: 'Regent Rd & Main Rd, Sea Point, Cape Town',
      coordinates: { lat: -33.9195, lng: 18.3865 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 180, label: '1.5–3 hours' },
      costClassification: 'varies',
      isFree: true,
      verifiedPriceNote: 'Free coastal neighbourhood strolling; bakeries, delis, and bistros span budget to splurge.',
      setting: 'hybrid',
      practicalNotes: [
        'One of the very few Cape Town suburbs where pavements stay lively and walkable well past 21:00.',
        'Walk the parallel pairing: Regent Road for coffee, delis, and bagels; Beach Road one block west for open ocean.',
      ],
      officialUrl: 'https://www.capetown.travel',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Art Deco apartment blocks, New York-style bagel delis, artisanal gelato counters, and salt air rising between Lion’s Head and the sea.',
      longDescription:
        'Sea Point feels almost Mediterranean in its daily pavement rhythm. Locals pad down from 1930s Art Deco flats in sandals for morning cortados, pick up sour-cherry pastries or ramen along Regent Road, swim laps in the ocean-fed Pavilion pool, and wander out again at 21:30 for artisanal ice cream.',
      atmosphere: 'Walkable, urban-coastal, lively from dawn until late night',
      whatToExpect: [
        'Dense, flat, pedestrian-friendly blocks packed with independent bakeries, delis, and casual restaurants',
        'Art Deco architectural details framing steep views straight up Lion’s Head',
        'Instant transition from bustling street life onto the quiet Atlantic seawall',
      ],
      whyWorthVisiting:
        'Experiencing Cape Town on foot without needing a car between morning coffee, ocean swim, and evening gelato.',
      bestTimeOfDay: 'evening',
      honestCaveat:
        'Street parking on Regent and Main Roads is tight all day — walk, cycle, or take MyCiTi.',
    },
    experienceTags: ['Walkable suburb', 'Art Deco', 'Late-night gelato', 'Delis & cafés'],
    moods: ['after_dark', 'solo', 'foodie', 'coastal'],
    media: [
      placePhoto(
        'sea-point-coast',
        'Sea Point’s dense coastal skyline tucked between Signal Hill and the Atlantic',
        'Aerial view of Sea Point neighbourhood buildings and oceanfront promenade'
      ),
    ],
    nearbyIds: ['sea-point-promenade', 'mojo-market', 'saunders-rocks-tidal-pool'],
    suggestedPlanPrompt:
      'An evening coastal walk and dinner in Sea Point for two people under R550',
  },
  {
    id: 'gardens-kloof-street',
    aliases: ['Gardens', 'Kloof Street', 'Upper Kloof Street'],
    name: 'Gardens & Kloof Street',
    category: 'neighbourhoods_culture',
    subcategory: 'Leafy Foothill Dining, Courtyards & Indie Cinema',
    entityKind: 'neighbourhood_precinct',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Gardens',
    plannerAreaToken: 'Gardens',
    facts: {
      address: 'Kloof St, Gardens, Cape Town',
      coordinates: { lat: -33.9308, lng: 18.4112 },
      recommendedDuration: { minMinutes: 120, maxMinutes: 240, label: '2–4 hours' },
      costClassification: 'varies',
      isFree: true,
      verifiedPriceNote: 'Free neighbourhood stroll; home to everything from R45 espresso stops to candlelit dining.',
      setting: 'hybrid',
      practicalNotes: [
        'Start near De Lorentz/Park Road in upper Kloof Street and stroll downhill toward Bree Street so gravity works in your favour.',
        'Pairs naturally with an early screening at The Labia Theatre on Orange Street.',
      ],
      officialUrl: 'https://www.capetown.travel',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Cape Town’s quintessential neighbourhood spine — Victorian ironwork courtyards, palm-shaded bistros, and independent culture climbing straight toward Kloof Nek.',
      longDescription:
        'Ask a Capetonian where to spend an unstructured Saturday afternoon or first date, and Kloof Street almost always comes up. Table Mountain hangs impossibly huge at the top of every cross-street, jacarandas and oaks shade wine bars and Greek tavernas on historic squares, and evenings flow naturally from indie cinema to courtyard cocktails.',
      atmosphere: 'Warm, leafy, convivial evening glow',
      whatToExpect: [
        'Walkable string of courtyard restaurants, specialty cafés, wine bars, and design boutiques',
        'Historic Dunkley Square and Orange Street cultural landmarks just one block off the main hill',
        'Direct bus and road hop up Kloof Nek to Table Mountain and Camps Bay',
      ],
      whyWorthVisiting:
        'Effortlessly combines daytime café lingering with Cape Town’s warmest evening dining atmosphere.',
      bestTimeOfDay: 'evening',
      honestCaveat:
        'Popular dinner tables along Kloof Street book out by Thursday for Friday and Saturday nights.',
    },
    experienceTags: ['Courtyard dining', 'Date night', 'Walkable', 'Table Mountain views'],
    moods: ['after_dark', 'romantic', 'girls_day', 'slow_morning', 'foodie'],
    media: [
      moodPhoto(
        'eveningCourtyard',
        'Editorial mood · Candlelit heritage courtyard along Kloof Street in Gardens',
        'Warm twilight courtyard dining table with forest-green shutters and bougainvillea in Gardens'
      ),
    ],
    nearbyIds: ['kloof-street-house', 'marias-greek-cafe', 'black-sheep-restaurant', 'the-labia-theatre'],
    suggestedPlanPrompt:
      'An atmospheric evening in Gardens with an indie film or drinks and dinner on Kloof Street under R750',
  },
  {
    id: 'district-six-precinct',
    aliases: ['District Six'],
    name: 'District Six Memory Precinct',
    category: 'neighbourhoods_culture',
    subcategory: 'Site of Memory, Liberation Heritage & Urban Rebuilding',
    entityKind: 'neighbourhood_precinct',
    region: 'City Bowl & Gardens',
    neighbourhood: 'District Six / Zonnebloem',
    plannerAreaToken: 'City Bowl',
    facts: {
      address: 'Buitenkant St & Hanover St, District Six, Cape Town',
      coordinates: { lat: -33.9287, lng: 18.4265 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 120, label: '1–2 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Public streets free; anchor your visit at the District Six Museum on Buitenkant Street (R60 catalog guide) or guided ex-resident walks.',
      setting: 'hybrid',
      practicalNotes: [
        'Always begin inside the District Six Museum at 25A Buitenkant Street so the open slopes east of the city centre are understood rather than misread as empty land.',
      ],
      officialUrl: 'https://www.districtsix.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'The scarred slopes beneath Devil’s Peak where a vibrant, cosmopolitan port community of 60,000 people was forcibly uprooted after 1966 — and where memory and restitution continue today.',
      longDescription:
        'Before apartheid’s Group Areas Act bulldozers arrived, District Six’s Hanover Street pulsed with tailors, jazz musicians, mosques, churches, synagogues, and corner cafés. Walking from the Methodist Church museum out toward the preserved churches, mosques, and restitution homes on the hillside gives essential weight and honesty to any visit to Cape Town.',
      atmosphere: 'Reflective, historically vital, dignified',
      whatToExpect: [
        'Context-rich oral histories, street signs, and hand-inscribed floor maps at the District Six Museum',
        'Surviving places of worship that stood untouched while surrounding streets were razed',
        'Direct proximity to Buitenkant Street’s historic bakeries, bookshops, and roasteries',
      ],
      whyWorthVisiting:
        'You cannot understand modern Cape Town’s geography without standing where its heart was torn open and listening to those who lived there.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Visit during museum opening hours (Mon–Sat daytime) and book an ex-resident storyteller walk ahead if you want to walk the wider hillside meaningfully.',
    },
    experienceTags: ['Social history', 'Guided walks', 'Heritage', 'Essential context'],
    moods: ['solo', 'rainy_day', 'under_radar'],
    media: [
      placePhoto(
        'district-six-museum',
        'The historic Methodist Church housing the District Six Museum on Buitenkant Street',
        'Exterior facade of the District Six Museum building on Buitenkant Street, Cape Town'
      ),
    ],
    nearbyIds: ['district-six-museum', 'truth-coffee-roasting', 'the-book-lounge'],
    suggestedPlanPrompt:
      'A thoughtful morning visiting the District Six Museum followed by coffee and lunch in the City Bowl under R350',
  },
  {
    id: 'langa-guga-sthebe',
    aliases: [
      "Guga S'Thebe",
      "Guga S'Thebe Cultural Centre",
      "Guga S'thebe Cultural Centre",
      'Langa Cultural Precinct',
    ],
    name: "Guga S'Thebe Arts & Cultural Centre (Langa)",
    category: 'neighbourhoods_culture',
    subcategory: 'Community Arts Hub, Ceramics, Jazz & Heritage',
    entityKind: 'operating_venue',
    region: 'Cultural Precincts & Cape Flats',
    neighbourhood: 'Langa',
    plannerAreaToken: 'Langa',
    facts: {
      address: 'Washington St, Langa, Cape Town',
      coordinates: { lat: -33.9442, lng: 18.5269 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 180, label: '1.5–3 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote:
        'Arts centre courtyard entry is free/donation-based; ceramic workshops, studio pieces, and local Langa resident-led walking or jazz experiences are booked directly with local creators/guides.',
      hoursSourceNote: 'Typically Monday–Saturday daytime (09:00–16:30) — confirm workshop or performance schedules ahead.',
      setting: 'hybrid',
      practicalNotes: [
        'Skip voyeuristic bus “township tours” — visit Guga S’Thebe directly to buy from resident ceramicists and painters, or book a walk hosted by a Langa-based historian, musician, or culinary host.',
        'Located 15–20 minutes east of the City Bowl off the N2 on Washington Street.',
      ],
      officialUrl: 'https://www.capetown.travel',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'An award-winning community arts, theatre, and ceramics hub at the cultural heart of Cape Town’s oldest formal township, established in 1927.',
      longDescription:
        'Named after a Xhosa platter used to welcome and serve guests equally, Guga S’Thebe anchors Washington Street in Langa — the birthplace of giants of South African jazz like Brenda Fassie and Ringo Madlingozi, as well as historic anti-pass-law resistance in 1960. Built from vibrant mosaic, recycled shipping containers, and handcrafted timber, its studios hum with potters, painters, drummers, and youth theatre.',
      atmosphere: 'Creative, welcoming, artist-led community energy',
      whatToExpect: [
        'Working pottery, textile, beadwork, and fine-art studios where you buy directly from the makers',
        'Striking sustainable amphitheatre and gallery spaces built with local artisans',
        'Neighbouring Langa Heritage Museum (in the old pass office) just down Washington Street',
      ],
      whyWorthVisiting:
        'Engages with Langa as a living centre of contemporary Cape arts, jazz, and civic history — on residents’ own creative terms.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Always ask artists before photographing inside active studios, and arrange local walking guides directly rather than wandering residential yards unannounced.',
    },
    experienceTags: ['Community arts', 'Ceramics & studios', 'Jazz heritage', 'Local makers'],
    moods: ['under_radar', 'solo', 'saturday'],
    media: [
      moodPhoto(
        'contemporaryGallery',
        'Editorial mood · Contemporary Cape studio and sculptural craft',
        'Sunlit exhibition and studio space showcasing sculptural ceramics and earth-toned artworks'
      ),
    ],
    nearbyIds: ['district-six-museum', 'kirstenbosch-botanical-garden'],
    suggestedPlanPrompt:
      'A cultural morning exploring Cape Town art and heritage spaces with a relaxed local lunch under R450',
  },
];
