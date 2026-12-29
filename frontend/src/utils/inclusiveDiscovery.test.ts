import assert from 'node:assert/strict';
import test from 'node:test';
import { CAPE_TOWN_DESTINATIONS } from '../data/capeTownCatalogue.ts';
import {
  DISCOVERY_THEME_OPTIONS,
  matchCommunityGazetteer,
  queryOverpassCommunityVenues,
} from '../services/communityDiscoverySupplement.ts';
import {
  doesDestinationMatchLocalityScope,
  enrichDestinationAsync,
  resolveDestinationImmediate,
} from '../services/destinationResolutionService.ts';
import {
  BACKEND_DISCOVERY_TIMEOUT_MS,
  clearLiveDiscoveryCacheForTests,
  searchLiveCapeTownDestinations,
} from '../services/liveDiscoveryClient.ts';
import {
  buildDestinationCacheKey,
  clearDynamicMediaCacheForTests,
  getCachedDestinationEnrichment,
} from '../services/mediaCache.ts';
import {
  DESTINATION_AREA_PRESETS,
  STARTING_POINT_PRESETS,
  evaluateTwoLocationInputs,
} from './locationUtils.ts';

test('inclusive geographic presets cover Cape Flats and township communities alongside existing areas without inflating the 85 static catalogue', () => {
  assert.equal(CAPE_TOWN_DESTINATIONS.length, 85);

  const destTokens = new Set(DESTINATION_AREA_PRESETS.map((p) => p.engineToken));
  for (const community of [
    'Langa',
    'Gugulethu',
    'Khayelitsha',
    'Athlone',
    'Mitchells Plain',
    'Philippi',
    'Nyanga',
    'Delft',
    'Bellville',
  ]) {
    assert.equal(destTokens.has(community), true, `Missing destination preset for ${community}`);
    const evalRes = evaluateTwoLocationInputs('Cape Town CBD', community);
    assert.equal(evalRes.isUnscopedCustomDestination, false, `${community} must be scoped`);
    assert.equal(evalRes.helperNote, null);
  }

  for (const origin of ['Khayelitsha', 'Langa', 'Gugulethu', 'Athlone', 'Mitchells Plain']) {
    assert.equal(STARTING_POINT_PRESETS.includes(origin), true);
  }

  // Novel free-text locality uses respectful, non-exclusionary guidance
  const custom = evaluateTwoLocationInputs('Cape Town CBD', 'Bonteheuwel');
  assert.equal(custom.isUnscopedCustomDestination, false);

  const novel = evaluateTwoLocationInputs('Cape Town CBD', 'Ravensmead');
  assert.equal(novel.isUnscopedCustomDestination, true);
  assert.ok(novel.helperNote && novel.helperNote.includes('dynamically'));
  assert.doesNotMatch(novel.helperNote || '', /outside dayform’s core/i);
});

test('community gazetteer resolves all five required community venues accurately with zero fabricated prices', () => {
  clearDynamicMediaCacheForTests();

  const expected = [
    { q: 'Rands Cape Town', suburb: 'Khayelitsha' },
    { q: "Guga S'Thebe Cultural Centre", suburb: 'Langa' },
    { q: 'Langa Heritage Museum', suburb: 'Langa' },
    { q: 'Gugulethu Seven Memorial', suburb: 'Gugulethu' },
    { q: 'Isivivana Centre', suburb: 'Khayelitsha' },
  ];

  for (const item of expected) {
    const matches = matchCommunityGazetteer({ query: item.q });
    assert.ok(matches.length >= 1, `No match for ${item.q}`);
    assert.equal(matches[0].neighbourhood, item.suburb);
  }

  const rands = matchCommunityGazetteer({ query: 'Rands Khayelitsha' })[0];
  assert.equal(rands.cost, null);
  assert.equal(rands.openingHours, null);
});

test('non-discriminatory visitor context never labels any township unsafe by default or fabricates safety guarantees', () => {
  clearDynamicMediaCacheForTests();

  const g7 = resolveDestinationImmediate(
    {
      name: 'Gugulethu Seven Memorial',
      address: 'Steve Biko Drive, Elsiesriver, Cape Town',
      coordinates: { lat: -33.9674, lng: 18.5679 },
      category: 'memorial',
      providerSource: 'openstreetmap',
    },
    CAPE_TOWN_DESTINATIONS
  );

  // Postal ward override puts Gugulethu Seven Memorial accurately in Gugulethu
  assert.equal(g7.destination.neighbourhood, 'Gugulethu');
  assert.equal(g7.destination.region, 'Cultural Precincts & Cape Flats');
  assert.ok(g7.visitorContext);
  assert.equal(g7.visitorContext!.visitModeCategory, 'public_memorial_outdoor');
  assert.match(g7.visitorContext!.visitMode, /Public outdoor memorial/i);
  assert.equal(g7.visitorContext!.safetyInfoStatus, 'unavailable');
  assert.match(g7.visitorContext!.practicalTimingNote, /Missing advisories are not a safety guarantee/i);

  const rands = resolveDestinationImmediate(
    {
      name: 'Rands Cape Town',
      address: '6 Makabeni Road, Khaya Bazaar, Khayelitsha, Cape Town',
      coordinates: { lat: -34.0367, lng: 18.6598 },
      category: 'shisanyama',
      providerSource: 'community_open_data',
    },
    CAPE_TOWN_DESTINATIONS
  );
  assert.ok(rands.visitorContext);
  assert.equal(rands.visitorContext!.visitModeCategory, 'event_led');
  assert.equal(rands.destination.subcategory, 'Shisanyama & Local Dining');
  assert.match(rands.visitorContext!.scheduleGuidance, /Event-led schedule/i);
  assert.match(rands.visitorContext!.transportAndAccess, /MyCiTi N2 Express/i);
  assert.doesNotMatch(rands.visitorContext!.practicalTimingNote, /unsafe neighbourhood|no-go/i);

  // Isivivana Centre -> community_arranged + Community & Cultural Centre (never Independent Bookshop!)
  const isivivana = resolveDestinationImmediate(
    {
      name: 'Isivivana Centre',
      address: '8 Mzala Street, Khayelitsha, Cape Town',
      description: 'Multi-purpose community and social justice centre with Bertha Movie House cinema and public library.',
      coordinates: { lat: -34.0491, lng: 18.6736 },
      category: 'culture',
      officialGuidanceNote: 'Check Bertha Movie House screening schedules ahead.',
      officialGuidanceSource: 'https://isivivanacentre.org.za',
      providerSource: 'community_open_data',
    },
    CAPE_TOWN_DESTINATIONS
  );
  assert.equal(isivivana.destination.subcategory, 'Community & Cultural Centre');
  assert.equal(isivivana.visitorContext!.visitModeCategory, 'community_arranged');
  assert.equal(isivivana.visitorContext!.safetyInfoStatus, 'official_guidance_attributed');

  // Public library -> Public Library & Learning Space (not Independent Bookshop!)
  const lib = resolveDestinationImmediate(
    {
      name: 'Harare Public Library',
      category: 'library',
      openingHours: 'Mon-Fri 09:00-17:00',
      coordinates: { lat: -34.0535, lng: 18.6725 },
      providerSource: 'openstreetmap',
    },
    CAPE_TOWN_DESTINATIONS
  );
  assert.equal(lib.destination.subcategory, 'Public Library & Learning Space');
  assert.equal(lib.visitorContext!.visitModeCategory, 'independent');

  // Minimal untagged venue -> info_unavailable
  const sparse = resolveDestinationImmediate(
    {
      name: 'Corner Spot',
      category: 'place',
      providerSource: 'openstreetmap',
    },
    CAPE_TOWN_DESTINATIONS
  );
  assert.equal(sparse.visitorContext!.visitModeCategory, 'info_unavailable');

  // All 7 required inclusive theme filter chips exist
  assert.equal(DISCOVERY_THEME_OPTIONS.length, 7);
});

test('doesDestinationMatchLocalityScope enforces strict suburb boundaries and rejects airport/neighbour leakage', () => {
  const pinelandsVenue = {
    neighbourhood: 'Pinelands',
    facts: { address: 'Settlers Way, Pinelands, Cape Town', coordinates: { lat: -33.942, lng: 18.509 } },
  };
  assert.equal(doesDestinationMatchLocalityScope(pinelandsVenue, 'Athlone'), false);

  const airportCafe = {
    neighbourhood: 'Cape Town International Airport',
    facts: { address: 'Car Rentals Return, Cape Town', coordinates: { lat: -33.970, lng: 18.598 } },
  };
  assert.equal(doesDestinationMatchLocalityScope(airportCafe, 'Gugulethu'), false);

  const gatesvilleSpot = {
    neighbourhood: 'Gatesville',
    facts: { address: 'Klipfontein Rd, Gatesville, Cape Town', coordinates: { lat: -33.964, lng: 18.5235 } },
  };
  assert.equal(doesDestinationMatchLocalityScope(gatesvilleSpot, 'Athlone'), true);

  const ilithaParkCafe = {
    neighbourhood: 'Ilitha Park',
    facts: { address: '7 Ntaba St, Ilitha Park, Cape Town', coordinates: { lat: -34.0452, lng: 18.6677 } },
  };
  assert.equal(doesDestinationMatchLocalityScope(ilithaParkCafe, 'Khayelitsha'), true);
});

test('anti-substitution prevents unrelated venues from satisfying nonexistent exact queries', async () => {
  clearLiveDiscoveryCacheForTests();
  const mockFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify([
        {
          osm_type: 'node',
          osm_id: 99999,
          category: 'amenity',
          type: 'cafe',
          name: 'Unrelated Corner Cafe',
          lat: '-34.045',
          lon: '18.667',
          address: { suburb: 'Khayelitsha' },
          extratags: {},
        },
      ]),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  const res = await searchLiveCapeTownDestinations(
    { query: 'Nonexistent Shisanyama Palace', locality: 'Khayelitsha', fetchImpl: mockFetch },
    CAPE_TOWN_DESTINATIONS
  );
  assert.equal(res.results.length, 0);
});

test('queryOverpassCommunityVenues filters generic Shebeen/school noise while keeping named local businesses', async () => {
  const mockFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        elements: [
          { type: 'node', id: 1, lat: -34.02, lon: 18.66, tags: { amenity: 'bar', name: 'Shebeen' } },
          { type: 'node', id: 2, lat: -34.04, lon: 18.66, tags: { amenity: 'cafe', name: "Siki's Kofee Kafe", 'addr:street': 'Ntaba Street' } },
          { type: 'node', id: 3, lat: -34.049, lon: 18.69, tags: { tourism: 'museum', name: '18 Gangster Museum', website: 'https://www.18gm.co.za/' } },
          { type: 'node', id: 4, lat: -34.04, lon: 18.67, tags: { amenity: 'community_centre', name: 'Xolani Primary School' } },
          { type: 'node', id: 5, lat: -34.04, lon: 18.70, tags: { amenity: 'fast_food', name: 'KFC' } },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  const venues = await queryOverpassCommunityVenues({
    lat: -34.0406,
    lng: 18.6674,
    localityLabel: 'Khayelitsha',
    fetchImpl: mockFetch,
  });

  const names = venues.map((v) => v.name);
  assert.deepEqual(names, ["Siki's Kofee Kafe", '18 Gangster Museum']);
});

test('concurrent identical backend discovery requests coalesce into 1 fetch and reuse cache', async () => {
  clearLiveDiscoveryCacheForTests();
  const originalFetch = globalThis.fetch;
  let fetchCount = 0;

  globalThis.fetch = (async () => {
    fetchCount += 1;
    await new Promise((r) => setTimeout(r, 40));
    return new Response(
      JSON.stringify({
        data_source: 'openstreetmap',
        is_live: true,
        provider_status: 'ok',
        items: [
          {
            id: '11111111-1111-4111-8111-111111111111',
            name: 'Siki Kofee Coalesced',
            location: 'Khayelitsha',
            category: 'food',
            description: 'Independent coffee shop in Ilitha Park.',
            price_from: null,
            opening_hours: null,
            source: 'openstreetmap',
            address: 'Ntaba Street, Ilitha Park, Khayelitsha',
            latitude: -34.0452,
            longitude: 18.6677,
            metadata: {},
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    const [a, b] = await Promise.all([
      searchLiveCapeTownDestinations(
        { query: 'Siki Kofee Coalesced', locality: 'Khayelitsha', apiBaseUrl: 'http://qa.local/api/v1' },
        CAPE_TOWN_DESTINATIONS
      ),
      searchLiveCapeTownDestinations(
        { query: 'Siki Kofee Coalesced', locality: 'Khayelitsha', apiBaseUrl: 'http://qa.local/api/v1' },
        CAPE_TOWN_DESTINATIONS
      ),
    ]);
    assert.equal(fetchCount, 1);
    assert.equal(a.results.length, 1);
    assert.equal(b.results.length, 1);
    assert.equal(a.status, 'ok');
    assert.equal(a.fallbackUsed, false);

    // Repeat call hits client cache without hitting network
    const c = await searchLiveCapeTownDestinations(
      { query: 'Siki Kofee Coalesced', locality: 'Khayelitsha', apiBaseUrl: 'http://qa.local/api/v1' },
      CAPE_TOWN_DESTINATIONS
    );
    assert.equal(fetchCount, 1);
    assert.equal(c.fromCache, true);
    assert.equal(c.status, 'cached');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('aborted requests return status=aborted without poisoning cache and recover on next call', async () => {
  clearLiveDiscoveryCacheForTests();
  const originalFetch = globalThis.fetch;
  let calls = 0;

  globalThis.fetch = (async (_url, init) => {
    calls += 1;
    if (calls === 1) {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, 200);
        init?.signal?.addEventListener(
          'abort',
          () => {
            clearTimeout(timer);
            reject(new DOMException('Aborted', 'AbortError'));
          },
          { once: true }
        );
      });
    }
    return new Response(
      JSON.stringify({
        data_source: 'openstreetmap',
        is_live: true,
        provider_status: 'ok',
        items: [
          {
            id: '22222222-2222-4222-8222-222222222222',
            name: 'Recovered Langa Gallery',
            location: 'Langa',
            category: 'culture',
            description: 'Community art space.',
            source: 'openstreetmap',
            address: 'Washington St, Langa',
            latitude: -33.943,
            longitude: 18.529,
            metadata: {},
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    const controller = new AbortController();
    const firstPromise = searchLiveCapeTownDestinations(
      {
        query: 'Recovered Langa Gallery',
        locality: 'Langa',
        apiBaseUrl: 'http://qa.local/api/v1',
        signal: controller.signal,
      },
      CAPE_TOWN_DESTINATIONS
    );
    setTimeout(() => controller.abort(), 15);
    const aborted = await firstPromise;
    assert.equal(aborted.status, 'aborted');
    assert.equal(aborted.fromCache, false);
    assert.equal(aborted.results.length, 0);

    const recovered = await searchLiveCapeTownDestinations(
      {
        query: 'Recovered Langa Gallery',
        locality: 'Langa',
        apiBaseUrl: 'http://qa.local/api/v1',
      },
      CAPE_TOWN_DESTINATIONS
    );
    assert.equal(recovered.status, 'ok');
    assert.equal(recovered.results.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('provider failure (503/429) surfaces errorMessage without caching failure and genuine empty caches cleanly', async () => {
  clearLiveDiscoveryCacheForTests();
  const originalFetch = globalThis.fetch;
  let mode: 'fail503' | 'genuine_empty' | 'ok' = 'fail503';
  let backendCalls = 0;

  globalThis.fetch = (async (input) => {
    const url = String(input);
    if (url.startsWith('http://qa.local/api/v1')) {
      backendCalls += 1;
      if (mode === 'fail503') {
        return new Response(JSON.stringify({ detail: 'Service unavailable' }), { status: 503 });
      }
      if (mode === 'genuine_empty') {
        return new Response(
          JSON.stringify({
            data_source: 'openstreetmap',
            is_live: true,
            provider_status: 'genuine_empty',
            items: [],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({
          data_source: 'openstreetmap',
          is_live: true,
          provider_status: 'ok',
          items: [
            {
              id: '33333333-3333-4333-8333-333333333333',
              name: 'Gugulethu Brew Lab',
              location: 'Gugulethu',
              category: 'food',
              description: 'Independent roastery.',
              source: 'openstreetmap',
              address: 'Steve Biko Drive, Gugulethu',
              latitude: -33.967,
              longitude: 18.568,
              metadata: {},
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    // Simulated upstream Photon also returning 429 during outage
    return new Response('Too Many Requests', { status: 429 });
  }) as typeof fetch;

  try {
    const failed = await searchLiveCapeTownDestinations(
      {
        query: 'Gugulethu Brew Lab',
        locality: 'Gugulethu',
        apiBaseUrl: 'http://qa.local/api/v1',
        retryDelayMs: 5,
      },
      CAPE_TOWN_DESTINATIONS
    );
    assert.equal(failed.results.length, 0);
    assert.ok(failed.status === 'throttled' || failed.status === 'provider_error');
    assert.ok(failed.errorMessage && failed.errorMessage.length > 0);
    assert.equal(failed.fromCache, false);

    // Recover immediately (not poisoned by failed response)
    mode = 'ok';
    const recovered = await searchLiveCapeTownDestinations(
      { query: 'Gugulethu Brew Lab', locality: 'Gugulethu', apiBaseUrl: 'http://qa.local/api/v1' },
      CAPE_TOWN_DESTINATIONS
    );
    assert.equal(recovered.status, 'ok');
    assert.equal(recovered.results.length, 1);
    assert.equal(recovered.errorMessage, undefined);

    // Genuine empty returns no errorMessage and IS cached on repeat lookup
    mode = 'genuine_empty';
    const beforeEmptyCalls = backendCalls;
    const empty1 = await searchLiveCapeTownDestinations(
      { query: 'NoSuchSpotInDelftXYZ', locality: 'Delft', apiBaseUrl: 'http://qa.local/api/v1' },
      CAPE_TOWN_DESTINATIONS
    );
    assert.equal(empty1.status, 'genuine_empty');
    assert.equal(empty1.errorMessage, undefined);
    assert.equal(empty1.results.length, 0);
    const callsAfterEmpty1 = backendCalls;
    assert.equal(callsAfterEmpty1, beforeEmptyCalls + 1);

    const empty2 = await searchLiveCapeTownDestinations(
      { query: 'NoSuchSpotInDelftXYZ', locality: 'Delft', apiBaseUrl: 'http://qa.local/api/v1' },
      CAPE_TOWN_DESTINATIONS
    );
    assert.equal(empty2.status, 'cached');
    assert.equal(empty2.fromCache, true);
    assert.equal(backendCalls, callsAfterEmpty1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Wikimedia 429 in enrichDestinationAsync does not persist a 24h empty cache entry', async () => {
  clearDynamicMediaCacheForTests();
  const input = {
    name: 'Rate Limited Test Gallery',
    locality: 'Kalk Bay',
    coordinates: { lat: -34.128, lng: 18.448 },
    providerSource: 'openstreetmap' as const,
  };
  const key = buildDestinationCacheKey(input);
  const throttledFetch: typeof fetch = async () => new Response('Rate limited', { status: 429 });

  await enrichDestinationAsync(input, CAPE_TOWN_DESTINATIONS, { fetchImpl: throttledFetch });
  const cached = getCachedDestinationEnrichment(key);
  assert.equal(cached, null);
});

test('Isivivana Centre metadata.schedule_note survives backend discovery and async enrichment', async () => {
  clearLiveDiscoveryCacheForTests();
  clearDynamicMediaCacheForTests();
  const originalFetch = globalThis.fetch;
  const note =
    'Check Bertha Movie House and community centre programme schedules ahead of screenings.';
  const sourceUrl = 'https://isivivanacentre.org.za';

  globalThis.fetch = (async (input) => {
    const url = String(input);
    if (url.startsWith('http://qa.local/api/v1/planning/options/discover')) {
      return new Response(
        JSON.stringify({
          data_source: 'openstreetmap',
          is_live: true,
          provider_status: 'ok',
          items: [
            {
              id: '44444444-4444-4444-8444-444444444444',
              name: 'Isivivana Centre',
              location: 'Khayelitsha',
              category: 'culture',
              description:
                'Multi-purpose community and social justice centre with Bertha Movie House cinema and public library.',
              price_from: null,
              opening_hours: null,
              source: 'openstreetmap',
              address: '8 Mzala Street, Khayelitsha, Cape Town',
              latitude: -34.0491,
              longitude: 18.6736,
              source_url: sourceUrl,
              metadata: {
                provider: 'community_open_data',
                schedule_note: note,
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(JSON.stringify({ query: { pages: {} } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const res = await searchLiveCapeTownDestinations(
      {
        query: 'Isivivana Centre',
        locality: 'Khayelitsha',
        apiBaseUrl: 'http://qa.local/api/v1',
      },
      CAPE_TOWN_DESTINATIONS
    );
    assert.equal(res.results.length, 1);
    const isi = res.results[0];
    assert.equal(isi.visitorContext?.officialGuidanceNote, note);

    const enriched = await enrichDestinationAsync(
      {
        name: isi.destination.name,
        address: isi.verifiedFacts?.address,
        description: isi.destination.editorial.shortDescription,
        coordinates: isi.verifiedFacts?.coordinates,
        category: isi.destination.category,
        officialUrl: isi.verifiedFacts?.officialUrl,
        officialGuidanceNote: isi.visitorContext?.officialGuidanceNote,
        officialGuidanceSource: isi.verifiedFacts?.officialUrl,
        providerSource: 'openstreetmap',
      },
      CAPE_TOWN_DESTINATIONS
    );
    assert.equal(enriched.visitorContext?.officialGuidanceNote, note);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('cold-start discovery tolerates wake-up timeout, retries 503 once, and never bypasses backend to Photon/Overpass on failure', async () => {
  assert.ok(BACKEND_DISCOVERY_TIMEOUT_MS >= 30_000);
  assert.ok(BACKEND_DISCOVERY_TIMEOUT_MS < 45_000);

  clearLiveDiscoveryCacheForTests();
  const originalFetch = globalThis.fetch;
  const requestedUrls: string[] = [];
  let attempt = 0;

  // 1. Transient 503 cold start -> single retry succeeds (0 third-party browser calls)
  globalThis.fetch = (async (input) => {
    const url = String(input);
    requestedUrls.push(url);
    attempt += 1;
    if (attempt === 1) {
      return new Response(JSON.stringify({ detail: 'Booting' }), { status: 503 });
    }
    return new Response(
      JSON.stringify({
        data_source: 'openstreetmap',
        is_live: true,
        provider_status: 'ok',
        items: [
          {
            id: '55555555-5555-4555-8555-555555555555',
            name: 'Warmup Espresso Bar',
            location: 'Athlone',
            category: 'food',
            description: 'Independent coffee shop in Athlone.',
            source: 'openstreetmap',
            address: 'Klipfontein Road, Athlone',
            latitude: -33.964,
            longitude: 18.515,
            metadata: {},
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    const res = await searchLiveCapeTownDestinations(
      {
        query: 'Warmup Espresso Bar',
        locality: 'Athlone',
        apiBaseUrl: 'http://qa.local/api/v1',
        retryDelayMs: 5,
      },
      CAPE_TOWN_DESTINATIONS
    );
    assert.equal(res.status, 'ok');
    assert.equal(res.fallbackUsed, false);
    assert.equal(res.results.length, 1);
    assert.equal(attempt, 2);
    assert.equal(
      requestedUrls.every((u) => u.startsWith('http://qa.local/api/v1/planning/options/discover')),
      true
    );

    // 2. Backend 429 must NOT retry and must NOT bypass to browser Photon/Overpass
    requestedUrls.length = 0;
    let calls429 = 0;
    globalThis.fetch = (async (input) => {
      requestedUrls.push(String(input));
      calls429 += 1;
      return new Response('Rate limited', { status: 429 });
    }) as typeof fetch;

    const throttled = await searchLiveCapeTownDestinations(
      {
        query: 'No Bypass Cafe',
        locality: 'Delft',
        apiBaseUrl: 'http://qa.local/api/v1',
        retryDelayMs: 5,
      },
      CAPE_TOWN_DESTINATIONS
    );
    assert.equal(throttled.status, 'throttled');
    assert.equal(throttled.fallbackUsed, false);
    assert.ok(throttled.errorMessage);
    assert.equal(calls429, 1);
    assert.equal(
      requestedUrls.some((u) => u.includes('photon.komoot.io') || u.includes('overpass-api.de')),
      false
    );

    // 3. Backend timeout preserves zero-network community gazetteer hits & never calls third-party hosts
    requestedUrls.length = 0;
    globalThis.fetch = (async (input, init) => {
      requestedUrls.push(String(input));
      await new Promise<void>((_, reject) => {
        const timer = setTimeout(() => reject(new Error('should have aborted')), 250);
        init?.signal?.addEventListener(
          'abort',
          () => {
            clearTimeout(timer);
            reject(new DOMException('Aborted', 'AbortError'));
          },
          { once: true }
        );
      });
      return new Response('', { status: 500 });
    }) as typeof fetch;

    const timedOut = await searchLiveCapeTownDestinations(
      {
        query: '',
        locality: 'Khayelitsha',
        apiBaseUrl: 'http://qa.local/api/v1',
        timeoutMs: 30,
        retryDelayMs: 5,
      },
      CAPE_TOWN_DESTINATIONS
    );
    assert.equal(timedOut.status, 'timeout');
    assert.equal(timedOut.fallbackUsed, false);
    assert.equal(timedOut.fromCache, false);
    assert.ok(timedOut.errorMessage);
    assert.ok(timedOut.results.some((r) => r.destination.name === 'Isivivana Centre'));
    assert.equal(
      requestedUrls.some((u) => u.includes('photon.komoot.io') || u.includes('overpass-api.de')),
      false
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('abandoned slow backend request cannot overwrite a newer search result', async () => {
  clearLiveDiscoveryCacheForTests();
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input, init) => {
    const url = String(input);
    const isFirst = url.includes('OldQuery');
    const delayMs = isFirst ? 80 : 10;
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, delayMs);
      init?.signal?.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
        },
        { once: true }
      );
    });
    return new Response(
      JSON.stringify({
        data_source: 'openstreetmap',
        is_live: true,
        provider_status: 'ok',
        items: [
          {
            id: isFirst
              ? '66666666-6666-4666-8666-666666666666'
              : '77777777-7777-4777-8777-777777777777',
            name: isFirst ? 'OldQuery Cafe' : 'NewQuery Gallery',
            location: 'Langa',
            category: 'culture',
            description: 'Test venue.',
            source: 'openstreetmap',
            address: 'Washington St, Langa',
            latitude: -33.943,
            longitude: 18.529,
            metadata: {},
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    const ac1 = new AbortController();
    const p1 = searchLiveCapeTownDestinations(
      { query: 'OldQuery', locality: 'Langa', apiBaseUrl: 'http://qa.local/api/v1', signal: ac1.signal },
      CAPE_TOWN_DESTINATIONS
    );
    const p2 = searchLiveCapeTownDestinations(
      { query: 'NewQuery', locality: 'Langa', apiBaseUrl: 'http://qa.local/api/v1' },
      CAPE_TOWN_DESTINATIONS
    );
    setTimeout(() => ac1.abort(), 10);
    const [r1, r2] = await Promise.all([p1, p2]);
    assert.equal(r1.status, 'aborted');
    assert.equal(r2.status, 'ok');
    assert.equal(r2.results[0]?.destination.name, 'NewQuery Gallery');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('browser runtime never emits direct Photon, Nominatim, or Overpass requests during enrichment or discovery', async () => {
  const { readFileSync } = await import('node:fs');
  const { lookupFreeTextLocalityCoordinates, isDirectBrowserOsmDisallowed } = await import(
    '../services/communityDiscoverySupplement.ts'
  );
  const { lookupOpenStreetMapPlaceFacts } = await import('../services/dynamicImageService.ts');

  clearDynamicMediaCacheForTests();
  clearLiveDiscoveryCacheForTests();

  const originalWindow = (globalThis as { window?: unknown }).window;
  const originalFetch = globalThis.fetch;
  const requestedUrls: string[] = [];

  (globalThis as { window?: unknown }).window = {};
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    requestedUrls.push(url);
    if (url.includes('/planning/options/discover')) {
      return new Response(
        JSON.stringify({
          data_source: 'openstreetmap',
          is_live: true,
          provider_status: 'ok',
          items: [
            {
              id: '88888888-8888-4888-8888-888888888888',
              name: 'INK BOX ART Gallery',
              location: 'Kalk Bay',
              category: 'culture',
              description: 'Independent gallery in Kalk Bay.',
              source: 'openstreetmap',
              address: '88 Main Road, Kalk Bay, Cape Town',
              latitude: -34.1286,
              longitude: 18.4481,
              source_url: 'https://www.openstreetmap.org/node/12345',
              metadata: {
                suburb: 'Kalk Bay',
                osm_id: 'node/12345',
                osm_type: 'gallery',
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(JSON.stringify({ query: { pages: {} }, entities: {} }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    assert.equal(isDirectBrowserOsmDisallowed(undefined), true);
    assert.equal(isDirectBrowserOsmDisallowed(globalThis.fetch), false);

    // 1. Direct OSM helper calls in browser mode must be blocked
    const ov = await queryOverpassCommunityVenues({
      lat: -34.04,
      lng: 18.66,
      localityLabel: 'Khayelitsha',
    });
    assert.deepEqual(ov, []);

    const loc = await lookupFreeTextLocalityCoordinates('Khayelitsha');
    assert.equal(loc, null);

    // 2. Backend-mediated lookupOpenStreetMapPlaceFacts works without Photon/Nominatim
    const facts = await lookupOpenStreetMapPlaceFacts({
      name: 'INK BOX ART Gallery',
      locality: 'Kalk Bay',
      apiBaseUrl: 'http://qa.local/api/v1',
    });
    assert.ok(facts);
    assert.equal(facts!.neighbourhood, 'Kalk Bay');
    assert.equal(facts!.osmId, 'node/12345');

    // 3. enrichDestinationAsync for all QA-flagged stops makes zero direct OSM calls
    for (const stop of [
      { name: 'Langa Heritage Museum', location: 'Langa' },
      { name: 'Gugulethu Seven Memorial', location: 'Gugulethu' },
      { name: 'INK BOX ART Gallery', location: 'Kalk Bay' },
      { name: 'Isivivana Centre', location: 'Khayelitsha' },
      { name: 'Rands Cape Town', location: 'Khayelitsha' },
    ]) {
      await enrichDestinationAsync(
        { name: stop.name, location: stop.location, providerSource: 'openstreetmap' },
        CAPE_TOWN_DESTINATIONS,
        { apiBaseUrl: 'http://qa.local/api/v1' }
      );
    }

    const forbidden = requestedUrls.filter(
      (u) =>
        u.includes('photon.komoot.io') ||
        u.includes('nominatim.openstreetmap.org') ||
        u.includes('overpass-api.de')
    );
    assert.deepEqual(forbidden, [], `Unexpected direct browser OSM calls: ${forbidden.join(', ')}`);

    // 4. Verify composer placeholders remain concise and non-duplicated
    const intentSource = readFileSync(
      new URL('../components/IntentInput.tsx', import.meta.url),
      'utf-8'
    );
    const originMatch = intentSource.match(/ORIGIN_INPUT_PLACEHOLDER\s*=\s*'([^']+)'/);
    const destMatch = intentSource.match(/DESTINATION_INPUT_PLACEHOLDER\s*=\s*'([^']+)'/);
    assert.ok(originMatch && originMatch[1].length <= 24);
    assert.ok(destMatch && destMatch[1].length <= 24);
    assert.doesNotMatch(originMatch![1], /where are you starting/i);
    assert.doesNotMatch(destMatch![1], /where do you want to go/i);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  }
});

test('saved itinerary hydration preserves Isivivana Centre venue guidance and never overwrites with generic fallback', async () => {
  const {
    hydrateSavedStopEnrichment,
    saveSavedPlanStopSnapshots,
    loadSavedPlanStopSnapshots,
    deleteSavedPlanStopSnapshots,
  } = await import('./savedStopMetadata.ts');

  clearDynamicMediaCacheForTests();

  // In-memory Storage stub for snapshot persistence testing
  const store = new Map<string, string>();
  const memoryStorage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => store.get(k) ?? null,
    key: (idx: number) => Array.from(store.keys())[idx] ?? null,
    removeItem: (k: string) => {
      store.delete(k);
    },
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  } as Storage;

  // Legacy saved item with null description and no metadata from backend
  const legacyItem = {
    id: 'item-isivivana-1',
    name: 'Isivivana Centre',
    item_type: 'activity' as const,
    description: null,
    start_time: null,
    end_time: null,
    duration_minutes: 90,
    estimated_cost: null,
    location: '8 Mzala Street, Khayelitsha, Cape Town',
    position: 0,
  };

  // 1. Hydrates cleanly even before `/actions` responds (zero-network gazetteer fallback)
  const hydratedLegacy = hydrateSavedStopEnrichment(legacyItem, null, null);
  assert.ok(hydratedLegacy.metadata?.schedule_note);
  assert.match(hydratedLegacy.metadata!.schedule_note, /Bertha Movie House/i);
  assert.equal(hydratedLegacy.officialUrl, 'https://isivivanacentre.org.za');
  assert.deepEqual(hydratedLegacy.coordinates, { lat: -34.0491, lng: 18.6736 });

  const resolvedImmediate = resolveDestinationImmediate(
    {
      optionId: legacyItem.id,
      name: legacyItem.name,
      location: legacyItem.location,
      address: hydratedLegacy.address,
      description: hydratedLegacy.description,
      coordinates: hydratedLegacy.coordinates,
      officialUrl: hydratedLegacy.officialUrl,
      officialGuidanceNote: hydratedLegacy.metadata?.schedule_note,
      officialGuidanceSource: hydratedLegacy.officialUrl,
      providerSource: hydratedLegacy.providerSource,
    },
    CAPE_TOWN_DESTINATIONS
  );
  assert.equal(resolvedImmediate.destination.subcategory, 'Community & Cultural Centre');
  assert.equal(resolvedImmediate.visitorContext?.visitModeCategory, 'community_arranged');
  assert.equal(resolvedImmediate.contextualGuidance?.typicalDurationLabel, '1–2 hrs (typical)');
  assert.match(resolvedImmediate.visitorContext?.officialGuidanceNote || '', /Bertha Movie House/i);

  // 2. Empty/failing async enrichment MUST NOT overwrite saved guidance with generic fallback
  const afterFailedEnrich = await enrichDestinationAsync(
    {
      optionId: legacyItem.id,
      name: legacyItem.name,
      location: legacyItem.location,
      address: hydratedLegacy.address,
      description: hydratedLegacy.description,
      coordinates: hydratedLegacy.coordinates,
      officialUrl: hydratedLegacy.officialUrl,
      officialGuidanceNote: hydratedLegacy.metadata?.schedule_note,
      officialGuidanceSource: hydratedLegacy.officialUrl,
      providerSource: hydratedLegacy.providerSource,
    },
    CAPE_TOWN_DESTINATIONS,
    {
      fetchImpl: (async () => new Response('', { status: 503 })) as typeof fetch,
      apiBaseUrl: 'http://qa.local/api/v1',
    }
  );
  assert.equal(afterFailedEnrich.visitorContext?.visitModeCategory, 'community_arranged');
  assert.match(afterFailedEnrich.visitorContext?.officialGuidanceNote || '', /Bertha Movie House/i);
  assert.doesNotMatch(
    afterFailedEnrich.visitorContext?.visitMode || '',
    /Visitor access details unavailable/i
  );

  // 3. Local saved-plan stop snapshots retain dynamic OSM stop metadata across restarts
  saveSavedPlanStopSnapshots(
    'plan-dyn-1',
    [
      {
        option_id: 'opt-ink-box',
        option_type: 'place',
        name: 'INK BOX ART Gallery',
        is_eligible: true,
        score: 0.9,
        reasons: [],
        category: 'culture',
        cost: null,
        duration_minutes: 60,
        location: 'Kalk Bay',
        source: 'openstreetmap',
        address: '88 Main Road, Kalk Bay, Cape Town',
        latitude: -34.1286,
        longitude: 18.4481,
        metadata: {
          suburb: 'Kalk Bay',
          schedule_note: 'Call ahead for exhibition openings.',
        },
      },
    ],
    memoryStorage
  );
  const loaded = loadSavedPlanStopSnapshots('plan-dyn-1', memoryStorage);
  assert.ok(loaded['ink box art gallery']);
  assert.equal(loaded['ink box art gallery'].metadata?.schedule_note, 'Call ahead for exhibition openings.');

  deleteSavedPlanStopSnapshots('plan-dyn-1', memoryStorage);
  assert.deepEqual(loadSavedPlanStopSnapshots('plan-dyn-1', memoryStorage), {});
});

test('plan library deletion helpers decrement saved count immediately only on confirmed deletion', async () => {
  const { removePlanFromSavedList, shouldClearActivePlanAfterDeletion } = await import(
    './planLibraryState.ts'
  );
  const mockPlans = [
    { id: 'plan-1', intention: 'First', title: 'First', status: 'draft' as const, created_at: '', updated_at: '', context: null, constraints: [], items: [], budget: { budget_maximum: null, total_planned_cost: 0, remaining_budget: null, is_over_budget: false } },
    { id: 'plan-2', intention: 'Second', title: 'Second', status: 'draft' as const, created_at: '', updated_at: '', context: null, constraints: [], items: [], budget: { budget_maximum: null, total_planned_cost: 0, remaining_budget: null, is_over_budget: false } },
  ];

  const afterDelete = removePlanFromSavedList(mockPlans, 'plan-1');
  assert.equal(afterDelete.length, 1);
  assert.equal(afterDelete[0].id, 'plan-2');
  assert.equal(shouldClearActivePlanAfterDeletion('plan-1', 'plan-1'), true);
  assert.equal(shouldClearActivePlanAfterDeletion('plan-2', 'plan-1'), false);
  assert.equal(shouldClearActivePlanAfterDeletion(null, 'plan-1'), false);
});

test('saved metadata priority, session isolation, rotation, workspace reset, and malformed storage handling', async () => {
  const {
    SAVED_PLAN_STOPS_STORAGE_KEY,
    hydrateSavedStopEnrichment,
    saveSavedPlanStopSnapshots,
    loadSavedPlanStopSnapshots,
    pruneSavedPlanStopSnapshotsForUser,
  } = await import('./savedStopMetadata.ts');
  const {
    AUTH_STORAGE_KEY,
    WORKSPACE_STORAGE_KEY,
    clearPersistedWorkspaceState,
  } = await import('./persistedState.ts');

  const makeJwt = (sub: string) => {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({ sub, exp: Math.floor(Date.now() / 1000) + 3600 })
    ).toString('base64url');
    return `${header}.${payload}.sig`;
  };

  const store = new Map<string, string>();
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };

  const setActiveUser = (userId: string) => {
    const token = makeJwt(userId);
    store.set(
      AUTH_STORAGE_KEY,
      JSON.stringify({ version: 1, accessToken: token, refreshToken: null, updatedAt: Date.now() })
    );
    return token;
  };

  // 1. Backend `item.location` and `itemActions.address` override stale local snapshot address
  const backendItem = {
    id: 'item-1',
    name: 'Ink Box Art Gallery',
    item_type: 'activity' as const,
    description: null,
    start_time: null,
    end_time: null,
    duration_minutes: 60,
    estimated_cost: null,
    location: '90 Main Road, Kalk Bay, Cape Town',
    position: 0,
  };
  const staleSnapshot = {
    name: 'Ink Box Art Gallery',
    address: '12 Old Street, Observatory, Cape Town',
    metadata: { suburb: 'Kalk Bay', schedule_note: 'Check gallery hours.' },
  };
  const hydratedItemWins = hydrateSavedStopEnrichment(backendItem, null, staleSnapshot);
  assert.equal(hydratedItemWins.address, '90 Main Road, Kalk Bay, Cape Town');

  const hydratedActionsWins = hydrateSavedStopEnrichment(
    backendItem,
    {
      item_id: 'item-1',
      item_name: 'Ink Box Art Gallery',
      item_status: 'planned',
      actions: [],
      address: '88 Verified Harbour Road, Kalk Bay, Cape Town',
    },
    staleSnapshot
  );
  assert.equal(hydratedActionsWins.address, '88 Verified Harbour Road, Kalk Bay, Cape Town');

  // 2. Same-session snapshot write/read succeeds and stores no JWT/token
  const tokenA = setActiveUser('user-anon-a');
  const candidate = [
    {
      option_id: 'opt-1',
      option_type: 'place' as const,
      name: 'Ink Box Art Gallery',
      is_eligible: true,
      score: 0.9,
      reasons: [],
      category: 'culture' as const,
      cost: null,
      duration_minutes: 60,
      location: 'Kalk Bay',
      source: 'openstreetmap',
      address: '88 Main Road, Kalk Bay, Cape Town',
      latitude: -34.1286,
      longitude: 18.4481,
      metadata: { suburb: 'Kalk Bay' },
    },
  ];
  saveSavedPlanStopSnapshots('plan-a', candidate, storage);
  const rawEnvelope = store.get(SAVED_PLAN_STOPS_STORAGE_KEY) || '';
  assert.equal(rawEnvelope.includes(tokenA), false);
  assert.equal(rawEnvelope.includes('accessToken'), false);
  assert.ok(loadSavedPlanStopSnapshots('plan-a', storage)['ink box art gallery']);

  // Normal same-user token refresh preserves snapshots
  pruneSavedPlanStopSnapshotsForUser('user-anon-a', storage);
  assert.ok(loadSavedPlanStopSnapshots('plan-a', storage)['ink box art gallery']);

  // 3. Different-session isolation & anonymous-user rotation evict prior session's snapshots
  setActiveUser('user-anon-b');
  assert.deepEqual(loadSavedPlanStopSnapshots('plan-a', storage), {});
  assert.equal(store.has(SAVED_PLAN_STOPS_STORAGE_KEY), false);

  saveSavedPlanStopSnapshots('plan-b', candidate, storage);
  assert.ok(loadSavedPlanStopSnapshots('plan-b', storage)['ink box art gallery']);
  pruneSavedPlanStopSnapshotsForUser('user-anon-c', storage);
  assert.equal(store.has(SAVED_PLAN_STOPS_STORAGE_KEY), false);

  // 4. clearPersistedWorkspaceState clears both workspace and stop snapshots
  setActiveUser('user-anon-c');
  store.set(WORKSPACE_STORAGE_KEY, JSON.stringify({ version: 1 }));
  saveSavedPlanStopSnapshots('plan-c', candidate, storage);
  clearPersistedWorkspaceState(storage);
  assert.equal(store.has(WORKSPACE_STORAGE_KEY), false);
  assert.equal(store.has(SAVED_PLAN_STOPS_STORAGE_KEY), false);

  // 5. Legacy (missing userId), outdated version, and malformed JSON fail closed safely
  store.set(
    SAVED_PLAN_STOPS_STORAGE_KEY,
    JSON.stringify({ version: 1, plans: { 'legacy-plan': { savedAt: Date.now(), stops: {} } } })
  );
  assert.deepEqual(loadSavedPlanStopSnapshots('legacy-plan', storage), {});
  assert.equal(store.has(SAVED_PLAN_STOPS_STORAGE_KEY), false);

  store.set(SAVED_PLAN_STOPS_STORAGE_KEY, JSON.stringify({ version: 99, plans: {} }));
  assert.deepEqual(loadSavedPlanStopSnapshots('plan-c', storage), {});
  assert.equal(store.has(SAVED_PLAN_STOPS_STORAGE_KEY), false);

  store.set(SAVED_PLAN_STOPS_STORAGE_KEY, '{not-valid-json');
  assert.deepEqual(loadSavedPlanStopSnapshots('plan-c', storage), {});
  assert.equal(store.has(SAVED_PLAN_STOPS_STORAGE_KEY), false);
});

test('latest request tracker discards stale out-of-order and pre-delete Saved Plans refreshes', async () => {
  const { createLatestRequestTracker } = await import('./planLibraryState.ts');
  const tracker = createLatestRequestTracker();
  let state: string[] = ['plan-1', 'plan-2'];

  const req1 = tracker.next(); // started before delete
  const req2 = tracker.next(); // newer concurrent refresh
  // req2 finishes first
  if (tracker.isLatest(req2)) state = ['plan-1', 'plan-2', 'plan-3'];
  // stale req1 finishes later — must be ignored
  if (tracker.isLatest(req1)) state = ['stale'];
  assert.deepEqual(state, ['plan-1', 'plan-2', 'plan-3']);

  // Pre-delete in-flight refresh started
  const preDeleteReq = tracker.next();
  // Deletion occurs -> invalidate pre-delete request and update state locally
  tracker.invalidate();
  state = state.filter((id) => id !== 'plan-2');
  // Post-delete refresh started
  const postDeleteReq = tracker.next();

  // Pre-delete response arrives late with old plan-2 — must be discarded
  if (tracker.isLatest(preDeleteReq)) state = ['plan-1', 'plan-2', 'plan-3'];
  assert.deepEqual(state, ['plan-1', 'plan-3']);

  // Post-delete refresh arrives cleanly
  if (tracker.isLatest(postDeleteReq)) state = ['plan-1', 'plan-3'];
  assert.deepEqual(state, ['plan-1', 'plan-3']);
});

test('browser-mode backend 503, timeout, and empty apiBaseUrl never fall through to direct OSM hosts', async () => {
  const { lookupOpenStreetMapPlaceFacts } = await import('../services/dynamicImageService.ts');
  clearDynamicMediaCacheForTests();
  clearLiveDiscoveryCacheForTests();

  const originalWindow = (globalThis as { window?: unknown }).window;
  const originalFetch = globalThis.fetch;
  const requestedUrls: string[] = [];

  (globalThis as { window?: unknown }).window = {};

  const assertNoDirectOsm = (urls: string[]) => {
    const bad = urls.filter(
      (u) =>
        u.includes('photon.komoot.io') ||
        u.includes('nominatim.openstreetmap.org') ||
        u.includes('overpass-api.de')
    );
    assert.deepEqual(bad, [], `Forbidden direct browser OSM request(s): ${bad.join(', ')}`);
  };

  try {
    // 1. Backend HTTP 503 -> returns null, zero direct OSM fallback
    requestedUrls.length = 0;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      requestedUrls.push(String(input));
      return new Response('unavailable', { status: 503 });
    }) as typeof fetch;

    const res503 = await lookupOpenStreetMapPlaceFacts({
      name: 'INK BOX ART Gallery',
      locality: 'Kalk Bay',
      apiBaseUrl: 'http://qa.local/api/v1',
    });
    assert.equal(res503, null);
    assert.equal(requestedUrls.length, 1);
    assert.ok(requestedUrls[0].includes('/planning/options/discover'));
    assertNoDirectOsm(requestedUrls);

    // 2. Backend timeout -> returns null, zero direct OSM fallback
    requestedUrls.length = 0;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      requestedUrls.push(String(input));
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, 250);
        init?.signal?.addEventListener(
          'abort',
          () => {
            clearTimeout(timer);
            reject(new DOMException('Aborted', 'AbortError'));
          },
          { once: true }
        );
      });
      return new Response('{}', { status: 200 });
    }) as typeof fetch;

    const resTimeout = await lookupOpenStreetMapPlaceFacts({
      name: 'INK BOX ART Gallery',
      locality: 'Kalk Bay',
      apiBaseUrl: 'http://qa.local/api/v1',
      timeoutMs: 25,
    });
    assert.equal(resTimeout, null);
    assert.equal(requestedUrls.length, 1);
    assertNoDirectOsm(requestedUrls);

    // 3. Explicit empty apiBaseUrl in browser mode -> zero direct OSM calls
    requestedUrls.length = 0;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      requestedUrls.push(String(input));
      return new Response('{}', { status: 200 });
    }) as typeof fetch;

    const resEmpty = await lookupOpenStreetMapPlaceFacts({
      name: 'INK BOX ART Gallery',
      locality: 'Kalk Bay',
      apiBaseUrl: '',
    });
    assert.equal(resEmpty, null);
    assert.equal(requestedUrls.length, 0);

    const discEmpty = await searchLiveCapeTownDestinations(
      { query: 'Gallery', locality: 'Kalk Bay', apiBaseUrl: '' },
      CAPE_TOWN_DESTINATIONS
    );
    assertNoDirectOsm(requestedUrls);
    assert.notEqual(discEmpty.status, 'aborted');

    // 4. Wikimedia Commons / Wikidata enrichment still works when mocked normally
    const mediaUrls: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      mediaUrls.push(url);
      if (url.includes('wikidata.org') && url.includes('wbgetentities')) {
        return new Response(
          JSON.stringify({
            entities: {
              Q6072069: {
                id: 'Q6072069',
                labels: { en: { value: 'Irma Stern Museum' } },
                descriptions: { en: { value: 'art museum in Rosebank, Cape Town' } },
                claims: {},
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ query: { pages: {} } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const enriched = await enrichDestinationAsync(
      {
        name: 'Irma Stern Museum',
        location: 'Rosebank',
        coordinates: { lat: -33.9562, lng: 18.4731 },
        wikidataId: 'Q6072069',
        providerSource: 'openstreetmap',
      },
      CAPE_TOWN_DESTINATIONS,
      { apiBaseUrl: 'http://qa.local/api/v1' }
    );
    assert.ok(mediaUrls.some((u) => u.includes('wikidata.org')));
    assert.match(enriched.contextualGuidance?.shortSummary || '', /art museum/i);
    assertNoDirectOsm(mediaUrls);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  }
});
