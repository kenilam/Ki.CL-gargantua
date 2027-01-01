import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CHAPTERS } from './chapters';
import { RESTS, toStory } from './to-target';

test('goes from the words to the end without turning back', () => {
  const places = Array.from({ length: 1001 }, (_, index) => {
    return toStory(index / 1000);
  });

  assert.equal(places[0], 0);
  assert.equal(places[1000], RESTS.at(-1));
  assert.ok(
    places.slice(1).every((place, index) => {
      return place > places[index];
    })
  );
});

test('rests in each chapter, all the same way apart', () => {
  CHAPTERS.forEach(({ from, rests }, index) => {
    const next = CHAPTERS[index + 1]?.from ?? Infinity;

    assert.ok(Math.abs(toStory((index + 1) / CHAPTERS.length) - rests) < 1e-9);
    assert.ok(rests > from && rests < next);
  });
});
