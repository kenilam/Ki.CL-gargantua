import { SETTLED, type createTimeline } from 'gargantua/context/field/timeline';
import { MERGER, SPIN, toStable } from 'gargantua/orbit';
import * as magnet from 'gargantua/magnet';
import * as planet from 'gargantua/planet';

import { ARCS, ARCS_FRAGMENT, createBands } from './bands';
import { CLOSE, CLOSE_SCREEN } from './close';
import { createClouds } from './clouds';
import { createGlow } from './glow';
import { GRAIN, GRAIN_FRAGMENT } from './grain';
import { createGrains } from './grains';
import { SCREEN, WORDS } from './flat';
import { createSeats, toHomes } from './homes';
import {
  FIELD_LINES,
  FIELD_LINES_FRAGMENT,
  FIELD_LINES_VERTEX,
} from './field-lines';
import * as galaxyMotes from './galaxy';
import * as kilonovaMotes from './kilonova';
import { MOTES_FRAGMENT } from './motes';
import * as pairMotes from './pair-motes';
import { SURFACES } from './pair';
import { createPaths } from './paths';
import { createProgram } from './program';
import { HOLE_GRAINS } from './shared';
import { STEP, STEP_FRAGMENT } from './step';
import { createWaves } from './waves';
import { createWords, type Write } from './words';
import { WORLD } from './world';

type Moment = ReturnType<ReturnType<typeof createTimeline>['advance']>;

type Scene = Moment & {
  /** Seconds that don't slow with the story. */
  clock: number;
  count: number;
  /** Whether the words' own elements are on the page, so the canvas leaves them out at rest. */
  overlay: boolean;
  /** 1 puts every grain at home, 2 puts it in the settled disk. */
  place: 0 | 1 | 2;
  still: boolean;
  /** How many grains this page would have for each one a slow device draws. */
  thinned: number;
  time: number;
};

type Size = { height: number; ratio: number; width: number };

/** How far apart things are drawn: CSS pixels to one GM/c², as a share of the page's shorter side. */
const UNIT_SHARE = 0.0185;

/** A disk round two holes can't come closer than about twice their gap: their pull throws out what does. */
const CLEAR = 1.8;

/** The hole takes no more than this share of the grains. */
const MOST_HOLE = 0.16;

/** From how far off the planet, in GM/c², the dust starts to make way for the view, and where it has. */
const CLEARS = { ends: 0.15, starts: 1 };

/** Where the points of the field lines go for the shader to read. */
const createLines = (gl: WebGL2RenderingContext) => {
  const texture = gl.createTexture();

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, magnet.POINTS, magnet.LINES);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  return texture;
};

/** How far the two have grown into one hole when nothing of the stars is left. */
const GONE = 0.75;

/** The page behind the field. */
const PAGE = [0.1, 0.1, 0.1];

/** Seconds the planet takes to come into view. */
const PLANET_FADE = 1.5;

const createRenderer = (canvas: HTMLCanvasElement, most: number) => {
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    premultipliedAlpha: true,
  });

  if (!gl) {
    return null;
  }

  const step = createProgram(gl, {
    fragment: STEP_FRAGMENT,
    varyings: ['vSpot', 'vMotion'],
    vertex: STEP,
  });
  const grain = createProgram(gl, { fragment: GRAIN_FRAGMENT, vertex: GRAIN });
  const world = createProgram(gl, { fragment: WORLD, vertex: CLOSE_SCREEN });
  const close = createProgram(gl, { fragment: CLOSE, vertex: CLOSE_SCREEN });
  const arc = createProgram(gl, { fragment: ARCS_FRAGMENT, vertex: ARCS });
  const bands = createBands(gl);
  const clouds = createClouds(gl);
  const glow = createGlow(gl, CLOSE_SCREEN);
  const fieldLines = createProgram(gl, {
    fragment: FIELD_LINES_FRAGMENT,
    vertex: FIELD_LINES_VERTEX,
  });
  const galaxy = createProgram(gl, {
    fragment: MOTES_FRAGMENT,
    vertex: galaxyMotes.GALAXY,
  });
  const pair = createProgram(gl, {
    fragment: MOTES_FRAGMENT,
    vertex: pairMotes.PAIR_MOTES,
  });
  const kilonova = createProgram(gl, {
    fragment: MOTES_FRAGMENT,
    vertex: kilonovaMotes.KILONOVA,
  });
  const lines = new Float32Array(magnet.LINES * magnet.POINTS * 4);
  const linesTexture = createLines(gl);
  const surfaces = createProgram(gl, {
    fragment: SURFACES,
    vertex: CLOSE_SCREEN,
  });
  const words = createProgram(gl, { fragment: WORDS, vertex: SCREEN });
  const waves = createWaves(gl, SETTLED);
  const paths = createPaths(gl);
  const picture = createWords(gl);
  const last = createWords(gl);
  const grains = createGrains(gl, most);
  const seats = createSeats(most);
  let size: Size = { height: 0, ratio: 1, width: 0 };

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const toShared = ({ hole, press, zoom }: Scene) => {
    return {
      uHole: [hole.x, hole.y],
      uPress: [press.x, press.y],
      uRatio: size.ratio,
      uSize: [size.width, size.height],
      uUnit: zoom * Math.max(8, Math.min(size.width, size.height) * UNIT_SHARE),
    };
  };

  const toSky = (scene: Scene) => {
    const [x, y, , otherX, otherY] = scene.holes;
    const stable = toStable(SPIN);
    const gap = Math.hypot(x - otherX, y - otherY);

    return {
      ...toShared(scene),
      uApart: gap,
      uClose: scene.close,
      uCavity: Math.max(stable - 0.6, gap * CLEAR + 2 * (1 - scene.grown)),
      uCore: Math.min(HOLE_GRAINS, Math.round(scene.count * MOST_HOLE)),
      uFacing: scene.facing,
      uFormed: scene.formed,
      uGrown: scene.grown,
      uHoles: scene.holes,
      uMagnets: magnet.northAt(scene.time),
      uMerger: MERGER,
      uNear: scene.near,
      uReached: scene.reached,
      uRoll: scene.roll,
      uTilt: scene.tilt,
      uTime: scene.time,
      uWavesLast: SETTLED,
    };
  };

  const bindSky = (program: typeof grain) => {
    program.unit('uWaves', 0);
    program.unit('uPaths', 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, paths);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, waves);
  };

  const toSeen = (scene: Scene) => {
    const seen = Math.min(1, (scene.sight?.since ?? 0) / PLANET_FADE);

    return seen * seen * (3 - 2 * seen) * (scene.still ? scene.presence : 1);
  };

  const toCleared = ({ sight }: Scene) => {
    const length = sight ? Math.hypot(...sight.to) : Infinity;
    const share = (CLEARS.starts - length) / (CLEARS.starts - CLEARS.ends);
    const cleared = Math.min(1, Math.max(0, share));

    return cleared * cleared * (3 - 2 * cleared);
  };

  /** The hole and its disk from close by. */
  const drawClose = (scene: Scene) => {
    const shown = scene.close * (scene.still ? scene.presence : 1);

    if (shown <= 0) {
      return;
    }

    if (bands.drawable) {
      const sky = toSky(scene);

      bands.draw(() => {
        arc.use();
        arc.set({
          ...sky,
          uCount: scene.count - sky.uCore,
          uDrawn: scene.drawn,
        });
        bindSky(arc);
        grains.arcs(scene.count);
      });
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    glow.draw(() => {
      close.use();
      close.set({
        ...toSky(scene),
        uBanded: bands.drawable ? 1 : 0,
        uCleared: toCleared(scene),
        uClose: shown,
      });
      bindSky(close);
      close.unit('uClouds', 3);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_3D, clouds);
      close.unit('uBands', 2);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, bands.texture);
      gl.activeTexture(gl.TEXTURE0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }, size.ratio);
  };

  /** A scene made of motes, fewer and larger where the grains had to be thinned. */
  const drawMotes = (
    program: typeof grain,
    count: number,
    scene: Scene,
    values: Record<string, number>
  ) => {
    program.use();
    program.set({
      ...toSky(scene),
      uCleared: 0,
      uShown: 1,
      uSparse: Math.sqrt(Math.min(4, scene.thinned)),
      ...values,
    });
    bindSky(program);
    program.unit('uClouds', 3);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_3D, clouds);
    gl.activeTexture(gl.TEXTURE0);
    gl.drawArrays(gl.POINTS, 0, Math.round(count / scene.thinned));
  };

  /** The two neutron stars, until the hole they leave is dark. */
  const drawPair = (scene: Scene) => {
    if (scene.formed <= 0 || scene.grown >= GONE) {
      return;
    }

    surfaces.use();
    surfaces.set(toSky(scene));
    bindSky(surfaces);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    drawMotes(pair, pairMotes.COUNT, scene, {});

    magnet.trace(scene.holes, magnet.northAt(scene.time), lines);
    fieldLines.use();
    fieldLines.unit('uLines', 4);
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, linesTexture);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      magnet.POINTS,
      magnet.LINES,
      gl.RGBA,
      gl.FLOAT,
      lines
    );
    fieldLines.set(toSky(scene));
    bindSky(fieldLines);
    gl.drawArraysInstanced(
      gl.TRIANGLE_STRIP,
      0,
      FIELD_LINES.points,
      FIELD_LINES.drawn
    );
  };

  /** What the two stars throw out as they merge. */
  const drawKilonova = (scene: Scene) => {
    const { front, heat, radius, shown, wave } = scene.debris;

    if (shown <= 0) {
      return;
    }

    glow.draw(() => {
      drawMotes(kilonova, kilonovaMotes.COUNT, scene, {
        /* It goes on exploding while the scroll rests. */
        uTime: scene.clock,
        uFront: front,
        uHeat: heat,
        uRadius: radius,
        uShown: shown,
        uWave: wave,
      });
    }, size.ratio);
  };

  /** The galaxy the hole grows in the middle of. */
  const drawGalaxy = (scene: Scene) => {
    const { shown, wide } = scene.growth;

    if (shown <= 0) {
      return;
    }

    const { uUnit } = toShared(scene);

    glow.draw(() => {
      drawMotes(galaxy, galaxyMotes.COUNT, scene, {
        uOpen: Math.min(1, Math.max(0, 1 - (wide - 1) / 4)),
        /* It turns at its own pace, however slow the story is. */
        uTime: scene.clock,
        uShown: shown,
        uWide: (wide * uUnit) / scene.zoom,
      });
    }, size.ratio);
  };

  const drawWorld = (scene: Scene) => {
    const seen = toSeen(scene);

    if (!scene.sight || seen <= 0) {
      return;
    }

    const sky = toSky(scene);
    const { distance, stretch, to, x, y } = scene.sight;
    const length = Math.hypot(...to);
    const over = (40 - length / planet.RADIUS) / 36;

    world.use();
    world.set({
      ...sky,
      uInward: [-x / distance, -y / distance],
      uOver: Math.min(1, Math.max(0, over)),
      uSeen: seen,
      uStretch: stretch,
      /* Its weather goes on at its own pace. */
      uTime: scene.clock,
      uTo: [
        to[0] / planet.RADIUS,
        to[1] / planet.RADIUS,
        to[2] / planet.RADIUS,
      ],
    });
    bindSky(world);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  /** `front` draws only the grains that make a chapter's words, which pass in front of the planet. */
  const drawGrains = (scene: Scene, front: boolean) => {
    grain.use();
    grain.set({
      ...toSky(scene),
      uEnding: scene.chapter.flown,
      uEndingBack: scene.still ? 1 : scene.chapter.solid,
      uFront: front ? 1 : 0,
      uVeil: 0.94 * scene.debris.shown * scene.grown,
      uGrains:
        scene.still && (scene.held >= 0 || scene.presence > 0)
          ? scene.presence
          : 1,
      uPoint: Math.max(
        1,
        size.ratio * 0.72 * Math.sqrt(Math.min(4, scene.thinned))
      ),
      uLanded: scene.landed,
      uZoom: scene.zoom,
    });
    bindSky(grain);
    grains.draw(scene.count);
  };

  /** The words the page starts with, less what has come loose. */
  const drawWords = (scene: Scene) => {
    words.use();
    words.set({
      ...toShared(scene),
      uBack: 1 - scene.presence,
      uFades: scene.still ? 1 : 0,
      uLanded: scene.landed,
      uPage: [0, 0, 0],
      uPoints: 0,
      uQuiet: 0,
    });
    words.unit('uWords', 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, picture.texture);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 3);
  };

  const drawChapter = (scene: Scene) => {
    const { solid, told } = scene.chapter;
    const shown = scene.still ? scene.presence : 1;

    words.use();
    words.set({
      ...toShared(scene),
      uBack: solid * shown,
      uFades: scene.still ? 1 : 0,
      uLanded: 0,
      uPage: PAGE,
      uPoints: 1,
      uQuiet: told * shown,
    });
    words.unit('uWords', 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, last.texture);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 3);
  };

  return {
    draw: (scene: Scene) => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      drawClose(scene);
      drawPair(scene);
      drawGalaxy(scene);
      drawGrains(scene, false);
      drawKilonova(scene);
      drawWorld(scene);

      if (scene.chapter.told > 0) {
        drawGrains(scene, true);
      }

      if (!scene.overlay || scene.held >= 0 || scene.landed > 0) {
        drawWords(scene);
      }

      if (scene.chapter.told > 0) {
        drawChapter(scene);
      }
    },
    resize: (next: Size) => {
      size = next;
      canvas.width = Math.round(next.width * next.ratio);
      canvas.height = Math.round(next.height * next.ratio);
    },
    /** Takes a picture of the words, or of a chapter's when it's `told`. `settle` also moves the grains' homes onto it. */
    write: (
      write: Write,
      { settle, told }: { settle: boolean; told: boolean }
    ) => {
      const words = told ? last : picture;

      words.write(write, canvas);

      if (settle) {
        grains.rest(
          toHomes({
            count: most,
            pixels: words.read(),
            ratio: size.ratio,
            seats,
            width: canvas.width,
          }),
          told
        );
      }
    },
    step: (scene: Scene) => {
      step.use();
      step.set({
        ...toSky(scene),
        uDelta: scene.delta,
        uLean: scene.lean,
        uRewinding: scene.rewinding ? 1 : 0,
        uHeld: scene.held,
        uPlace: scene.place,
        uFirst: scene.moved.slice(0, 2),
        uSecond: scene.moved.slice(2),
      });
      bindSky(step);
      grains.step(scene.count);
    },
  };
};

export { createRenderer };
export type { Write };
