import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CHAPTERS, NONE, createTeller } from './chapters';

const FRAME = 1 / 60;

/** Stays at one moment of the story for some seconds, with the words handed over as soon as they're asked for. */
const toReader = () => {
  const tell = createTeller();
  let ready = NONE;

  return (at: number, seconds: number) => {
    return Array.from({ length: Math.round(seconds / FRAME) }, () => {
      const moment = tell({ at, delta: FRAME, ready, still: false });

      ready = moment.chapter;

      return moment;
    });
  };
};

test('spells each chapter whole while the scroll rests in it', () => {
  const read = toReader();

  CHAPTERS.forEach(({ from }, chapter) => {
    const last = read(from + 0.1, 3).at(-1)!;

    assert.equal(last.chapter, chapter);
    assert.equal(last.solid, 1);
  });
});

test('takes one chapter away before the next one comes', () => {
  const read = toReader();

  read(CHAPTERS[1].from, 3);

  const moments = read(CHAPTERS[2].from, 3);
  const turns = moments.findIndex(({ chapter }) => {
    return chapter === 2;
  });

  assert.ok(turns > 0);
  assert.equal(moments[turns].told, 0);
});

test('keeps the words until the next chapter begins', () => {
  const read = toReader();

  CHAPTERS.slice(1).forEach(({ from }, chapter) => {
    const last = read(from - 0.01, 3).at(-1)!;

    assert.equal(last.chapter, chapter);
    assert.equal(last.solid, 1);
  });
});

test('has no words before the first chapter', () => {
  assert.equal(toReader()(CHAPTERS[0].from - 0.1, 2).at(-1)?.chapter, NONE);
});

test('waits for the words before the grains leave', () => {
  const tell = createTeller();
  const moment = [0, 1, 2].map(() => {
    return tell({
      at: CHAPTERS[0].from,
      delta: 1,
      ready: NONE,
      still: false,
    });
  })[2];

  assert.equal(moment.chapter, 0);
  assert.equal(moment.told, 0);
});
