import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as light from './light';

const table = light.toTable();

const seen = (distance: number, psi: number) => {
  const place = Math.round(
    (Math.log(distance / light.NEAREST) /
      Math.log(light.FURTHEST / light.NEAREST)) *
      (light.DISTANCES - 1)
  );
  const angle = Math.round((psi / (2 * Math.PI)) * (light.ANGLES - 1));

  return {
    at: light.toDistance(place),
    off: table[angle * light.DISTANCES + place],
    psi: (angle / (light.ANGLES - 1)) * 2 * Math.PI,
  };
};

test('leaves a far grain in front of the hole almost where it is', () => {
  const { at, off, psi } = seen(100, 1);

  assert.ok(Math.abs(off / (at * Math.sin(psi)) - 1) < 0.02);
});

test('shows what is straight behind the hole as a ring round it', () => {
  const { at, off } = seen(100, Math.PI);

  /* Einstein's ring for a viewer far away, which bending this close makes a little larger. */
  assert.ok(off > Math.sqrt(4 * at));
  assert.ok(off < Math.sqrt(4 * at) * 1.15);
});

test('shows nothing from behind inside the shadow', () => {
  [6, 10, 20, 50].forEach((distance) => {
    assert.ok(seen(distance, Math.PI).off > light.SHADOW);
  });
});

test('squeezes the light that went round the back against the shadow', () => {
  const { off } = seen(10, 1.5 * Math.PI);

  assert.ok(off > light.SHADOW);
  assert.ok(off < light.SHADOW * 1.25);
});

test('sees a further grain further out at every angle', () => {
  for (let cell = light.DISTANCES; cell < table.length; cell += 1) {
    if (cell % light.DISTANCES) {
      assert.ok(table[cell] >= table[cell - 1] - 1e-4);
    }
  }
});
