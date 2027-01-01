import * as orbit from './orbit';

/*
 * What two neutron stars throw out as they merge: a kilonova. A little of them, a few hundredths of a Sun, leaves at a
 * tenth to a third of the speed of light and glows from the heavy elements made in it. It hides the hole they leave until
 * it has thinned, and what comes after in the story waits for that. Seconds from the merger.
 */

/** Seconds it adds to the story. */
const LASTS = 3.5;

const TOUCH = -0.55;
const THINS = { after: 3.4, lasts: 2.2 };

/** How far out its edge starts and ends, in GM/c², and how soon it gets there. It slows so it stays on the page. */
const EDGE = { ends: 30, starts: 4, turns: 0.6 };

/** The blast wave goes ahead of the cloud and is soon out of view. */
const WAVE = { lasts: 1.5, speed: 34 };

/**
 * How hot it all is, how far out the cloud's edge and the blast wave are, and how much of each can be seen, `seconds`
 * into the story.
 */
const at = (seconds: number) => {
  const since = seconds - orbit.MERGER - TOUCH;

  if (since <= 0) {
    return { front: 0, heat: 0, radius: 0, shown: 0, wave: 0 };
  }

  const gone = Math.min(
    1,
    Math.max(0, (seconds - orbit.MERGER - THINS.after) / THINS.lasts)
  );

  return {
    front: EDGE.starts + WAVE.speed * since,
    heat: Math.min(1, since / 0.12) * Math.exp(-since * 1.7),
    radius:
      EDGE.ends - (EDGE.ends - EDGE.starts) * Math.exp(-since * EDGE.turns),
    shown: Math.min(1, since / 0.15) * (1 - gone) ** 2,
    wave: Math.min(1, since / 0.1) * Math.max(0, 1 - since / WAVE.lasts),
  };
};

export { LASTS, at };
