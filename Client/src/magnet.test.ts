import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ENDS, LINES, POINTS, northAt, trace } from './magnet';
import * as orbit from './orbit';

const toEnds = (gap: number, time = 0) => {
  const lines = new Float32Array(LINES * POINTS * 4);
  const [heavy, light] = orbit.SHARES;

  trace([gap * light, 0, heavy, -gap * heavy, 0, light], northAt(time), lines);
  assert.ok(lines.every(Number.isFinite));

  return Array.from({ length: LINES }, (_, line) => {
    return lines[line * POINTS * 4 + 3];
  });
};

test('links two stars that are close, and not two that are far apart', () => {
  const linked = (ends: number[]) => {
    return ends.filter((end) => {
      return end === ENDS.linked;
    }).length;
  };

  assert.ok(linked(toEnds(13)) > 5);
  assert.equal(linked(toEnds(400)), 0);
});

test('has lines that come back and lines that run off', () => {
  const ends = toEnds(13);

  assert.ok(ends.includes(ENDS.own));
  assert.ok(ends.includes(ENDS.open));
});
