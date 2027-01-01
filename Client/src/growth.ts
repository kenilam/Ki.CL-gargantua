import * as debris from './debris';
import * as orbit from './orbit';

/*
 * How a small hole becomes a supermassive one: in the middle of a galaxy it swallows gas for hundreds of millions of
 * years. Here the view draws back until the galaxy is in view and the hole a speck in its light, and then goes into the
 * middle, where the hole is large. What comes after in the story waits for it.
 */

/** Seconds from the merger until the view draws back, and how long that and the growing take. */
const BACK = { after: 5.9 + debris.LASTS, lasts: 1.5 };
const GROWS = { after: 7.6 + debris.LASTS, lasts: 3 };

/** Seconds this and the cloud before it add to the story. */
const LASTS = 4.5 + debris.LASTS;

/** How large the hole looks at its smallest, as a share of its size before and after. */
const LEAST = 0.05;

/** How much larger the galaxy gets as the view goes into it, and before it's drawn back from. */
const INTO = 9;

const toShare = (
  seconds: number,
  { after, lasts }: { after: number; lasts: number }
) => {
  const share = Math.min(
    1,
    Math.max(0, (seconds - orbit.MERGER - after) / lasts)
  );

  return share * share * (3 - 2 * share);
};

/** The hole's size, and how much of the galaxy shows and its size, `seconds` into the story. */
const at = (seconds: number) => {
  const back = toShare(seconds, BACK);
  const grown = toShare(seconds, GROWS);
  const comes = toShare(seconds, { after: BACK.after + 0.3, lasts: 1.1 });
  const ends = toShare(seconds, { after: GROWS.after + 1.5, lasts: 1.3 });

  return {
    scale: LEAST ** (back - grown),
    shown: comes * (1 - ends),
    wide: INTO ** (1 - back + grown),
  };
};

export { LASTS, at };
