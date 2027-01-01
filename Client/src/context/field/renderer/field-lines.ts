import * as magnet from 'gargantua/magnet';

import { PAIR } from './pair';
import { SHARED } from './shared';
import { SKY } from './sky';

/** The points of each beam. The lines have as many. */
const STEPS = magnet.POINTS - 1;

/** Every line of both stars, then a beam from each of their four poles. */
const FIELD_LINES = {
  drawn: magnet.LINES + 4,
  points: 2 * magnet.POINTS,
};

const SHARES = `${SHARED}
${SKY}
${PAIR}
const int BEAMS = ${magnet.LINES};
`;

/**
 * The lines of the stars' magnetic field, as `magnet.ts` has traced them, and the beams that leave their poles. Each is
 * a ribbon with its points in pairs, one to each side.
 */
const FIELD_LINES_VERTEX = `${SHARES}
uniform highp sampler2D uLines;
out vec3 vView;
out vec2 vAlong;
flat out ivec2 vKind;
flat out float vPhase;

vec3 placeAt(int point, int own, vec3 north, bool beam) {
  point = clamp(point, 0, ${STEPS});
  return beam
    ? vec3(uHoles[own].xy, 0.0) + north * LOOKS[own] * (0.96 + 3.2 * float(point) / ${STEPS}.0)
    : texelFetch(uLines, ivec2(point, gl_InstanceID), 0).xyz;
}

void main() {
  int own = gl_InstanceID % 2;
  bool beam = gl_InstanceID >= BEAMS;
  vec3 north = uMagnets[own] * (beam && (gl_InstanceID / 2) % 2 == 1 ? -1.0 : 1.0);
  int point = gl_VertexID / 2;
  float along = float(point) / ${STEPS}.0;
  float across = gl_VertexID % 2 == 0 ? -1.0 : 1.0;
  vView = toView(placeAt(point, own, north, beam));
  vec2 way = toPage(toView(placeAt(point + 1, own, north, beam)).xy) - toPage(toView(placeAt(point - 1, own, north, beam)).xy);
  float long_ = length(way);
  way /= max(long_, 0.0001);

  float wide = beam ? uUnit * LOOKS[own] * (0.1 + 0.3 * along) : max(uUnit * 0.1, 1.0);
  /* A line that has ended stays where it is, so what is left of it has no width. */
  wide *= step(0.001, long_);
  vAlong = vec2(along, across);
  vKind = ivec2(own, beam ? 3 : int(texelFetch(uLines, ivec2(0, gl_InstanceID), 0).w + 0.5));
  vPhase = chance(uint(gl_InstanceID) * 4u + 32u);
  vec2 page = toPage(vView.xy) + vec2(-way.y, way.x) * across * wide;
  gl_Position = vec4(page.x / uSize.x * 2.0 - 1.0, 1.0 - page.y / uSize.y * 2.0, 0.0, 1.0);
}
`;

/** Light runs along each line from one pole to the other, and out along the beams. */
const FIELD_LINES_FRAGMENT = `${SHARES}
in vec3 vView;
in vec2 vAlong;
flat in ivec2 vKind;
flat in float vPhase;
out vec4 colour;

void main() {
  bool beam = vKind.y == 3;
  float seen = 1.0;
  for (int i = 0; i < 2; i++) {
    vec3 off = vView - toView(vec3(uHoles[i].xy, 0.0));
    seen *= off.z < 0.0 ? smoothstep(0.98, 1.02, length(off.xy) / LOOKS[i]) : 1.0;
  }

  float strength;
  if (beam) {
    float pulse = 0.65 + 0.35 * sin(2.0 * PI * (vAlong.x * 2.5 - uTime * 1.6));
    strength = 1.1 * exp(-4.0 * vAlong.y * vAlong.y) * pow(1.0 - vAlong.x, 1.6) * pulse;
  } else {
    /* How far behind the light's front this is: it comes up at once and trails off. */
    float behind = fract(uTime * (0.45 + 0.25 * vPhase) + vPhase * 7.0 - vAlong.x * 1.5);
    float runs = smoothstep(0.0, 0.05, behind) * exp(-5.0 * behind);
    float far = max(length(vView) - 8.0, 0.0);
    strength = (0.3 + 1.1 * runs) * exp(-3.0 * vAlong.y * vAlong.y) * exp(-far / 13.0);
    strength *= vKind.y == 0 ? 0.8 : 1.0;
  }
  strength *= seen * shines() * uFormed * smoothstep(5.5, 9.0, uApart);

  /* Lines that link the two stars are gold, and those that run off into space pale. */
  vec3 tint = vKind.y == ${magnet.ENDS.linked} ? vec3(1.0, 0.76, 0.36) : vKind.y == ${magnet.ENDS.open} ? vec3(0.78, 0.82, 0.95) : vec3(0.45, 0.72, 1.0);
  vec3 light = mix(tint, vec3(1.0), clamp(strength, 0.0, 1.0) * 0.7);
  colour = vec4(light, 0.35) * min(strength, 1.0);
}
`;

export { FIELD_LINES, FIELD_LINES_FRAGMENT, FIELD_LINES_VERTEX };
