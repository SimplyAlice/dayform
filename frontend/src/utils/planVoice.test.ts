import assert from 'node:assert/strict';
import test from 'node:test';
import {
  dayBounds,
  explainOrder,
  explainStop,
  explicitArea,
  planReadiness,
  planSummaryLine,
  planTitle,
  stopKind,
} from './planVoice.ts';
import type {
  DecisionCandidateRead,
  IntentCoverageRead,
  OrchestratedPlanRead,
  OrchestratedStopRead,
  UnderstandingRead,
} from '../types/planning';

function makeStop(overrides: Partial<OrchestratedStopRead> = {}): OrchestratedStopRead {
  return {
    name: 'Test Venue',
    location: 'Cape Town',
    address: '10 Loop St, City Bowl, Cape Town',
    opening_hours: '09:00-17:00',
    phone: null,
    source_url: null,
    reservation_url: null,
    category: 'culture',
    estimated_cost: 100,
    duration_minutes: 90,
    start_time: '2026-11-14T07:30:00Z',
    end_time: '2026-11-14T09:00:00Z',
    actions: [],
    contact_hint: null,
    description: 'Verified cultural stop in central Cape Town.',
    ...overrides,
  };
}

function makeCandidate(overrides: Partial<DecisionCandidateRead> = {}): DecisionCandidateRead {
  return {
    option_id: 'cand-1',
    option_type: 'place',
    name: 'Test Venue',
    is_eligible: true,
    score: 90,
    reasons: [],
    category: 'culture',
    cost: 100,
    duration_minutes: 90,
    location: 'Cape Town',
    address: '10 Loop St, City Bowl, Cape Town',
    source: 'test',
    ...overrides,
  };
}

test('dayBounds formats UTC instants into Cape Town wall-clock time', () => {
  const orchestrated = {
    plan_id: 'plan-1',
    origin: null,
    origin_resolved: false,
    stops: [
      makeStop({ start_time: '2026-11-14T06:30:00Z', end_time: '2026-11-14T08:00:00Z' }),
      makeStop({ start_time: '2026-11-14T08:15:00Z', end_time: '2026-11-14T09:45:00Z' }),
    ],
    legs: [],
    feasibility: {
      is_feasible: true,
      deadline_respected: true,
      budget_respected: true,
      transitions_feasible: true,
      issues: [],
      warnings: [],
      total_transition_duration_minutes: 15,
      total_known_transition_cost: 0,
      has_unknown_transition_costs: false,
    },
    is_valid: true,
    conflicts: [],
    removed_stops: [],
  } as unknown as OrchestratedPlanRead;

  assert.deepEqual(dayBounds(orchestrated), {
    start: '08:30',
    end: '11:45',
    fromItinerary: true,
  });

  assert.deepEqual(dayBounds(null, '13:30 – 16:00'), {
    start: '13:30',
    end: '16:00',
    fromItinerary: false,
  });
});

test('planTitle never claims food without a food stop and supports multi-period windows', () => {
  const lunchMuseumsOnlyUnderstanding = {
    time_window: 'lunch',
    location: 'Cape Town',
    location_is_inferred: true,
  } as unknown as UnderstandingRead;

  assert.equal(
    planTitle(lunchMuseumsOnlyUnderstanding, [
      { name: 'Zeitz MOCAA', category: 'culture', description: 'Contemporary art museum' },
    ]),
    'Art and History'
  );

  const eveningAfternoon = {
    time_window: 'afternoon_and_evening',
    location: 'Gardens',
    location_is_inferred: false,
  } as unknown as UnderstandingRead;
  assert.equal(
    planTitle(eveningAfternoon, [{ name: 'Mystery Spot', category: 'other' }]),
    'An Afternoon & Evening in Gardens'
  );

  const morningAfternoon = {
    time_window: 'morning_and_afternoon',
    location: 'Observatory',
    location_is_inferred: false,
  } as unknown as UnderstandingRead;
  assert.equal(
    planTitle(morningAfternoon, [{ name: 'Mystery Spot', category: 'other' }]),
    'A Full Day in Observatory'
  );

  assert.equal(explicitArea({ location: 'Cape Town', location_is_inferred: false } as UnderstandingRead), null);
  assert.equal(explicitArea({ location: 'Sea Point', location_is_inferred: true } as UnderstandingRead), null);
  assert.equal(explicitArea({ location: 'Sea Point', location_is_inferred: false } as UnderstandingRead), 'Sea Point');
});

test('stopKind and planSummaryLine summarize verified stop kinds cleanly', () => {
  assert.equal(stopKind({ name: 'Kloof Street Bistro', category: 'food', description: 'Restaurant' }), 'food');
  assert.equal(stopKind({ name: 'Kirstenbosch', category: 'nature', description: 'Botanical garden' }), 'outdoors');
  assert.equal(stopKind({ name: 'District Six Museum', category: 'culture' }), 'culture');
  assert.equal(stopKind({ name: 'PlayStation Lounge', description: 'Indoor games' }), 'fun');
  assert.equal(stopKind({ name: 'Sea Point Spa', category: 'wellness' }), 'calm');
  assert.equal(stopKind({ name: 'Oranjezicht Market', category: 'shopping', description: 'Craft market' }), 'browsing');

  assert.equal(
    planSummaryLine([
      { name: 'Truth Coffee', category: 'food', description: 'Cafe' },
      { name: 'Zeitz MOCAA', category: 'culture', description: 'Museum' },
    ]),
    'Something to eat → Art and history'
  );
  assert.equal(planSummaryLine([]), 'An open day');
});

test('planReadiness accurately distinguishes ready, partial, and blocked states', () => {
  const validOrchestrated = { is_valid: true, conflicts: [] } as unknown as OrchestratedPlanRead;
  const blockedOrchestrated = {
    is_valid: false,
    conflicts: [{ kind: 'area', message: 'No verified venue in Woodstock.' }],
  } as unknown as OrchestratedPlanRead;

  const partialCoverage = {
    status: 'partial',
    covered_count: 1,
    total_count: 2,
    items: [
      { slug: 'meal', label: 'A meal', kind: 'experience', is_covered: true, status: 'covered', supported_by: ['Cafe'], evidence_terms: [] },
      { slug: 'museum', label: 'A museum', kind: 'experience', is_covered: false, status: 'missing', supported_by: [], evidence_terms: [] },
    ],
  } as unknown as IntentCoverageRead;

  assert.equal(planReadiness(blockedOrchestrated, partialCoverage).kind, 'blocked');
  assert.equal(planReadiness(validOrchestrated, partialCoverage).kind, 'partial');
  assert.deepEqual(planReadiness(validOrchestrated, partialCoverage).missing, ['A museum']);

  const fullCoverage = {
    status: 'covered',
    covered_count: 1,
    total_count: 1,
    items: [{ ...partialCoverage.items[0] }],
  } as unknown as IntentCoverageRead;
  assert.equal(planReadiness(validOrchestrated, fullCoverage).kind, 'ready');
});

test('explainStop and explainOrder extract grounded timing and ordering reasons safely', () => {
  const cand = makeCandidate({
    name: 'District Six Museum',
    description: 'Historic museum chronicling community life; guided tours available.',
    address: '25A Buitenkant St, Gardens, Cape Town',
    reasons: [
      { type: 'requirement', outcome: 'supported', message: 'Matches your request for local culture' },
    ],
  });
  const stop = makeStop({
    name: 'District Six Museum',
    address: '25A Buitenkant St, Gardens, Cape Town',
    opening_hours: '09:00-16:00',
    start_time: '2026-11-14T08:00:00Z', // 10:00 SAST
    end_time: '2026-11-14T09:30:00Z',   // 11:30 SAST
  });
  const explained = explainStop(cand, stop, { budgetMax: 300, area: 'Gardens', cost: 60 });
  assert.equal(explained.headline, 'Why this stop?');
  assert.ok(explained.reasons.includes('matches your request for local culture'));
  assert.ok(explained.reasons.includes('stays in the Gardens'));

  const earlyCloseStop = makeStop({
    name: 'District Six Museum',
    opening_hours: '09:00-16:00',
    start_time: '2026-11-14T08:00:00Z',
    end_time: '2026-11-14T09:30:00Z',
  });
  const lateCloseStop = makeStop({
    name: 'Kloof Street House',
    opening_hours: '12:00-23:00',
    start_time: '2026-11-14T10:00:00Z',
    end_time: '2026-11-14T11:30:00Z',
  });
  const orderReason = explainOrder([earlyCloseStop, lateCloseStop]);
  assert.ok(orderReason !== null);
  assert.match(orderReason.detail, /closes earlier at 16:00/);
  assert.match(orderReason.detail, /by 11:30/);

  // Day-prefixed strings that do not begin with HH:MM-HH:MM do not crash or misparse closing times.
  const dayPrefixedStop1 = makeStop({ name: 'Venue A', opening_hours: 'Daily 08:00-17:00', description: '' });
  const dayPrefixedStop2 = makeStop({ name: 'Venue B', opening_hours: 'Daily 09:00-22:00', description: '' });
  assert.equal(explainOrder([dayPrefixedStop1, dayPrefixedStop2]), null);
});
