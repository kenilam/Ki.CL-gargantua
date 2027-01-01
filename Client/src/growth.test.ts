import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as debris from './debris';
import * as growth from './growth';
import * as orbit from './orbit';

test('leaves the hole as large as it was, and no galaxy', () => {
  [
    0,
    orbit.MERGER,
    orbit.MERGER + debris.LASTS + 5.9,
    orbit.MERGER + debris.LASTS + 12,
    60,
  ].forEach((seconds) => {
    const { shown, scale } = growth.at(seconds);

    assert.equal(shown, 0);
    assert.ok(Math.abs(scale - 1) < 1e-9);
  });
});

test('is a speck in the galaxy before it grows', () => {
  const { shown, scale } = growth.at(orbit.MERGER + debris.LASTS + 7.5);

  assert.equal(shown, 1);
  assert.ok(scale < 0.06);
});
