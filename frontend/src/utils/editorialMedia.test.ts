import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HERO_EDITORIAL_MEDIA,
  QUICK_INSPIRATION_CARDS,
  resolveEditorialMood,
} from './editorialMedia.ts';

test('QUICK_INSPIRATION_CARDS provides six distinct usable Cape Town prompts with local assets', () => {
  assert.equal(QUICK_INSPIRATION_CARDS.length, 6);
  const ids = new Set(QUICK_INSPIRATION_CARDS.map((c) => c.id));
  assert.equal(ids.size, 6);

  for (const card of QUICK_INSPIRATION_CARDS) {
    assert.ok(card.prompt.length > 20, `Prompt too short for ${card.id}`);
    assert.ok(card.imageSrc.startsWith('/images/editorial/'), `Expected local asset for ${card.id}`);
    assert.ok(card.imageAlt.length > 10, `Expected accessible alt text for ${card.id}`);
  }
  assert.ok(HERO_EDITORIAL_MEDIA.src.startsWith('/images/editorial/'));
});

test('resolveEditorialMood maps outing context honestly to local editorial mood covers', () => {
  const coastal = resolveEditorialMood({ text: 'A relaxed walk along Sea Point promenade' });
  assert.match(coastal.imageSrc, /coastal-afternoon/);
  assert.match(coastal.caption, /^Editorial mood ·/);

  const outdoor = resolveEditorialMood({ text: 'Fynbos trail and Kirstenbosch morning' });
  assert.match(outdoor.imageSrc, /outdoor-adventure/);

  const evening = resolveEditorialMood({ text: 'Candlelit dinner for two tonight', timeWindow: 'evening' });
  assert.match(evening.imageSrc, /evening-courtyard/);

  const coffee = resolveEditorialMood({ text: 'Specialty coffee and pastry', timeWindow: 'morning' });
  assert.match(coffee.imageSrc, /slow-coffee/);
});
