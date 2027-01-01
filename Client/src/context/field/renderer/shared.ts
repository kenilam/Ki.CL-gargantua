/** Of every five grains, how many make words; the rest are dust. Interleaved, so a lower count thins both alike. */
const WORDS_IN_FIVE = 2;

/** The first grains make the hole itself, so they're drawn before the gas that passes in front of it. */
const HOLE_GRAINS = 100_000;

/** What every shader here agrees on: chance, and when a point of the words comes loose. */
const SHARED = `#version 300 es
precision highp float;
precision highp int;

const float PI = 3.14159265;
uniform vec2 uSize;
uniform vec2 uHole;
uniform vec2 uPress;
uniform float uRatio;
uniform float uUnit;

uint scramble(uint n) {
  n = n * 747796405u + 2891336453u;
  n = ((n >> ((n >> 28u) + 4u)) ^ n) * 277803737u;
  return (n >> 22u) ^ n;
}

float chance(uint n) {
  return float(scramble(n)) / 4294967295.0;
}

float chanceAt(ivec2 cell) {
  return chance(uint(cell.x) * 1973u + uint(cell.y) * 9277u + 26699u);
}

float drift(vec2 at) {
  ivec2 cell = ivec2(floor(at));
  vec2 share = smoothstep(0.0, 1.0, fract(at));
  return mix(
    mix(chanceAt(cell), chanceAt(cell + ivec2(1, 0)), share.x),
    mix(chanceAt(cell + ivec2(0, 1)), chanceAt(cell + ivec2(1, 1)), share.x),
    share.y
  );
}

/* Near letters go first, in patches. \`at\` is in canvas pixels. */
float loosens(vec2 at) {
  vec2 css = at / uRatio;
  return 0.03
    + 0.35 * distance(css, uPress) / length(uSize)
    + 0.17 * drift(css / 30.0)
    + 0.08 * chanceAt(ivec2(floor(at)));
}

/* How far a grain has flown to its place in a chapter's words, each leaving at its own moment. */
float arrives(float ending, float when) {
  return smoothstep(0.0, 1.0, clamp(ending * 1.7 - 0.7 * when, 0.0, 1.0));
}

/* Whether the word is solid at a point again: point by point as its grains land, never by fading. */
float lands(vec2 at, float back) {
  return step(0.15 + 0.35 * drift(at / uRatio / 14.0) + 0.499 * chanceAt(ivec2(floor(at)) + 7), back);
}
`;

export { HOLE_GRAINS, SHARED, WORDS_IN_FIVE };
