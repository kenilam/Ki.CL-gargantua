import * as growth from 'gargantua/growth';
import * as orbit from 'gargantua/orbit';

import { LASTS } from './timeline';

/** The last of the scroll holds the end, so it can be read before the page moves on. */
const PLAYS = 0.94;

/** The seconds right after the merger hold three chapters, so each takes this many times the scroll of the others. */
const SLOWS = {
  from: orbit.MERGER,
  times: 2.5,
  to: orbit.MERGER + growth.LASTS + 7,
};

/** How much of `seconds` falls in the slow part. */
const toSlow = (seconds: number) => {
  return Math.min(SLOWS.to, Math.max(SLOWS.from, seconds)) - SLOWS.from;
};

/** How much scroll it takes to get `seconds` into the story, counted in seconds of the usual pace. */
const toLength = (seconds: number) => {
  return seconds + toSlow(seconds) * (SLOWS.times - 1);
};

/** How far into the story a `share` of the scroll is, in seconds. */
const toStory = (share: number) => {
  const length = Math.min(1, Math.max(0, share / PLAYS)) * toLength(LASTS);
  const past = length - SLOWS.from;
  const slow = (SLOWS.to - SLOWS.from) * SLOWS.times;

  if (past <= 0) {
    return length;
  }

  return past < slow ? SLOWS.from + past / SLOWS.times : SLOWS.to + past - slow;
};

/** What share of the scroll it takes to get `seconds` into the story. */
const toShare = (seconds: number) => {
  return (toLength(seconds) / toLength(LASTS)) * PLAYS;
};

/** How far into the story the page is scrolled, in seconds, from how far `track` has gone past the part of it that stays. */
const toTarget = (track: HTMLElement | null) => {
  const stays = track?.firstElementChild;

  if (!track || !stays) {
    return 0;
  }

  const whole = track.getBoundingClientRect();
  const part = stays.getBoundingClientRect();
  const room = whole.height - part.height;
  /* Whole pixels, since a page's own layout can leave a fraction of one. */
  const gone = Math.round(part.top - whole.top);

  return toStory(room > 0 ? gone / room : 0);
};

export { toShare, toStory, toTarget };
