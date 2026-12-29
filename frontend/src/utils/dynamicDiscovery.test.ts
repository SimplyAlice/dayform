import assert from 'node:assert/strict';
import test from 'node:test';
import { CAPE_TOWN_DESTINATIONS } from '../data/capeTownCatalogue.ts';
import { normalizePlaceIdentity } from '../data/destinationMatcher.ts';
import {
  enrichDestinationAsync,
  resolveDestinationImmediate,
} from '../services/destinationResolutionService.ts';
import {
  doesCommonsFileMatchDestination,
  isOpenCommonsLicense,
  parseCommonsImagePage,
} from '../services/dynamicImageService.ts';
import {
  clearLiveDiscoveryCacheForTests,
  searchLiveCapeTownDestinations,
} from '../services/liveDiscoveryClient.ts';
import {
  buildDestinationCacheKey,
  clearDynamicMediaCacheForTests,
  getCachedDestinationEnrichment,
  isMediaUrlMarkedBroken,
  markMediaUrlBroken,
} from '../services/mediaCache.ts';

test('static curated catalogue remains strictly at 85 entries without inflation', () => {
  assert.equal(CAPE_TOWN_DESTINATIONS.length, 85);

  const curatedNames = new Set(
    CAPE_TOWN_DESTINATIONS.map((d) => normalizePlaceIdentity(d.name))
  );
  assert.equal(curatedNames.has(normalizePlaceIdentity('Ink Box Art Gallery')), false);
  assert.equal(curatedNames.has(normalizePlaceIdentity("Clarke's Bookshop")), false);
  assert.equal(curatedNames.has(normalizePlaceIdentity('Irma Stern Museum')), false);
  assert.equal(curatedNames.has(normalizePlaceIdentity('The Foodbarn')), false);
});

test('Phase 3 resolution priority resolves curated IDs/names and blocks cross-suburb branch collisions', () => {
  clearDynamicMediaCacheForTests();

  // Priority 1: Exact catalogue ID
  const byCatId = resolveDestinationImmediate(
    {
      catalogueId: 'kirstenbosch-botanical-garden',
      name: 'Kirstenbosch',
    },
    CAPE_TOWN_DESTINATIONS
  );
  assert.equal(byCatId.tier, 'exact_catalogue_id');
  assert.equal(byCatId.isCurated, true);
  assert.equal(byCatId.destination.name, 'Kirstenbosch National Botanical Garden');

  // Priority 2: Exact backend provider UUID
  const byUuid = resolveDestinationImmediate(
    {
      optionId: '30000000-0000-0000-0000-000000000001',
      name: 'Kirstenbosch National Botanical Garden',
      location: 'Newlands, Cape Town',
    },
    CAPE_TOWN_DESTINATIONS
  );
  assert.equal(byUuid.tier, 'exact_provider_id');
  assert.equal(byUuid.isCurated, true);

  // Priority 3: Canonical name with matching locality
  const byCanonical = resolveDestinationImmediate(
    {
      name: 'Kirstenbosch National Botanical Garden',
      address: 'Rhodes Dr, Newlands, Cape Town',
    },
    CAPE_TOWN_DESTINATIONS
  );
  assert.equal(byCanonical.tier, 'verified_canonical_name');
  assert.equal(byCanonical.isCurated, true);

  // Anti-collision: same brand name in a DIFFERENT suburb or >2.5 km away must NOT inherit curated card
  const crossSuburbBranch = resolveDestinationImmediate(
    {
      name: 'Olympia Cafe',
      address: '95 Kloof Street, Gardens, Cape Town',
      coordinates: { lat: -33.9301, lng: 18.4112 },
      providerSource: 'openstreetmap',
    },
    CAPE_TOWN_DESTINATIONS
  );
  assert.equal(crossSuburbBranch.isCurated, false);
  assert.equal(crossSuburbBranch.tier, 'dynamic_provider_enriched');
  assert.equal(crossSuburbBranch.destination.neighbourhood, 'Gardens');

  // Priority 4: Out-of-catalogue real destination (Ink Box Art Gallery, Kalk Bay)
  const inkBox = resolveDestinationImmediate(
    {
      name: 'Ink Box Art Gallery',
      address: '88 Main Road, Kalk Bay, Cape Town',
      category: 'culture',
      coordinates: { lat: -34.1286, lng: 18.4481 },
      providerSource: 'openstreetmap',
    },
    CAPE_TOWN_DESTINATIONS
  );
  assert.equal(inkBox.isCurated, false);
  assert.equal(inkBox.tier, 'dynamic_provider_enriched');
  assert.equal(inkBox.destination.neighbourhood, 'Kalk Bay');
  assert.equal(inkBox.destination.region, 'False Bay & Kalk Bay');
  assert.equal(inkBox.destination.plannerAreaToken, 'Kalk Bay');
  assert.equal(inkBox.destination.facts.verifiedPriceNote, undefined);
  assert.equal(inkBox.destination.facts.openingHours, undefined);

  // Priority 5: Honest unmatched fallback when zero provider evidence exists
  const unmatched = resolveDestinationImmediate(
    {
      name: 'Custom Personal Meetup Point',
      providerSource: 'unknown',
    },
    CAPE_TOWN_DESTINATIONS
  );
  assert.equal(unmatched.isCurated, false);
  assert.equal(unmatched.tier, 'honest_unmatched_fallback');
});

test('Phase 4 license, attribution, and destination-matching guards reject non-open or unrelated images', () => {
  clearDynamicMediaCacheForTests();

  assert.equal(isOpenCommonsLicense('CC BY-SA 4.0', 'Creative Commons Attribution-Share Alike 4.0', 'false'), true);
  assert.equal(isOpenCommonsLicense('CC0', 'Creative Commons Zero', ''), true);
  assert.equal(isOpenCommonsLicense('Public domain', 'Public domain', 'false'), true);
  assert.equal(isOpenCommonsLicense('All rights reserved', 'Copyrighted', 'false'), false);
  assert.equal(isOpenCommonsLicense('CC BY 4.0', 'Fair use', 'true'), false);

  assert.equal(
    doesCommonsFileMatchDestination(
      'Ink Box Art Gallery',
      'File:Ink_Box_Art_Gallery_Kalk_Bay.jpg',
      'Ink Box Art Gallery',
      'Independent gallery on Main Road, Kalk Bay'
    ),
    true
  );
  assert.equal(
    doesCommonsFileMatchDestination(
      'Ink Box Art Gallery',
      'File:Kalk_Bay_Harbour_Fishing_Boats.jpg',
      'Kalk Bay Harbour',
      'Fishing boats at Kalk Bay'
    ),
    false
  );

  // Rejects unrelated harbour photo when requireDestinationTokenMatch is true
  const rejectedUnrelated = parseCommonsImagePage(
    {
      title: 'File:Kalk_Bay_Harbour_Fishing_Boats.jpg',
      imageinfo: [
        {
          thumburl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Kalk_Bay_Harbour.jpg/960px-Kalk_Bay_Harbour.jpg',
          thumbwidth: 960,
          thumbheight: 640,
          mime: 'image/jpeg',
          descriptionurl: 'https://commons.wikimedia.org/wiki/File:Kalk_Bay_Harbour_Fishing_Boats.jpg',
          extmetadata: {
            Artist: { value: '<a href="https://commons.wikimedia.org">Jane Photographer</a>' },
            LicenseShortName: { value: 'CC BY-SA 4.0' },
            UsageTerms: { value: 'Creative Commons Attribution-Share Alike 4.0' },
          },
        },
      ],
    },
    {
      destinationName: 'Ink Box Art Gallery',
      locality: 'Kalk Bay',
      association: 'commons_exact_title_geo',
      requireDestinationTokenMatch: true,
    }
  );
  assert.equal(rejectedUnrelated, null);

  // Accepts verified destination photo and strips HTML from creator credit cleanly
  const accepted = parseCommonsImagePage(
    {
      title: 'File:Irma_Stern_Museum_Rosebank_Cape_Town.jpg',
      imageinfo: [
        {
          thumburl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/99/Irma_Stern_Museum.jpg/960px-Irma_Stern_Museum.jpg',
          thumbwidth: 960,
          thumbheight: 640,
          mime: 'image/jpeg',
          descriptionurl: 'https://commons.wikimedia.org/wiki/File:Irma_Stern_Museum_Rosebank_Cape_Town.jpg',
          extmetadata: {
            Artist: { value: '<a href="https://commons.wikimedia.org/wiki/User:CTLens">CTLens</a>' },
            LicenseShortName: { value: 'CC BY-SA 4.0' },
            LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0/' },
            ImageDescription: { value: 'Exterior garden courtyard at Irma Stern Museum in Rosebank' },
          },
        },
      ],
    },
    {
      destinationName: 'Irma Stern Museum',
      locality: 'Rosebank',
      association: 'wikidata_p18',
      requireDestinationTokenMatch: false,
    }
  );
  assert.ok(accepted);
  assert.equal(accepted.mediaKind, 'verified_place_photo');
  assert.equal(accepted.creator, 'CTLens');
  assert.equal(accepted.license, 'CC BY-SA 4.0');
  assert.equal(
    accepted.sourceUrl,
    'https://commons.wikimedia.org/wiki/File:Irma_Stern_Museum_Rosebank_Cape_Town.jpg'
  );
  assert.match(accepted.attributionText, /CTLens/);
  assert.match(accepted.attributionText, /CC BY-SA 4.0/);
});

test('Phase 5 caching coalesces concurrent lookups, caches positive & negative results, and evicts broken URLs', async () => {
  clearDynamicMediaCacheForTests();

  let fetchCalls = 0;
  const mockFetch: typeof fetch = async (input) => {
    fetchCalls++;
    const url = String(input);
    if (url.includes('nominatim.openstreetmap.org')) {
      return new Response(
        JSON.stringify([
          {
            osm_type: 'way',
            osm_id: 55443322,
            class: 'tourism',
            type: 'museum',
            name: 'Irma Stern Museum',
            display_name: 'Irma Stern Museum, 21 Cecil Road, Rosebank, Cape Town',
            lat: '-33.9562',
            lon: '18.4731',
            address: { house_number: '21', road: 'Cecil Road', suburb: 'Rosebank' },
            extratags: {
              wikidata: 'Q6072069',
              website: 'https://irmasternmuseum.org.za/',
              opening_hours: 'We-Sa 10:00-17:00',
            },
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (url.includes('wikidata.org') && url.includes('wbgetentities')) {
      return new Response(
        JSON.stringify({
          entities: {
            Q6072069: {
              id: 'Q6072069',
              labels: { en: { value: 'Irma Stern Museum' } },
              descriptions: { en: { value: 'art museum in Rosebank, Cape Town' } },
              claims: {
                P18: [{ mainsnak: { datavalue: { value: 'Irma Stern Museum CT.jpg' } } }],
                P625: [
                  {
                    mainsnak: {
                      datavalue: { value: { latitude: -33.9562, longitude: 18.4731 } },
                    },
                  },
                ],
              },
            },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (url.includes('commons.wikimedia.org')) {
      return new Response(
        JSON.stringify({
          query: {
            pages: {
              '101': {
                title: 'File:Irma Stern Museum CT.jpg',
                imageinfo: [
                  {
                    thumburl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Irma_Stern_Museum_CT.jpg/960px-Irma_Stern_Museum_CT.jpg',
                    thumbwidth: 960,
                    thumbheight: 640,
                    mime: 'image/jpeg',
                    descriptionurl: 'https://commons.wikimedia.org/wiki/File:Irma_Stern_Museum_CT.jpg',
                    extmetadata: {
                      Artist: { value: 'Cape Heritage Archive' },
                      LicenseShortName: { value: 'CC BY 4.0' },
                    },
                  },
                ],
              },
            },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(JSON.stringify({}), { status: 200 });
  };

  const targetInput = {
    name: 'Irma Stern Museum',
    location: 'Rosebank, Cape Town',
    providerSource: 'openstreetmap',
  };

  // Fire 3 concurrent calls — in-flight deduplicator must execute network pipeline once
  const [r1, r2, r3] = await Promise.all([
    enrichDestinationAsync(targetInput, CAPE_TOWN_DESTINATIONS, { fetchImpl: mockFetch }),
    enrichDestinationAsync(targetInput, CAPE_TOWN_DESTINATIONS, { fetchImpl: mockFetch }),
    enrichDestinationAsync(targetInput, CAPE_TOWN_DESTINATIONS, { fetchImpl: mockFetch }),
  ]);

  assert.equal(fetchCalls, 3); // 1 Nominatim + 1 Wikidata wbgetentities + 1 Commons imageinfo
  assert.equal(r1.dynamicMedia.length, 1);
  assert.equal(r2.dynamicMedia.length, 1);
  assert.equal(r3.dynamicMedia.length, 1);
  assert.equal(r1.dynamicMedia[0].mediaKind, 'verified_place_photo');
  assert.equal(r1.verifiedFacts?.officialUrl, 'https://irmasternmuseum.org.za/');
  assert.equal(r1.verifiedFacts?.verifiedOpeningHours, 'We-Sa 10:00-17:00');

  // Subsequent lookup hits cache with ZERO additional network calls
  const cachedFollowUp = await enrichDestinationAsync(targetInput, CAPE_TOWN_DESTINATIONS, {
    fetchImpl: mockFetch,
  });
  assert.equal(fetchCalls, 3);
  assert.equal(cachedFollowUp.enrichmentStatus, 'cached');
  assert.equal(cachedFollowUp.dynamicMedia.length, 1);

  // Broken image URL eviction removes bad image from cache and blacklists it
  const photoUrl = r1.dynamicMedia[0].src;
  markMediaUrlBroken(photoUrl);
  assert.equal(isMediaUrlMarkedBroken(photoUrl), true);
  const afterBroken = getCachedDestinationEnrichment(r1.cacheKey);
  assert.ok(afterBroken);
  assert.equal(afterBroken.venuePhotos.length, 0);
});

test('negative caching avoids repeated requests when an independent venue has no Commons photograph', async () => {
  clearDynamicMediaCacheForTests();

  let negativeFetchCount = 0;
  const emptyImageryFetch: typeof fetch = async () => {
    negativeFetchCount++;
    return new Response(JSON.stringify({ query: { pages: {} }, search: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const inkBoxInput = {
    osmId: 'node/99887766',
    name: 'Ink Box Art Gallery',
    address: '88 Main Road, Kalk Bay, Cape Town',
    coordinates: { lat: -34.1286, lng: 18.4481 },
    officialUrl: 'https://inkboxartgallery.example.za',
    providerSource: 'openstreetmap',
  };

  const first = await enrichDestinationAsync(inkBoxInput, CAPE_TOWN_DESTINATIONS, {
    fetchImpl: emptyImageryFetch,
  });
  const callsAfterFirst = negativeFetchCount;
  assert.ok(callsAfterFirst >= 1);
  assert.equal(first.dynamicMedia.length, 0); // Honest fallback: zero misleading stock images!
  assert.equal(first.destination.neighbourhood, 'Kalk Bay');

  // Second call hits 24-hour negative cache with zero external network requests
  const second = await enrichDestinationAsync(inkBoxInput, CAPE_TOWN_DESTINATIONS, {
    fetchImpl: emptyImageryFetch,
  });
  assert.equal(negativeFetchCount, callsAfterFirst);
  assert.equal(second.enrichmentStatus, 'cached');
  assert.equal(second.dynamicMedia.length, 0);

  const keyA = buildDestinationCacheKey({ name: 'Ink Box Art Gallery', locality: 'Kalk Bay' });
  const keyB = buildDestinationCacheKey({ name: 'Ink Box Art Gallery', locality: 'Sea Point' });
  assert.notEqual(keyA, keyB);
});

test('Phase 8 live discovery deduplicates curated entries, surfaces out-of-catalogue venues, and handles timeouts gracefully', async () => {
  clearLiveDiscoveryCacheForTests();

  const mockNominatimFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify([
        // Already in 85 curated entries -> must increment matchedCuratedCount, not duplicate
        {
          osm_type: 'way',
          osm_id: 10001,
          class: 'leisure',
          type: 'garden',
          name: 'Kirstenbosch National Botanical Garden',
          display_name: 'Kirstenbosch National Botanical Garden, Rhodes Drive, Newlands, Cape Town',
          lat: '-33.9875',
          lon: '18.4326',
          address: { road: 'Rhodes Drive', suburb: 'Newlands' },
        },
        // Out of catalogue -> must surface as live discovered
        {
          osm_type: 'node',
          osm_id: 20002,
          class: 'shop',
          type: 'art',
          name: 'Ink Box Art Gallery',
          display_name: 'Ink Box Art Gallery, Main Road, Kalk Bay, Cape Town',
          lat: '-34.1286',
          lon: '18.4481',
          address: { road: 'Main Road', suburb: 'Kalk Bay' },
        },
      ]),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  const liveRes = await searchLiveCapeTownDestinations(
    { query: 'gallery garden', fetchImpl: mockNominatimFetch },
    CAPE_TOWN_DESTINATIONS
  );
  assert.equal(liveRes.matchedCuratedCount, 1);
  assert.equal(liveRes.results.length, 1);
  assert.equal(liveRes.results[0].destination.name, 'Ink Box Art Gallery');
  assert.equal(liveRes.results[0].destination.neighbourhood, 'Kalk Bay');

  // Simulated network failure degrades cleanly without throwing
  const failingFetch: typeof fetch = async () => {
    throw new Error('Network unreachable');
  };
  const failedRes = await searchLiveCapeTownDestinations(
    { query: 'unreachable test query', fetchImpl: failingFetch },
    CAPE_TOWN_DESTINATIONS
  );
  assert.equal(failedRes.results.length, 0);
  assert.ok(failedRes.errorMessage);
});
