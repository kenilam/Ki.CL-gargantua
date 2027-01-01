import { CLOUDS } from './clouds';
import { PAIR } from './pair';
import { SHARED } from './shared';
import { SKY } from './sky';

/**
 * What every scene made of motes shares. A mote is a grain whose place is worked out afresh in each frame, from its
 * number alone, so there's nothing to keep between frames.
 */
const MOTES = `${SHARED}
${SKY}
${PAIR}
${CLOUDS}
uniform float uShown;
/* More than one when there are fewer motes, which then are larger. */
uniform float uSparse;
flat out vec4 vMote;

float pick(int number) {
  return chance(uint(gl_VertexID) * 11u + uint(number));
}

/* A way in space, every one as likely. */
vec3 anyWay() {
  float up = 2.0 * pick(0) - 1.0;
  float round_ = 2.0 * PI * pick(1);
  return vec3(sqrt(1.0 - up * up) * vec2(cos(round_), sin(round_)), up);
}

/* Most near nothing, few far from it. */
float spread(int number) {
  return (pick(number) + pick(number + 1) + pick(number + 2) - 1.5) * 1.15;
}

/* \`covers\` is 1 for dust, which hides what is behind it, and 0 for light, which adds to it. */
void show(vec2 page, vec3 tint, float strength, float covers, float size) {
  strength = clamp(strength, 0.0, 1.0);
  vMote = vec4(tint * strength, strength * max(covers, 0.3));
  gl_PointSize = max(1.0, size * uRatio * uSparse);
  gl_Position = strength < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(page.x / uSize.x * 2.0 - 1.0, 1.0 - page.y / uSize.y * 2.0, 0.0, 1.0);
}
`;

const MOTES_FRAGMENT = `#version 300 es
precision mediump float;
flat in vec4 vMote;
out vec4 colour;
void main() {
  float off = length(gl_PointCoord - 0.5) * 2.0;
  colour = vMote * (1.0 - smoothstep(0.6, 1.0, off));
}
`;

export { MOTES, MOTES_FRAGMENT };
