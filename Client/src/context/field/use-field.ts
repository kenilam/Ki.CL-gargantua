import { useEffect, useRef, useState } from 'react';

// Hooks
import { usePointer } from './use-pointer';

// Context
import { useFieldContext } from './context';

// Utilities
import { NONE } from './chapters';
import { createPace } from './pace';
import { createRenderer, type Write } from './renderer';
import { createTimeline } from './timeline';
import { toTarget } from './to-target';

/** Grains to start from, and the most canvas pixels to one CSS pixel. */
const MOST = 900_000;
const MOST_RATIO = 2;

/** A preview is a backdrop among others, so it's drawn with fewer. */
const PREVIEW_RATIO = 1;

/** Grains to a canvas pixel, so a small page isn't filled in. */
const DENSITY = 0.3;

/** Seconds into the story when every letter has long come loose, so where they belong can change unseen. */
const LOOSE = 7;

/** A frame after a pause is played as if it were this long, in seconds. */
const LONGEST = 1 / 30;

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

type Props = {
  canvas: HTMLCanvasElement | null;
  height: number;
  /** Told when the words' own elements should give way to the grains. */
  onLoose?: (loose: boolean) => void;
  width: number;
};

type Field = {
  resize: (size: { height: number; width: number }) => void;
  write: (write: Write, chapter?: number) => boolean;
};

/**
 * Runs the field on `canvas`. `write` hands it the picture of the words, or of a chapter's, and answers whether the
 * grains could settle on it. `chapter` is the one whose words it needs next.
 */
const useField = ({ canvas, height, onLoose, width }: Props) => {
  const { settled, still, track } = useFieldContext();
  const field = useRef<Field | null>(null);
  const [chapter, setChapter] = useState(NONE);
  const latest = useRef({ onLoose, still });

  latest.current = { onLoose, still };

  /* The page that shows the preview may keep the mouse from it, so a preview follows it anywhere in the window. */
  const pointer = usePointer(
    settled ? window : (canvas?.parentElement ?? null)
  );

  useEffect(() => {
    const renderer = canvas ? createRenderer(canvas, MOST) : null;

    if (!canvas || !renderer) {
      return;
    }

    const reduced = window.matchMedia(REDUCED_MOTION).matches;
    const timeline = createTimeline({ settled, still: reduced });
    const pace = createPace(MOST);
    let frame = 0;
    let last = performance.now();
    /** The gas's time, which slows with the story, and the planet's weather's, which doesn't. */
    let time = 40;
    let clock = time;
    let ready = false;
    let shown = true;
    let resting = true;
    /** Whether the picture to hold has been drawn. */
    let drawn = false;
    /** Whether the grains' places in the words, and in a chapter's, can change without showing. */
    let settles = { chapter: true, words: true };
    let given = NONE;
    let place: 0 | 1 | 2 = 1;
    let size = { height: 0, width: 0 };

    const draw = (now: number) => {
      frame = window.requestAnimationFrame(draw);

      const passed = now - last;

      last = now;

      const holds = drawn && settled && (reduced || latest.current.still);

      if (!ready || !shown || !size.width || holds) {
        return;
      }

      const delta = Math.min(passed / 1000, LONGEST);
      const target = toTarget(track.current);
      const full = Math.min(
        MOST,
        Math.round(canvas.width * canvas.height * DENSITY)
      );
      const count = Math.min(pace.count(), full);
      /* Catching up, the gas moves in several steps, since one long one would throw it off its orbits. */
      const steps = Math.ceil((delta * timeline.pace()) / LONGEST);
      const play = () => {
        const moment = timeline.advance({
          delta: delta / steps,
          pointer: pointer.current,
          ready: given,
          size,
          target,
        });

        if ((reduced || settled) && moment.held < 0 && !resting) {
          place = 1;
        }

        place = moment.begins ? 2 : place;
        resting = moment.held < 0 && moment.landed <= 0;
        settles = {
          chapter: moment.chapter.told <= 0 || moment.chapter.told >= 1,
          words: resting || moment.held > LOOSE,
        };

        const scene = {
          ...moment,
          clock,
          count,
          thinned: full / count,
          overlay: Boolean(latest.current.onLoose),
          place,
          still: reduced,
          time,
        };

        if (!reduced || place) {
          renderer.step(scene);
        }

        place = 0;
        time += reduced ? 0 : (delta / steps) * moment.rate;
        clock += reduced ? 0 : delta / steps;

        return scene;
      };
      const scene = Array.from({ length: steps }, play)[steps - 1];

      renderer.draw(scene);
      drawn = true;
      setChapter(scene.chapter.chapter);
      latest.current.onLoose?.(!resting);

      if (resting) {
        pace.note(passed);
      }
    };

    field.current = {
      resize: (next) => {
        size = next;
        drawn = false;
        renderer.resize({
          ...next,
          ratio: Math.min(
            window.devicePixelRatio,
            settled ? PREVIEW_RATIO : MOST_RATIO
          ),
        });
      },
      write: (write, next = NONE) => {
        const told = next !== NONE;
        const settle = told ? settles.chapter : settles.words;

        renderer.write(write, { settle, told });
        given = told && settle ? next : given;
        ready = ready || !told;
        drawn = false;
        /* With less motion nothing carries the grains to their new homes, so they're put there. */
        place = reduced && resting ? 1 : place;

        return settle;
      },
    };

    const watching = new IntersectionObserver(([entry]) => {
      shown = entry.isIntersecting;
    });

    watching.observe(canvas);
    frame = window.requestAnimationFrame(draw);

    return () => {
      field.current = null;
      watching.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [canvas, pointer, settled, track]);

  useEffect(() => {
    if (width && height) {
      field.current?.resize({ height, width });
    }
  }, [canvas, height, width]);

  return { chapter, field };
};

export { useField };
