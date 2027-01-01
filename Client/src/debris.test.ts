import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CHAPTERS } from './context/field/chapters';
import * as debris from './debris';
import * as orbit from './orbit';

test('starts when the stars touch and is gone before the jets', () => {
  assert.equal(debris.at(orbit.MERGER - 1).shown, 0);
  assert.ok(debris.at(orbit.MERGER - 0.3).shown > 0.9);
  assert.equal(debris.at(orbit.MERGER + debris.LASTS + 2.8).shown, 0);
});

test('is out for its own chapter and gone for the one about the hole', () => {
  const { rests } = CHAPTERS[2];

  assert.equal(debris.at(CHAPTERS[1].rests).shown, 1);

  assert.ok(debris.at(rests).shown < 0.01);
});

test('sends the blast wave out ahead of the cloud', () => {
  const { front, radius, wave } = debris.at(orbit.MERGER);

  assert.ok(front > radius);
  assert.ok(wave > 0);
  assert.equal(debris.at(orbit.MERGER + 1).wave, 0);
});
