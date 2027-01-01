import * as growth from './growth';
import * as orbit from './orbit';
import { STEADY, toRate } from './slow';

/*
 * Miller's planet, from the film Interstellar. There it circles its hole about as close as anything can without falling
 * in, so here it does the same round this one. Lengths are in GM/c².
 */

/**
 * Its radius in GM/c². The film gives it 1.3 times the Earth's gravity, which a world as dense as the Earth has at 1.3
 * times its radius, and its hole 100 million times the Sun's mass.
 */
const RADIUS = (1.3 * 6_371) / (1e8 * 1.4766);

/** Seconds from the merger until it comes into view, once the hole has settled. */
const AFTER = 3.8 + growth.LASTS;

/** Seconds it takes to reach its orbit. */
const ARRIVAL = 7;

/** Beyond the edge of the page. */
const START = 60;

const STEP = 1 / 120;

const CLOSEST = orbit.toStable(orbit.SPIN);

/** How far it turns in a second on that orbit (Bardeen, Press and Teukolsky 1972). */
const PACE = 1 / (orbit.UNIT * (CLOSEST ** 1.5 + orbit.SPIN));

const toDistance = (seconds: number) => {
  const left = 1 - Math.min(1, Math.max(0, seconds / ARRIVAL));

  return CLOSEST + (START - CLOSEST) * left ** 3;
};

/** How far it turns in a second, `since` it came into view. It goes slower the further out it is. */
const toPace = (since: number) => {
  return (
    PACE *
    (CLOSEST / toDistance(since)) ** 0.75 *
    toRate(orbit.MERGER + AFTER + since)
  );
};

/** How far it has turned at each step until its pace is steady. */
const TURNS = Array.from({
  length: Math.round((STEADY - AFTER) / STEP),
}).reduce<number[]>(
  (turns, _, step) => {
    turns.push(turns[step] + toPace(step * STEP) * STEP);

    return turns;
  },
  [0]
);

/** Where it is in the disk's plane, `seconds` into the story and `ahead` by what it turned while that stood still. Null until it's due. */
const at = (seconds: number, ahead = 0) => {
  const since = seconds - orbit.MERGER - AFTER;

  if (since < 0) {
    return null;
  }

  const last = TURNS.length - 1;
  const step = Math.min(last, Math.floor(since / STEP));
  const turn = TURNS[step] + toPace(since) * (since - step * STEP) + ahead;
  const distance = toDistance(since);

  return {
    distance,
    since,
    turn,
    x: -Math.cos(turn) * distance,
    y: -Math.sin(turn) * distance,
  };
};

export { ARRIVAL, CLOSEST, RADIUS, at, toPace };
