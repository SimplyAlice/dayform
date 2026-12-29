import assert from 'node:assert/strict';
import test from 'node:test';
import {
  composeRequestWithDestination,
  detectDestinationFromIntent,
  evaluateTwoLocationInputs,
} from './locationUtils.ts';

test('detectDestinationFromIntent detects destination areas while ignoring origin clauses and venue proper names', () => {
  assert.equal(
    detectDestinationFromIntent('Starting from Observatory, lunch and galleries in Gardens under R500'),
    'Gardens'
  );

  assert.equal(
    detectDestinationFromIntent('Dinner at Kloof Street House for two under R900'),
    ''
  );

  assert.equal(
    detectDestinationFromIntent('A slow morning walk in the Southern Suburbs under R300'),
    'Southern Suburbs'
  );
});

test('composeRequestWithDestination synthesizes explicit destination area cleanly into natural-language request', () => {
  const added = composeRequestWithDestination(
    'Specialty coffee and contemporary art galleries under R300',
    'Woodstock'
  );
  assert.equal(
    added.synthesizedRequest,
    'Specialty coffee and contemporary art galleries under R300 in Woodstock'
  );
  assert.equal(added.effectiveDestination, 'Woodstock');
  assert.equal(added.isEngineScopedArea, true);

  const replaced = composeRequestWithDestination(
    'A slow morning over specialty coffee in Gardens under R250',
    'Kalk Bay'
  );
  assert.match(replaced.synthesizedRequest.toLowerCase(), /kalk bay/);
  assert.doesNotMatch(replaced.synthesizedRequest.toLowerCase(), /gardens/);
  assert.equal(replaced.effectiveDestination, 'Kalk Bay');

  const cityWide = composeRequestWithDestination(
    'Lunch and a gallery afternoon under R600',
    'Anywhere in Cape Town'
  );
  assert.equal(cityWide.synthesizedRequest, 'Lunch and a gallery afternoon under R600');
  assert.equal(cityWide.effectiveDestination, null);
});

test('evaluateTwoLocationInputs distinguishes same-area walking plans from distinct and unscoped outer routes', () => {
  const same = evaluateTwoLocationInputs('Observatory', 'Observatory');
  assert.equal(same.isSameArea, true);
  assert.ok(same.helperNote && same.helperNote.includes('within Observatory'));

  const distinct = evaluateTwoLocationInputs('Observatory', 'Gardens');
  assert.equal(distinct.isSameArea, false);
  assert.equal(distinct.isUnscopedCustomDestination, false);
  assert.equal(distinct.helperNote, null);

  const peninsulaScoped = evaluateTwoLocationInputs('Cape Town CBD', 'Scarborough');
  assert.equal(peninsulaScoped.isUnscopedCustomDestination, false);
  assert.equal(peninsulaScoped.helperNote, null);

  const outer = evaluateTwoLocationInputs('Cape Town CBD', 'Paternoster');
  assert.equal(outer.isUnscopedCustomDestination, true);
  assert.ok(outer.helperNote && outer.helperNote.includes('Paternoster'));
});
