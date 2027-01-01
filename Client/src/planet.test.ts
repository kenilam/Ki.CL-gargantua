import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as growth from './growth';
import * as orbit from './orbit';
import * as planet from './planet';

const DUE = orbit.MERGER + growth.LASTS + 3.8;

test('waits until the merged hole has settled', () => {
  assert.equal(planet.at(orbit.MERGER + 3), null);
  assert.ok(planet.at(DUE + 0.01));
});

test('comes in from beyond the page and never moves away again', () => {
  const distances = Array.from({ length: 80 }, (_, step) => {
    return planet.at(DUE + 0.01 + step / 10)!.distance;
  });

  assert.ok(distances[0] > 55);
  distances.slice(1).forEach((distance, step) => {
    assert.ok(distance <= distances[step]);
  });
});

test('stays on the closest orbit that holds, outside the horizon', () => {
  const { distance } = planet.at(DUE + planet.ARRIVAL + 30)!;

  assert.equal(distance, planet.CLOSEST);
  assert.ok(distance > orbit.toHorizon(orbit.SPIN));
});

test('moves without a jump as it joins its orbit', () => {
  const before = planet.at(DUE + planet.ARRIVAL - 0.001)!;
  const after = planet.at(DUE + planet.ARRIVAL + 0.001)!;

  assert.ok(Math.hypot(after.x - before.x, after.y - before.y) < 0.1);
});
