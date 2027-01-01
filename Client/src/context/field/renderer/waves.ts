import * as orbit from 'gargantua/orbit';

const SAMPLES = 4096;

/** Seconds over which the turning is measured. */
const STEP = 0.01;

/** The orbit's turn over the story, and how far its waves sway a grain, for the card to look up what the ones passing a grain left with. */
const createWaves = (gl: WebGL2RenderingContext, last: number) => {
  const samples = new Float32Array(SAMPLES * 2);

  for (let sample = 0; sample < SAMPLES; sample += 1) {
    const seconds = (sample / (SAMPLES - 1)) * last;
    const { phase, strain } = orbit.at(seconds);
    const next = orbit.at(seconds + STEP).phase;
    /* A wave's length over 2π, in GM/c²: two crests to a turn, leaving at the speed of light. */
    const length = STEP / orbit.UNIT / (2 * (next - phase));

    /* Drawn as measured, the last ripples would be too faint to see, so they stay strong and then stop. */
    const swell = strain ** 0.25 * Math.min(1, strain * 6);

    samples.set([phase, length * swell], sample * 2);
  }

  const texture = gl.createTexture();

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RG32F,
    SAMPLES,
    1,
    0,
    gl.RG,
    gl.FLOAT,
    samples
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  return texture;
};

export { createWaves };
