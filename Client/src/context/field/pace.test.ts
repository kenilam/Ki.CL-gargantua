import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPace } from './pace';

const run = (toFrame: (count: number) => number) => {
  const pace = createPace(400_000);

  for (let frame = 0; frame < 400; frame += 1) {
    pace.note(toFrame(pace.count()));
  }

  return pace.count();
};

test('keeps every grain on a fast device', () => {
  const count = run(() => {
    return 16.7;
  });

  assert.equal(count, 400_000);
});

test('halves until the frames are fast enough', () => {
  const count = run((grains) => {
    return grains / 8_000;
  });

  assert.equal(count, 100_000);
});

test('keeps every grain when the screen itself is held to 30 frames', () => {
  const count = run(() => {
    return 33.3;
  });

  assert.equal(count, 400_000);
});
