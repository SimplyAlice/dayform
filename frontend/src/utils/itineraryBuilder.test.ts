import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assignTimeSlots,
  buildProposedItinerary,
  canFitOpeningRange,
  explainUnmetRequirement,
  formatCapeTownClock,
  getBaseStartTimeMinutes,
  getCapeTownCalendarDate,
  isExplicitSingleExperience,
  openingFitSlack,
  orderStopsSensibly,
  parseCandidateCost,
  parseOpeningRangesForDay,
  summarizeItineraryCosts,
  toCapeTownIsoTimestamp,
} from './itineraryBuilder.ts';
import type { DecisionCandidateRead, UnderstandingRead } from '../types/planning';

function candidate(
  name: string,
  reasonType?: DecisionCandidateRead['reasons'][number]['type']
): DecisionCandidateRead {
  return {
    option_id: name,
    option_type: 'place',
    name,
    is_eligible: false,
    score: 0,
    reasons: reasonType
      ? [{ type: reasonType, outcome: 'violated', message: 'A verified constraint failed.' }]
      : [],
    category: 'culture',
    cost: null,
    duration_minutes: null,
    location: null,
    source: 'test',
  };
}

test('one named experience does not imply a second stop', () => {
  assert.equal(isExplicitSingleExperience('Coffee in Observatory', ['meal']), true);
  assert.equal(isExplicitSingleExperience('Coffee and a bookshop', ['meal', 'quiet_focus']), false);
  assert.equal(isExplicitSingleExperience('Lunch then museum', ['meal', 'local_culture']), false);
  assert.equal(isExplicitSingleExperience('Lunch and something to do', ['meal']), false);
});

test('an unavailable museum is not silently replaced by a gallery', () => {
  const cafe = {
    ...candidate('Observatory Cafe'),
    is_eligible: true,
    category: 'food' as const,
    cost: 80,
    score: 90,
    description: 'Coffee and lunch served in Observatory.',
  };
  const gallery = {
    ...candidate('Goodman Gallery Cape Town'),
    is_eligible: true,
    category: 'culture' as const,
    cost: 0,
    score: 100,
    description: 'Contemporary art gallery in Woodstock.',
  };
  const understanding = {
    experience_requirements: ['meal', 'museum'],
    activity_types: ['food', 'culture'],
    people_count: 1,
  } as unknown as UnderstandingRead;

  const proposal = buildProposedItinerary(
    [cafe, gallery],
    null,
    'Lunch then museum in Woodstock',
    1,
    understanding
  );

  assert.deepEqual(proposal.items.map((item) => item.candidate.name), ['Observatory Cafe']);
});

test('a named destination request does not acquire a generic second stop', () => {
  const boomslang = {
    ...candidate('Kirstenbosch Boomslang Canopy Walk'),
    is_eligible: true,
    category: 'nature' as const,
    score: 90,
    location: 'Kirstenbosch, Cape Town',
  };
  const dam = {
    ...candidate('Kirstenbosch Dam'),
    is_eligible: true,
    category: 'food' as const,
    score: 80,
    location: 'Kirstenbosch, Cape Town',
  };
  const understanding = {
    experience_requirements: [],
    activity_types: ['nature', 'food'],
    people_count: 1,
  } as unknown as UnderstandingRead;

  const proposal = buildProposedItinerary(
    [boomslang, dam],
    null,
    'Take me to Kirstenbosch by public transport',
    1,
    understanding
  );

  assert.deepEqual(proposal.items.map((item) => item.candidate.name), ['Kirstenbosch Boomslang Canopy Walk']);
});

test('budget totals use selected stop and transport costs', () => {
  assert.equal(parseCandidateCost(null), null);
  assert.equal(parseCandidateCost(''), null);
  assert.deepEqual(summarizeItineraryCosts([380], 0, false, 500), {
    knownTotal: 380,
    hasUnknownCosts: false,
    totalLabel: 'R380',
    remainingBudget: 120,
    isOverBudget: false,
  });
  assert.equal(summarizeItineraryCosts([null], 0, false, 500).totalLabel, 'Price unavailable');
  assert.equal(summarizeItineraryCosts([null], 0, false, 500).remainingBudget, null);
  const withTransitFare = summarizeItineraryCosts([380], 10.5, false, 500);
  assert.equal(withTransitFare.totalLabel, 'R390.50');
  assert.equal(withTransitFare.remainingBudget, 109.5);
  assert.equal(summarizeItineraryCosts([380], 0, true, 500).totalLabel, 'At least R380');
});

test('unmet requirements report evidence-backed causes', () => {
  const museum = { slug: 'local_culture', label: 'A museum' };
  assert.equal(
    explainUnmetRequirement(museum, [], [], null, 'Woodstock'),
    'No verified option for a museum was found in Woodstock.'
  );

  const gallery = candidate('Woodstock Art Gallery', 'opening_hours');
  assert.equal(
    explainUnmetRequirement(
      { slug: 'art', label: 'Art' },
      [gallery],
      [{ name: gallery.name, reason: 'it is closed at 20:00 (hours: Tue-Fri 09:30-17:30)' }]
    ),
    'Art was left out because it is closed at 20:00 (hours: Tue-Fri 09:30-17:30).'
  );

  const meal = candidate('Woodstock Bistro', 'budget');
  assert.equal(
    explainUnmetRequirement({ slug: 'meal', label: 'Something to eat' }, [meal], [], 100),
    'The something to eat options found exceed your R100 budget.'
  );
});

test('3+ explicit requirements compose up to 3 distinct matching stops', () => {
  const museum = {
    ...candidate('District Six Museum'),
    option_id: 'm1',
    is_eligible: true,
    category: 'culture' as const,
    score: 90,
    cost: 60,
    location: 'Cape Town',
    latitude: -33.9277,
    longitude: 18.4239,
    description: 'Historic museum exploring culture and community heritage.',
  };
  const bokaap = {
    ...candidate('Bo-Kaap Heritage Walk'),
    option_id: 'h1',
    is_eligible: true,
    category: 'culture' as const,
    score: 88,
    cost: 0,
    location: 'Cape Town',
    latitude: -33.9212,
    longitude: 18.4148,
    description: 'Guided walk through historic streets and colourful houses.',
  };
  const market = {
    ...candidate('Oranjezicht City Farm Market'),
    option_id: 'f1',
    is_eligible: true,
    category: 'food' as const,
    score: 85,
    cost: 120,
    location: 'Cape Town',
    latitude: -33.9014,
    longitude: 18.4161,
    description: 'Weekend craft food market by the harbour.',
  };
  const understanding = {
    experience_requirements: ['local_culture', 'historic_streets', 'craft_food_market'],
    people_count: 1,
  } as unknown as UnderstandingRead;

  const proposal = buildProposedItinerary(
    [museum, bokaap, market],
    500,
    'Cultural museum, historic streets, and a craft food market',
    1,
    understanding
  );

  assert.equal(proposal.items.length, 3);
  assert.deepEqual(
    proposal.items.map((item) => item.candidate.name).sort(),
    ['Bo-Kaap Heritage Walk', 'District Six Museum', 'Oranjezicht City Farm Market']
  );
});

test('unpriced live OSM venue can be selected under budget while verified priced venue wins ties', () => {
  const unpricedLive = {
    ...candidate('Observatory Corner Bistro'),
    option_id: 'live-1',
    is_eligible: true,
    category: 'food' as const,
    cost: null,
    score: 90,
    source: 'openstreetmap',
    description: 'Local restaurant in Observatory.',
  };
  const pricedVerified = {
    ...candidate('Observatory Verified Cafe'),
    option_id: 'ver-1',
    is_eligible: true,
    category: 'food' as const,
    cost: 120,
    score: 90,
    description: 'Local restaurant with known pricing.',
  };
  const mealOnlyUnderstanding = {
    experience_requirements: ['meal'],
    activity_types: ['food'],
    people_count: 1,
  } as unknown as UnderstandingRead;

  const tieBroken = buildProposedItinerary(
    [unpricedLive, pricedVerified],
    300,
    'Lunch in Observatory',
    1,
    mealOnlyUnderstanding
  );
  assert.deepEqual(tieBroken.items.map((i) => i.candidate.name), ['Observatory Verified Cafe']);

  const liveOnly = buildProposedItinerary(
    [unpricedLive],
    300,
    'Lunch in Observatory',
    1,
    mealOnlyUnderstanding
  );
  assert.deepEqual(liveOnly.items.map((i) => i.candidate.name), ['Observatory Corner Bistro']);
  assert.equal(liveOnly.remainingBudget, null);
});

test('getBaseStartTimeMinutes resolves multi-period and until windows accurately', () => {
  assert.deepEqual(
    getBaseStartTimeMinutes({ time_window: 'afternoon_and_evening' } as UnderstandingRead),
    { minutes: 14 * 60, isApproximate: true }
  );
  assert.deepEqual(
    getBaseStartTimeMinutes({ time_window: 'morning_and_afternoon' } as UnderstandingRead),
    { minutes: 9 * 60 + 30, isApproximate: true }
  );
  assert.deepEqual(
    getBaseStartTimeMinutes({ time_window: 'all_day' } as UnderstandingRead),
    { minutes: 9 * 60 + 30, isApproximate: true }
  );
  assert.deepEqual(
    getBaseStartTimeMinutes({ time_window: 'evening_and_night' } as UnderstandingRead),
    { minutes: 18 * 60, isApproximate: true }
  );
  assert.deepEqual(
    getBaseStartTimeMinutes({ time_window: 'until_11:30' } as UnderstandingRead),
    { minutes: 9 * 60, isApproximate: true }
  );
  assert.deepEqual(
    getBaseStartTimeMinutes({ time_window: 'until_15:00' } as UnderstandingRead),
    { minutes: 10 * 60, isApproximate: true }
  );
  assert.deepEqual(
    getBaseStartTimeMinutes({
      start_time: '2026-11-14T16:30:00Z', // 18:30 SAST
      time_confidence: 'exact',
    } as UnderstandingRead),
    { minutes: 18 * 60 + 30, isApproximate: false }
  );
});

test('opening hours parsing handles day clauses, closures, and split shifts', () => {
  const weekendHours = 'Sat 08:15-14:00, Sun 09:00-14:00';
  assert.deepEqual(parseOpeningRangesForDay(weekendHours, 'Saturday'), [{ open: 495, close: 840 }]);
  assert.deepEqual(parseOpeningRangesForDay(weekendHours, 'Sunday'), [{ open: 540, close: 840 }]);
  assert.deepEqual(parseOpeningRangesForDay(weekendHours, '2026-09-26'), [{ open: 495, close: 840 }]);
  assert.equal(parseOpeningRangesForDay(weekendHours, 'Wednesday'), null);
  assert.equal(canFitOpeningRange(weekendHours, 10 * 60, 60, 45, 'Wednesday'), false);

  assert.equal(parseOpeningRangesForDay('Mon-Fri 09:00-17:00, Sat Closed', 'Saturday'), null);

  // Split-shift lunch/dinner venue: 14:00 arrival cannot finish 90m before 14:30 and 18:00 is >45m away.
  const splitShift = 'Tue-Sat 12:00-14:30, 18:00-22:30';
  assert.equal(openingFitSlack(splitShift, 14 * 60, 90, 45, 'Saturday'), -1);
  assert.equal(canFitOpeningRange(splitShift, 14 * 60, 90, 45, 'Saturday'), false);
  assert.equal(openingFitSlack(splitShift, 18 * 60, 90, 45, 'Saturday'), 180);

  // assignTimeSlots advances arrival after morning stop to the 18:00 dinner shift rather than inside the closed gap.
  const firstCand = {
    ...candidate('Afternoon Gallery'),
    option_id: 'a1',
    duration_minutes: 90,
    opening_hours: 'Daily 09:00-17:00',
  };
  const dinnerCand = {
    ...candidate('Split Shift Bistro'),
    option_id: 'd1',
    duration_minutes: 90,
    opening_hours: splitShift,
  };
  const slotted = assignTimeSlots(
    [
      { candidate: firstCand, icon: 'Culture', subtitle: '', costNumber: 0, rationale: [] },
      { candidate: dinnerCand, icon: 'Dining', subtitle: '', costNumber: 200, rationale: [] },
    ],
    { start_time: '13:00', date_spec: 'Saturday', time_confidence: 'exact' } as UnderstandingRead,
    [15]
  );
  assert.equal(slotted[0].startTime, '13:00');
  assert.equal(slotted[1].startTime, '18:00');
});

test('orderStopsSensibly honors lunch-first, early-close pressure, and late-opening guard', () => {
  const bistro = {
    ...candidate('Gardens Bistro'),
    option_id: 'b1',
    category: 'food' as const,
    duration_minutes: 90,
    description: 'Relaxed bistro dining.',
  };
  const gallery = {
    ...candidate('National Gallery'),
    option_id: 'g1',
    category: 'culture' as const,
    duration_minutes: 90,
    description: 'Art museum.',
  };

  // Lunch intent puts lunch bistro before afternoon museum.
  const lunchOrder = orderStopsSensibly(
    [gallery, bistro],
    { time_window: 'lunch' } as UnderstandingRead,
    'Lunch and an afternoon activity'
  );
  assert.deepEqual(lunchOrder.map((c) => c.name), ['Gardens Bistro', 'National Gallery']);

  // Market closing at 13:30 on Saturday moves before late-closing venue when starting at 11:00.
  const earlyClose = {
    ...candidate('Weekend Farm Market'),
    option_id: 'm1',
    category: 'shopping' as const,
    duration_minutes: 90,
    opening_hours: 'Sat 08:15-13:30',
  };
  const lateClose = {
    ...candidate('Nighttime Theatre'),
    option_id: 't1',
    category: 'culture' as const,
    duration_minutes: 90,
    opening_hours: 'Sat 09:00-22:00',
  };
  const earlyFirst = orderStopsSensibly(
    [lateClose, earlyClose],
    { date_spec: 'Saturday', start_time: '11:00' } as UnderstandingRead
  );
  assert.deepEqual(earlyFirst.map((c) => c.name), ['Weekend Farm Market', 'Nighttime Theatre']);

  // Lunch spot opening at 12:00 must NOT jump ahead of 09:00 gallery when starting at 09:30.
  const morningGallery = {
    ...candidate('Morning Gallery'),
    option_id: 'mg1',
    category: 'culture' as const,
    duration_minutes: 90,
    opening_hours: 'Sat 09:00-17:00',
  };
  const noonBistro = {
    ...candidate('Noon Bistro'),
    option_id: 'nb1',
    category: 'food' as const,
    duration_minutes: 90,
    opening_hours: 'Sat 12:00-14:00',
  };
  const guarded = orderStopsSensibly(
    [morningGallery, noonBistro],
    { date_spec: 'Saturday', start_time: '09:30' } as UnderstandingRead
  );
  assert.deepEqual(guarded.map((c) => c.name), ['Morning Gallery', 'Noon Bistro']);
});

test('evening dining preference favors dinner bistro over morning coffee roastery', () => {
  const roastery = {
    ...candidate('Morning Espresso Roastery'),
    option_id: 'r1',
    is_eligible: true,
    category: 'food' as const,
    cost: 90,
    score: 85,
    description: 'Coffee and breakfast cafe.',
  };
  const dinnerSpot = {
    ...candidate('Kloof Dinner Bistro'),
    option_id: 'db1',
    is_eligible: true,
    category: 'food' as const,
    cost: 280,
    score: 80,
    description: 'Evening dinner restaurant and wine kitchen.',
  };

  const proposal = buildProposedItinerary(
    [roastery, dinnerSpot],
    400,
    'Dinner tonight in Gardens',
    1,
    {
      experience_requirements: ['meal'],
      activity_types: ['food'],
      time_window: 'evening',
      start_time: '18:00',
    } as unknown as UnderstandingRead
  );

  assert.deepEqual(proposal.items.map((i) => i.candidate.name), ['Kloof Dinner Bistro']);
});

test('Cape Town timezone helpers project calendar dates and wall clocks deterministically', () => {
  // 22:30 UTC on 2026-11-14 is 00:30 SAST on 2026-11-15 in Africa/Johannesburg.
  assert.equal(getCapeTownCalendarDate(new Date('2026-11-14T22:30:00Z')), '2026-11-15');
  assert.equal(formatCapeTownClock('2026-11-14T06:30:00Z'), '08:30');
  assert.equal(formatCapeTownClock('9:05'), '09:05');
  assert.equal(toCapeTownIsoTimestamp('2026-11-14T22:30:00Z', '19:30'), '2026-11-15T19:30:00+02:00');
});
