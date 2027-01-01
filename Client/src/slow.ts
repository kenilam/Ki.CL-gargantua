import * as growth from './growth';
import * as orbit from './orbit';

/*
 * Once the hole has grown, the story goes into slow motion, for the gas and the planet alike. At the merger's pace the
 * planet would go round in about a second and a half. First it's slow enough to follow, and then, as the view goes down
 * to the planet, slow enough that the stars drift past: about a minute a lap. Seconds after the merger.
 */
const STAGES = [
  { after: 3.5 + growth.LASTS, lasts: 2.5, to: 0.25 },
  { after: 10 + growth.LASTS, lasts: 7, to: 0.1 },
];

/** How much of a second passes for the gas and the planet in one, `seconds` into the story. */
const toRate = (seconds: number) => {
  return STAGES.reduce((rate, { after, lasts, to }) => {
    const share = Math.min(
      1,
      Math.max(0, (seconds - orbit.MERGER - after) / lasts)
    );

    return rate * (1 + (to - 1) * share * share * (3 - 2 * share));
  }, 1);
};

/** Seconds after the merger when the pace is steady. */
const STEADY = STAGES[1].after + STAGES[1].lasts;

export { STEADY, toRate };
