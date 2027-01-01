/** Frames measured before a count is judged. */
const FRAMES = 40;

/** Slower than this, in milliseconds, and fewer grains are tried. */
const SLOW = 20;

/** A lower count has to be at least this much faster to be kept. */
const GAIN = 0.9;

const FEWEST = 60_000;

/**
 * Finds how many grains the device can draw. A screen held to 30 frames a second, as in a phone's low power mode,
 * looks like a slow device, so the count only goes down when that makes the frames faster.
 */
const createPace = (most: number) => {
  let count = most;
  let frames: number[] = [];
  let last: { count: number; median: number } | null = null;
  let settled = false;

  return {
    count: () => {
      return count;
    },
    note: (milliseconds: number) => {
      if (settled) {
        return;
      }

      frames.push(milliseconds);

      if (frames.length < FRAMES) {
        return;
      }

      const median = frames.sort((a, b) => {
        return a - b;
      })[FRAMES / 2];

      frames = [];

      if (last && median > last.median * GAIN) {
        count = last.count;
        settled = true;

        return;
      }

      if (median <= SLOW || count <= FEWEST) {
        settled = true;

        return;
      }

      last = { count, median };
      count = Math.max(FEWEST, Math.round(count / 2));
    },
  };
};

export { createPace };
