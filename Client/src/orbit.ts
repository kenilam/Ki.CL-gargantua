/*
 * Lengths are in GM/c² of the pair's total mass, the unit relativity uses: a hole's horizon is 2 of its own.
 * Times are seconds on screen.
 */

/** In solar masses. */
const MASSES = [1.75, 1] as const;

/** GM/c³ of one solar mass, in seconds. */
const SOLAR_SECONDS = 4.925491e-6;

/** How much slower than real the merger plays. */
const SLOWDOWN = 2400;

/** The gap the story starts with, wide enough for each hole to have a disk of its own. */
const START = 15;

/**
 * Closer than this the pair is as the equations give it. Further apart it circles somewhat faster than it would, and
 * closes in much faster, or the story would take minutes. It still speeds up all the way in.
 */
const TRUE = 4;

/** The gap at which the two horizons touch. */
const TOUCH = 2;

/** How quickly what is left of the gap closes after that, in GM/c³. */
const CLOSING = 14;

/** The new hole's wobble, for a spin near 0.65: its turn and its fading, per GM/c³. */
const RING = { decay: 0.0815, turn: 0.26 };

const TOTAL = MASSES[0] + MASSES[1];
const SHARES = [MASSES[0] / TOTAL, MASSES[1] / TOTAL] as const;
const RATIO = SHARES[0] * SHARES[1];

/** How fast the merged hole spins, from 0 to 1, when neither of the two did: a fit to simulated mergers (Barausse and Rezzolla 2009). */
const SPIN =
  2 * Math.sqrt(3) * RATIO - 3.5171 * RATIO ** 2 + 2.5763 * RATIO ** 3;

/** Where light can no longer leave a hole with that spin. */
const toHorizon = (spin: number): number => {
  return 1 + Math.sqrt(1 - spin ** 2);
};

/**
 * The innermost stable orbit round a hole with that spin (Bardeen, Press and Teukolsky 1972). Further out, gravity and
 * a grain's speed balance and it keeps circling. Further in, no speed is enough.
 */
const toStable = (spin: number): number => {
  const first =
    1 + Math.cbrt(1 - spin ** 2) * (Math.cbrt(1 + spin) + Math.cbrt(1 - spin));
  const second = Math.sqrt(3 * spin ** 2 + first ** 2);

  return 3 + second - Math.sqrt((3 - first) * (3 + first + 2 * second));
};

/** Seconds on screen that light takes to cross one GM/c². */
const UNIT = TOTAL * SOLAR_SECONDS * SLOWDOWN;

/** Seconds between two steps of the worked-out orbit. */
const STEP = 1 / 960;

/**
 * The pair's path until the horizons touch: its turn from its gap (Kepler), and its gap from the energy its waves carry
 * away (Peters 1964).
 */
const toPath = () => {
  const path = [{ gap: START, phase: 0 }];

  for (let last = path[0]; last.gap > TOUCH; last = path[path.length - 1]) {
    const { gap, phase } = last;
    const wide = Math.max(1, gap / TRUE);
    const time = (STEP / UNIT) * wide ** 0.5;

    path.push({
      gap: gap - ((64 * RATIO) / (5 * gap ** 3)) * wide ** 2.1 * time,
      phase: phase + time / gap ** 1.5,
    });
  }

  return path;
};

const PATH = toPath();
const TURNED = PATH[PATH.length - 1].phase;

/** When the two become one. */
const MERGER = (PATH.length - 1) * STEP;

/** The orbit `seconds` into the story. `strain` is the wave it sends out then, 1 at the merger. */
const at = (seconds: number) => {
  if (seconds >= MERGER) {
    const since = (seconds - MERGER) / UNIT;

    return {
      gap: TOUCH * Math.exp(-since / CLOSING),
      merged: true,
      phase: TURNED + since * RING.turn,
      strain: Math.exp(-since * RING.decay),
    };
  }

  const place = Math.max(seconds, 0) / STEP;
  const low = Math.min(Math.floor(place), PATH.length - 2);
  const share = place - low;
  const gap = PATH[low].gap + (PATH[low + 1].gap - PATH[low].gap) * share;

  return {
    gap,
    merged: false,
    phase: PATH[low].phase + (PATH[low + 1].phase - PATH[low].phase) * share,
    strain: Math.min(1, TOUCH / gap),
  };
};

export { MASSES, MERGER, SHARES, SPIN, UNIT, at, toHorizon, toStable };
