/*
 * The paths light takes past a hole that doesn't spin, in its own GM/c². `psi` is the angle at the hole between a grain
 * and the viewer: 0 in front, π straight behind, and past π for light that went round the other side.
 */

/** A path that comes closer than this to straight at the hole ends in it: the radius of its shadow. */
const SHADOW = Math.sqrt(27);

/** The table's sides: distance from the hole, evenly in its logarithm, and angle. */
const DISTANCES = 128;
const ANGLES = 256;
const NEAREST = 2;
const FURTHEST = 120;

/** Paths followed, and the steps taken from one angle of the table to the next. */
const PATHS = 900;
const STEPS = 6;

const toDistance = (place: number): number => {
  return NEAREST * (FURTHEST / NEAREST) ** (place / (DISTANCES - 1));
};

/** Closest together at the shadow's edge, where a hair's difference sends light round the hole again. */
const toAims = (): number[] => {
  const half = PATHS / 2;

  return Array.from({ length: PATHS }, (_, path) => {
    if (path < half) {
      return SHADOW * (1 - 10 ** ((-6 * (path + 0.02)) / half));
    }

    return SHADOW * (1 + 10 ** (-6 + (7.5 * (path - half)) / half));
  });
};

/** How far from the hole a path aimed to miss it by `aim` is at each angle: 0 once it's inside, Infinity once it has left. */
const follow = (aim: number): Float64Array => {
  const distances = new Float64Array(ANGLES).fill(Infinity);
  const step = (2 * Math.PI) / (ANGLES - 1) / STEPS;
  const pull = (u: number) => {
    return 3 * u * u - u;
  };
  let u = 0;
  let slope = 1 / aim;

  for (let angle = 1; angle < ANGLES; angle += 1) {
    for (let part = 0; part < STEPS; part += 1) {
      const middle = u + (slope * step) / 2;
      const turned = slope + (pull(u) * step) / 2;

      u += turned * step;
      slope += pull(middle) * step;

      if (u >= 1 / NEAREST) {
        return distances.fill(0, angle);
      }

      if (u <= 0) {
        return distances;
      }
    }

    distances[angle] = 1 / u;
  }

  return distances;
};

/** For a grain at each distance and angle, how far from the hole the viewer sees it. */
const toTable = (): Float32Array => {
  const aims = toAims();
  const paths = aims.map(follow);
  const table = new Float32Array(DISTANCES * ANGLES);

  for (let angle = 1; angle < ANGLES; angle += 1) {
    let path = 0;

    for (let place = 0; place < DISTANCES; place += 1) {
      const distance = toDistance(place);

      while (path < PATHS - 1 && paths[path][angle] < distance) {
        path += 1;
      }

      const far = paths[path][angle];
      const near = path ? paths[path - 1][angle] : 0;
      const share =
        Number.isFinite(far) && far > near
          ? Math.min(1, (distance - near) / (far - near))
          : 0;
      const before = path ? aims[path - 1] : 0;

      table[angle * DISTANCES + place] = before + (aims[path] - before) * share;
    }
  }

  return table;
};

export { ANGLES, DISTANCES, FURTHEST, NEAREST, SHADOW, toDistance, toTable };
