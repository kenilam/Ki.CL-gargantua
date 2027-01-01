import { CHAPTERS } from './chapters';

/** Where the story waits at the top of the page and on each chapter, in seconds. */
const RESTS = [
  0,
  ...CHAPTERS.map(({ rests }) => {
    return rests;
  }),
];

/**
 * How far into the story a `share` of the scroll is, in seconds. The top and each chapter are the same way apart,
 * however long the story takes between them.
 */
const toStory = (share: number) => {
  const place = Math.min(1, Math.max(0, share)) * (RESTS.length - 1);
  const last = Math.min(Math.floor(place), RESTS.length - 2);

  return RESTS[last] + (RESTS[last + 1] - RESTS[last]) * (place - last);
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

export { RESTS, toStory, toTarget };
