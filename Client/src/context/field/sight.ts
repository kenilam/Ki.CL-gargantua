import * as planet from 'gargantua/planet';

type View = { facing: number; near: number; tilt: number };

/** From any further than this the page looks the same. */
const FURTHEST = 1000;

const STEPS = 100;
const HALVINGS = 48;

/**
 * One over how far from the hole light is after going `round` it, when it's followed back from a viewer at one over
 * `start`, `aim` away from straight at the hole (Schwarzschild).
 */
const follow = (start: number, aim: number, round: number) => {
  const step = round / STEPS;
  const bend = (u: number) => {
    return 3 * u * u - u;
  };
  let u = start;
  let speed = (start * Math.sqrt(1 - 2 * start)) / Math.tan(aim);

  for (let i = 0; i < STEPS; i += 1) {
    const half = speed + (bend(u) * step) / 2;

    u += half * step;

    if (u <= 0 || u >= 0.5) {
      return u <= 0 ? 0 : 0.5;
    }

    speed = half + (bend(u) * step) / 2;
  }

  return u;
};

/** How far from the middle of the hole the viewer sees what is `round` from it and at one over `end`. */
const toAim = (start: number, end: number, round: number) => {
  let low = 0;
  let high = Math.PI;

  for (let i = 0; i < HALVINGS; i += 1) {
    const aim = (low + high) / 2;

    if (follow(start, aim, round) > end) {
      low = aim;
    } else {
      high = aim;
    }
  }

  return (low + high) / 2;
};

/** A planet's width over the hole's pull across it is small, so its picture is stretched evenly. This is where that stops. */
const MOST_STRETCH = 100;

/**
 * `to` is from the viewer to where the planet is seen, in GM/c²: to the right, down, and back from the hole. `stretch` is
 * how many times longer the bent light makes it, away from the hole and round it.
 */
const toSight = (
  { facing, near, tilt }: View,
  { distance, x, y }: NonNullable<ReturnType<typeof planet.at>>
) => {
  const off = 1 / Math.max(near, 1 / FURTHEST);
  const [sin, cos] = [Math.sin(tilt), Math.cos(tilt)];
  const across = x * Math.cos(facing) + y * Math.sin(facing);
  const ahead = y * Math.cos(facing) - x * Math.sin(facing);
  const down = -ahead * cos;
  const beside = Math.hypot(across, down);
  const along = off + ahead * sin;
  const round = Math.atan2(beside, -ahead * sin);
  const aim = toAim(1 / off, 1 / distance, round);
  /* A step toward the hole is longer than it looks in these coordinates. */
  const length = Math.hypot(beside, along / Math.sqrt(1 - 2 / off));

  /* The same light a little further round, and a little further out. */
  const little = Math.min(0.01 * length, 0.05);
  const byRound =
    (toAim(1 / off, 1 / distance, round + little / distance) - aim) / little;
  const byDistance =
    ((toAim(1 / off, 1 / (distance + little), round) - aim) / little) *
    Math.sqrt(1 - 2 / distance);

  return {
    stretch: [
      length * Math.hypot(byRound, byDistance),
      Math.min(MOST_STRETCH, (length * Math.sin(aim)) / beside),
    ],
    to: [
      (Math.sin(aim) * length * across) / beside,
      (Math.sin(aim) * length * down) / beside,
      -Math.cos(aim) * length,
    ],
  };
};

export { toAim, toSight };
