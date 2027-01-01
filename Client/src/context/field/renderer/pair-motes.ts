import * as star from 'gargantua/star';

import { MOTES } from './motes';

const COUNT = 130_000;

/**
 * The surfaces of the two neutron stars. Every mote keeps its place on one and turns with it. Gravity bends the light
 * that leaves them, so more than half of each is seen (Beloborodov 2002).
 */
const PAIR_MOTES = `${MOTES}
const float BENDS[2] = float[2](${star.BENDS.map((bends) => {
  return bends.toFixed(5);
}).join(', ')});

void main() {
  int own = gl_VertexID % 2;
  vec3 at = anyWay();
  vec3 north = uMagnets[own];
  vec3 side = normalize(cross(vec3(0.0, 0.0, 1.0), north));
  vec3 n = toView(at.x * side + at.y * cross(north, side) + at.z * north);
  float leaves = 1.0 - (1.0 - n.z) * (1.0 - BENDS[own]);
  /* How far this one has left its star for the body the two make. What is nearest the other star goes first. */
  vec2 middle = uHoles[own].xy;
  vec3 from = fromView(n);
  float facing = dot(from.xy, -middle) / max(length(middle), 0.001);
  float leads = 1.3 * facing + 1.6 * (pick(8) - 0.5);
  float mixed = smoothstep(0.0, 2.6, 7.6 + leads - uApart);
  if (leaves <= 0.0 && mixed <= 0.0) {
    show(vec2(0.0), vec3(0.0), 0.0, 0.0, 0.0);
    return;
  }

  vec3 centre = toView(vec3(uHoles[own].xy, 0.0));
  vec3 other = toView(vec3(uHoles[1 - own].xy, 0.0));
  float falls = smoothstep(0.12, 0.5, uGrown);
  float wide = mix(LOOKS[own], SHADOW * shareOf(own), falls) * uFormed;
  vec2 off = normalize(n.xy) * sqrt(max(1.0 - leaves * leaves, 0.0)) * wide;
  /* Each pulls the other longer. */
  vec2 between = other.xy - centre.xy;
  float far = max(length(between), 0.001);
  float heavy = own == 0 ? (1.0 - HEAVY) / HEAVY : HEAVY / (1.0 - HEAVY);
  float pulled = min(0.3, 1.1 * heavy * pow(LOOKS[own] / max(uApart, 1.0), 3.0)) * pow(min(far / max(uApart, 0.001), 1.0), 2.0) * (1.0 - falls);
  off += between / far * dot(off, between / far) * pulled;
  /* A few are on their way up from it, more as the two come close. */
  float lifts = pick(3) < mix(0.03, 0.16, smoothstep(9.0, 6.0, uApart)) ? fract(pick(4) + uTime * 0.5) : 0.0;
  off *= 1.0 + 0.45 * lifts;
  vec2 view = centre.xy + off;

  /*
   * In that body the motes fill the inside too. The middle turns faster than the rim, so the gas of the two stars winds
   * round itself in thinner and thinner streams until it's one.
   */
  float joins = smoothstep(7.6, 2.0, uApart);
  vec3 q = vec3(middle, 0.0) + from * wide * mix(1.0, pow(pick(9), 0.4), mixed);
  float r = length(q.xy);
  float winds = joins * 8.0 * exp(-r / 3.2) + 0.5 * mixed * (drift(q.xy * 0.5 + q.z * vec2(0.6, -0.4) + uTime * 0.4) - 0.5);
  q.xy = mat2(cos(winds), sin(winds), -sin(winds), cos(winds)) * q.xy;
  q.xy *= 1.0 + 0.22 * mixed * (drift(q.xy * 0.4 + q.z * vec2(-0.5, 0.6) - uTime * 0.3 + 9.0) - 0.5);
  q.z *= mix(1.0, 0.8, mixed);
  vec3 body = toView(q);
  view = mix(view, body.xy, mixed);

  float hidden = other.z > centre.z ? smoothstep(0.96, 1.0, distance(view, other.xy) / (LOOKS[1 - own] * uFormed + 0.001)) : 1.0;
  hidden = mix(hidden, 0.4 + 0.6 * smoothstep(-2.5, 2.5, body.z), mixed);

  float pole = abs(at.z);
  float boils = 0.55 + 0.9 * drift(vec2(at.x * 5.0 + uTime * 0.25, at.y * 5.0 + at.z * 3.0 + 30.0));
  /* The two differ a little, so it can be seen whose gas is whose. */
  vec3 deep = own == 0 ? vec3(0.16, 0.5, 1.0) : vec3(0.42, 0.36, 1.0);
  vec3 pale = own == 0 ? vec3(0.6, 0.9, 1.0) : vec3(0.86, 0.8, 1.0);
  vec3 tint = mix(deep, pale, pick(5) * boils);
  tint = mix(tint, vec3(1.0, 0.98, 0.94), smoothstep(0.72, 0.97, pole) * (1.0 - mixed));
  /* Where they run into each other they're hottest. */
  float meets = 0.45 * mixed * exp(-pow(length(view) / 1.3, 2.0));
  tint = mix(tint, vec3(1.0), meets);
  float strength = (0.35 + 0.5 * boils * pick(6) + 0.5 * smoothstep(0.8, 0.97, pole) * (1.0 - mixed) + 0.5 * meets) * mix(mix(0.55, 1.0, sqrt(max(leaves, 0.0))), 0.8, mixed);
  /* The inside is full of them, so each gives less. */
  strength *= 1.0 - 0.62 * mixed;
  strength *= hidden * shines() * smoothstep(0.0, 0.3, uFormed) * (1.0 - lifts) * (1.0 - smoothstep(0.5, 0.75, uGrown));
  show(toPage(view), tint, strength, 0.5, 1.1 + 0.5 * pick(7));
}
`;

export { COUNT, PAIR_MOTES };
