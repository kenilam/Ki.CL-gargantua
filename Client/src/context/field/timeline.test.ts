import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as orbit from 'gargantua/orbit';

import { createTimeline } from './timeline';
import { RESTS } from './to-target';

const FRAME = 1 / 60;
const LASTS = RESTS.at(-1)!;
const SIZE = { height: 800, width: 1200 };

const toPlayer = () => {
  const timeline = createTimeline({ settled: false, still: false });

  return (target: number, seconds: number, pointer = { x: 0, y: 0 }) => {
    return Array.from({ length: Math.round(seconds / FRAME) }, () => {
      return timeline.advance({
        delta: FRAME,
        pointer,
        ready: -1,
        size: SIZE,
        target,
      });
    });
  };
};

test('catches up with a long scroll without skipping the merger', () => {
  const play = toPlayer();

  play(0, 0.1);

  const moments = play(LASTS, 12);
  const steps = moments.slice(1).map(({ reached }, index) => {
    return reached - moments[index].reached;
  });

  assert.equal(moments.at(-1)?.reached, LASTS);
  assert.ok(Math.max(...steps) <= 14 * FRAME + 1e-9);
  assert.ok(Math.min(...steps) >= 0);
});

test('runs back to the words, and waits for the grains to land', () => {
  const play = toPlayer();

  play(0, 0.1);
  play(orbit.MERGER, 6);

  const back = play(0, 8);
  const home = back.find(({ held }) => {
    return held < 0;
  });

  assert.ok(home?.rewinding);
  assert.ok(home.landed > 0);
  assert.equal(back.at(-1)?.landed, 0);
});

test('opens where the page was left, once the hole has formed', () => {
  const [first] = toPlayer()(LASTS, FRAME);

  assert.ok(first.begins);
  assert.equal(first.reached, LASTS);
});

test('turns the view toward the mouse, and eases there', () => {
  const play = toPlayer();

  play(0, 0.1);

  const rests = play(4, 4).at(-1)!;
  const [first, ...rest] = play(4, 3, { x: 1, y: 1 });
  const turned = ({ facing: [x, y] }: typeof first) => {
    return Math.atan2(y, x);
  };

  assert.ok(Math.abs(turned(first) - turned(rests)) < 0.02);
  assert.ok(Math.abs(turned(rest.at(-1)!) + 0.35) < 0.01);
  assert.ok(rest.at(-1)!.tilt[0] > rests.tilt[0]);
  assert.deepEqual(rest.at(-1)!.hole, rests.hole);
});

test('never jumps, forward or back, however long it rests near the planet', () => {
  const play = toPlayer();

  play(0, 0.1);

  const moments = [
    ...play(LASTS, 12),
    ...play(LASTS, 7.3),
    ...play(0, 12),
  ].filter(({ held }) => {
    return held > 0;
  });
  const turns = moments.slice(1).map(({ facing: [x, y] }, index) => {
    const [fromX, fromY] = moments[index].facing;

    return Math.hypot(x - fromX, y - fromY);
  });

  assert.ok(Math.max(...turns) < 0.25, String(Math.max(...turns)));
});
