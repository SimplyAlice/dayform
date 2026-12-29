import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  CAPE_TOWN_DESTINATIONS,
  CURATED_COLLECTIONS,
  DEFAULT_DISCOVERY_FILTERS,
  DISCOVERY_CATEGORIES,
  filterDestinations,
  getCategoryCounts,
  getDestinationById,
} from '../data/capeTownCatalogue.ts';
import { AMBIENT_CAPE_TOWN_LOOPS } from '../data/capeTownMediaRegistry.ts';
import { getTimeOfDayChapter, matchStopToDestination } from '../data/destinationMatcher.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BANNED_AI_CLICHES = [
  /must-visit/i,
  /perfect for everyone/i,
  /unforgettable experience awaits/i,
  /something for everyone/i,
];

test('CAPE_TOWN_DESTINATIONS contains 85 unique real destinations covering all 9 required categories', () => {
  assert.equal(CAPE_TOWN_DESTINATIONS.length, 85);

  const ids = new Set(CAPE_TOWN_DESTINATIONS.map((d) => d.id));
  assert.equal(ids.size, CAPE_TOWN_DESTINATIONS.length);

  const counts = getCategoryCounts();
  assert.equal(Object.keys(counts).length, DISCOVERY_CATEGORIES.length);
  for (const cat of DISCOVERY_CATEGORIES) {
    assert.ok(counts[cat.slug] >= 5, `Expected at least 5 entries in ${cat.slug}`);
  }
});

test('Catalogue maintains strict referential integrity across nearbyIds and all 14 curated collections', () => {
  assert.equal(CURATED_COLLECTIONS.length, 14);

  for (const dest of CAPE_TOWN_DESTINATIONS) {
    assert.ok(dest.nearbyIds.length > 0, `Missing nearbyIds on ${dest.id}`);
    for (const nearId of dest.nearbyIds) {
      assert.notEqual(nearId, dest.id);
      assert.ok(getDestinationById(nearId), `Broken nearbyId ${nearId} on ${dest.id}`);
    }
  }

  for (const col of CURATED_COLLECTIONS) {
    assert.ok(col.destinationIds.length >= 6, `Collection ${col.id} has fewer than 6 destinations`);
    for (const id of col.destinationIds) {
      assert.ok(getDestinationById(id), `Broken destinationId ${id} in collection ${col.id}`);
    }
  }
});

test('Every referenced local image and ambient video exists on disk and editorial prose avoids AI clichés', () => {
  const publicDir = path.resolve(__dirname, '../../public');

  for (const dest of CAPE_TOWN_DESTINATIONS) {
    assert.ok(dest.media.length > 0, `Missing media on ${dest.id}`);
    assert.equal(dest.facts.verifiedAt, '2026-12');

    for (const media of dest.media) {
      const diskPath = path.join(publicDir, media.src.replace(/^\//, ''));
      assert.equal(fs.existsSync(diskPath), true, `Missing asset on disk: ${media.src}`);

      if (media.src.includes('/images/editorial/')) {
        assert.equal(media.mediaKind, 'editorial_mood');
      }
    }

    const fullCopy = [
      dest.editorial.shortDescription,
      dest.editorial.longDescription,
      dest.editorial.atmosphere,
      dest.editorial.whyWorthVisiting,
      dest.editorial.honestCaveat,
      ...dest.editorial.whatToExpect,
    ].join(' ');

    for (const cliche of BANNED_AI_CLICHES) {
      assert.doesNotMatch(fullCopy, cliche, `Found cliché ${cliche} in ${dest.id}`);
    }
  }

  for (const loop of Object.values(AMBIENT_CAPE_TOWN_LOOPS)) {
    const posterDisk = path.join(publicDir, loop.posterSrc.replace(/^\//, ''));
    assert.equal(fs.existsSync(posterDisk), true, `Missing poster: ${loop.posterSrc}`);
    if (loop.videoWebmSrc) {
      const videoDisk = path.join(publicDir, loop.videoWebmSrc.replace(/^\//, ''));
      assert.equal(fs.existsSync(videoDisk), true, `Missing video: ${loop.videoWebmSrc}`);
    }
  }
});

test('matchStopToDestination deterministically matches 100% of backend PLACES_CATALOG (40) and ACTIVITIES_CATALOG (10) UUIDs', () => {
  for (let i = 1; i <= 41; i += 1) {
    if (i === 33) continue; // ID ...0033 is skipped in backend openstreetmap_provider.py
    const uuid = `30000000-0000-0000-0000-${String(i).padStart(12, '0')}`;
    const match = matchStopToDestination(
      { optionId: uuid, name: 'Backend Place' },
      CAPE_TOWN_DESTINATIONS
    );
    assert.ok(match, `Missing UUID mapping for ${uuid}`);
    assert.equal(match?.matchConfidence, 'exact_option_id');
  }

  for (let i = 1; i <= 10; i += 1) {
    const uuid = `40000000-0000-0000-0000-${String(i).padStart(12, '0')}`;
    const match = matchStopToDestination(
      { optionId: uuid, name: 'Backend Activity' },
      CAPE_TOWN_DESTINATIONS
    );
    assert.ok(match, `Missing activity UUID mapping for ${uuid}`);
    assert.equal(match?.matchConfidence, 'exact_option_id');
  }
});

test('matchStopToDestination matches canonical names safely while rejecting cross-suburb branches and unmatched live OSM venues', () => {
  const canonical = matchStopToDestination(
    {
      optionId: '99999999-0000-0000-0000-000000000001',
      name: 'Olympia Cafe & Deli',
      location: 'Kalk Bay',
    },
    CAPE_TOWN_DESTINATIONS
  );
  assert.equal(canonical?.destination.id, 'olympia-cafe-kalk-bay');
  assert.equal(canonical?.matchConfidence, 'verified_canonical_name');

  const wrongBranch = matchStopToDestination(
    {
      optionId: '99999999-0000-0000-0000-000000000002',
      name: "Tiger's Milk",
      location: 'Muizenberg',
    },
    CAPE_TOWN_DESTINATIONS
  );
  assert.equal(wrongBranch, null);

  const unmatchedLive = matchStopToDestination(
    {
      optionId: '99999999-0000-0000-0000-000000000003',
      name: 'Little Corner Espresso Salt River',
      location: 'Salt River',
    },
    CAPE_TOWN_DESTINATIONS
  );
  assert.equal(unmatchedLive, null);
});

test('filterDestinations filters across search, category, area, cost, mood, setting, and freeOnly, and getTimeOfDayChapter classifies hours', () => {
  const freeCoastal = filterDestinations({
    ...DEFAULT_DISCOVERY_FILTERS,
    category: 'beaches_coastal',
    freeOnly: 'free',
  });
  assert.ok(freeCoastal.length >= 7);
  assert.equal(
    freeCoastal.every((d) => d.facts.isFree && d.category === 'beaches_coastal'),
    true
  );

  const rainyIndoor = filterDestinations({
    ...DEFAULT_DISCOVERY_FILTERS,
    mood: 'rainy_day',
    setting: 'indoor',
  });
  assert.ok(rainyIndoor.length >= 8);
  assert.equal(
    rainyIndoor.every((d) => d.facts.setting !== 'outdoor'),
    true
  );

  const searchTidal = filterDestinations({
    ...DEFAULT_DISCOVERY_FILTERS,
    query: 'tidal pool',
  });
  assert.equal(searchTidal.some((d) => d.id === 'kalk-bay-coastline'), true);
  assert.equal(searchTidal.some((d) => d.id === 'saunders-rocks-tidal-pool'), true);

  assert.equal(getTimeOfDayChapter('09:30').key, 'morning');
  assert.equal(getTimeOfDayChapter('13:15').key, 'afternoon');
  assert.equal(getTimeOfDayChapter('18:45').key, 'evening');
});
