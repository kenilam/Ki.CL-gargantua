import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as growth from 'gargantua/growth';
import * as orbit from 'gargantua/orbit';
import * as planet from 'gargantua/planet';

import * as camera from './camera';

const FROM = { roll: 9, tilt: 81 };

/** How far the view is from the planet's middle, in its radii, a step toward the hole counted as the hole's coordinates have it. */
const toHeight = (since: number) => {
  const { facing, near, tilt } = camera.at(
    orbit.MERGER + growth.LASTS + since,
    FROM
  );
  const { x, y } = planet.at(orbit.MERGER + growth.LASTS + since)!;
  const angle = (tilt * Math.PI) / 180;
  const out = Math.sin(angle) / near;

  return (
    Math.hypot(
      x - out * Math.sin(facing),
      y + out * Math.cos(facing),
      Math.cos(angle) / near
    ) / planet.RADIUS
  );
};

test('only draws back for the hole to grow until the planet has come in', () => {
  const seconds = orbit.MERGER + growth.LASTS + 4.9;
  const { facing, share, zoom } = camera.at(seconds, FROM);

  assert.deepEqual(
    { facing, share, zoom },
    { facing: 0, share: 0, zoom: growth.at(seconds).scale }
  );
});

test('ends in a low orbit round the planet, and stays there', () => {
  [21.1, 25, 40].forEach((since) => {
    const height = toHeight(since);

    assert.ok(height > 1.1 && height < 1.25, `${height}`);
  });
});

test('never goes through the planet on its way', () => {
  Array.from({ length: 1590 }, (_, step) => {
    return 5.1 + step / 100;
  }).forEach((since) => {
    assert.ok(toHeight(since) > 1.1, `${since}: ${toHeight(since)}`);
  });
});

test('never turns with a jump', () => {
  Array.from({ length: 1800 }, (_, step) => {
    return orbit.MERGER + growth.LASTS + 4.5 + step / 100;
  }).forEach((seconds) => {
    const turned =
      camera.at(seconds + 0.01, FROM).facing - camera.at(seconds, FROM).facing;

    assert.ok(Math.abs(turned) < 0.05);
  });
});

test('waits in one place while the planet passes behind the hole', () => {
  const behind = Array.from({ length: 1000 }, (_, step) => {
    return orbit.MERGER + growth.LASTS + 8.5 + step / 100;
  }).filter((seconds) => {
    const { facing } = camera.at(seconds, FROM);
    const { distance, x, y } = planet.at(seconds)!;

    return (y * Math.cos(facing) - x * Math.sin(facing)) / distance > 0.9;
  });
  const views = behind.map((seconds) => {
    return camera.at(seconds, FROM);
  });

  assert.ok(behind.length > 50, `${behind.length}`);
  views.forEach(({ facing }) => {
    assert.ok(Math.abs(facing) < 0.1, `${facing}`);
  });
});
