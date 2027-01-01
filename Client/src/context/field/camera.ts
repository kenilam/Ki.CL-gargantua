import * as growth from 'gargantua/growth';
import * as orbit from 'gargantua/orbit';
import * as planet from 'gargantua/planet';

/**
 * Seconds from the merger until each part of the way to the planet, and how long it takes. The view comes in toward the
 * hole and waits there while the planet passes behind it, where the bent light stretches it. As the planet comes round
 * to the front the view turns with it, comes up beside it, and goes down.
 */
const APPROACH = { after: 5 + growth.LASTS, lasts: 3.5 };
const TURN = { after: 13.2 + growth.LASTS, lasts: 3.4 };
const JOIN = { after: 13.6 + growth.LASTS, lasts: 3.4 };
const DESCENT = { after: 16 + growth.LASTS, lasts: 5 };

/** How much of the way in the view waits at. */
const WAITS = 0.45;

/** Where the mouse has the view, from -1 to 1 each way. */
type Lean = { x: number; y: number };

type Place = { ahead: number; inward: number; up: number };

/**
 * From the planet's middle: toward the hole, ahead on its path, and up. First in GM/c², beside the disk, and last in
 * planet radii, in a low orbit from where its horizon crosses the page and the hole stands over it.
 */
const BESIDE: Place = { ahead: 0.5, inward: -0.9, up: 1 };
const LOW: Place = { ahead: 0.44, inward: 0.46, up: 1.02 };

const ROLL = -9;

/** How much the view is zoomed in while it waits and at the end, and where on the page the hole ends up, as shares of its width and height. */
const ZOOM = { ends: 2, waits: 2.9 };
const PLACE = { x: 0.56, y: 0.37 };

/**
 * How far the mouse turns the view round the hole at most, each way: `across` and `up` in radians, as in the scenes of
 * the blog, and `roll` in degrees, since a disk looks the same from every side. Beside the planet it turns round that.
 */
const LEANS = { across: 0.35, roll: 6, up: 0.2 };
const LEANS_LOW = { across: 0.16, up: 0.08 };

/** The view stays above the disk, in radians from its axis. */
const LOWEST = (87 * Math.PI) / 180;

/** How much longer a step toward the hole is than it looks in these coordinates, at the planet. */
const STRETCH = 1 / Math.sqrt(1 - 2 / planet.CLOSEST);

const ease = (value: number) => {
  const share = Math.min(1, Math.max(0, value));

  return share * share * (3 - 2 * share);
};

const toShare = (
  since: number,
  { after, lasts }: { after: number; lasts: number }
) => {
  return ease((since - after) / lasts);
};

const toLength = ({ ahead, inward, up }: Place) => {
  return Math.hypot(ahead, inward, up);
};

/** Where the view is headed, from the planet's middle. The way down is a zoom: each second covers the same share of what's left. */
const toTarget = (sunk: number, lean: Lean): Place => {
  const far = toLength(BESIDE);
  const length = far * ((toLength(LOW) * planet.RADIUS) / far) ** sunk;
  const turned = {
    ahead: (BESIDE.ahead / far) * (1 - sunk) + LOW.ahead * sunk,
    inward: (BESIDE.inward / far) * (1 - sunk) + LOW.inward * sunk,
    up: (BESIDE.up / far) * (1 - sunk) + LOW.up * sunk,
  };
  const scale = length / toLength(turned);
  const side = lean.x * LEANS_LOW.across;
  const over = lean.y * LEANS_LOW.up;
  const ahead = turned.ahead * Math.cos(side) - turned.up * Math.sin(side);
  const risen = turned.up * Math.cos(side) + turned.ahead * Math.sin(side);

  return {
    ahead: ahead * scale,
    inward:
      ((turned.inward * Math.cos(over) - risen * Math.sin(over)) * scale) /
      STRETCH,
    up: (risen * Math.cos(over) + turned.inward * Math.sin(over)) * scale,
  };
};

/** The same place as the hole has it: how far off, how far from the disk's axis, and how far round from the planet. */
const toView = ({ ahead, inward, up }: Place) => {
  const across = planet.CLOSEST - inward;
  const distance = Math.hypot(across, ahead, up);

  return {
    distance,
    round: Math.atan2(ahead, across),
    tilt: Math.acos(up / distance),
  };
};

const toTurn = (seconds: number) => {
  return (planet.at(seconds)?.turn ?? 0) + Math.PI - 1.5 * Math.PI;
};

/** The whole laps to leave out, so the view takes the short way round. */
const LAPS =
  2 *
  Math.PI *
  Math.round(toTurn(orbit.MERGER + TURN.after + TURN.lasts) / (2 * Math.PI));

/** Which way the view faces once it turns with the planet, less whole laps. */
const BEARING = toTurn(orbit.MERGER + TURN.after + TURN.lasts) - LAPS;

/** The view, `seconds` into the story, from the roll and tilt the hole was seen with. Once down, it goes round with the planet. */
const at = (
  seconds: number,
  from: { roll: number; tilt: number },
  ahead = 0,
  lean: Lean = { x: 0, y: 0 }
) => {
  const since = seconds - orbit.MERGER;
  const approached = toShare(since, APPROACH);
  const joined = toShare(since, JOIN);
  const share = WAITS * approached + (1 - WAITS) * joined;
  const turned = toShare(since, TURN);
  const sunk = toShare(since, DESCENT);
  const target = toView(toTarget(sunk, lean));
  /* Beside the planet, going round the hole would leave it behind. */
  const free = 1 - joined;
  const faced = turned
    ? turned * (toTurn(seconds) + ahead + target.round - LAPS)
    : 0;
  const near = share / target.distance;
  const start = (from.tilt * Math.PI) / 180;
  const tilt = Math.min(
    Math.max(LOWEST, target.tilt),
    start + (target.tilt - start) * share - lean.y * LEANS.up * free
  );

  return {
    /** How much of the traced view shows. It's whole before the grains are spread too thin. */
    close: ease(share / 0.3),
    /** How far the grains have been drawn out into bands of light. */
    drawn: ease((share - 0.02) / (WAITS - 0.02)),
    facing: faced - lean.x * LEANS.across * free,
    near,
    roll: from.roll + (ROLL - from.roll) * share + lean.x * LEANS.roll * free,
    share,
    sunk,
    tilt: (tilt * 180) / Math.PI,
    /** How far it has turned to go round with the planet. */
    turned,
    zoom:
      growth.at(seconds).scale *
      ZOOM.waits ** (approached - joined) *
      ZOOM.ends ** joined,
  };
};

/** Seconds into the story when the view has come to rest. */
const RESTS = orbit.MERGER + DESCENT.after + DESCENT.lasts;

export { BEARING, PLACE, RESTS, at };
