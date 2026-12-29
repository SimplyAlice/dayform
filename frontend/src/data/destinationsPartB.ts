import type { CapeTownDestination } from './catalogueTypes.ts';
import { moodPhoto, placePhoto } from './capeTownMediaRegistry.ts';

/**
 * Curated Cape Town destinations — Part B (Categories 6–9):
 *   6. Museums, Galleries & Creative Spaces (10)
 *   7. Food, Coffee & Lifestyle (20)
 *   8. Adventure & Activities (7)
 *   9. Hidden Gems & Lesser-Known Experiences (7)
 */
export const DESTINATIONS_PART_B: CapeTownDestination[] = [
  // =========================================================================
  // 6. MUSEUMS, GALLERIES & CREATIVE SPACES (10)
  // =========================================================================
  {
    id: 'zeitz-mocaa',
    backendOptionIds: [
      '30000000-0000-0000-0000-000000000006',
      '40000000-0000-0000-0000-000000000003',
    ],
    aliases: [
      'Zeitz MOCAA',
      'Zeitz Museum of Contemporary Art Africa',
      'Zeitz MOCAA Contemporary Art Tour',
    ],
    name: 'Zeitz MOCAA',
    category: 'museums_galleries',
    subcategory: 'Monumental Grain-Silo Museum of Contemporary African Art',
    entityKind: 'operating_venue',
    region: 'V&A Waterfront & Foreshore',
    neighbourhood: 'Silo District · V&A Waterfront',
    plannerAreaToken: 'Waterfront',
    cardLayout: 'portrait_tall',
    facts: {
      address: 'Silo District, S Arm Rd, V&A Waterfront, Cape Town',
      coordinates: { lat: -33.9082, lng: 18.4227 },
      recommendedDuration: { minMinutes: 120, maxMinutes: 180, label: '2–3 hours' },
      costClassification: 'moderate',
      isFree: false,
      verifiedPriceNote:
        'Dayform catalog guide R250 standard entry; under-18s enter free, and African citizens receive free Wednesday morning entry (10:00–13:00 with valid ID/passport — verify current policy at zeitzmocaa.museum).',
      openingHours: '10:00 - 18:00',
      hoursSourceNote: 'Open Tuesday–Sunday 10:00–18:00 (last entry 17:30); verify Monday closures.',
      setting: 'indoor',
      accessibilityNote: 'Glass tubular lifts, level gallery floors, ramps, and accessible restrooms across all levels.',
      practicalNotes: [
        'Take the cylindrical glass elevator straight to Level 6 first for the rooftop sculpture terrace overlooking Table Mountain, then work down floor by floor.',
      ],
      officialUrl: 'https://zeitzmocaa.museum',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Forty-two concrete grain-silo tubes carved open like a giant seed kernel to hold contemporary art from across Africa and its diaspora.',
      longDescription:
        'Stepping into Thomas Heatherwick’s hollowed-out 1924 harbour grain elevator stops conversation immediately: raw concrete cylinders soar twenty-seven metres to pillowed glass skylights above. Across six exhibition floors, ambitious solo retrospectives and video installations give African contemporary practice the scale and curatorial seriousness it deserves.',
      atmosphere: 'Cathedral-scale brutalist concrete, contemplative, world-class curation',
      whatToExpect: [
        'Soaring central concrete atrium carved mathematically in the shape of a single maize grain',
        'Major rotating exhibitions spanning painting, photography, textile installation, and sound art',
        'Level 6 sculpture garden and café looking back at Table Mountain over the harbour',
      ],
      whyWorthVisiting:
        'Both the single boldest interior space in Cape Town and the continent’s flagship contemporary art museum.',
      bestTimeOfDay: 'afternoon',
      honestCaveat:
        'Give yourself at least two full hours; rushing only the atrium misses powerful video and textile works on upper floors.',
    },
    experienceTags: ['Contemporary African art', 'Iconic architecture', 'Rainy-day hero', 'Accessible'],
    moods: ['rainy_day', 'solo', 'romantic', 'saturday'],
    media: [
      placePhoto(
        'zeitz-mocaa',
        'Pillowed glass windows and historic concrete towers of Zeitz MOCAA in the Silo District',
        'Exterior concrete grain silo architecture and geometric glass windows of Zeitz MOCAA in Cape Town'
      ),
    ],
    nearbyIds: ['va-waterfront', 'oranjezicht-city-farm-market', 'va-waterfront-food-market', 'two-oceans-aquarium'],
    suggestedPlanPrompt:
      'A rainy-day cultural afternoon visiting Zeitz MOCAA and lunch at the Waterfront under R600',
  },
  {
    id: 'district-six-museum',
    backendOptionIds: ['30000000-0000-0000-0000-000000000008'],
    aliases: ['District Six Museum'],
    name: 'District Six Museum',
    category: 'museums_galleries',
    subcategory: 'Living Community Memorial & Oral-History Archive',
    entityKind: 'operating_venue',
    region: 'City Bowl & Gardens',
    neighbourhood: 'City Bowl / District Six',
    plannerAreaToken: 'City Bowl',
    facts: {
      address: '25A Buitenkant St, Zonnebloem, Cape Town',
      coordinates: { lat: -33.9278, lng: 18.4235 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 105, label: '1–1.75 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog guide from R60 self-guided entry; guided walks with former residents priced slightly higher.',
      openingHours: '09:00 - 16:00',
      hoursSourceNote: 'Open Monday–Saturday 09:00–16:00 (closed Sundays) — check districtsix.co.za.',
      setting: 'indoor',
      practicalNotes: [
        'Opt for the guided tour led by a former District Six resident whenever available — first-person memory transforms the exhibition.',
      ],
      officialUrl: 'https://www.districtsix.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Original blue enamel street signs, family portraits, and a hand-annotated floor map inside an 1880s Methodist church where former residents wrote themselves back onto erased streets.',
      longDescription:
        'Rather than feeling coldly institutional, the District Six Museum feels intensely personal. Former neighbours inscribed their family names directly onto a giant canvas map covering the sanctuary floor, hung up recovered barber-shop signs, musical instruments, and recipes, and built an archive of community life before forced removals.',
      atmosphere: 'Intimate, deeply moving, human-scaled storytelling',
      whatToExpect: [
        'Towering column of original recovered Hanover, Horstley, and Caledon Street signs',
        'Listening booths playing jazz recordings and oral histories from pre-demolition neighbours',
        'Bookshop carrying South African social history, poetry, and memoirs',
      ],
      whyWorthVisiting:
        'Quietly one of the most memorable and honest hours you can spend anywhere in Cape Town.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Closed on Sundays; plan for Monday through Saturday before 15:00.',
    },
    experienceTags: ['Oral history', 'Apartheid memory', 'Rainy-day cultural', 'Guided storytelling'],
    moods: ['rainy_day', 'solo', 'under_radar'],
    media: [
      placePhoto(
        'district-six-museum',
        'District Six Museum inside the historic Buitenkant Street Methodist Church',
        'Historic white facade of the District Six Museum on Buitenkant Street in Cape Town'
      ),
    ],
    nearbyIds: ['truth-coffee-roasting', 'the-book-lounge', 'honest-chocolate-cafe'],
    suggestedPlanPrompt:
      'A cultural morning at District Six Museum followed by coffee at Truth or The Book Lounge in the City Bowl under R300',
  },
  {
    id: 'iziko-sa-national-gallery',
    backendOptionIds: ['30000000-0000-0000-0000-000000000009'],
    aliases: ['Iziko South African National Gallery', 'South African National Gallery', 'ISANG'],
    name: 'Iziko South African National Gallery',
    category: 'museums_galleries',
    subcategory: 'National Fine Art Collection on Company’s Garden',
    entityKind: 'operating_venue',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Gardens / Company’s Garden',
    plannerAreaToken: 'Gardens',
    facts: {
      address: 'Government Ave, Company’s Garden, Gardens, Cape Town',
      coordinates: { lat: -33.9288, lng: 18.4172 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 120, label: '1–2 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog guide from R60 adult tariff (student/pensioner concessions and commemorative free Iziko days apply).',
      openingHours: '09:00 - 17:00',
      setting: 'indoor',
      accessibilityNote: 'Ramp access from Government Avenue and single-level exhibition halls.',
      practicalNotes: [
        'Sits midway down Company’s Garden pedestrian avenue — combine naturally with a park walk and bookshop coffee.',
      ],
      officialUrl: 'https://www.iziko.org.za/museums/south-african-national-gallery',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'High-ceilinged 1930s galleries putting historic beadwork, resistance printmaking, and sharp contemporary South African voices into direct conversation.',
      longDescription:
        'Framed by the reflecting pond and oaks of Company’s Garden, the National Gallery regularly re-curates South Africa’s visual canon — placing twentieth-century modernists like Gerard Sekoto and Irma Stern alongside urgent contemporary photography, sculpture, and archival textile works.',
      atmosphere: 'Quiet, sunlit neoclassical rooms, thoughtful curation',
      whatToExpect: [
        'Rotating thematic hangs drawing from South Africa’s national fine-art and heritage collection',
        'Peaceful central atrium courtyard inside the 1930 pavilion',
        'Direct step-out onto Company’s Garden lawns',
      ],
      whyWorthVisiting:
        'Calm, affordable, uncrowded art viewing right in the green heart of Gardens.',
      bestTimeOfDay: 'afternoon',
      honestCaveat:
        'Individual wings close periodically during exhibition changeovers — check current exhibitions on iziko.org.za.',
    },
    experienceTags: ['South African fine art', 'Museum precinct', 'Affordable culture', 'Indoor'],
    moods: ['rainy_day', 'solo', 'romantic'],
    media: [
      placePhoto(
        'iziko-national-gallery',
        'Iziko South African National Gallery facing Company’s Garden',
        'Neoclassical entrance facade and reflecting pool of the Iziko South African National Gallery'
      ),
    ],
    nearbyIds: ['companys-garden', 'iziko-sa-museum-planetarium', 'the-labia-theatre', 'the-book-lounge'],
    suggestedPlanPrompt:
      "A quiet afternoon visiting Iziko South African National Gallery and Company's Garden with coffee in Gardens under R300",
  },
  {
    id: 'iziko-sa-museum-planetarium',
    aliases: ['Iziko South African Museum', 'Iziko Planetarium', 'South African Museum'],
    name: 'Iziko South African Museum & Digital Dome',
    category: 'museums_galleries',
    subcategory: 'Natural History, Whale Well & Planetarium Dome',
    entityKind: 'operating_venue',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Gardens / Company’s Garden',
    plannerAreaToken: 'Gardens',
    facts: {
      address: '25 Queen Victoria St, Gardens, Cape Town',
      coordinates: { lat: -33.9293, lng: 18.4148 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 150, label: '1.5–2.5 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Modest Iziko museum admission; Planetarium Digital Dome shows ticketed separately.',
      hoursSourceNote: 'Museum typically 09:00–17:00 daily; check Digital Dome screening times online.',
      setting: 'indoor',
      accessibilityNote: 'Lifts connect multi-storey galleries including the famous three-storey Whale Well.',
      practicalNotes: [
        'Don’t miss the Linton Panel and rock-art galleries on the upper floor or the blue-whale skeleton suspended in the Whale Well.',
      ],
      officialUrl: 'https://www.iziko.org.za/museums/south-african-museum',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Founded in 1825 at the top of Company’s Garden, famous for its soaring three-storey Whale Well, Karoo fossil halls, and immersive Planetarium dome.',
      longDescription:
        'On a wet winter afternoon in Gardens, few places beat standing beneath a twenty-metre blue-whale skeleton while recordings of southern ocean whale song echo gently up the stairwell. Upstairs, ancient San rock art and 250-million-year-old Karoo therapsid fossils ground southern Africa’s deep time.',
      atmosphere: 'Classic natural-history wonder, quiet rainy-day refuge',
      whatToExpect: [
        'Suspended skeletons and casts of whales and dolphins spanning three open floors',
        'World-renowned San rock-art and Karoo palaeontology collections',
        'Adjacent Iziko Planetarium and Digital Dome for 360° astronomy shows',
      ],
      whyWorthVisiting:
        'A rainy-day classic that delights curious adults just as much as families.',
      bestTimeOfDay: 'afternoon',
      honestCaveat:
        'Planetarium dome shows run at fixed scheduled slots and sell out during school holidays.',
    },
    experienceTags: ['Natural history', 'Planetarium', 'Rainy-day refuge', 'Rock art'],
    moods: ['rainy_day', 'solo', 'saturday'],
    media: [
      placePhoto(
        'iziko-sa-museum',
        'Historic stone facade of the Iziko South African Museum at the top of Company’s Garden',
        'Grand historic building and palm lawns of the Iziko South African Museum in Gardens, Cape Town'
      ),
    ],
    nearbyIds: ['companys-garden', 'iziko-sa-national-gallery', 'the-labia-theatre', 'marias-greek-cafe'],
    suggestedPlanPrompt:
      'A rainy afternoon visiting Gardens museums followed by Greek meze or cinema in Gardens under R500',
  },
  {
    id: 'bo-kaap-museum',
    backendOptionIds: ['30000000-0000-0000-0000-000000000007'],
    aliases: ['Bo-Kaap Museum', 'Bo-Kaap Museum & Heritage Quarter', 'Iziko Bo-Kaap Museum'],
    name: 'Iziko Bo-Kaap Museum',
    category: 'museums_galleries',
    subcategory: '1760s Cape Georgian Homestead & Cape Muslim History',
    entityKind: 'operating_venue',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Bo-Kaap',
    plannerAreaToken: 'Bo-Kaap',
    facts: {
      address: '71 Wale St, Bo-Kaap, Cape Town',
      coordinates: { lat: -33.9212, lng: 18.4148 },
      recommendedDuration: { minMinutes: 45, maxMinutes: 75, label: '45–75 minutes' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog guide from R60 adult entry.',
      openingHours: '09:00 - 16:00',
      hoursSourceNote: 'Open Monday–Saturday 09:00–16:00 (check public holiday & Sunday closures on iziko.org.za).',
      setting: 'indoor',
      practicalNotes: [
        'Start here before walking Rose and Chiappini Streets so the architecture and community history make full sense.',
      ],
      officialUrl: 'https://www.iziko.org.za/museums/bo-kaap-museum',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Built in the 1760s on upper Wale Street — the oldest surviving house in Bo-Kaap still retaining its original wave-parapet stoep and early Cape Muslim archives.',
      longDescription:
        'Behind its whitewashed and pastel facade, 71 Wale Street preserves the story of skilled tailors, builders, musicians, and Arabic-Afrikaans scholars who shaped Cape Town’s language and culture after emancipation in 1834.',
      atmosphere: 'Quiet domestic scale, archival photographs, historic timber floors',
      whatToExpect: [
        'Intact eighteenth-century Voorhuis rooms and curved street stoep',
        'Exhibitions on Arabic-Afrikaans script, Cape Malay musical traditions, and community resistance to gentrification',
        'Direct stepping-off point into upper Wale Street spice shops',
      ],
      whyWorthVisiting:
        'Turns a quick walk past Bo-Kaap’s bright walls into an informed, respectful encounter with the neighbourhood.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Compact museum — 45 to 60 minutes is ideal before exploring the surrounding streets.',
    },
    experienceTags: ['Cape Muslim heritage', '1760s architecture', 'Iziko museum', 'Bo-Kaap'],
    moods: ['solo', 'rainy_day', 'slow_morning'],
    media: [
      placePhoto(
        'bo-kaap',
        'Historic homes along Bo-Kaap’s cobbled slopes near 71 Wale Street',
        'Vibrant painted heritage homes lining a cobbled street in Bo-Kaap, Cape Town'
      ),
    ],
    nearbyIds: ['bo-kaap-quarter', 'clarkes-bar-dining-room', 'signal-hill'],
    suggestedPlanPrompt:
      'A morning visit to Bo-Kaap Museum and spice quarter followed by brunch on Bree Street under R350',
  },
  {
    id: 'norval-foundation',
    aliases: ['Norval Foundation', 'Norval Sculpture Garden'],
    name: 'Norval Foundation & Sculpture Garden',
    category: 'museums_galleries',
    subcategory: 'Wetland Sculpture Park & Contemporary Art Pavilion',
    entityKind: 'operating_venue',
    region: 'Southern Suburbs & Constantia',
    neighbourhood: 'Steenberg / Tokai',
    plannerAreaToken: 'Constantia',
    facts: {
      address: '4 Steenberg Rd, Tokai, Cape Town',
      coordinates: { lat: -34.0754, lng: 18.4368 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 165, label: '1.5–2.75 hours' },
      costClassification: 'moderate',
      isFree: false,
      verifiedPriceNote: 'Museum & sculpture garden day ticket or annual membership available — check current rates at norvalfoundation.org.',
      hoursSourceNote: 'Typically Wednesday–Sunday daytime (closed Mondays & Tuesdays) — verify before travelling.',
      setting: 'hybrid',
      accessibilityNote: 'Step-free modernist galleries and paved wetland sculpture-garden paths.',
      practicalNotes: [
        'Sits at the foot of Ou Kaapse Weg beside Steenberg vineyards — an effortless pairing with Constantia wine farms or Silvermine.',
      ],
      officialUrl: 'https://www.norvalfoundation.org',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A crisp glass-and-timber museum pavilion opening onto indigenous Cape Flats wetland gardens dotted with monumental bronze and steel sculptures.',
      longDescription:
        'Where Zeitz MOCAA is urban and vertical, Norval is serene, horizontal, and botanical. Inside, museum-quality retrospectives trace twentieth- and twenty-first-century African modernism (from Gerard Sekoto and Alexis Preller to Zanele Muholi); outside, wooden boardwalks cross protected wetlands holding Cape dwarf chameleons and Western leopard toads beneath Constantiaberg.',
      atmosphere: 'Architectural calm, reed wetlands, vineyard-adjacent sophistication',
      whatToExpect: [
        'Light-filled galleries with floor-to-ceiling glass looking straight onto the outdoor wetland sculpture park',
        'On-site Grub & Vine Norval dining overlooking the sculptures and mountains',
        'Dedicated art research library and children’s creative playground',
      ],
      whyWorthVisiting:
        'Arguably the calmest, most beautifully sited art afternoon in greater Cape Town.',
      bestTimeOfDay: 'afternoon',
      honestCaveat:
        'Closed Mondays and Tuesdays — always plan Norval for Wednesday through Sunday.',
    },
    experienceTags: ['Sculpture garden', 'African modernism', 'Wetland walk', 'Constantia valley'],
    moods: ['romantic', 'girls_day', 'solo', 'rainy_day'],
    media: [
      moodPhoto(
        'contemporaryGallery',
        'Editorial mood · Sunlit contemporary Cape gallery architecture and sculpture',
        'Light-filled contemporary art gallery interior with stone sculptures and earth-toned paintings'
      ),
    ],
    nearbyIds: ['groot-constantia-estate', 'silvermine-nature-reserve', 'constantia-greenbelt'],
    suggestedPlanPrompt:
      'A cultured afternoon of art and vineyard views around Constantia for two under R900',
  },
  {
    id: 'goodman-gallery',
    backendOptionIds: ['30000000-0000-0000-0000-000000000024'],
    aliases: ['Goodman Gallery', 'Goodman Gallery Cape Town'],
    name: 'Goodman Gallery Cape Town',
    category: 'museums_galleries',
    subcategory: 'Landmark Contemporary African Art Gallery',
    entityKind: 'operating_venue',
    region: 'Woodstock & Observatory',
    neighbourhood: 'Woodstock',
    plannerAreaToken: 'Woodstock',
    facts: {
      address: '37A Somerset Rd / Sir Lowry Rd corridor (3rd Floor Fairweather House, 176 Sir Lowry Rd), Woodstock, Cape Town',
      coordinates: { lat: -33.9278, lng: 18.4455 },
      recommendedDuration: { minMinutes: 40, maxMinutes: 75, label: '40–75 minutes' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free gallery admission.',
      openingHours: '09:30 - 17:00',
      hoursSourceNote: 'Tuesday–Friday 09:30–17:30, Saturday 09:30–16:00 (confirm current show schedule at goodman-gallery.com).',
      setting: 'indoor',
      practicalNotes: [
        'Pair directly with Stevenson Gallery and Rosetta Roastery within five minutes in Woodstock.',
      ],
      officialUrl: 'https://www.goodman-gallery.com',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Museum-calibre exhibitions from internationally acclaimed African and global artists — completely free to walk into.',
      longDescription:
        'Founded in 1966 and famous for championing politically fearless artists during and after apartheid (including William Kentridge, David Goldblatt, and Mikhael Subotzky), Goodman’s Cape Town space mounts rigorous, quietly breathtaking solo and group exhibitions.',
      atmosphere: 'Hushed white-cube focus, intellectually sharp, unhurried',
      whatToExpect: [
        'Large-scale solo shows by leading South African and international contemporary artists',
        'Zero entry fee and welcoming gallery staff happy to share exhibition notes',
        'Easy pairing with Woodstock’s coffee roasteries and neighbouring galleries',
      ],
      whyWorthVisiting:
        'World-biennale quality contemporary art without spending a single Rand on tickets.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Closes briefly between exhibitions during install weeks, and closed on Sundays.',
    },
    experienceTags: ['Contemporary art', 'Free gallery', 'Woodstock art walk', 'Indoor'],
    moods: ['free_friendly', 'solo', 'rainy_day', 'romantic'],
    media: [
      moodPhoto(
        'contemporaryGallery',
        'Editorial mood · Contemporary Woodstock gallery space',
        'Airy contemporary art gallery with whitewashed brick arches and timber floors'
      ),
    ],
    nearbyIds: ['stevenson-gallery', 'woodstock-exchange', 'rosetta-roastery-woodstock'],
    suggestedPlanPrompt:
      'A free morning gallery hop in Woodstock followed by specialty coffee at Rosetta Roastery under R180',
  },
  {
    id: 'stevenson-gallery',
    backendOptionIds: ['30000000-0000-0000-0000-000000000025'],
    aliases: ['Stevenson Gallery', 'Stevenson Cape Town'],
    name: 'Stevenson Gallery',
    category: 'museums_galleries',
    subcategory: 'Cutting-Edge Contemporary Photography, Painting & Installation',
    entityKind: 'operating_venue',
    region: 'Woodstock & Observatory',
    neighbourhood: 'Woodstock',
    plannerAreaToken: 'Woodstock',
    facts: {
      address: 'Buchanan Building, 160 Sir Lowry Rd, Woodstock, Cape Town',
      coordinates: { lat: -33.9272, lng: 18.4442 },
      recommendedDuration: { minMinutes: 40, maxMinutes: 75, label: '40–75 minutes' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free gallery entry.',
      openingHours: '09:00 - 17:00',
      hoursSourceNote: 'Monday–Friday 09:00–17:00, Saturday 10:00–13:00 (closed Sundays).',
      setting: 'indoor',
      practicalNotes: [
        'Note Saturday’s earlier 13:00 closing time — visit Stevenson first on Saturday mornings before heading to Neighbourgoods Market.',
      ],
      officialUrl: 'https://www.stevenson.info',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Expansive industrial gallery rooms inside Woodstock’s Buchanan Building representing some of the boldest contemporary artists on the continent.',
      longDescription:
        'Representing voices such as Zanele Muholi, Penny Siopis, Portia Zvavahera, and Moshekwa Langa, Stevenson consistently stages exhibitions that end up travelling to Tate Modern or Venice — yet on a Tuesday morning in Woodstock you often have the entire luminous space almost to yourself.',
      atmosphere: 'Expansive, quiet, fearless contemporary curation',
      whatToExpect: [
        'Generous industrial ceiling heights built for monumental canvases and video rooms',
        'Printed curatorial essays that genuinely illuminate the work without jargon',
        'Immediate walk to Woodstock Exchange across Sir Lowry Road',
      ],
      whyWorthVisiting:
        'Essential stop on any serious Cape Town art itinerary — intimate, free, and consistently provocative.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Closes at 13:00 on Saturdays and all day Sunday.',
    },
    experienceTags: ['Free gallery', 'Contemporary photography', 'Woodstock', 'Art walk'],
    moods: ['free_friendly', 'solo', 'rainy_day', 'under_radar'],
    media: [
      moodPhoto(
        'contemporaryGallery',
        'Editorial mood · Industrial contemporary gallery rooms in Woodstock',
        'Minimalist contemporary gallery space with natural daylight and wooden floors'
      ),
    ],
    nearbyIds: ['goodman-gallery', 'woodstock-exchange', 'rosetta-roastery-woodstock'],
    suggestedPlanPrompt:
      'An art-focused morning at Stevenson and Goodman galleries with coffee in Woodstock under R200',
  },
  {
    id: 'montebello-design-centre',
    backendOptionIds: ['30000000-0000-0000-0000-000000000036'],
    aliases: ['Montebello Design Centre', 'Montebello Newlands'],
    name: 'Montebello Design Centre',
    category: 'museums_galleries',
    subcategory: 'Heritage Stables Craft Studios, Nursery & Camphor Courtyard',
    entityKind: 'operating_venue',
    region: 'Southern Suburbs & Constantia',
    neighbourhood: 'Newlands',
    plannerAreaToken: 'Newlands',
    facts: {
      address: '31 Newlands Ave, Newlands, Cape Town',
      coordinates: { lat: -33.9742, lng: 18.4581 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 120, label: '1–2 hours' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free courtyard and studio browsing; ceramics, prints, plants, and Gardener’s Cottage café priced individually.',
      openingHours: '09:00 - 16:30',
      setting: 'hybrid',
      practicalNotes: [
        'Book or arrive early for breakfast beneath the gigantic camphor trees at The Gardener’s Cottage inside Montebello.',
      ],
      officialUrl: 'https://www.montebello.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Historic stone estate stables and greenhouses under towering camphor trees, filled with working potters, printmakers, jewellers, and an heirloom nursery.',
      longDescription:
        'Founded as a non-profit incubator for local craft and design on historic Newlands Avenue, Montebello feels miles away from commercial retail. You wander cobbled stable lanes watching ceramicists throw clay and bookbinders press paper, browse indigenous seedlings in the historic greenhouse, and drink tea under century-old camphor branches.',
      atmosphere: 'Leafy artisan sanctuary, tactile craft, peaceful Newlands shade',
      whatToExpect: [
        'Over twenty working studios spanning ceramics, textiles, jewellery, woodwork, and fine printmaking',
        'Historic Victorian conservatory and indigenous plant nursery',
        'Outdoor breakfast and lunch tables beneath giant camphor trees',
      ],
      whyWorthVisiting:
        'One of the Southern Suburbs’ loveliest hidden pockets — unhurried, green, and genuinely maker-led.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Individual maker studios keep slightly varied hours on Sundays and Mondays; Tuesday–Saturday sees every studio open.',
    },
    experienceTags: ['Craft studios', 'Ceramics', 'Camphor courtyard', 'Hidden gem'],
    moods: ['under_radar', 'slow_morning', 'girls_day', 'free_friendly', 'solo'],
    media: [
      moodPhoto(
        'slowCoffee',
        'Editorial mood · Leafy courtyard coffee beneath mature Southern Suburbs trees',
        'Two ceramic coffee cups and pastry on a wooden courtyard table under dappled tree shade'
      ),
    ],
    nearbyIds: ['newlands-forest', 'kirstenbosch-botanical-garden', 'arderne-gardens'],
    suggestedPlanPrompt:
      'A slow morning browsing craft studios at Montebello Design Centre and walking Newlands Forest under R300',
  },
  {
    id: 'woodstock-exchange',
    backendOptionIds: ['30000000-0000-0000-0000-000000000026'],
    aliases: ['Woodstock Exchange', 'WEX'],
    name: 'Woodstock Exchange',
    category: 'museums_galleries',
    subcategory: 'Design Incubator, Makers Courtyard & Espresso Hub',
    entityKind: 'operating_venue',
    region: 'Woodstock & Observatory',
    neighbourhood: 'Woodstock',
    plannerAreaToken: 'Woodstock',
    facts: {
      address: '66-68 Albert Rd, Woodstock, Cape Town',
      coordinates: { lat: -33.9268, lng: 18.445 },
      recommendedDuration: { minMinutes: 45, maxMinutes: 90, label: '45–90 minutes' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free ground-floor atrium and studio browsing; Rosetta Roastery coffee from ~R45–R80.',
      openingHours: '08:30 - 17:00',
      setting: 'indoor',
      practicalNotes: [
        'Best visited weekdays or Saturday mornings when ground-floor independent design shops and Rosetta’s espresso bar are humming.',
      ],
      officialUrl: 'https://woodstockexchange.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A light-filled industrial arcade on Albert Road bringing illustrators, leatherworkers, surfboard shapers, and Rosetta Roastery under one glass atrium.',
      longDescription:
        'Anchored by bold courtyard murals and steel-framed workshop windows, Woodstock Exchange works as an everyday creative workshop rather than a tourist mall. Grab a single-origin pour-over at Rosetta in the atrium and browse small-run local print, homeware, and apparel studios.',
      atmosphere: 'Working studio energy, specialty coffee aroma, graphic murals',
      whatToExpect: [
        'Covered glass-roofed brick arcade sheltering coffee, bakeries, and local design stores',
        'Immediate walking link to Stevenson and Goodman galleries next door',
      ],
      whyWorthVisiting:
        'Natural starting anchor for any Woodstock morning before visiting the surrounding galleries.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Quiet on Sundays when creative studios and offices close.',
    },
    experienceTags: ['Local design', 'Indoor arcade', 'Coffee culture', 'Woodstock'],
    moods: ['slow_morning', 'rainy_day', 'solo', 'free_friendly'],
    media: [
      placePhoto(
        'woodstock-precinct',
        'Woodstock creative corridor along Albert and Sir Lowry Roads',
        'Industrial brick streetscape in Woodstock beneath Devil’s Peak'
      ),
    ],
    nearbyIds: ['rosetta-roastery-woodstock', 'stevenson-gallery', 'goodman-gallery', 'neighbourgoods-market'],
    suggestedPlanPrompt:
      'A rainy morning exploring Woodstock Exchange, coffee roasteries, and nearby galleries under R250',
  },

  // =========================================================================
  // 7. FOOD, COFFEE & LIFESTYLE (20)
  // =========================================================================
  {
    id: 'truth-coffee-roasting',
    backendOptionIds: [
      '30000000-0000-0000-0000-000000000011',
      '40000000-0000-0000-0000-000000000006',
    ],
    aliases: ['Truth Coffee', 'Truth Coffee Roasting', 'Artisan Coffee & Steampunk Brunch'],
    name: 'Truth Coffee Roasting',
    category: 'food_coffee_lifestyle',
    subcategory: 'Brass-Cast Roastery & All-Day Brunch Warehouse',
    entityKind: 'operating_venue',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Buitenkant Street · City Bowl',
    plannerAreaToken: 'City Bowl',
    facts: {
      address: '36 Buitenkant St, Cape Town City Centre',
      coordinates: { lat: -33.9284, lng: 18.4227 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 90, label: '1–1.5 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog brunch & specialty coffee guide around R140–R180 per person.',
      openingHours: '07:00 - 18:00',
      setting: 'indoor',
      practicalNotes: [
        'Sits two doors away from the District Six Museum and The Book Lounge — one of central Cape Town’s best walkable trios.',
      ],
      officialUrl: 'https://truth.coffee',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A roaring vintage cast-iron Probat roaster surrounded by brass gauges, leather booths, and seriously dialled-in espresso on Buitenkant Street.',
      longDescription:
        'What could easily have been a steampunk design gimmick works because the roasting team treats green beans with obsessive precision. Sunlight slants into a three-storey Victorian warehouse smelling of caramelising roast batches, while baristas pull syrupy single-origins alongside eggs Benedict and flaky croissants.',
      atmosphere: 'Theatrical brass-and-leather warmth, high-energy morning buzz',
      whatToExpect: [
        'Working cast-iron Colossus coffee roaster operating right in the centre of the floor',
        'Extensive filter, cold-brew, and espresso menu paired with full cooked breakfasts',
        'Fast Wi-Fi and sheltered warehouse warmth on wet Cape winter mornings',
      ],
      whyWorthVisiting:
        'Dramatic interior design backed up by genuinely benchmark South African coffee roasting.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Weekend brunch between 09:30 and 11:30 draws a door queue — slip in before 08:45.',
    },
    experienceTags: ['Specialty roastery', 'Brunch', 'Rainy-day café', 'City Bowl'],
    moods: ['slow_morning', 'rainy_day', 'solo', 'foodie'],
    media: [
      moodPhoto(
        'slowCoffee',
        'Editorial mood · Specialty Cape Town roastery espresso and pastry',
        'Artisan flat whites and warm pastry served on timber table'
      ),
    ],
    nearbyIds: ['district-six-museum', 'the-book-lounge', 'honest-chocolate-cafe'],
    suggestedPlanPrompt:
      'A slow morning of specialty coffee and brunch in the City Bowl followed by bookshop browsing under R300',
  },
  {
    id: 'rosetta-roastery-woodstock',
    backendOptionIds: ['30000000-0000-0000-0000-000000000027'],
    aliases: ['Rosetta Roastery', 'Rosetta Roastery Woodstock'],
    name: 'Rosetta Roastery',
    category: 'food_coffee_lifestyle',
    subcategory: 'Single-Origin Micro-Roastery & Pour-Over Bar',
    entityKind: 'operating_venue',
    region: 'Woodstock & Observatory',
    neighbourhood: 'Woodstock & Bree Street (City Bowl / Gardens border)',
    plannerAreaToken: 'Woodstock',
    facts: {
      address: '66 Albert Rd, Woodstock Exchange, Woodstock, Cape Town',
      coordinates: { lat: -33.9268, lng: 18.4451 },
      recommendedDuration: { minMinutes: 35, maxMinutes: 60, label: '35–60 minutes' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog espresso & pour-over guide around R45–R85.',
      openingHours: '08:00 - 16:00',
      setting: 'indoor',
      practicalNotes: [
        'Ask the barista which seasonal Kenyan, Ethiopian, or Colombian filter batch is on the V60 menu that morning.',
      ],
      officialUrl: 'https://www.rosettaroastery.com',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Minimalist monochrome pour-over craftsmanship celebrating bright, unblended single-origin coffees inside the Woodstock Exchange atrium.',
      longDescription:
        'Where many cafés drown espresso under dark roast and milk, Rosetta treats coffee more like small-lot wine: transparent farm provenance, delicate floral and stone-fruit filter brews, and quiet focus without pretension.',
      atmosphere: 'Clean minimalist craft, quiet morning ritual',
      whatToExpect: [
        'Rotating single-origin espresso and hand-poured V60 filter flights',
        'Whole-bean bags with detailed tasting and producer cards to take home',
        'Covered atrium seating steps from Woodstock’s contemporary galleries',
      ],
      whyWorthVisiting:
        'For purists who care about what is actually in the cup, Rosetta sits at the very top of Cape Town’s coffee table.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Focused strictly on coffee and light pastries rather than heavy cooked lunches.',
    },
    experienceTags: ['Single-origin coffee', 'Pour-over bar', 'Budget luxury', 'Woodstock'],
    moods: ['slow_morning', 'solo', 'rainy_day'],
    media: [
      moodPhoto(
        'slowCoffee',
        'Editorial mood · Morning specialty coffee ritual',
        'Ceramic cups of specialty coffee and morning pastry in natural light'
      ),
    ],
    nearbyIds: ['woodstock-exchange', 'stevenson-gallery', 'goodman-gallery', 'neighbourgoods-market'],
    suggestedPlanPrompt:
      'A specialty coffee morning at Rosetta Roastery and art galleries in Woodstock under R200',
  },
  {
    id: 'kloof-street-house',
    backendOptionIds: [
      '30000000-0000-0000-0000-000000000010',
      '40000000-0000-0000-0000-000000000005',
    ],
    aliases: ['Kloof Street House', 'Dinner & Drinks in the Courtyard'],
    name: 'Kloof Street House',
    category: 'food_coffee_lifestyle',
    subcategory: 'Fairy-Lit Victorian Manor & Palm Garden Brasserie',
    entityKind: 'operating_venue',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Gardens',
    plannerAreaToken: 'Gardens',
    cardLayout: 'feature_wide',
    facts: {
      address: '30 Kloof St, Gardens, Cape Town',
      coordinates: { lat: -33.9298, lng: 18.4125 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 150, label: '1.5–2.5 hours' },
      costClassification: 'moderate',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog dining guide around R350–R450 per person depending on courses and drinks.',
      openingHours: '12:00 - 23:00',
      hoursSourceNote: 'Open midday till late Tuesday–Sunday (Monday opens from noon/afternoon — confirm reservations online).',
      setting: 'hybrid',
      practicalNotes: [
        'Reserve ahead for evening dinner and request the tree-shaded front garden courtyard on warm nights or the velvet library bar in winter.',
        'Sunday lunchtime live jazz in the garden is one of Gardens’ best unhurried rituals.',
      ],
      officialUrl: 'https://www.kloofstreethouse.co.za',
      bookingUrl: 'https://www.kloofstreethouse.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A twentieth-century Victorian house draped in palms, fairy lights, and leather-bound library rooms right at the foot of Kloof Street.',
      longDescription:
        'Walking up the tiled garden path off busy Kloof Street feels like slipping into an eccentric novelist’s private party. Trees arch over wrought-iron tables outside, chandeliers glow over Chesterfield sofas inside, and the brasserie kitchen turns out generous Karoo lamb, linefish, and sharing platters built for lingering.',
      atmosphere: 'Romantic candlelight, lush palm courtyard, theatrical warmth',
      whatToExpect: [
        'Leafy fairy-lit front garden terrace and jewel-toned interior dining salons',
        'Craft cocktail list and broad Cape wine cellar',
        'Sunday afternoon live jazz sessions beneath the trees',
      ],
      whyWorthVisiting:
        'Few dining rooms in Cape Town deliver more immediate occasion and atmosphere the second you step through the gate.',
      bestTimeOfDay: 'evening',
      honestCaveat:
        'Walk-ins on Friday and Saturday evenings rarely land a table without a wait at the bar — book ahead.',
    },
    experienceTags: ['Courtyard dining', 'Date night', 'Cocktails', 'Sunday jazz'],
    moods: ['after_dark', 'romantic', 'girls_day', 'foodie'],
    media: [
      moodPhoto(
        'eveningCourtyard',
        'Editorial mood · Fairy-lit Victorian courtyard evening in Gardens',
        'Candlelit heritage courtyard table framed by greenery and shutters at twilight'
      ),
    ],
    nearbyIds: ['gardens-kloof-street', 'the-labia-theatre', 'black-sheep-restaurant', 'marias-greek-cafe'],
    suggestedPlanPrompt:
      'A romantic evening starting at an indie cinema or gallery and dinner at Kloof Street House in Gardens under R900',
  },
  {
    id: 'marias-greek-cafe',
    backendOptionIds: [
      '30000000-0000-0000-0000-000000000012',
      '40000000-0000-0000-0000-000000000007',
    ],
    aliases: ["Maria's Greek Cafe", 'Marias Greek Cafe', 'Traditional Greek Meze Feast'],
    name: "Maria's Greek Cafe",
    category: 'food_coffee_lifestyle',
    subcategory: 'Cobbled Square Taverna & Outdoor Meze Tables',
    entityKind: 'operating_venue',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Dunkley Square · Gardens',
    plannerAreaToken: 'Gardens',
    facts: {
      address: '31 Barnet St, Dunkley Square, Gardens, Cape Town',
      coordinates: { lat: -33.9312, lng: 18.4162 },
      recommendedDuration: { minMinutes: 75, maxMinutes: 120, label: '1.25–2 hours' },
      costClassification: 'moderate',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog meze & main guide around R220–R300 per person.',
      openingHours: '11:00 - 22:00',
      setting: 'hybrid',
      practicalNotes: [
        'Sit outside on quiet Dunkley Square beneath the plane trees whenever the evening is mild.',
      ],
      officialUrl: 'https://marias.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Tables spilled out onto tree-lined Dunkley Square serving warm pita, spanakopita, slow-cooked lamb, and carafes of wine since the 1950s.',
      longDescription:
        'Tucked two blocks east of Company’s Garden on one of Cape Town’s most European-feeling little squares, Maria’s is pure neighbourhood comfort. There is zero stiffness here — just clinking glasses under string lights, generous bowls of whipped taramasalata and halloumi, and warm hospitality.',
      atmosphere: 'European village square, unhurried meze sharing, warm neighbourhood hum',
      whatToExpect: [
        'Al fresco tables on peaceful Dunkley Square away from Kloof Street traffic',
        'Generous Greek meze platters ideal for sharing across two to four people',
        'Five-minute walk from Company’s Garden and The Labia Theatre',
      ],
      whyWorthVisiting:
        'Feels like stumbling onto an Athenian neighbourhood square right in the middle of Gardens.',
      bestTimeOfDay: 'evening',
      honestCaveat:
        'Check Sunday closing/shorter hours before planning a Sunday night dinner.',
    },
    experienceTags: ['Greek meze', 'Al fresco square', 'Neighbourhood classic', 'Sharing plates'],
    moods: ['romantic', 'after_dark', 'foodie', 'girls_day'],
    media: [
      moodPhoto(
        'neighbourhoodTable',
        'Editorial mood · Sunlit neighbourhood square bistro table with Mediterranean small plates',
        'Outdoor bistro table set with warm bread, olives, and Mediterranean small plates'
      ),
    ],
    nearbyIds: ['companys-garden', 'iziko-sa-national-gallery', 'the-labia-theatre', 'gardens-kloof-street'],
    suggestedPlanPrompt:
      'A relaxed afternoon museum visit and Greek meze dinner on Dunkley Square in Gardens for two under R650',
  },
  {
    id: 'clarkes-bar-dining-room',
    backendOptionIds: ['30000000-0000-0000-0000-000000000028'],
    aliases: ["Clarke's Bar & Dining Room", "Clarke's", 'Clarkes Bree Street'],
    name: "Clarke's Bar & Dining Room",
    category: 'food_coffee_lifestyle',
    subcategory: 'All-Day Bree Street Diner, Patio & Late Bar',
    entityKind: 'operating_venue',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Bree Street · City Bowl',
    plannerAreaToken: 'Bree Street',
    facts: {
      address: '133 Bree St, Cape Town City Centre',
      coordinates: { lat: -33.9225, lng: 18.4172 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 105, label: '1–1.75 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog breakfast/burger guide around R160–R220.',
      openingHours: '07:00 - 23:00',
      setting: 'hybrid',
      practicalNotes: [
        'Look beyond the street-side counter to the sunny whitewashed back courtyard hidden inside.',
      ],
      officialUrl: 'https://clarkesdining.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A Bree Street anchor shifting effortlessly from 07:00 huevos rancheros and filter coffee to late-night grass-fed burgers and negronis.',
      longDescription:
        'Long before Bree Street became Cape Town’s busiest culinary strip, Clarke’s set its tone: crisp tiled diner booths up front, a hidden sunlit courtyard out back, sourdough baked in-house, and zero fuss from early morning right through midnight.',
      atmosphere: 'Effortless urban diner, sunny back patio, late-night energy',
      whatToExpect: [
        'All-day breakfast classics, famously good grass-fed cheeseburgers, and house pickles',
        'Sheltered interior courtyard away from Bree Street wind',
        'Seamless transition into First Thursdays and City Bowl evening bar-hopping',
      ],
      whyWorthVisiting:
        'Dependable at almost any hour of the day — equally strong at 08:00 coffee or 21:30 cocktails.',
      bestTimeOfDay: 'anytime',
      honestCaveat:
        'First Thursday evenings each month pack Bree Street shoulder-to-shoulder.',
    },
    experienceTags: ['All-day brunch', 'Bree Street', 'Hidden courtyard', 'Late bar'],
    moods: ['slow_morning', 'after_dark', 'solo', 'foodie'],
    media: [
      moodPhoto(
        'neighbourhoodTable',
        'Editorial mood · Bree Street all-day bistro table',
        'Sunlit Cape Town corner bistro table with sourdough and small plates'
      ),
    ],
    nearbyIds: ['bo-kaap-quarter', 'honest-chocolate-cafe', 'the-gin-bar'],
    suggestedPlanPrompt:
      'A casual Bree Street brunch and Bo-Kaap walk in the City Bowl under R300',
  },
  {
    id: 'honest-chocolate-cafe',
    backendOptionIds: ['30000000-0000-0000-0000-000000000030'],
    aliases: ['Honest Chocolate Cafe', 'Honest Chocolate'],
    name: 'Honest Chocolate Cafe',
    category: 'food_coffee_lifestyle',
    subcategory: 'Bean-to-Bar Organic Chocolate Courtyard Cafe',
    entityKind: 'operating_venue',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Wale Street · City Bowl',
    plannerAreaToken: 'City Bowl',
    facts: {
      address: '64A Wale St, Cape Town City Centre',
      coordinates: { lat: -33.9235, lng: 18.4178 },
      recommendedDuration: { minMinutes: 35, maxMinutes: 65, label: '35–65 minutes' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog dessert/drinking-chocolate guide around R75–R120.',
      openingHours: '09:00 - 18:00',
      hoursSourceNote: 'Open daytime daily with later evening dessert hours on Fridays & Saturdays.',
      setting: 'hybrid',
      practicalNotes: [
        'Walk straight through the tiny Wale Street shopfront into the secret brick courtyard shared with The Gin Bar.',
      ],
      officialUrl: 'https://honestchocolate.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Small-batch Tanzanian cacao turned into thick drinking chocolate, bonbons, and the cult banana-bread bunny chow on historic Wale Street.',
      longDescription:
        'Everything at Honest is crafted bean-to-bar in Cape Town using ethically sourced organic cacao without dairy or refined white sugar fillers — yet it tastes deeply indulgent rather than austere. Sit on the cobbled back courtyard benches with a dark chocolate tart while Wale Street hums outside.',
      atmosphere: 'Cosy, cocoa-scented, hidden brick courtyard',
      whatToExpect: [
        'Single-origin hot chocolate flights, handmade truffles, and dairy-free/vegan-friendly tarts',
        'Signature warm banana-bread “bunny chow” hollowed out and filled with molten dark chocolate and ice cream',
        'Shared secret courtyard leading directly to The Gin Bar after 17:00',
      ],
      whyWorthVisiting:
        'Cape Town’s sweetest low-spend treat — rich craft chocolate without needing a R500 dinner budget.',
      bestTimeOfDay: 'afternoon',
      honestCaveat:
        'Indoor seating is tiny when rain closes the back courtyard.',
    },
    experienceTags: ['Bean-to-bar chocolate', 'Dessert stop', 'Secret courtyard', 'Budget treat'],
    moods: ['romantic', 'rainy_day', 'girls_day', 'under_radar', 'foodie'],
    media: [
      moodPhoto(
        'intimateDate',
        'Editorial mood · Intimate historic Cape Town courtyard table',
        'Limewashed arched courtyard corner with ceramic vase and warm hospitality'
      ),
    ],
    nearbyIds: ['the-gin-bar', 'bo-kaap-quarter', 'clarkes-bar-dining-room', 'companys-garden'],
    suggestedPlanPrompt:
      'A cosy afternoon exploring City Bowl galleries and artisanal chocolate on Wale Street under R250',
  },
  {
    id: 'the-gin-bar',
    backendOptionIds: ['30000000-0000-0000-0000-000000000031'],
    aliases: ['The Gin Bar', 'Secret Gin Bar'],
    name: 'The Gin Bar',
    category: 'food_coffee_lifestyle',
    subcategory: 'Speakeasy Botanical Courtyard Bar',
    entityKind: 'operating_venue',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Wale Street · City Bowl',
    plannerAreaToken: 'City Bowl',
    facts: {
      address: '64A Wale St, Cape Town City Centre (enter through Honest Chocolate)',
      coordinates: { lat: -33.9235, lng: 18.4179 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 120, label: '1–2 hours' },
      costClassification: 'moderate',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog botanical cocktail guide around R120–R165 per drink.',
      openingHours: '17:00 - 01:00',
      hoursSourceNote: 'Evening speakeasy hours (typically Mon–Sat from 17:00; closed Sundays).',
      setting: 'hybrid',
      practicalNotes: [
        'There is no street sign — walk through Honest Chocolate Cafe’s front door at 64A Wale Street to reach the courtyard.',
      ],
      officialUrl: 'https://www.theginbar.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A hidden Mediterranean-walled courtyard behind a chocolate shop, pouring South African fynbos-botanical gins in a former mortuary.',
      longDescription:
        'Slipping through an unmarked wooden door behind a chocolate counter into a candlelit courtyard never quite gets old. The menu organises South Africa’s booming small-batch fynbos, buchu, and rooibos gins like playful apothecary “remedies” — Hope, Ambition, Soul, Heart — garnished with fresh herbs.',
      atmosphere: 'Speakeasy intrigue, starry courtyard walls, botanical craft',
      whatToExpect: [
        'Over a hundred local and international gins with focus on Western Cape fynbos botanicals',
        'Intimate open-air brick courtyard plus cosy indoor Mezcaleria room upstairs',
        'Ideal pre- or post-dinner stop five minutes from Bree and Kloof Streets',
      ],
      whyWorthVisiting:
        'Delivers genuine discovery and local Cape botanical flavour in one of downtown’s best hidden rooms.',
      bestTimeOfDay: 'evening',
      honestCaveat:
        'Drinks-focused speakeasy — eat dinner on Bree or Kloof Street before or after.',
    },
    experienceTags: ['Speakeasy', 'Fynbos gin', 'Hidden courtyard', 'After dark'],
    moods: ['after_dark', 'romantic', 'girls_day', 'under_radar'],
    media: [
      moodPhoto(
        'eveningCourtyard',
        'Editorial mood · Hidden candlelit Wale Street courtyard after dark',
        'Warm twilight glow inside a sheltered heritage Cape Town brick courtyard'
      ),
    ],
    nearbyIds: ['honest-chocolate-cafe', 'clarkes-bar-dining-room', 'black-sheep-restaurant'],
    suggestedPlanPrompt:
      'A Cape Town date night with dinner in Gardens or Bree Street and botanical drinks at The Gin Bar under R750',
  },
  {
    id: 'black-sheep-restaurant',
    backendOptionIds: ['30000000-0000-0000-0000-000000000032'],
    aliases: ['Black Sheep Restaurant', 'Black Sheep Kloof Street'],
    name: 'Black Sheep Restaurant',
    category: 'food_coffee_lifestyle',
    subcategory: 'Daily-Chalkboard Seasonal Neighbourhood Bistro',
    entityKind: 'operating_venue',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Kloof Street · Gardens',
    plannerAreaToken: 'Kloof Street',
    facts: {
      address: '104 Kloof St, Gardens, Cape Town',
      coordinates: { lat: -33.9325, lng: 18.4105 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 135, label: '1.5–2.25 hours' },
      costClassification: 'moderate',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog chalkboard main guide around R260–R350 per person.',
      openingHours: '12:00 - 22:30',
      hoursSourceNote: 'Tuesday–Saturday lunch & dinner (closed Sundays & Mondays — confirm reservations online).',
      setting: 'indoor',
      practicalNotes: [
        'The entire chalkboard menu is rewritten daily depending on morning produce and linefish deliveries.',
      ],
      officialUrl: 'https://blacksheeprestaurant.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A warm, unflashy Kloof Street bistro where the blackboard menu changes every single day and regulars trust whatever just came into the kitchen.',
      longDescription:
        'While flashy concept restaurants come and go along Kloof Street, Black Sheep stays full year after year for one simple reason: thoughtful, seasonal cooking without ego. Expect bold Middle Eastern, Asian, and European flavours woven around fresh Cape linefish, slow-braised meats, and smart vegetarian plates.',
      atmosphere: 'Warm local bistro hum, zero pretence, wine-savvy',
      whatToExpect: [
        'Handwritten blackboard menu rewritten from scratch every service',
        'Cosy front bar for walk-in solo diners and lively bistro tables behind',
        'Thoughtful list of independent Western Cape winemakers',
      ],
      whyWorthVisiting:
        'Where actual Gardens locals book when they care more about the cooking than taking photos of the chandelier.',
      bestTimeOfDay: 'evening',
      honestCaveat:
        'Closed Sundays and Mondays; reserve ahead for evening tables.',
    },
    experienceTags: ['Daily blackboard menu', 'Local bistro', 'Cape wine list', 'Kloof Street'],
    moods: ['after_dark', 'foodie', 'romantic'],
    media: [
      moodPhoto(
        'neighbourhoodTable',
        'Editorial mood · Seasonal Kloof Street bistro dining',
        'Bistro table set with seasonal small plates, sourdough, and wine'
      ),
    ],
    nearbyIds: ['kloof-street-house', 'gardens-kloof-street', 'the-labia-theatre'],
    suggestedPlanPrompt:
      'An intimate bistro dinner on Kloof Street and evening walk in Gardens for two under R800',
  },
  {
    id: 'the-pot-luck-club',
    backendOptionIds: ['30000000-0000-0000-0000-000000000015'],
    aliases: ['The Pot Luck Club', 'Pot Luck Club'],
    name: 'The Pot Luck Club',
    category: 'food_coffee_lifestyle',
    subcategory: 'Top-Floor Silo Tapas & 360° City Skyline',
    entityKind: 'operating_venue',
    region: 'Woodstock & Observatory',
    neighbourhood: 'The Old Biscuit Mill · Woodstock',
    plannerAreaToken: 'Woodstock',
    facts: {
      address: 'Top Floor Silo, The Old Biscuit Mill, 373-375 Albert Rd, Woodstock, Cape Town',
      coordinates: { lat: -33.9272, lng: 18.4578 },
      recommendedDuration: { minMinutes: 120, maxMinutes: 165, label: '2–2.75 hours' },
      costClassification: 'splurge',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog global sharing-plates guide from ~R550+ per person (booking essential).',
      openingHours: '12:30 - 22:00',
      setting: 'indoor',
      accessibilityNote: 'Reached via dedicated glass elevator ascending the outside of the Biscuit Mill silo.',
      practicalNotes: [
        'Book several weeks ahead — lunch sittings are often slightly easier to secure than Friday/Saturday nights and give clearer mountain views.',
      ],
      officialUrl: 'https://thepotluckclub.co.za',
      bookingUrl: 'https://thepotluckclub.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Perched in a glass-wrapped penthouse atop the Old Biscuit Mill silo, serving punchy global small plates organised by flavour profile — salty, sour, umami, sweet.',
      longDescription:
        'Riding the glass lift up the brick grain tower reveals Devil’s Peak on one side and Table Bay harbour cranes on the other. Inside, an open kitchen sends out rapid-fire sharing plates — smoked beef fillet with truffle café au lait, fish tacos, chick-pea fries — with celebratory energy rather than hushed fine-dining formality.',
      atmosphere: 'Electric open-kitchen buzz, industrial penthouse views, celebratory',
      whatToExpect: [
        'Wraparound industrial glass views across Devil’s Peak, Woodstock, and Table Bay',
        'High-impact small plates designed to be shared across the table',
        'Famous Sunday bubbly brunch sittings',
      ],
      whyWorthVisiting:
        'Fine-dining technique with vibrant, loud, sociable dinner-party energy.',
      bestTimeOfDay: 'evening',
      honestCaveat:
        'A genuine splurge that requires advance online reservations.',
    },
    experienceTags: ['Rooftop silo views', 'Global tapas', 'Celebration dining', 'Woodstock'],
    moods: ['foodie', 'romantic', 'after_dark', 'girls_day'],
    media: [
      moodPhoto(
        'intimateDate',
        'Editorial mood · Celebratory Cape Town dining table',
        'Refined table setting with chilled white wine and King Protea in architectural room'
      ),
    ],
    nearbyIds: ['neighbourgoods-market', 'woodstock-creative-quarter', 'goodman-gallery'],
    suggestedPlanPrompt:
      'A special-occasion gallery afternoon and celebratory dinner in Woodstock for two under R1500',
  },
  {
    id: 'la-colombe',
    backendOptionIds: ['30000000-0000-0000-0000-000000000016'],
    aliases: ['La Colombe', 'La Colombe Fine Dining'],
    name: 'La Colombe',
    category: 'food_coffee_lifestyle',
    subcategory: 'Forest-Canopy Tasting Menu at Silvermist Estate',
    entityKind: 'operating_venue',
    region: 'Southern Suburbs & Constantia',
    neighbourhood: 'Constantia Nek',
    plannerAreaToken: 'Constantia',
    facts: {
      address: 'Silvermist Wine Estate, Main Rd, Constantia Nek, Cape Town',
      coordinates: { lat: -34.0125, lng: 18.4044 },
      recommendedDuration: { minMinutes: 180, maxMinutes: 240, label: '3–4 hours' },
      costClassification: 'splurge',
      isFree: false,
      verifiedPriceNote:
        'Multi-course fine-dining tasting menu (Dayform catalog starting guide R1,200+ / seasonal Chef’s Experience higher — check exact seasonal menu pricing at lacolombe.restaurant).',
      openingHours: '12:00 - 21:00',
      setting: 'indoor',
      practicalNotes: [
        'Reservations open months ahead; check seasonal winter lunch specials which often offer a reduced-course menu at gentler pricing.',
      ],
      officialUrl: 'https://www.lacolombe.restaurant',
      bookingUrl: 'https://www.lacolombe.restaurant',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'High atop Constantia Nek’s misty timberline, one of South Africa’s flagship tasting-menu rooms turns local fynbos, kelp, and Karoo produce into culinary theatre.',
      longDescription:
        'Winding up the steep estate drive at Silvermist lifts you level with the mountain crowns separating Constantia from Hout Bay. Over three unhurried hours, playful tableside courses pair French precision with unmistakable Cape provenance and sweeping valley views.',
      atmosphere: 'Treehouse serenity, theatrical tasting courses, milestone occasion',
      whatToExpect: [
        'Multi-course seasonal tasting journey with optional Cape and international wine pairings',
        'Elevated forest-and-vineyard views from the top of Constantia Nek',
        'Attentive, choreographed service built for milestone celebrations',
      ],
      whyWorthVisiting:
        'For an anniversary or once-a-year culinary splurge, La Colombe represents the pinnacle of contemporary Cape gastronomy.',
      bestTimeOfDay: 'afternoon',
      honestCaveat:
        'Strictly reservation-only luxury dining and a three-hour commitment.',
    },
    experienceTags: ['Fine dining', 'Tasting menu', 'Constantia Nek', 'Milestone splurge'],
    moods: ['foodie', 'romantic'],
    media: [
      moodPhoto(
        'constantiaWine',
        'Editorial mood · High Constantia Valley mountain and vineyard outlook',
        'Vineyard terrace overlooking Constantia mountains with chilled wine glasses'
      ),
    ],
    nearbyIds: ['beau-constantia', 'cecilia-forest', 'kirstenbosch-botanical-garden', 'groot-constantia-estate'],
    suggestedPlanPrompt:
      'A milestone celebration afternoon in Constantia with botanical gardens or vineyards and fine dining',
  },
  {
    id: 'grand-pavilion-camps-bay',
    backendOptionIds: [
      '30000000-0000-0000-0000-000000000014',
      '40000000-0000-0000-0000-000000000008',
    ],
    aliases: ['Grand Pavilion', 'Grand Pavilion Camps Bay', 'Camps Bay Sunset Seafood Tasting'],
    name: 'Grand Pavilion Camps Bay',
    category: 'food_coffee_lifestyle',
    subcategory: 'Oceanfront Sundowner Deck & Seafood Room',
    entityKind: 'operating_venue',
    region: 'Atlantic Seaboard',
    neighbourhood: 'Camps Bay',
    plannerAreaToken: 'Camps Bay',
    facts: {
      address: 'Victoria Rd, Camps Bay, Cape Town',
      coordinates: { lat: -33.951, lng: 18.3782 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 135, label: '1.5–2.25 hours' },
      costClassification: 'splurge',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog seafood & sunset dining guide around R380–R480+ per person.',
      openingHours: '11:30 - 22:30',
      setting: 'hybrid',
      practicalNotes: [
        'Time your booking 60 minutes before sunset so you watch the sun drop straight into the Atlantic from the front terrace.',
      ],
      officialUrl: 'https://www.grandpavilion.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Front-row coastal dining right opposite Camps Bay’s palm-lined sands for West Coast oysters, sushi, and Atlantic sunset light.',
      longDescription:
        'Set at prime sea level on Victoria Road, Grand Pavilion frames uninterrupted ocean horizon through wide glass doors and breezy terrace banquettes — built for chilled Methode Cap Classique and fresh seafood after an afternoon on the sand.',
      atmosphere: 'Polished coastal glamour, golden-hour light, breezy',
      whatToExpect: [
        'Direct west-facing views across Camps Bay Beach and crashing Atlantic rollers',
        'Sushi, grilled linefish, shellfish platters, and crisp Cape whites',
      ],
      whyWorthVisiting:
        'Delivers the classic Camps Bay beachfront sundowner table steps from the tidal pool.',
      bestTimeOfDay: 'sunset',
      honestCaveat:
        'Beachfront Victoria Road pricing carries a view premium compared with City Bowl bistros.',
    },
    experienceTags: ['Oceanfront dining', 'Seafood & sushi', 'Sundowners', 'Camps Bay'],
    moods: ['sunset', 'romantic', 'coastal', 'girls_day'],
    media: [
      placePhoto(
        'camps-bay',
        'Camps Bay beachfront strip facing the Atlantic sunset',
        'Camps Bay beach and palm promenade along Victoria Road'
      ),
    ],
    nearbyIds: ['camps-bay-beach-tidal-pool', 'tigers-milk-camps-bay', 'clifton-beaches'],
    suggestedPlanPrompt:
      'A late-afternoon beach walk and sunset seafood dinner in Camps Bay for two under R1100',
  },
  {
    id: 'the-bungalow-clifton',
    backendOptionIds: ['30000000-0000-0000-0000-000000000038'],
    aliases: ['The Bungalow', 'The Bungalow Camps Bay', 'The Bungalow Clifton'],
    name: 'The Bungalow (Glen Country Club, Clifton)',
    category: 'food_coffee_lifestyle',
    subcategory: 'Cliff-Edge Atlantic Lounge & Mediterranean Deck',
    entityKind: 'operating_venue',
    region: 'Atlantic Seaboard',
    neighbourhood: 'Clifton / Glen Beach',
    plannerAreaToken: 'Camps Bay',
    facts: {
      address: '3 Victoria Rd, Glen Country Club, Clifton, Cape Town',
      coordinates: { lat: -33.9465, lng: 18.3772 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 150, label: '1.5–2.5 hours' },
      costClassification: 'splurge',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog Mediterranean seafood & terrace guide from ~R420+ per person.',
      openingHours: '12:00 - 23:00',
      setting: 'hybrid',
      practicalNotes: [
        'Tucked down below Victoria Road between Clifton 4th and Glen Beach, away from street traffic noise.',
      ],
      officialUrl: 'https://www.kovecollection.co.za/the-bungalow/',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A white-decked terrace perched directly above the granite boulders between Clifton 4th and Glen Beach, where ocean spray rises right to the railing.',
      longDescription:
        'Unlike Victoria Road venues separated from the water by passing cars, The Bungalow sits down on the ocean side of the cliff road at the old Glen Country Club — giving you uninterrupted sound of surf against Clifton boulders and views back toward the Twelve Apostles.',
      atmosphere: 'Riviera terrace energy, salt spray, sunset DJs on summer weekends',
      whatToExpect: [
        'Water’s-edge timber deck isolated from Victoria Road traffic',
        'Grilled prawns, linefish, salads, and summer rosé',
      ],
      whyWorthVisiting:
        'Arguably the closest dining table to the actual breaking Atlantic surf between Sea Point and Hout Bay.',
      bestTimeOfDay: 'sunset',
      honestCaveat:
        'High-spend summer hotspot; book outside peak tables ahead of sunny weekends.',
    },
    experienceTags: ['Water-edge deck', 'Sundowners', 'Clifton & Glen Beach', 'Ocean views'],
    moods: ['sunset', 'coastal', 'girls_day', 'romantic'],
    media: [
      placePhoto(
        'clifton-beaches',
        'Granite coves and turquoise Atlantic water below Clifton and Glen Beach',
        'Turquoise coves and granite boulders along the Clifton coastline'
      ),
    ],
    nearbyIds: ['clifton-beaches', 'camps-bay-beach-tidal-pool', 'grand-pavilion-camps-bay'],
    suggestedPlanPrompt:
      'A Clifton beach afternoon followed by ocean-edge sundowners and dinner near Camps Bay under R1000',
  },
  {
    id: 'tigers-milk-camps-bay',
    backendOptionIds: ['30000000-0000-0000-0000-000000000040'],
    aliases: ["Tiger's Milk Camps Bay", 'Tigers Milk Camps Bay'],
    name: "Tiger's Milk Camps Bay",
    category: 'food_coffee_lifestyle',
    subcategory: 'Upstairs Beachfront Balcony Burgers, Pizza & Craft Tap',
    entityKind: 'operating_venue',
    region: 'Atlantic Seaboard',
    neighbourhood: 'Camps Bay',
    plannerAreaToken: 'Camps Bay',
    facts: {
      address: '33 Victoria Rd, Camps Bay, Cape Town',
      coordinates: { lat: -33.9518, lng: 18.378 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 105, label: '1–1.75 hours' },
      costClassification: 'moderate',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog casual beachfront meal guide around R200–R260 per person.',
      openingHours: '11:00 - 23:00',
      setting: 'hybrid',
      practicalNotes: [
        'One of the easiest casual stops on the Camps Bay strip when you want the same palm-and-ocean sunset view without fine-dining prices.',
      ],
      officialUrl: 'https://tigersmilk.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'An elevated open balcony over Victoria Road delivering the full Camps Bay sunset panorama for the price of a wood-fired pizza and cold local lager.',
      longDescription:
        'Camps Bay can quickly chew through a day’s budget if you are not careful. Sitting upstairs along the beachfront strip, Tiger’s Milk keeps things casual — sandy flip-flops after a tidal-pool dip are completely welcome.',
      atmosphere: 'Lively upstairs balcony, casual post-beach energy',
      whatToExpect: [
        'Elevated palm-level views straight out across Camps Bay beach',
        'Wood-fired pizzas, burgers, tacos, and South African taps',
      ],
      whyWorthVisiting:
        'Keeps a Camps Bay sunset outing well within a mid-range Rand ceiling.',
      bestTimeOfDay: 'sunset',
      honestCaveat:
        'Bustling, upbeat bar-restaurant soundtrack rather than a quiet intimate room.',
    },
    experienceTags: ['Beachfront balcony', 'Casual dining', 'Sunset view', 'Moderate spend'],
    moods: ['sunset', 'coastal', 'after_dark'],
    media: [
      placePhoto(
        'camps-bay',
        'Palm-lined Camps Bay beachfront along Victoria Road',
        'White-sand Camps Bay beach and Atlantic horizon'
      ),
    ],
    nearbyIds: ['camps-bay-beach-tidal-pool', 'clifton-beaches', 'pipe-track-mountain-hike'],
    suggestedPlanPrompt:
      'A casual afternoon at Camps Bay Tidal Pool and sunset pizza or burgers on the beachfront under R450',
  },
  {
    id: 'ground-art-caffe',
    backendOptionIds: ['30000000-0000-0000-0000-000000000020'],
    aliases: ['Ground Art Caffe'],
    name: 'Ground Art Caffe',
    category: 'food_coffee_lifestyle',
    subcategory: 'Micro-Gallery Espresso Bar',
    entityKind: 'operating_venue',
    region: 'City Bowl & Gardens',
    neighbourhood: 'De Waterkant / Observatory art circuit',
    plannerAreaToken: 'Observatory',
    facts: {
      address: '160 Strand St, De Waterkant / Observatory art circuit, Cape Town',
      coordinates: { lat: -33.9378, lng: 18.4702 },
      recommendedDuration: { minMinutes: 40, maxMinutes: 75, label: '40–75 minutes' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog espresso & panini guide around R80–R130.',
      openingHours: '07:30 - 16:00',
      setting: 'indoor',
      practicalNotes: [
        'Exhibitions on the café walls rotate monthly, featuring emerging local illustrators and photographers.',
      ],
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'An intimate neighbourhood espresso bar doubling as a rotating wall space for emerging Cape Town visual artists.',
      longDescription:
        'Built around classic Italian-style espresso, crisp panini, and unhurried conversation, Ground Art Caffe turns a simple R45 coffee break into a miniature gallery discovery.',
      atmosphere: 'Intimate, creative, easygoing morning nook',
      whatToExpect: [
        'Monthly changing exhibitions by local photographers and painters',
        'Affordable espresso, freshly pressed panini, and pastries',
      ],
      whyWorthVisiting:
        'Low-key, budget-friendly stop where the art on the walls is genuinely curated rather than generic decor.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Compact seating footprint — better for solo readers or pairs than large groups.',
    },
    experienceTags: ['Art café', 'Budget coffee', 'Local artists', 'Solo-friendly'],
    moods: ['slow_morning', 'solo', 'free_friendly', 'under_radar'],
    media: [
      moodPhoto(
        'slowCoffee',
        'Editorial mood · Intimate neighbourhood art-café coffee stop',
        'Stoneware coffee cups and pastry on a warm wooden café table'
      ),
    ],
    nearbyIds: ['obz-books', 'starlings-cafe', 'observatory-lower-main'],
    suggestedPlanPrompt:
      'A quiet solo morning of coffee, local art, and bookshops in Observatory under R200',
  },
  {
    id: 'starlings-cafe',
    backendOptionIds: ['30000000-0000-0000-0000-000000000023'],
    aliases: ['Starlings Cafe', 'Starlings Local Cafe'],
    name: 'Starlings Cafe',
    category: 'food_coffee_lifestyle',
    subcategory: 'Secret Residential Garden Breakfast Courtyard',
    entityKind: 'operating_venue',
    region: 'Southern Suburbs & Constantia',
    neighbourhood: 'Claremont / Belvedere Road & Southern Suburbs corridor',
    plannerAreaToken: 'Observatory',
    facts: {
      address: '94 Belvedere Rd, Claremont (Southern Suburbs / Observatory corridor), Cape Town',
      coordinates: { lat: -33.9401, lng: 18.4695 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 90, label: '1–1.5 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog garden breakfast guide around R120–R165.',
      openingHours: '07:30 - 15:30',
      setting: 'hybrid',
      practicalNotes: [
        'Walk past the Victorian house interior straight out into the back citrus and jasmine garden.',
      ],
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'An unmarked Victorian cottage opening onto a lush residential back garden filled with birdbaths, citrus trees, and homemade preserves.',
      longDescription:
        'With zero flashy signage out front, Starlings feels like being invited into a friend’s overgrown suburban garden for poached eggs, seed loaf, and good coffee while Cape robins hop between the terracotta pots.',
      atmosphere: 'Leafy domestic sanctuary, quiet conversation, birdsong',
      whatToExpect: [
        'Dappled garden tables tucked among herbs, trees, and stone pathways',
        'Wholesome seasonal breakfasts and daily baked cakes',
      ],
      whyWorthVisiting:
        'Pure quiet-morning bliss away from busy main roads.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Daytime café only — closes mid-afternoon and does not take bookings for small peak-weekend tables.',
    },
    experienceTags: ['Secret garden', 'Brunch', 'Leafy courtyard', 'Hidden gem'],
    moods: ['slow_morning', 'under_radar', 'girls_day', 'romantic'],
    media: [
      moodPhoto(
        'slowCoffee',
        'Editorial mood · Sunlit residential garden courtyard coffee',
        'Morning flat whites and flaky pastry beneath olive and garden foliage'
      ),
    ],
    nearbyIds: ['arderne-gardens', 'obz-books', 'montebello-design-centre'],
    suggestedPlanPrompt:
      'A peaceful garden café brunch and leafy walk in the Southern Suburbs or Observatory under R300',
  },
  {
    id: 'a-touch-of-madness',
    backendOptionIds: ['30000000-0000-0000-0000-000000000022'],
    aliases: ['A Touch of Madness'],
    name: 'A Touch of Madness',
    category: 'food_coffee_lifestyle',
    subcategory: 'Victorian House Bistro, Craft Taps & Eclectic Rooms',
    entityKind: 'operating_venue',
    region: 'Woodstock & Observatory',
    neighbourhood: 'Observatory',
    plannerAreaToken: 'Observatory',
    facts: {
      address: '12 Nuttall Rd, Observatory, Cape Town',
      coordinates: { lat: -33.9388, lng: 18.4722 },
      recommendedDuration: { minMinutes: 75, maxMinutes: 135, label: '1.25–2.25 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog dinner & craft beer guide around R170–R230.',
      openingHours: '12:00 - 23:00',
      setting: 'hybrid',
      practicalNotes: [
        'Check if an acoustic gig, poetry night, or quiz is running in the back courtyard.',
      ],
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'An eccentric late-Victorian Observatory manor filled with vintage art, fireplaces, local craft beer taps, and shaded stoep tables.',
      longDescription:
        'Just off Lower Main Road on quiet Nuttall Road, A Touch of Madness captures old-school Obz hospitality: wooden floorboards, velvet armchairs by winter fires, thoughtful comfort food, and an independent tap list that never hurts your wallet.',
      atmosphere: 'Bohemian manor warmth, unpretentious evening hangout',
      whatToExpect: [
        'Multiple cosy parlour rooms plus breezy wraparound stoep and courtyard',
        'Generous bistro mains, vegetarian options, and Western Cape craft beers',
      ],
      whyWorthVisiting:
        'Characterful evening dining in Observatory where two people can eat and drink well on a modest budget.',
      bestTimeOfDay: 'evening',
      honestCaveat:
        'Relaxed bohemian service pace — come to linger rather than rush.',
    },
    experienceTags: ['Victorian house bar', 'Craft beer', 'Bohemian evening', 'Budget-friendly'],
    moods: ['after_dark', 'under_radar', 'foodie'],
    media: [
      moodPhoto(
        'eveningCourtyard',
        'Editorial mood · Warm heritage house evening in Observatory',
        'Warmly lit heritage courtyard table at dusk'
      ),
    ],
    nearbyIds: ['observatory-lower-main', 'obz-books', 'ground-art-caffe'],
    suggestedPlanPrompt:
      'A relaxed afternoon browsing Observatory bookshops followed by dinner at A Touch of Madness under R380',
  },
  {
    id: 'olympia-cafe-kalk-bay',
    aliases: ['Olympia Cafe', 'Olympia Cafe & Deli', 'Olympia Bakery Kalk Bay'],
    name: 'Olympia Cafe & Deli',
    category: 'food_coffee_lifestyle',
    subcategory: 'Iconic Harbourside Bakery & Chalkboard Bistro',
    entityKind: 'operating_venue',
    region: 'False Bay & Kalk Bay',
    neighbourhood: 'Kalk Bay',
    plannerAreaToken: 'Kalk Bay',
    facts: {
      address: '134 Main Rd, Kalk Bay, Cape Town',
      coordinates: { lat: -34.1286, lng: 18.4479 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 105, label: '1–1.75 hours' },
      costClassification: 'moderate',
      isFree: false,
      verifiedPriceNote: 'Walk-in bakery pastries & coffee budget-friendly; chalkboard seafood/pasta bistro plates moderate.',
      hoursSourceNote: 'Open daily from 07:00 (bakery opens even earlier around 06:30) until evening.',
      setting: 'indoor',
      practicalNotes: [
        'No table bookings — put your name on the chalkboard wait-list and walk across Main Road to watch the harbour seals for fifteen minutes, or grab warm pain au chocolat from the back corner bakery.',
      ],
      officialUrl: 'https://olympiacafe.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Flaky almond croissants at dawn and steaming bowls of False Bay mussels in white wine by lunch, right opposite Kalk Bay’s harbour wall.',
      longDescription:
        'Since 1997, Olympia’s terracotta walls, distressed wooden tables, and clattering open kitchen have been the beating heart of Kalk Bay. Swimmers walk straight up from Dalebrook tidal pool with wet hair for espresso and ciabatta out of the corner bakery, while lunch brings generous blackboard plates of fresh linefish and linguine.',
      atmosphere: 'Boisterous seaside bistro, flour-dusted bakery aroma, beloved local institution',
      whatToExpect: [
        'Separate walk-up artisan bakery around the side alley for takeaway croissants and sourdough',
        'No-reservations chalkboard bistro facing False Bay across Main Road',
      ],
      whyWorthVisiting:
        'One of the very few Cape Town institutions that lives up to every bit of local affection.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'No reservations ever — expect a 20–30 minute wait for sit-down weekend brunch tables.',
    },
    experienceTags: ['Artisan bakery', 'Harbourside bistro', 'Mussels & linefish', 'Kalk Bay icon'],
    moods: ['slow_morning', 'foodie', 'coastal', 'saturday'],
    media: [
      placePhoto(
        'kalk-bay-harbour',
        'Kalk Bay harbour pier directly opposite Olympia Cafe on Main Road',
        'Fishing boats and sea wall in Kalk Bay harbour along False Bay'
      ),
    ],
    nearbyIds: ['kalk-bay-coastline', 'kalk-bay-village', 'kalk-bay-books', 'muizenberg-surfers-corner'],
    suggestedPlanPrompt:
      'A morning tidal pool dip and chalkboard lunch in Kalk Bay under R450',
  },
  {
    id: 'jason-bakery-green-point',
    aliases: ['Jason Bakery', 'Jason Bakery Green Point'],
    name: 'Jason Bakery Green Point',
    category: 'food_coffee_lifestyle',
    subcategory: 'Cult Sourdough & Laminated Pastry Counter',
    entityKind: 'operating_venue',
    region: 'Atlantic Seaboard',
    neighbourhood: 'Green Point',
    plannerAreaToken: 'Green Point',
    facts: {
      address: '83 Main Rd, Green Point, Cape Town',
      coordinates: { lat: -33.9095, lng: 18.4092 },
      recommendedDuration: { minMinutes: 30, maxMinutes: 60, label: '30–60 minutes' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Pastries, sourdough toasties, and espresso sit comfortably in the under-R150 tier.',
      hoursSourceNote: 'Daytime bakery hours (typically Tuesday–Sunday morning to mid-afternoon; Saturday “Doughssants” sell out early).',
      setting: 'hybrid',
      practicalNotes: [
        'Pick up warm pastries and coffee to take five minutes across to Green Point Urban Park or Mouille Point beachfront.',
      ],
      officialUrl: 'https://www.jasonbakery.com',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Serious long-fermentation sourdough, blistering flaky pastries, and strong flat whites five minutes up from Green Point Park.',
      longDescription:
        'Before artisanal sourdough became ubiquitous across Cape Town, Jason Lilley built a devout Saturday-morning pilgrimage around real butter lamination, bacon croissants, and seasonal filled doughssants. Its sunny Green Point corner counter sits ideally positioned before a promenade walk.',
      atmosphere: 'Punchy morning bakery energy, butter-and-espresso scent',
      whatToExpect: [
        'Crisp laminated pastries, loaded sourdough sandwiches, and strong coffee',
        'Pavement stools for quick sunlit stops or easy takeaway picnic supplies',
      ],
      whyWorthVisiting:
        'Turns a free walk through Green Point Park and the Promenade into a genuinely memorable morning for under R150.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Closed Mondays, and signature Saturday specials sell out well before noon.',
    },
    experienceTags: ['Artisan bakery', 'Sourdough & pastries', 'Picnic fuel', 'Green Point'],
    moods: ['slow_morning', 'foodie', 'saturday'],
    media: [
      moodPhoto(
        'slowCoffee',
        'Editorial mood · Morning laminated pastry and flat white',
        'Flaky artisan pastry and stoneware coffee cup on sunlit timber table'
      ),
    ],
    nearbyIds: ['green-point-urban-park', 'sea-point-promenade', 'oranjezicht-city-farm-market'],
    suggestedPlanPrompt:
      'A slow morning with pastries in Green Point followed by a walk through Green Point Urban Park under R200',
  },
  {
    id: 'groot-constantia-estate',
    aliases: ['Groot Constantia', 'Groot Constantia Wine Estate'],
    name: 'Groot Constantia Wine Estate',
    category: 'food_coffee_lifestyle',
    subcategory: '1685 Cape Dutch Homestead, Cellar & Rolling Vineyards',
    entityKind: 'operating_venue',
    region: 'Southern Suburbs & Constantia',
    neighbourhood: 'Constantia',
    plannerAreaToken: 'Constantia',
    cardLayout: 'feature_wide',
    facts: {
      address: 'Groot Constantia Rd, Constantia, Cape Town',
      coordinates: { lat: -34.0268, lng: 18.4242 },
      recommendedDuration: { minMinutes: 120, maxMinutes: 210, label: '2–3.5 hours' },
      costClassification: 'moderate',
      isFree: false,
      verifiedPriceNote:
        'Walking the historic oak avenues and vineyard grounds is free; cellar tours, Iziko Manor House Museum, wine tastings, and estate restaurants (Jonkershuis / Simon’s) are priced separately.',
      hoursSourceNote: 'Estate grounds and tasting rooms open daily (~09:00–17:00; restaurants open later for dinner on select nights).',
      setting: 'hybrid',
      accessibilityNote: 'Paved avenues around the Cloete Cellar and Jonkershuis oak lawns; historic Manor House includes steps.',
      practicalNotes: [
        'Stroll behind the 1685 Manor House up to the ornate 1790s stone bath pool tucked above the vineyards.',
        'Use a designated driver or Uber/Bolt so everyone can enjoy the wine flight.',
      ],
      officialUrl: 'https://grootconstantia.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'South Africa’s oldest wine-producing estate (established 1685), where whitewashed gables and ancient oak avenues frame rolling vineyards pitched toward False Bay.',
      longDescription:
        'You do not have to drive an hour out to Stellenbosch or Franschhoek to stand among historic vineyards. Twenty minutes south of the City Bowl, Groot Constantia folds centuries of complex Cape history — preserved across its Iziko Manor House and Cloete Cellar museums — into sunlit lawns, cool Sauvignon Blanc tastings, and Cape Malay-inspired dishes under the oaks at Jonkershuis.',
      atmosphere: 'Stately oak avenues, historic Cape Dutch architecture, sunlit vineyard calm',
      whatToExpect: [
        'Free access to walk the historic vineyard lanes, oak-lined werf, and duck ponds',
        'Structured wine and chocolate tastings including the historic sweet Grand Constance',
        'Two full estate restaurants plus picnic baskets on the lawns in summer',
      ],
      whyWorthVisiting:
        'Delivers a complete Cape wine-estate afternoon just twenty minutes from downtown Cape Town.',
      bestTimeOfDay: 'afternoon',
      honestCaveat:
        'Tasting rooms stop pouring by late afternoon (~16:30–17:00); arrive shortly after lunch.',
    },
    experienceTags: ['Historic wine estate', 'Cape Dutch architecture', 'Vineyard walks', 'Picnics'],
    moods: ['romantic', 'girls_day', 'saturday', 'foodie'],
    media: [
      placePhoto(
        'groot-constantia',
        'The whitewashed Cape Dutch Manor House at Groot Constantia',
        'Historic white Cape Dutch gable facade surrounded by oak trees at Groot Constantia Wine Estate'
      ),
      moodPhoto(
        'constantiaWine',
        'Editorial mood · Constantia Valley vineyard tasting terrace',
        'Two glasses of chilled white wine overlooking green Constantia vineyard slopes and mountains'
      ),
    ],
    nearbyIds: ['constantia-greenbelt', 'beau-constantia', 'norval-foundation', 'kirstenbosch-botanical-garden'],
    suggestedPlanPrompt:
      'A leisurely wine-farm afternoon and lunch under the oaks in Constantia for two under R850',
  },
  {
    id: 'beau-constantia',
    aliases: ['Beau Constantia', 'Beau Constantia Wine Farm'],
    name: 'Beau Constantia',
    category: 'food_coffee_lifestyle',
    subcategory: 'High-Ridge Glass Tasting Pavilion & Chefs Warehouse',
    entityKind: 'operating_venue',
    region: 'Southern Suburbs & Constantia',
    neighbourhood: 'Constantia Nek',
    plannerAreaToken: 'Constantia',
    facts: {
      address: '1043 Constantia Main Rd, Constantia Nek, Cape Town',
      coordinates: { lat: -34.0145, lng: 18.4091 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 165, label: '1.5–2.75 hours' },
      costClassification: 'splurge',
      isFree: false,
      verifiedPriceNote: 'Boutique wine flights moderate; Chefs Warehouse at Beau Constantia set tapas lunch/dinner is a splurge (confirm live pricing & book online).',
      hoursSourceNote: 'Open Tuesday–Sunday (closed Mondays); tasting deck reservations strongly advised.',
      setting: 'hybrid',
      practicalNotes: [
        'Book the Wine Deck online ahead of sunny weekends — walk-ins rarely land front-row amphitheatre seats.',
      ],
      officialUrl: 'https://www.beauconstantia.com',
      bookingUrl: 'https://www.beauconstantia.com',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A contemporary glass-box pavilion cantilevered high on Constantia Nek with sweeping vineyard-amphitheatre views all the way across False Bay.',
      longDescription:
        'If Groot Constantia is heritage oaks and gables, Beau Constantia is sleek modern architecture and dizzying elevation. Terraced green lawns drop steeply down through boutique vine blocks toward the distant Hottentots Holland mountains while guests sip crisp white blends or settle into Chefs Warehouse’s multi-course tapas.',
      atmosphere: 'Architectural vineyard glamour, panoramic valley elevation',
      whatToExpect: [
        'Tiered outdoor amphitheatre lawns and glass-walled tasting room high on Constantia Nek',
        'Small-batch estate wines and acclaimed Chefs Warehouse tapas dining',
      ],
      whyWorthVisiting:
        'Arguably the single finest elevated vineyard view anywhere inside Cape Town’s city limits.',
      bestTimeOfDay: 'afternoon',
      honestCaveat:
        'Over-18s policy in parts of the tasting deck and strictly reservation-driven on weekends.',
    },
    experienceTags: ['Panoramic wine deck', 'Contemporary vineyard', 'Tapas fine dining', 'Constantia'],
    moods: ['romantic', 'girls_day', 'foodie'],
    media: [
      moodPhoto(
        'constantiaWine',
        'Editorial mood · Elevated Constantia Nek vineyard terrace',
        'Sunlit wooden table with chilled white wine glasses overlooking steep Constantia vineyards'
      ),
    ],
    nearbyIds: ['la-colombe', 'cecilia-forest', 'groot-constantia-estate', 'kirstenbosch-botanical-garden'],
    suggestedPlanPrompt:
      'A scenic afternoon of vineyard views and elevated dining in Constantia for two under R1200',
  },

  // =========================================================================
  // 8. ADVENTURE & ACTIVITIES (7)
  // =========================================================================
  {
    id: 'atlantic-sea-kayaking',
    aliases: ['Sea Kayaking Cape Town', 'Three Anchor Bay Kayaking', 'Mouille Point Kayaking'],
    name: 'Atlantic Sea Kayaking (Three Anchor Bay)',
    category: 'adventure_activities',
    subcategory: 'Guided Morning Ocean Paddle Past Lighthouse & Marine Life',
    entityKind: 'guided_activity_corridor',
    region: 'Atlantic Seaboard',
    neighbourhood: 'Three Anchor Bay / Sea Point',
    plannerAreaToken: 'Sea Point',
    cardLayout: 'feature_wide',
    facts: {
      address: 'Three Anchor Bay Slipway, Beach Rd, Sea Point, Cape Town',
      coordinates: { lat: -33.9092, lng: 18.3971 },
      recommendedDuration: { minMinutes: 105, maxMinutes: 135, label: '2 hours on water & briefing' },
      costClassification: 'moderate',
      isFree: false,
      verifiedPriceNote: 'Guided 2-hour double-kayak tours operate via licensed slipway outfitters (confirm live seasonal rates & weather status directly before heading out).',
      hoursSourceNote: 'Primarily early-morning departures (06:30–09:00) when Atlantic swell and wind are calmest.',
      setting: 'outdoor',
      practicalNotes: [
        'Trips are strictly swell- and wind-dependent — operators confirm sea conditions early on the morning of your paddle.',
        'Wear quick-dry layers; your feet and shorts will get wet launching off the cobbled Three Anchor Bay beach.',
      ],
      officialUrl: 'https://www.capetown.travel',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Launching off the tiny cobbled slipway at Three Anchor Bay to paddle over swaying kelp forests with Lion’s Head and Table Mountain rising straight out of the water.',
      longDescription:
        'Seeing Cape Town from water level at 07:30 completely changes your sense of the city. As you paddle past the red-and-white Green Point Lighthouse, sunfish, Cape fur seals, and pods of Heaviside’s dolphins frequently surface beside the kayaks while the entire Atlantic Seaboard gleams in crisp morning light.',
      atmosphere: 'Glassy morning swell, salt air, marine wildlife encounters',
      whatToExpect: [
        'Stable two-person open-top sea kayaks suitable for beginners with a guide',
        'Frequent sightings of fur seals, kelp seabirds, and seasonal dolphins or penguins',
        'Unbeatable ocean-to-mountain vantage of Signal Hill, Lion’s Head, and the Twelve Apostles',
      ],
      whyWorthVisiting:
        'An unforgettable two-hour active morning right in the city that leaves you starving for a Green Point bakery breakfast afterward.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Ocean swell cancels departures fairly regularly — keep a flexible morning backup walk on the Promenade.',
    },
    experienceTags: ['Sea kayaking', 'Marine wildlife', 'Morning adventure', 'Ocean views'],
    moods: ['coastal', 'saturday', 'solo'],
    media: [
      moodPhoto(
        'atlanticKayak',
        'Editorial mood · Morning sea kayaking off Cape Town’s granite Atlantic coast',
        'Two sea kayaks paddling across clear turquoise Atlantic water beside granite boulders and coastal mountains'
      ),
    ],
    nearbyIds: ['sea-point-promenade', 'green-point-urban-park', 'jason-bakery-green-point'],
    suggestedPlanPrompt:
      'An active coastal morning near Sea Point and Green Point followed by bakery brunch under R500',
  },
  {
    id: 'muizenberg-surf-session',
    aliases: ['Surfing Muizenberg', 'Muizenberg Surf Lesson'],
    name: 'Muizenberg Gentle-Wave Surf Session',
    category: 'adventure_activities',
    subcategory: 'Board Rental & Beginner-Friendly False Bay Surf',
    entityKind: 'guided_activity_corridor',
    region: 'False Bay & Kalk Bay',
    neighbourhood: 'Muizenberg',
    plannerAreaToken: 'Muizenberg',
    facts: {
      address: "Surfer's Corner, Beach Rd, Muizenberg, Cape Town",
      coordinates: { lat: -34.1085, lng: 18.4705 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 150, label: '1.5–2.5 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Wetsuit + softboard rentals along Beach Road are very affordable; group or private coaching lessons priced higher.',
      setting: 'outdoor',
      practicalNotes: [
        'Every surf shop along Surfer’s Corner rents thick 3/2mm or 4/3mm wetsuits, lockers, and hot showers — you only need a towel.',
      ],
      officialUrl: 'https://www.capetown.travel',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Pull on a wetsuit at Surfer’s Corner and ride long, rolling lines of gentle whitewater across a flat sandy seabed.',
      longDescription:
        'Recognised as the birthplace of surfing in South Africa (where Heather Price stood up on a wooden board in 1919), Muizenberg’s gently shelving sandbank turns False Bay swells into slow, predictable waves where almost anyone stands up within their first hour.',
      atmosphere: 'Encouraging, salt-soaked, ego-free surf stoke',
      whatToExpect: [
        'Walk-in surfboard and wetsuit hire twenty metres from the water’s edge',
        'Flat sandy bottom with zero sharp reef rocks underfoot',
        'Immediate hot coffee and cinnamon buns waiting along Beach Road when you come out',
      ],
      whyWorthVisiting:
        'One of the friendliest places on the planet to try surfing for the first time — or cruise a longboard.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Respect Surf Zone right-of-way rules and Shark Spotters flag alerts.',
    },
    experienceTags: ['Learn to surf', 'Wetsuit rental', 'False Bay', 'Active morning'],
    moods: ['coastal', 'saturday', 'solo'],
    media: [
      placePhoto(
        'muizenberg-beach',
        'Brightly painted beach huts and rolling surf at Muizenberg',
        'Colourful wooden beach huts lining the sandy shore at Muizenberg Surfer’s Corner'
      ),
    ],
    nearbyIds: ['muizenberg-surfers-corner', 'kalk-bay-coastline', 'olympia-cafe-kalk-bay'],
    suggestedPlanPrompt:
      'A morning beach and surf outing in Muizenberg followed by lunch in Kalk Bay under R450',
  },
  {
    id: 'pipe-track-mountain-hike',
    aliases: ['Pipe Track', 'Pipe Track Hike', 'Twelve Apostles Pipe Track'],
    name: 'The Pipe Track (Twelve Apostles Traverse)',
    category: 'adventure_activities',
    subcategory: 'Contour Mountain Hike Overlooking Camps Bay & Lion’s Head',
    entityKind: 'natural_reserve',
    region: 'Atlantic Seaboard',
    neighbourhood: 'Kloof Nek above Camps Bay',
    plannerAreaToken: 'Camps Bay',
    facts: {
      address: 'Kloof Nek Parking Area (junction of Tafelberg Rd & Kloof Nek Rd), Cape Town',
      coordinates: { lat: -33.9432, lng: 18.3961 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 150, label: '1.5–2.5 hours out-and-back' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free open SANParks trailhead.',
      setting: 'outdoor',
      practicalNotes: [
        'Follows the nineteenth-century water pipeline laid to bring Disa Gorge mountain water to the city — meaning the first 3km stays remarkably level!',
        'Hike in daylight with companions and bring water and a sun hat.',
      ],
      officialUrl: 'https://www.sanparks.org/parks/table-mountain',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A surprisingly gentle sandstone contour trail tucked directly beneath the sheer red cliffs of the Twelve Apostles with dizzying views over Camps Bay.',
      longDescription:
        'If you love mountain scenery but do not want the vertical lung-burn of Platteklip Gorge or Lion’s Head chains, the Pipe Track is Cape Town’s best secret weapon. Built along a historic 1880s water pipe contour from Kloof Nek, it traverses fragrant fynbos and shaded ravines while the entire Atlantic ocean glitters below.',
      atmosphere: 'Fragrant fynbos, towering sandstone cliffs, effortless elevation',
      whatToExpect: [
        'Relatively level rocky footpath hugging the contour line high above Camps Bay and Bakoven',
        'Close-up views of vertical sandstone gullies like Woody Ravine and Kasteelspoort',
        'Turn around whenever you wish for an easy out-and-back morning walk',
      ],
      whyWorthVisiting:
        'Delivers dramatic Table Mountain National Park cliff scenery without extreme climbing.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Faces due west — baking hot on summer afternoons, glorious in crisp morning shade.',
    },
    experienceTags: ['Contour hike', 'Free trail', 'Twelve Apostles', 'Moderate terrain'],
    moods: ['city_nature', 'free_friendly', 'slow_morning', 'solo'],
    media: [
      placePhoto(
        'twelve-apostles',
        'The Twelve Apostles cliffs rising above the Pipe Track contour',
        'Sweeping sandstone peaks of the Twelve Apostles overlooking the Atlantic Ocean'
      ),
    ],
    nearbyIds: ['camps-bay-beach-tidal-pool', 'table-mountain-cableway', 'gardens-kloof-street'],
    suggestedPlanPrompt:
      'A morning mountain contour walk near Kloof Nek followed by brunch in Gardens or Camps Bay under R350',
  },
  {
    id: 'sea-point-coastal-cycle',
    aliases: ['Sea Point Cycling', 'Promenade Cycle'],
    name: 'Mouille Point to Bantry Bay Coastal Cycle',
    category: 'adventure_activities',
    subcategory: 'Flat Oceanfront Bicycle Cruise',
    entityKind: 'guided_activity_corridor',
    region: 'Atlantic Seaboard',
    neighbourhood: 'Mouille Point & Sea Point',
    plannerAreaToken: 'Sea Point',
    facts: {
      address: 'Beach Rd, Mouille Point to Sea Point Pavilion, Cape Town',
      coordinates: { lat: -33.9041, lng: 18.4021 },
      recommendedDuration: { minMinutes: 60, maxMinutes: 90, label: '1–1.5 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Cruiser & e-bike hourly rentals available near Mouille Point Lighthouse and Sea Point Pavilion (bringing your own bike is free).',
      setting: 'outdoor',
      accessibilityNote: 'Completely flat paved coastal corridor; yield respectfully to pedestrians on shared promenade zones.',
      practicalNotes: [
        'Keep speed gentle and give pedestrians absolute priority along the shared seawall path.',
      ],
      officialUrl: 'https://www.capetown.travel',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'An effortless, dead-flat cruiser ride from the V&A Waterfront’s Granger Bay edge past the 1824 lighthouse all the way to Sea Point Pavilion.',
      longDescription:
        'With zero hills and unbroken ocean breeze, rolling two wheels down Beach Road lets you stitch Granger Bay, Green Point Urban Park, Mouille Point cafés, and Sea Point’s tidal pools into one seamless morning.',
      atmosphere: 'Breezy, carefree coastal glide',
      whatToExpect: [
        'Flat coastal path passing lighthouses, kelp coves, and ocean pools',
        'Easy coffee and gelato pit stops anywhere along the route',
      ],
      whyWorthVisiting:
        'Covers four coastal neighbourhoods in an hour without touching traffic.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Late Sunday afternoons get too crowded with pedestrians for comfortable cycling — go before 10:00.',
    },
    experienceTags: ['Coastal cycling', 'Flat route', 'Ocean breeze', 'Atlantic Seaboard'],
    moods: ['coastal', 'slow_morning', 'solo', 'saturday'],
    media: [
      moodPhoto(
        'coastalWalk',
        'Editorial mood · Sunlit Atlantic coastal promenade and tidal pool',
        'Curving sandstone coastal path and tidal pool along Cape Town’s Atlantic shore'
      ),
    ],
    nearbyIds: ['sea-point-promenade', 'green-point-urban-park', 'oranjezicht-city-farm-market'],
    suggestedPlanPrompt:
      'A breezy morning along the Sea Point and Green Point coast with coffee and lunch under R350',
  },
  {
    id: 'noordhoek-beach-horse-riding',
    aliases: ['Noordhoek Horse Riding', 'Noordhoek Beach Horse Ride'],
    name: 'Noordhoek Shoreline Horseback Ride',
    category: 'adventure_activities',
    subcategory: 'Guided Wetland & Atlantic Beach Trail Ride',
    entityKind: 'guided_activity_corridor',
    region: 'South Peninsula & Cape Point',
    neighbourhood: 'Noordhoek',
    plannerAreaToken: 'Cape Town',
    facts: {
      coordinates: { lat: -34.1062, lng: 18.3652 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 135, label: '1.5–2 hours' },
      costClassification: 'splurge',
      isFree: false,
      verifiedPriceNote: 'Pre-booked guided beach rides operated by licensed Noordhoek stables (weight, age, and weather policies apply — book ahead).',
      setting: 'outdoor',
      practicalNotes: [
        'Wear long trousers and closed shoes; riding hats are supplied by the stables.',
      ],
      officialUrl: 'https://www.capetown.travel',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Walking horses out through Noordhoek’s coastal wetlands onto eight kilometres of empty white sand beneath Chapman’s Peak.',
      longDescription:
        'Because Noordhoek Long Beach is so vast and unbuilt, guided walking rides along the hard low-tide sand feel genuinely wild — rolling white surf on one flank, dune wetlands and the rusting 1900 Kakapo shipwreck ahead, and Chapman’s Peak rising steeply behind.',
      atmosphere: 'Quiet hoofbeats, sea mist, wide-horizon stillness',
      whatToExpect: [
        'Calm, beginner-friendly walking rides along wetlands and shoreline',
        'Views toward the Kakapo shipwreck and Kommetjie lighthouse',
      ],
      whyWorthVisiting:
        'Experiences Noordhoek’s massive scale without slogging miles through soft dry sand on foot.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Strictly pre-booked and subject to wind and tide windows.',
    },
    experienceTags: ['Beach horse riding', 'Guided outdoor', 'Noordhoek', 'Scenic coast'],
    moods: ['coastal', 'romantic', 'scenic_drive'],
    media: [
      placePhoto(
        'noordhoek-beach',
        'Wide low-tide shoreline of Noordhoek Long Beach',
        'Expansive white sandy beach and ocean surf at Noordhoek'
      ),
    ],
    nearbyIds: ['noordhoek-long-beach', 'chapmans-peak-drive', 'silvermine-nature-reserve'],
    suggestedPlanPrompt:
      'A scenic South Peninsula outdoor day and relaxed village lunch for two under R950',
  },
  {
    id: 'two-oceans-aquarium',
    backendOptionIds: ['30000000-0000-0000-0000-000000000018'],
    aliases: ['Two Oceans Aquarium'],
    name: 'Two Oceans Aquarium',
    category: 'adventure_activities',
    subcategory: 'Living Giant Kelp Forest & Benguela–Agulhas Marine Conservation',
    entityKind: 'operating_venue',
    region: 'V&A Waterfront & Foreshore',
    neighbourhood: 'V&A Waterfront',
    plannerAreaToken: 'Waterfront',
    facts: {
      address: 'Dock Rd, Victoria & Alfred Waterfront, Cape Town',
      coordinates: { lat: -33.908, lng: 18.4177 },
      recommendedDuration: { minMinutes: 90, maxMinutes: 150, label: '1.5–2.5 hours' },
      costClassification: 'moderate',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog adult ticket guide around R235–R255 (online discounts & free birthday policy for SA residents — check aquarium.co.za).',
      openingHours: '09:30 - 18:00',
      setting: 'indoor',
      accessibilityNote: 'Fully wheelchair- and pram-accessible ramps, lifts, and low viewing windows.',
      practicalNotes: [
        'Stand in front of the double-volume Living Kelp Forest exhibit — open to natural Cape sky overhead so real sunlight beams filter down through swaying giant bamboo kelp.',
      ],
      officialUrl: 'https://www.aquarium.co.za',
      bookingUrl: 'https://www.aquarium.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A mesmerising window into the exact marine collision happening right outside the harbour — where icy Atlantic kelp forests meet warm Indian Ocean currents.',
      longDescription:
        'Even visitors who usually skip aquariums stand transfixed in front of the Living Kelp Forest tank: towering stems of giant sea bamboo sway gently in natural overhead sunlight while silver steenbras and galjoen glide through emerald beams. Their sea-turtle rehabilitation work adds genuine conservation substance.',
      atmosphere: 'Submerged emerald calm, conservation-driven, rainy-day magic',
      whatToExpect: [
        'Sunlit open-top giant Cape kelp forest tank unique in the southern hemisphere',
        'Walk-through I&J Ocean Exhibit tunnel with rays, rescued turtles, and ragged-tooth sharks',
        'Complete indoor shelter five minutes from Zeitz MOCAA and the Food Market',
      ],
      whyWorthVisiting:
        'Reveals the extraordinary underwater kelp biome hiding just beyond Sea Point and False Bay’s surface.',
      bestTimeOfDay: 'afternoon',
      honestCaveat:
        'School holidays fill the lower galleries between 10:30 and 14:00; late afternoon (15:30–17:30) is wonderfully calm.',
    },
    experienceTags: ['Kelp forest', 'Marine wildlife', 'Rainy-day hero', 'Accessible'],
    moods: ['rainy_day', 'saturday', 'solo'],
    media: [
      placePhoto(
        'two-oceans-aquarium',
        'Two Oceans Aquarium on the Marina Basin at the V&A Waterfront',
        'Two Oceans Aquarium building beside the harbour water at the V&A Waterfront, Cape Town'
      ),
    ],
    nearbyIds: ['va-waterfront', 'zeitz-mocaa', 'va-waterfront-food-market', 'oranjezicht-city-farm-market'],
    suggestedPlanPrompt:
      'A sheltered rainy-day visit to Two Oceans Aquarium and Waterfront lunch under R550',
  },
  {
    id: 'hout-bay-duiker-island-boat',
    aliases: ['Seal Island Boat Trip', 'Duiker Island Cruise', 'Hout Bay Boat Trip'],
    name: 'Hout Bay & Duiker Island Seal Boat Cruise',
    category: 'adventure_activities',
    subcategory: '40-Minute Harbour & Cape Fur Seal Colony Cruise',
    entityKind: 'guided_activity_corridor',
    region: 'South Peninsula & Cape Point',
    neighbourhood: 'Hout Bay Harbour',
    plannerAreaToken: 'Cape Town',
    facts: {
      address: 'Hout Bay Harbour Pier, Harbour Rd, Hout Bay, Cape Town',
      coordinates: { lat: -34.0543, lng: 18.3468 },
      recommendedDuration: { minMinutes: 45, maxMinutes: 75, label: '45–75 minutes' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Short scheduled boat departures from Hout Bay jetty are modestly priced (~R130–R180 guide; confirm live departure board at pier).',
      setting: 'outdoor',
      practicalNotes: [
        'Take motion-sickness precautions if you are sensitive to rolling Atlantic swell outside the harbour breakwater.',
      ],
      officialUrl: 'https://www.capetown.travel',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A brisk forty-minute harbour boat run out around the Sentinel peak to Duiker Island, where thousands of Cape fur seals dive through clear kelp beds.',
      longDescription:
        'Leaving Hout Bay’s colourful trawler pier, boats round the towering vertical rock face of Karbonkelberg to hover offshore from Duiker Island — a low granite outcrop alive with barking fur seals porpoising through emerald swells.',
      atmosphere: 'Brisk ocean spray, dramatic cliff scale, lively marine colony',
      whatToExpect: [
        'Close offshore boat viewing (no landing on the protected sanctuary rock) of thousands of Cape fur seals',
        'Towering water-level perspective straight up the Sentinel cliff face',
      ],
      whyWorthVisiting:
        'Quick, affordable marine wildlife fix that slots neatly beside Bay Harbour Market and Chapman’s Peak Drive.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Rough winter swells cancel sailings, and boats pitch noticeably once past the harbour wall.',
    },
    experienceTags: ['Boat trip', 'Cape fur seals', 'Harbour departure', 'Wildlife'],
    moods: ['coastal', 'scenic_drive', 'saturday'],
    media: [
      placePhoto(
        'hout-bay',
        'Hout Bay harbour and Sentinel headland along the Atlantic coast',
        'Bay waters and dramatic coastal cliffs at Hout Bay, Cape Town'
      ),
    ],
    nearbyIds: ['bay-harbour-market', 'chapmans-peak-drive', 'llandudno-beach'],
    suggestedPlanPrompt:
      'A coastal harbour and seafood outing along the Atlantic peninsula under R550',
  },

  // =========================================================================
  // 9. HIDDEN GEMS & LESSER-KNOWN EXPERIENCES (7)
  // =========================================================================
  {
    id: 'the-labia-theatre',
    backendOptionIds: [
      '30000000-0000-0000-0000-000000000017',
      '40000000-0000-0000-0000-000000000009',
    ],
    aliases: ['The Labia Theatre', 'Labia Theatre', 'Indie Cinema Screening & Garden Drinks'],
    name: 'The Labia Theatre',
    category: 'hidden_gems',
    subcategory: '1949 Independent Art-House Cinema & Terrace Bar',
    entityKind: 'operating_venue',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Orange Street · Gardens',
    plannerAreaToken: 'Gardens',
    cardLayout: 'feature_wide',
    facts: {
      address: '68 Orange St, Gardens, Cape Town',
      coordinates: { lat: -33.9301, lng: 18.4139 },
      recommendedDuration: { minMinutes: 120, maxMinutes: 165, label: '2–2.75 hours' },
      costClassification: 'budget',
      isFree: false,
      verifiedPriceNote: 'Dayform catalog cinema ticket guide from R90 (bar drinks & old-school popcorn priced modestly).',
      openingHours: '11:30 - 22:30',
      setting: 'indoor',
      practicalNotes: [
        'Opened in 1949 by Princess Labia inside a former Italian Embassy ballroom — South Africa’s oldest independent art-house cinema.',
        'You can carry a glass of local red wine or gin slushie from the terrace bar right into the velvet screening room.',
      ],
      officialUrl: 'https://www.thelabia.co.za',
      bookingUrl: 'https://www.thelabia.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'South Africa’s oldest independent art-house cinema (est. 1949), where vintage ticket booths, sunlit terrace drinks, and festival films replace multiplex noise.',
      longDescription:
        'Set across Orange Street from Company’s Garden in a former embassy ballroom, The Labia is a cherished Gardens ritual. Locals gather on the front tiled terrace with wine or famous spiced popcorn before ducking behind heavy velvet curtains for independent, foreign-language, and award-season screenings.',
      atmosphere: 'Old-world cinephile charm, velvet curtains, romantic low-cost date',
      whatToExpect: [
        'Four intimate screening rooms programming indie, documentary, and international cinema',
        'Licensed front terrace bar whose glasses travel inside the cinema with you',
        'Two-minute walk onto Kloof Street for dinner afterward',
      ],
      whyWorthVisiting:
        'Proof that one of Cape Town’s best date nights or rainy afternoons still costs less than R150.',
      bestTimeOfDay: 'evening',
      honestCaveat:
        'Vintage charm means cosy old-school auditoriums rather than stadium IMAX recliners — book Screen 1 when possible.',
    },
    experienceTags: ['1949 indie cinema', 'Terrace bar', 'Rainy-day gem', 'Affordable date'],
    moods: ['after_dark', 'rainy_day', 'romantic', 'under_radar', 'solo'],
    media: [
      moodPhoto(
        'eveningCourtyard',
        'Editorial mood · Heritage Orange Street terrace twilight in Gardens',
        'Warmly lit heritage terrace and shutters at dusk in Gardens, Cape Town'
      ),
    ],
    nearbyIds: ['kloof-street-house', 'marias-greek-cafe', 'iziko-sa-national-gallery', 'gardens-kloof-street'],
    suggestedPlanPrompt:
      'A rainy-day or evening indie film at The Labia Theatre followed by dinner in Gardens under R550',
  },
  {
    id: 'the-book-lounge',
    backendOptionIds: ['30000000-0000-0000-0000-000000000029'],
    aliases: ['The Book Lounge', 'Book Lounge'],
    name: 'The Book Lounge',
    category: 'hidden_gems',
    subcategory: 'Two-Storey Independent Bookshop & Basement Espresso Nook',
    entityKind: 'operating_venue',
    region: 'City Bowl & Gardens',
    neighbourhood: 'Roeland & Buitenkant · City Bowl',
    plannerAreaToken: 'City Bowl',
    facts: {
      address: '71 Roeland St, Cape Town City Centre',
      coordinates: { lat: -33.9288, lng: 18.4218 },
      recommendedDuration: { minMinutes: 40, maxMinutes: 75, label: '40–75 minutes' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free browsing and regular evening book launches; coffee counter ~R35–R50.',
      openingHours: '09:00 - 18:00',
      hoursSourceNote: 'Mon–Fri 09:00–18:00, Sat 09:00–16:00, Sun 10:00–16:00 — check booklounge.co.za.',
      setting: 'indoor',
      practicalNotes: [
        'Head downstairs into the quiet basement lounges or check their calendar for free early-evening South African author launches (often with a complimentary glass of wine).',
      ],
      officialUrl: 'https://booklounge.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        ' Cape Town’s fiercely loved literary living room on the corner of Roeland and Buitenkant — hand-written staff picks, deep African fiction shelves, and coffee armchairs.',
      longDescription:
        'Every book on the wooden tables at The Book Lounge feels chosen by someone who actually stayed up late reading it. Its South African and pan-African fiction, poetry, politics, and natural-history sections are unmatched, and nobody hurries you out of the leather armchairs.',
      atmosphere: 'Warm timber shelves, literary conversation, calm refuge',
      whatToExpect: [
        'Outstanding curation of contemporary African fiction, history, and illustrated books',
        'Affordable coffee bar and tucked-away downstairs reading corners',
        'One-minute walk to District Six Museum and Truth Coffee',
      ],
      whyWorthVisiting:
        'A genuine civic anchor for readers — warm, independent, and completely free to linger in.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'So good at tempting browsers that leaving without buying a paperback requires discipline.',
    },
    experienceTags: ['Independent bookshop', 'African literature', 'Rainy-day nook', 'Free browse'],
    moods: ['rainy_day', 'solo', 'slow_morning', 'under_radar', 'free_friendly'],
    media: [
      moodPhoto(
        'neighbourhoodCorner',
        'Editorial mood · Historic City Bowl corner architecture on Roeland Street',
        'Sunlit heritage corner building in central Cape Town'
      ),
    ],
    nearbyIds: ['district-six-museum', 'truth-coffee-roasting', 'companys-garden'],
    suggestedPlanPrompt:
      'A quiet morning browsing The Book Lounge and District Six Museum with specialty coffee under R250',
  },
  {
    id: 'obz-books',
    backendOptionIds: ['30000000-0000-0000-0000-000000000021'],
    aliases: ['Obz Books'],
    name: 'Obz Books',
    category: 'hidden_gems',
    subcategory: 'Floor-to-Ceiling Secondhand Bookshop',
    entityKind: 'operating_venue',
    region: 'Woodstock & Observatory',
    neighbourhood: 'Observatory',
    plannerAreaToken: 'Observatory',
    facts: {
      address: '78 Lower Main Rd, Observatory, Cape Town',
      coordinates: { lat: -33.9381, lng: 18.4712 },
      recommendedDuration: { minMinutes: 35, maxMinutes: 75, label: '35–75 minutes' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free browsing; secondhand paperbacks typically from ~R50–R130.',
      openingHours: '09:30 - 17:30',
      setting: 'indoor',
      practicalNotes: [
        'Leave forty minutes uncommitted — the best finds hide in the floor-to-ceiling philosophy, Africana, and classic fiction stacks.',
      ],
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Towering, gloriously dense stacks of secondhand novels, out-of-print Africana, poetry, and art books right on Observatory’s Lower Main Road.',
      longDescription:
        'In an era of sterile online search boxes, Obz Books preserves pure serendipity: narrow wooden aisles smelling of old paper, unexpected 1970s Penguin paperbacks, and knowledgeable booksellers who actually remember where a title is wedged.',
      atmosphere: 'Nostalgic paper-and-timber calm, treasure-hunt serendipity',
      whatToExpect: [
        'Thousands of curated pre-loved books across literature, history, science, and African studies',
        'Student-friendly prices surrounded by Observatory’s vintage shops and cafés',
      ],
      whyWorthVisiting:
        'You walk out with an unexpected book and change left from R150.',
      bestTimeOfDay: 'afternoon',
      honestCaveat:
        'Narrow aisles between high book stacks restrict wide strollers.',
    },
    experienceTags: ['Secondhand books', 'Treasure hunting', 'Budget gem', 'Observatory'],
    moods: ['under_radar', 'solo', 'rainy_day', 'free_friendly'],
    media: [
      moodPhoto(
        'neighbourhoodCorner',
        'Editorial mood · Bohemian streetscape along Lower Main Road',
        'Historic Cape neighbourhood street façade in soft afternoon light'
      ),
    ],
    nearbyIds: ['observatory-lower-main', 'ground-art-caffe', 'a-touch-of-madness'],
    suggestedPlanPrompt:
      'A solo afternoon browsing Obz Books and cosy cafés in Observatory under R220',
  },
  {
    id: 'arderne-gardens',
    backendOptionIds: ['30000000-0000-0000-0000-000000000034'],
    aliases: ['Arderne Gardens', 'Arderne Gardens Arboretum'],
    name: 'Arderne Gardens',
    category: 'hidden_gems',
    subcategory: '1845 Champion-Tree Arboretum & Koi Ponds',
    entityKind: 'public_landmark',
    region: 'Southern Suburbs & Constantia',
    neighbourhood: 'Claremont',
    plannerAreaToken: 'Claremont',
    facts: {
      address: '222 Main Rd, Claremont, Cape Town',
      coordinates: { lat: -33.9845, lng: 18.4632 },
      recommendedDuration: { minMinutes: 45, maxMinutes: 90, label: '45–90 minutes' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free public arboretum (Friends of Arderne Gardens welcome voluntary upkeep donations).',
      openingHours: '08:00 - 18:00',
      setting: 'outdoor',
      accessibilityNote: 'Gentle gravel and lawn paths across mostly level ground.',
      practicalNotes: [
        'Stand beneath the colossal Moreton Bay Fig — one of the largest champion trees in South Africa, with buttress roots taller than a child.',
      ],
      officialUrl: 'https://www.ardernegardens.org.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A secret 4.5-hectare Victorian arboretum hiding directly behind Claremont Main Road, home to six official Champion Trees and Japanese koi bridges.',
      longDescription:
        'Thousands of commuters drive past its modest Claremont gate every day without realising what lies twenty metres inside: giant Norfolk Island pines, Queensland kauris, and a sprawling Moreton Bay fig planted in the 1840s, shading quiet benches and stone footbridges.',
      atmosphere: 'Hushed cathedral-like tree canopy, unexpected urban stillness',
      whatToExpect: [
        'Monumental nineteenth-century specimen trees from across the southern hemisphere',
        'Shaded wedding-tree lawns, camellias in winter, and koi ponds',
        'Zero admission fee',
      ],
      whyWorthVisiting:
        'Kirstenbosch-scale tree wonder with a tenth of the crowd and zero entry fee.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'No café inside the gates — pick up coffee along Belvedere Road or Newlands Village before strolling in.',
    },
    experienceTags: ['Champion trees', 'Free arboretum', 'Quiet picnic', 'Hidden gem'],
    moods: ['under_radar', 'free_friendly', 'city_nature', 'romantic', 'solo'],
    media: [
      placePhoto(
        'arderne-gardens',
        'Champion Norfolk Pine towering over the lawns of Arderne Gardens in Claremont',
        'Massive historic Norfolk Pine and lush green lawns inside Arderne Gardens, Claremont, Cape Town'
      ),
    ],
    nearbyIds: ['kirstenbosch-botanical-garden', 'montebello-design-centre', 'starlings-cafe', 'chart-farm-wynberg'],
    suggestedPlanPrompt:
      'A quiet morning walk under the giant trees at Arderne Gardens followed by garden café brunch in Claremont or Newlands under R280',
  },
  {
    id: 'saunders-rocks-tidal-pool',
    aliases: ["Saunders' Rocks", 'Saunders Rocks Beach', 'Saunders Rocks Tidal Pool'],
    name: "Saunders' Rocks Tidal Pool",
    category: 'hidden_gems',
    subcategory: 'Wind-Free Bantry Bay Granite Pool & Sunset Ledges',
    entityKind: 'public_beach',
    region: 'Atlantic Seaboard',
    neighbourhood: 'Bantry Bay / Sea Point border',
    plannerAreaToken: 'Sea Point',
    facts: {
      address: 'Beach Rd, Bantry Bay / Sea Point South, Cape Town',
      coordinates: { lat: -33.9265, lng: 18.3781 },
      recommendedDuration: { minMinutes: 45, maxMinutes: 105, label: '45–105 minutes' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free public tidal pool and cove.',
      setting: 'outdoor',
      practicalNotes: [
        'Sits right at the southern tip of the Sea Point Promenade where Bantry Bay curves into wind-free shelter.',
        'Low tide exposes calm granite ledges and crystal rock pools; high swell sends dramatic whitewater over the outer pool wall.',
      ],
      officialUrl: 'https://www.capetown.gov.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A pocket-sized tidal pool wedged into Bantry Bay’s famously windless granite corner — where Sea Point locals slip down for 18:30 dips and sunset thermoses.',
      longDescription:
        'Bantry Bay sits inside Lion’s Head’s steepest wind shadow, earning a local reputation as the calmest microclimate on the Atlantic coast. At the bottom of a short stone flight of steps off Beach Road, Saunders’ Rocks packs giant warm granite boulders, a cold-water plunge pool, and front-row sunset skies into one tiny cove.',
      atmosphere: 'Local post-work ritual, windless granite warmth, icy clear plunge',
      whatToExpect: [
        'Small ocean-fed stone tidal pool protected from open swell',
        'Sun-warmed boulders ideal for reading or watching dusk turn purple over the Atlantic',
        'Immediate walking connection back onto the Sea Point Promenade',
      ],
      whyWorthVisiting:
        'Feels like a locals-only secret right between Sea Point and Clifton — and stays calm when Camps Bay is howling.',
      bestTimeOfDay: 'sunset',
      honestCaveat:
        'Tiny sandy patch disappears at high tide; expect boulder seating rather than wide towel space.',
    },
    experienceTags: ['Secret tidal pool', 'Wind-free microclimate', 'Sunset boulders', 'Free'],
    moods: ['under_radar', 'sunset', 'coastal', 'free_friendly', 'romantic'],
    media: [
      moodPhoto(
        'coastalWalk',
        'Editorial mood · Golden-hour Atlantic tidal pool and granite ledges',
        'Sunlit coastal tidal pool and sandstone path facing the Atlantic horizon at sunset'
      ),
    ],
    nearbyIds: ['sea-point-promenade', 'clifton-beaches', 'mojo-market', 'sea-point-atlantic-strip'],
    suggestedPlanPrompt:
      "A sunset dip or boulder sit at Saunders' Rocks followed by dinner in Sea Point under R450",
  },
  {
    id: 'rhodes-memorial-viewpoint',
    aliases: ['Rhodes Memorial', 'Devil’s Peak Foothills Viewpoint'],
    name: 'Rhodes Memorial Foothills & Panorama',
    category: 'hidden_gems',
    subcategory: 'Eastern Mountain Steps & False Bay-to-Table Bay Vista',
    entityKind: 'public_landmark',
    region: 'Southern Suburbs & Constantia',
    neighbourhood: 'Devil’s Peak Slopes · Above Rondebosch',
    plannerAreaToken: 'Rondebosch',
    facts: {
      address: 'Rhodes Ave, Devil’s Peak Estate / Rondebosch slopes, Cape Town',
      coordinates: { lat: -33.9525, lng: 18.4589 },
      recommendedDuration: { minMinutes: 45, maxMinutes: 90, label: '45–90 minutes' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free open SANParks viewpoint and trailhead.',
      setting: 'outdoor',
      practicalNotes: [
        'Serves primarily as an elevated mountain trailhead linking along the contour path to Newlands Forest and King’s Blockhouse.',
        'Check whether any post-wildfire tearoom restoration works remain active before counting on on-site refreshments.',
      ],
      officialUrl: 'https://www.sanparks.org/parks/table-mountain',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'Perched high on the pine-and-fynbos lower slopes of Devil’s Peak, offering a rare 180-degree eastern panorama spanning from Table Bay right across to the Helderberg mountains.',
      longDescription:
        'While almost every famous Cape Town viewpoint looks west over the Atlantic, the granite steps above Rondebosch look east across the university roofs, Southern Suburbs canopy, and Cape Flats all the way to the distant Winelands ranges — and connect straight onto shady contour footpaths.',
      atmosphere: 'Quiet eastern horizon, stone pines, morning sunrise light',
      whatToExpect: [
        'Sweeping sunrise and morning light across the eastern peninsula and distant Boland peaks',
        'Direct trailhead access onto the Devil’s Peak and Newlands contour paths',
      ],
      whyWorthVisiting:
        'Shows the entire eastern half of greater Cape Town that Atlantic viewpoints never reveal.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Visit during busy morning daylight hours and never leave laptops or bags in parked cars at mountain trailheads.',
    },
    experienceTags: ['Eastern panorama', 'Trailhead', 'Free viewpoint', 'Morning light'],
    moods: ['under_radar', 'free_friendly', 'city_nature', 'solo'],
    media: [
      placePhoto(
        'rhodes-memorial',
        'Elevated eastern slopes beneath Devil’s Peak looking across Cape Town',
        'Granite steps and pine-framed mountain slopes overlooking the eastern expanse of Cape Town'
      ),
    ],
    nearbyIds: ['newlands-forest', 'kirstenbosch-botanical-garden', 'observatory-lower-main'],
    suggestedPlanPrompt:
      'An early morning eastern mountain walk near Newlands or Rondebosch followed by café breakfast under R250',
  },
  {
    id: 'kalk-bay-books',
    aliases: ['Kalk Bay Books'],
    name: 'Kalk Bay Books',
    category: 'hidden_gems',
    subcategory: 'Sea-Facing Independent Bookshop',
    entityKind: 'operating_venue',
    region: 'False Bay & Kalk Bay',
    neighbourhood: 'Kalk Bay',
    plannerAreaToken: 'Kalk Bay',
    facts: {
      address: '62 Main Rd, Kalk Bay, Cape Town',
      coordinates: { lat: -34.1268, lng: 18.4498 },
      recommendedDuration: { minMinutes: 30, maxMinutes: 60, label: '30–60 minutes' },
      costClassification: 'free',
      isFree: true,
      verifiedPriceNote: 'Free browsing right opposite the False Bay sea wall.',
      hoursSourceNote: 'Open daily ~09:00–17:00 along Kalk Bay Main Road.',
      setting: 'indoor',
      practicalNotes: [
        'Step straight outside with a new paperback onto the Dalebrook/Kalk Bay sea-wall benches thirty metres away.',
      ],
      officialUrl: 'https://kalkbaybooks.co.za',
      verifiedAt: '2026-12',
    },
    editorial: {
      shortDescription:
        'A light-filled independent bookshop where you browse new fiction and South African non-fiction to the literal sound of False Bay waves hitting the railway wall across the street.',
      longDescription:
        'Few bookshops anywhere enjoy a setting quite like this: tall wooden windows open onto salt air and passing fishing boats, thoughtful handwritten cards point you toward local writers, and Olympia’s bakery sits three minutes down the pavement.',
      atmosphere: 'Salt-breeze quiet, literary care, village warmth',
      whatToExpect: [
        'Hand-picked contemporary fiction, children’s illustrated books, and local history',
        'Sea views right out the front door onto False Bay',
      ],
      whyWorthVisiting:
        'Completes the quintessential slow Kalk Bay morning between a Dalebrook swim and bakery coffee.',
      bestTimeOfDay: 'morning',
      honestCaveat:
        'Intimate village floorplan — browse gently at peak weekend midday.',
    },
    experienceTags: ['Seaside bookshop', 'Independent bookseller', 'Kalk Bay', 'Free browse'],
    moods: ['slow_morning', 'solo', 'rainy_day', 'under_radar', 'free_friendly'],
    media: [
      placePhoto(
        'kalk-bay-harbour',
        'Kalk Bay seafront moments from Kalk Bay Books on Main Road',
        'Harbour boats and False Bay coastline in Kalk Bay village'
      ),
    ],
    nearbyIds: ['kalk-bay-coastline', 'olympia-cafe-kalk-bay', 'kalk-bay-village'],
    suggestedPlanPrompt:
      'A slow solo morning in Kalk Bay with tidal pools, Kalk Bay Books, and bakery coffee under R250',
  },
];
