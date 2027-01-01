import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as growth from 'gargantua/growth';
import * as orbit from 'gargantua/orbit';
import * as planet from 'gargantua/planet';

import * as camera from './camera';
import { toAim, toSight } from './sight';

const FROM = { roll: 9, tilt: 81 };

const toPlace = (since: number) => {
  const view = camera.at(orbit.MERGER + growth.LASTS + since, FROM);
  const {
    stretch,
    to: [x, y, z],
  } = toSight(
    { ...view, tilt: (view.tilt * Math.PI) / 180 },
    planet.at(orbit.MERGER + growth.LASTS + since)!
  );

  return { length: Math.hypot(x, y, z), stretch, x, y, z };
};

test('light far from the hole goes almost straight', () => {
  const round = 0.5;
  const straight = Math.atan2(
    1000 * Math.sin(round),
    1000 - 1000 * Math.cos(round)
  );

  assert.ok(Math.abs(toAim(1 / 1000, 1 / 1000, round) - straight) < 0.02);
});

test('what is behind the hole is seen outside its dark', () => {
  const dark = Math.asin(Math.sqrt(27) / 1000);

  assert.ok(toAim(1 / 1000, 1 / planet.CLOSEST, 3.1) > dark);
});

test('the planet moves without a jump from its arrival to low orbit', () => {
  Array.from({ length: 1400 }, (_, step) => {
    return 3.85 + step / 100;
  }).forEach((since) => {
    const from = toPlace(since);
    const to = toPlace(since + 0.01);
    const turned = Math.hypot(
      to.x / to.length - from.x / from.length,
      to.y / to.length - from.y / from.length
    );

    assert.ok(Number.isFinite(from.length), `${since}`);
    assert.ok(turned < 0.06, `${since}: ${turned}`);
  });
});

test('ends just over the ground', () => {
  const height = toPlace(25).length / planet.RADIUS;

  assert.ok(height > 1.1 && height < 1.25, `${height}`);
});

test('draws the planet out round the hole from behind it, and not from beside it', () => {
  const view = { facing: 0, near: 1 / 20, tilt: (78 * Math.PI) / 180 };
  const toStretch = (x: number, y: number) => {
    return toSight(view, {
      distance: Math.hypot(x, y),
      since: 0,
      turn: 0,
      x,
      y,
    }).stretch;
  };
  const [out, along] = toStretch(0.01, planet.CLOSEST);

  assert.ok(along > 2 && out < 1, `${out} ${along}`);

  toPlace(25).stretch.forEach((stretch) => {
    assert.ok(Math.abs(stretch - 1) < 0.1, `${stretch}`);
  });
  toStretch(500, -500).forEach((stretch) => {
    assert.ok(Math.abs(stretch - 1) < 0.1, `${stretch}`);
  });
});
