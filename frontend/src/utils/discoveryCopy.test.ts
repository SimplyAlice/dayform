import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDiscoveryLiveCopy } from './discoveryCopy.ts';

test('pending locality-only and query searches never interpolate empty quotes', () => {
  const locOnly = buildDiscoveryLiveCopy({
    isSearching: true,
    query: '',
    locality: 'Delft',
    liveCount: 0,
    curatedCount: 0,
    matchedCuratedCount: 0,
    status: null,
    notice: null,
  });
  assert.equal(locOnly.liveHeading, 'Searching live map records in Delft…');
  assert.doesNotMatch(locOnly.liveHeading, /“”/);

  const withQuery = buildDiscoveryLiveCopy({
    isSearching: true,
    query: 'Isivivana Centre',
    locality: 'Khayelitsha',
    liveCount: 0,
    curatedCount: 0,
    matchedCuratedCount: 0,
    status: null,
    notice: null,
  });
  assert.equal(
    withQuery.liveHeading,
    'Searching live map records for “Isivivana Centre” in Khayelitsha…'
  );

  const areaOnly = buildDiscoveryLiveCopy({
    isSearching: true,
    query: '  ',
    locality: '',
    liveCount: 0,
    curatedCount: 0,
    matchedCuratedCount: 0,
    status: null,
    notice: null,
  });
  assert.equal(areaOnly.liveHeading, 'Searching live map records across Cape Town…');
  assert.doesNotMatch(areaOnly.liveHeading, /“”/);
});

test('genuine search with no matches names the query and optional locality cleanly', () => {
  const queryOnly = buildDiscoveryLiveCopy({
    isSearching: false,
    query: 'Nonexistent Shisanyama Palace',
    locality: '',
    liveCount: 0,
    curatedCount: 0,
    matchedCuratedCount: 0,
    status: 'genuine_empty',
    notice: null,
  });
  assert.equal(queryOnly.isProviderUnavailable, false);
  assert.equal(
    queryOnly.liveHeading,
    'No verified Cape Town map venues matched “Nonexistent Shisanyama Palace”'
  );
  assert.equal(
    queryOnly.emptyStateHeading,
    'No curated or verified live Cape Town venues matched “Nonexistent Shisanyama Palace”.'
  );

  const queryWithLoc = buildDiscoveryLiveCopy({
    isSearching: false,
    query: 'Nonexistent Shisanyama Palace',
    locality: 'Khayelitsha',
    liveCount: 0,
    curatedCount: 0,
    matchedCuratedCount: 0,
    status: 'genuine_empty',
    notice: null,
  });
  assert.equal(
    queryWithLoc.liveHeading,
    'No verified Cape Town map venues matched “Nonexistent Shisanyama Palace” in Khayelitsha'
  );
  assert.equal(
    queryWithLoc.emptyStateHeading,
    'No curated or verified live venues matched “Nonexistent Shisanyama Palace” in Khayelitsha.'
  );
});

test('locality-only browse with zero live results shows locality name and never empty quotes', () => {
  const res = buildDiscoveryLiveCopy({
    isSearching: false,
    query: '',
    locality: 'Nyanga',
    liveCount: 0,
    curatedCount: 0,
    matchedCuratedCount: 0,
    status: 'genuine_empty',
    notice: null,
  });
  assert.equal(res.isProviderUnavailable, false);
  assert.equal(res.liveHeading, 'No verified live map venues found in Nyanga');
  assert.equal(
    res.emptyStateHeading,
    'No curated or verified live map venues were found in Nyanga.'
  );
  assert.doesNotMatch(res.liveHeading, /“”/);
  assert.doesNotMatch(res.emptyStateHeading, /“”/);
  assert.doesNotMatch(res.emptyStateBody, /unsafe|no-go|dangerous/i);
});

test('provider timeout, throttling, and outage never tell users no places exist', () => {
  for (const status of ['throttled', 'timeout', 'provider_error'] as const) {
    const res = buildDiscoveryLiveCopy({
      isSearching: false,
      query: '',
      locality: 'Athlone',
      liveCount: 0,
      curatedCount: 0,
      matchedCuratedCount: 0,
      status,
      notice: 'Temporary notice',
    });
    assert.equal(res.isProviderUnavailable, true);
    assert.match(res.liveHeading, /Athlone/);
    assert.doesNotMatch(res.liveHeading, /No verified/i);
    assert.doesNotMatch(res.liveHeading, /“”/);
    assert.doesNotMatch(res.emptyStateHeading, /No curated|No verified/i);
    assert.match(res.emptyStateBody, /does not mean no places exist/i);
  }
});

test('locality with curated results and zero additional live results communicates both honestly', () => {
  const locOnly = buildDiscoveryLiveCopy({
    isSearching: false,
    query: '',
    locality: 'Langa',
    liveCount: 0,
    curatedCount: 1,
    matchedCuratedCount: 1,
    status: 'genuine_empty',
    notice: null,
  });
  assert.equal(
    locOnly.liveHeading,
    'No additional live map venues found in Langa — curated guide places shown below'
  );
  assert.doesNotMatch(locOnly.liveHeading, /“”/);

  const withQuery = buildDiscoveryLiveCopy({
    isSearching: false,
    query: "Guga S'Thebe",
    locality: 'Langa',
    liveCount: 0,
    curatedCount: 1,
    matchedCuratedCount: 1,
    status: 'ok',
    notice: null,
  });
  assert.equal(
    withQuery.liveHeading,
    "“Guga S'Thebe” matched our curated Cape Town guide below"
  );
});
