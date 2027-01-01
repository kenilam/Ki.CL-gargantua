import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as orbit from './orbit';

test('starts wide enough for each hole to have a disk', () => {
  assert.equal(orbit.at(0).gap, 15);
});

test('circles several times and merges about ten seconds in', () => {
  const turns = orbit.at(orbit.MERGER).phase / (2 * Math.PI);

  assert.ok(turns > 2 && turns < 5);
  assert.ok(orbit.MERGER > 9 && orbit.MERGER < 12);
});

test('circles faster and faster until the merger', () => {
  const toSpeed = (seconds: number) => {
    return orbit.at(seconds + 0.05).phase - orbit.at(seconds).phase;
  };
  const times = Array.from({ length: 11 }, (_, step) => {
    return ((orbit.MERGER - 0.1) * step) / 10;
  });

  times.slice(1).forEach((seconds, step) => {
    assert.ok(toSpeed(seconds) > toSpeed(times[step]));
  });
  assert.ok(toSpeed(orbit.MERGER - 0.1) > toSpeed(0) * 5);
});

test('closes in the way Peters gives it once the holes are near', () => {
  const [ratio, from] = [orbit.SHARES[0] * orbit.SHARES[1], 3];
  const toTime = (gap: number) => {
    let [low, high] = [0, orbit.MERGER];

    for (let turn = 0; turn < 40; turn += 1) {
      const middle = (low + high) / 2;

      [low, high] = orbit.at(middle).gap > gap ? [middle, high] : [low, middle];
    }

    return low;
  };
  const expected = ((5 * (from ** 4 - 2.5 ** 4)) / (256 * ratio)) * orbit.UNIT;

  assert.ok(Math.abs(toTime(2.5) - toTime(from) - expected) < 0.01);
});

test('hands over to one hole without a jump in the turn or the wave', () => {
  const before = orbit.at(orbit.MERGER - 1e-4);
  const after = orbit.at(orbit.MERGER);

  assert.equal(before.merged, false);
  assert.equal(after.merged, true);
  assert.ok(Math.abs(after.phase - before.phase) < 1e-2);
  assert.ok(Math.abs(after.strain - before.strain) < 1e-2);
  assert.ok(Math.abs(after.gap - before.gap) < 1e-2);
});

test('settles within a few seconds of the merger', () => {
  assert.ok(orbit.at(orbit.MERGER + 4).strain < 0.01);
});

test('puts the stable edge and the horizon where relativity does', () => {
  assert.ok(Math.abs(orbit.toStable(0) - 6) < 1e-9);
  assert.ok(Math.abs(orbit.toStable(1) - 1) < 1e-3);
  assert.equal(orbit.toHorizon(0), 2);
});

test('leaves a hole that spins at about two thirds of the most it could', () => {
  assert.ok(Math.abs(orbit.SPIN - 0.645) < 0.01);
  assert.ok(orbit.toStable(orbit.SPIN) > orbit.toHorizon(orbit.SPIN));
});
