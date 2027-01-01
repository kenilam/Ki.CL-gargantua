import * as debris from 'gargantua/debris';
import * as growth from 'gargantua/growth';
import * as orbit from 'gargantua/orbit';

import * as camera from './camera';

/**
 * When each chapter's words are on the page, in seconds into the story. Between two of them the page has none. `rests`
 * is where the scroll stops for it.
 */
const CHAPTERS = [
  {
    from: 3.2,
    id: 'neutron_stars',
    rests: orbit.MERGER - 4,
    to: orbit.MERGER - 1.6,
  },
  {
    from: orbit.MERGER + 0.3,
    id: 'kilonova',
    rests: orbit.MERGER + 2.2,
    to: orbit.MERGER + 3.3,
  },
  {
    from: orbit.MERGER + debris.LASTS + 0.9,
    id: 'black_hole',
    rests: orbit.MERGER + debris.LASTS + 2.1,
    to: orbit.MERGER + debris.LASTS + 2.7,
  },
  {
    from: orbit.MERGER + debris.LASTS + 3.3,
    id: 'gamma_rays',
    rests: orbit.MERGER + debris.LASTS + 4.6,
    to: orbit.MERGER + debris.LASTS + 5.9,
  },
  {
    from: orbit.MERGER + debris.LASTS + 7.3,
    id: 'supermassive',
    rests: orbit.MERGER + debris.LASTS + 7.6,
    to: orbit.MERGER + debris.LASTS + 10.6,
  },
  {
    from: orbit.MERGER + growth.LASTS + 7.6,
    id: 'gargantua',
    rests: orbit.MERGER + growth.LASTS + 10,
    to: orbit.MERGER + growth.LASTS + 15.6,
  },
  {
    from: camera.RESTS,
    id: 'planet',
    rests: camera.RESTS + 0.5,
    to: Infinity,
  },
] as const;

/** Seconds the grains take to spell a chapter's words, and to be drawn back into the scene. */
const TELLS = { in: 1.5, out: 1 };

/** How much of that time the grains are in flight, and when the letters begin to turn solid. */
const FLIES = 0.8;
const SOLID = 0.7;

const NONE = -1;

const clamp = (value: number) => {
  return Math.min(1, Math.max(0, value));
};

/** The chapter at `reached` seconds into the story, or NONE. */
const toChapter = (reached: number) => {
  return CHAPTERS.findIndex(({ from, to }) => {
    return reached >= from && reached < to;
  });
};

/**
 * Which chapter's words are out and how far they have come, by the clock, so they're whole wherever the scroll rests.
 * One chapter's words are gone before the next one's come.
 */
const createTeller = () => {
  let chapter = NONE;
  let told = 0;

  return ({
    at,
    delta,
    ready,
    still,
  }: {
    at: number;
    delta: number;
    /** The chapter whose words the grains have been given. */
    ready: number;
    still: boolean;
  }) => {
    const wanted = at < 0 ? NONE : toChapter(at);

    if (wanted !== chapter) {
      told = still ? 0 : clamp(told - delta / TELLS.out);
      chapter = told > 0 ? chapter : wanted;
    } else if (chapter !== NONE && ready === chapter) {
      told = still ? 1 : clamp(told + delta / TELLS.in);
    }

    return {
      chapter,
      /** How far the grains have flown to the words, and how much of those is solid. */
      flown: clamp(told / FLIES),
      solid: clamp((told - SOLID) / (1 - SOLID)),
      told,
    };
  };
};

export { CHAPTERS, NONE, createTeller, toChapter };
