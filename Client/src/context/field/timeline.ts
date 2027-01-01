import * as debris from 'gargantua/debris';
import * as growth from 'gargantua/growth';
import * as orbit from 'gargantua/orbit';

import * as planet from 'gargantua/planet';
import { toRate } from 'gargantua/slow';

import * as camera from './camera';
import { createTeller } from './chapters';
import { toSight } from './sight';

/** With less motion each half of the cross-fade takes this long. */
const FADE = 0.25;

/** Well after the merger, when the disk has settled. */
const SETTLED = 60;

/** How quickly the view turns to where the mouse has it, as in the scenes of the blog. */
const EASES = 2.5;

/** Where the hole opens, as shares of the page. */
const OPENS = { x: 0.54, y: 0.4 };

/**
 * How the story catches up with the scroll: how much of the gap it closes in a second, and how quickly it changes speed.
 * `on` and `back` are the seconds of it that pass in one, which grow with the gap by `far`, up to `most`.
 */
const CATCH_UP = { back: 6, far: 0.6, most: 14, on: 2.5, share: 2.5, turns: 9 };

/** Close enough to the scroll to stand still, in seconds. */
const THERE = 0.01;

/** Seconds a grain takes to fly home, before its letter is solid again. */
const LANDS = 1.2;

/** With less motion the picture changes once the scroll is this far into the story, in seconds. */
const TURNS = 8;

/** The merger, from the shadows touching to one round hole, in seconds before and after it. */
const GROW = { from: 1.6, to: 2.2 };

/**
 * How the disk is seen, in degrees from its axis: from above while the holes circle, so their orbit shows, and almost
 * from its edge once there's one, where the bent light shows. And how far its long side falls to the right.
 */
const ABOVE = { roll: 20, tilt: 58 };
const EDGE = { roll: 9, tilt: 81 };
const SINK = { from: 1 + debris.LASTS, to: 4.5 + debris.LASTS };

/** Everything falls to one point first. Seconds before two holes part there, and how long that takes. */
const PART = { after: 0.35, lasts: 1.5 };

/** Seconds before the holes show, and how long they grow on what they gather. */
const FORM = { after: 0.5, lasts: 2.6 };

type Point = { x: number; y: number };

const clamp = (value: number) => {
  return Math.min(1, Math.max(0, value));
};

const ease = (value: number) => {
  const share = clamp(value);

  return share * share * (3 - 2 * share);
};

/** Where each hole is in the disk's plane, and its mass. The second gives its mass to the first as they merge. */
const toHoles = (held: number, grown: number) => {
  const { gap: apart, phase } = orbit.at(held);
  const parted = ease((held - PART.after) / PART.lasts);
  const gap = apart * parted * (1 - grown);
  const [heavy, light] = orbit.SHARES;
  const x = Math.cos(phase) * gap;
  const y = Math.sin(phase) * gap;

  return [
    x * light,
    y * light,
    heavy + light * grown,
    -x * heavy,
    -y * heavy,
    light * (1 - grown),
  ];
};

const toSpan = (held: number, { from, to }: { from: number; to: number }) => {
  return ease((held - orbit.MERGER + from) / (from + to));
};

const toAngle = (degrees: number) => {
  const angle = (degrees * Math.PI) / 180;

  return [Math.cos(angle), Math.sin(angle)];
};

/**
 * What has happened by now. The scroll says how far into the story to be, and this plays toward it, forward or back.
 * `still` is for a visitor who asked for less motion, and `settled` starts at the end, beside the planet.
 */
const createTimeline = ({
  settled,
  still,
}: {
  settled: boolean;
  still: boolean;
}) => {
  let started = false;
  let reached = 0;
  let pace = 0;
  let presence = 0;
  let rewinding = false;
  let holes = toHoles(0, 0);
  /** How far the planet has turned beyond what the story gives it, since it never stands still. */
  let ahead = 0;
  let clock = 0;
  /** Where the mouse has the view turned to, from -1 to 1 each way. */
  let lean: Point = { x: 0, y: 0 };
  const tell = createTeller();
  /** How far the story was a moment ago, for as long as a grain takes to land. */
  let recent: { at: number; reached: number }[] = [];

  const play = (target: number, delta: number) => {
    const gap = target - reached;
    const most = Math.min(
      CATCH_UP.most,
      Math.max(
        gap > 0 ? CATCH_UP.on : CATCH_UP.back,
        Math.abs(gap) * CATCH_UP.far
      )
    );
    const wanted = Math.min(most, Math.max(-most, gap * CATCH_UP.share));

    pace += (wanted - pace) * (1 - Math.exp(-delta * CATCH_UP.turns));

    const next = reached + pace * delta;

    if (Math.abs(gap) < THERE || (target - next) * gap < 0) {
      pace = 0;

      return target;
    }

    return Math.max(0, next);
  };

  const fade = (target: number, delta: number) => {
    const shows = target > TURNS;

    presence = clamp(presence + ((shows ? 1 : -1) * delta) / FADE);

    return presence > 0 ? SETTLED : 0;
  };

  const turnAhead = (story: number, delta: number, turned: number) => {
    const place = planet.at(reached);

    if (!place) {
      return 0;
    }

    /* While the view swings round to the planet, the two keep to the story, or the view would chase it. */
    const free = (1 - 2 * turned) ** 4;
    const next = ahead + (delta - story) * planet.toPace(place.since) * free;

    /* Whole laps don't show while the view isn't swinging, and without them it takes the short way. */
    return turned === 0 || turned === 1
      ? next - 2 * Math.PI * Math.round((camera.BEARING + next) / (2 * Math.PI))
      : next;
  };

  return {
    advance: ({
      delta,
      pointer,
      ready,
      size,
      target,
    }: {
      delta: number;
      pointer: Point;
      /** The chapter whose words the grains have been given. */
      ready: number;
      size: { height: number; width: number };
      target: number;
    }) => {
      const from = reached;
      const faded = presence;
      /* A page opened partway down starts there, if the hole has formed by then. */
      const jumps = settled || (!started && target > orbit.MERGER + GROW.to);

      if (still && !settled) {
        reached = fade(target, delta);
      } else if (jumps) {
        reached = settled ? SETTLED : target;
      } else {
        reached = play(target, delta);
      }

      const begins =
        still && !settled ? !faded && presence > 0 : jumps && !started;
      const story = begins || still ? 0 : reached - from;

      started = true;
      presence = settled ? 1 : presence;
      rewinding = story ? story < 0 : rewinding;
      clock += delta;
      recent = [
        ...recent.filter(({ at }) => {
          return clock - at < LANDS;
        }),
        { at: clock, reached },
      ];

      const eased = still || settled ? 0 : 1 - Math.exp(-delta * EASES);

      lean = {
        x: lean.x + (pointer.x - lean.x) * eased,
        y: lean.y + (pointer.y - lean.y) * eased,
      };

      const press = {
        x: size.width * OPENS.x,
        y: size.height * OPENS.y,
      };

      const formed = ease((reached - FORM.after) / FORM.lasts);
      const grown = toSpan(reached, GROW);
      const sunk = toSpan(reached, SINK);
      const seenFrom = {
        roll: ABOVE.roll + (EDGE.roll - ABOVE.roll) * sunk,
        tilt: ABOVE.tilt + (EDGE.tilt - ABOVE.tilt) * sunk,
      };
      ahead = still
        ? 0
        : turnAhead(story, delta, camera.at(reached, seenFrom).turned);

      const view = camera.at(reached, seenFrom, ahead, lean);
      const place = planet.at(reached, ahead);
      const toPlace = (along: 'x' | 'y', { x, y }: Point) => {
        const [at, whole] = along === 'x' ? [x, size.width] : [y, size.height];

        return at + (whole * camera.PLACE[along] - at) * view.share;
      };
      const rate = toRate(reached);
      const before = begins ? toHoles(reached, grown) : holes;

      holes = toHoles(reached, grown);

      return {
        begins,
        close: view.close,
        /** How long the gas moves for: no less than the time that passes, and as long as the story does when it's catching up. */
        delta: Math.max(delta, Math.abs(story)) * rate,
        drawn: view.drawn,
        chapter: tell({ at: settled ? -1 : reached, delta, ready, still }),
        facing: [Math.cos(view.facing), Math.sin(view.facing)],
        formed,
        grown,
        debris: debris.at(reached),
        growth: growth.at(reached),
        held: reached > 0 ? reached : -1,
        hole: {
          x: toPlace('x', press),
          y: toPlace('y', press),
        },
        holes,
        /** Letters that came loose later than this are solid. Going back, it waits for their grains. */
        landed: Math.max(
          ...recent.map((moment) => {
            return moment.reached;
          })
        ),
        /** How far each hole went in this frame. */
        moved: [0, 1, 3, 4].map((place) => {
          return holes[place] - before[place];
        }),
        near: view.near,
        presence,
        /** How much of a second passes for the gas in one. */
        rate,
        /** The words come loose from here outward. */
        press,
        reached,
        rewinding,
        roll: toAngle(view.roll),
        /** The planet, where its light comes from. */
        sight: place && {
          ...place,
          ...toSight({ ...view, tilt: (view.tilt * Math.PI) / 180 }, place),
        },
        tilt: toAngle(view.tilt),
        zoom: view.zoom,
      };
    },
    /** Seconds of the story, or of the gas turning, that pass in one. */
    pace: () => {
      return Math.max(1, Math.abs(pace));
    },
  };
};

export { SETTLED, createTimeline };
export type { Point };
