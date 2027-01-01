import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CHAPTERS } from './chapters';
import { LASTS } from './timeline';
import { toShare, toStory } from './to-target';

test('goes from the words to the end without a jump', () => {
  const places = Array.from({ length: 1001 }, (_, index) => {
    return toStory(index / 1000);
  });
  const steps = places.slice(1).map((place, index) => {
    return place - places[index];
  });

  assert.equal(places[0], 0);
  assert.ok(Math.abs(places[1000] - LASTS) < 1e-9);
  assert.ok(Math.min(...steps) >= 0);
  assert.ok(Math.max(...steps) < 0.075, String(Math.max(...steps)));
});

test('stops for each chapter while its words are out', () => {
  CHAPTERS.forEach(({ from, rests, to }) => {
    const place = toStory(toShare(rests));

    assert.ok(Math.abs(place - rests) < 1e-9);
    assert.ok(place > from && place < to);
  });
});
