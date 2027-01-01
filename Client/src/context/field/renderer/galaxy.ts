import { MOTES } from './motes';

const COUNT = 420_000;

/**
 * The galaxy a supermassive hole sits in the middle of, a round swarm of old stars, a thin
 * disk of dust across it, and the two jets the hole feeds, each ending in a bubble where it runs into the gas outside.
 * Modelled on Centaurus A. The motes are drawn in order: what is behind the dust, the dust, and what is before it.
 */
const GALAXY = `${MOTES}
uniform float uWide;
/* How far the view has come up over the disk, from 0 to 1. */
uniform float uOpen;

const float EDGE = 23.0;

/* How far off the view is, so what is near looks larger and moves faster across the page. */
const float AWAY = 62.0;

/* As \`toView\`, from higher over the disk. The view rocks a little, which shows what is in front of what. */
vec3 seenAt(vec3 q) {
  float tilt = atan(uTilt.y, uTilt.x) * (1.0 - uOpen * (0.3 + 0.06 * sin(uTime * 0.35)));
  q.xy = vec2(q.x * uFacing.x + q.y * uFacing.y, q.y * uFacing.x - q.x * uFacing.y);
  return vec3(q.x, -(q.y * cos(tilt) + q.z * sin(tilt)), q.z * cos(tilt) - q.y * sin(tilt));
}

/* The disk isn't flat: its rim bends up on one side and down on the other. */
float bentAt(vec2 at, float r) {
  return 0.0042 * r * r * sin(atan(at.y, at.x) + 0.9);
}

float cloudAt(vec3 at) {
  return 0.55 * textureLod(uClouds, at * 0.05, 0.0).r + 0.3 * textureLod(uClouds, at * 0.14, 0.0).r + 0.15 * textureLod(uClouds, at * 0.37, 0.0).r;
}

void main() {
  float turn = float(gl_VertexID) / ${COUNT}.0;
  float side = sign(fromView(vec3(0.0, 0.0, 1.0)).z);
  float e = pick(6);
  vec3 q;
  vec3 tint;
  float strength;
  float covers = 0.0;
  float size = 1.1;

  if (turn < 0.2 || turn > 0.84) {
    /* Old stars, the nearer the middle the more. */
    float u = pick(2);
    float r = min(2.3 * sqrt(u) / max(1.0 - sqrt(u), 0.02), 60.0);
    q = anyWay() * vec3(1.0, 1.0, 0.82) * r;
    /* They circle the middle too, about as many one way as the other. */
    float goes = (pick(8) < 0.62 ? 1.0 : -1.0) * uTime * 1.3 / (1.0 + 0.45 * r);
    q.xy = mat2(cos(goes), sin(goes), -sin(goes), cos(goes)) * q.xy;
    q.z = abs(q.z) * side * (turn < 0.2 ? -1.0 : 1.0);
    tint = mix(vec3(1.0, 0.94, 0.82), vec3(1.0, 0.7, 0.42), smoothstep(0.5, 9.0, r) * (0.4 + 0.6 * e));
    tint = mix(tint, vec3(0.75, 0.85, 1.0), step(0.93, e));
    strength = 0.34 + 0.5 * exp(-r / 3.0);
    /* A few are close enough to stand out. */
    float bright = step(0.985, pick(7));
    strength += 0.6 * bright;
    size += 1.5 * bright * e;
  } else if (turn < 0.66) {
    /*
     * The disk. Every mote circles at its own speed, faster further in, and passes through two arms that turn slower,
     * as a jam moves along a road. It's crowded and bright there, with the dust on the side the gas comes in from.
     */
    float r = 1.3 + (EDGE - 1.3) * pow(pick(2), 0.72);
    float angle = 2.0 * PI * pick(1) + uTime * 1.9 / (1.0 + 0.34 * r);
    float along = angle + 2.6 * log(r + 1.0) - uTime * 0.16;
    angle -= (0.3 * sin(2.0 * along) + 0.1 * sin(5.0 * along + r * 0.5)) * smoothstep(2.0, 6.0, r);
    along = angle + 2.6 * log(r + 1.0) - uTime * 0.16;
    float arm = clamp(pow(0.5 + 0.5 * cos(2.0 * along), 1.6) + 0.35 * pow(0.5 + 0.5 * cos(5.0 * along + r * 0.5), 3.0), 0.0, 1.0);
    float lane = pow(0.5 + 0.5 * cos(2.0 * along + 1.1), 5.0);
    q = vec3(r * vec2(cos(angle), sin(angle)), 0.0);
    /* The clouds turn with the arms. */
    float turned = angle - uTime * 0.16;
    float cloud = cloudAt(vec3(r * vec2(cos(turned), sin(turned)), 4.0));
    q.z = bentAt(q.xy, r) + spread(7) * (0.12 + 0.04 * r) + (cloud - 0.5) * 0.1 * r;
    float lit = exp(-r / 3.4);
    float thick = smoothstep(0.4, 0.6, cloud) * (0.35 + 0.65 * lane);
    vec3 dust = mix(vec3(0.46, 0.22, 0.12), vec3(0.07, 0.03, 0.025), thick);
    vec3 warm = mix(vec3(1.0, 0.45, 0.16), vec3(1.0, 0.84, 0.58), e);
    tint = mix(dust, warm, clamp(lit * 1.7 * (0.4 + e) + 0.4 * arm * e * e * (1.0 - thick), 0.0, 1.0));
    strength = 0.16 + 0.3 * arm + 0.5 * thick + 0.5 * lit;
    covers = 1.0 - 0.7 * clamp(lit * 1.9, 0.0, 1.0);
    size = 1.3 + 1.2 * thick;
    /* Young stars along the arms, and the red gas they light up in knots. */
    float young = arm * smoothstep(3.0, 9.0, r) * (0.25 + 0.75 * smoothstep(0.44, 0.58, cloud));
    if (pick(5) < 0.55 * young) {
      bool knot = e < 0.22 * smoothstep(0.5, 0.6, cloud);
      tint = knot ? vec3(1.0, 0.3, 0.45) : mix(vec3(0.3, 0.52, 1.0), vec3(0.85, 0.93, 1.0), pick(10));
      strength = 0.5 + 0.4 * pick(9);
      covers = 0.0;
      size = 1.1 + 1.0 * pick(9) * pick(9);
    }
    strength *= 1.0 - smoothstep(0.8, 1.0, r / EDGE);
  } else if (turn < 0.74) {
    /* A jet: it's thin and fast where it leaves, and its motes wind round it as they go. */
    float way = pick(1) < 0.5 ? 1.0 : -1.0;
    float flows = fract(pick(2) + uTime * (0.16 + 0.1 * e));
    float along = 19.0 * pow(flows, 0.85);
    float wide = (0.1 + 0.055 * along) * (abs(spread(3)) + 0.06);
    float angle = 2.0 * PI * pick(7) + along * 0.9 - uTime * 2.6;
    q = vec3(wide * vec2(cos(angle), sin(angle)), way * along);
    tint = mix(vec3(0.94, 0.92, 1.0), mix(vec3(0.55, 0.32, 1.0), vec3(0.95, 0.4, 0.95), e), smoothstep(1.0, 11.0, along));
    strength = (0.95 - 0.6 * flows) * (0.7 + 0.5 * smoothstep(0.3, 0.7, drift(vec2(along * 0.7 - uTime * 2.2, angle * 0.7 + way * 9.0))));
  } else {
    /* The bubble at a jet's end: a torn shell, pushed out furthest ahead. */
    bool lower = pick(5) < 0.68;
    vec3 out_ = anyWay();
    /* The jet keeps blowing it up: motes come in near its middle and drift out past its edge. */
    float age = fract(pick(7) + uTime * 0.09);
    float torn = cloudAt(out_ * (7.0 + 2.0 * age) + (lower ? 30.0 : 70.0) + vec3(0.0, 0.0, uTime * 0.25));
    float wide = lower ? 4.9 : 3.5;
    float r = wide * (0.62 + 0.95 * smoothstep(0.34, 0.68, torn)) * (0.5 + 0.62 * sqrt(age));
    out_.z = abs(out_.z) * (pick(8) < 0.78 ? 1.0 : -1.0);
    q = vec3(out_.xy * r, (lower ? -1.0 : 1.0) * (16.0 + out_.z * r));
    tint = mix(vec3(0.8, 0.1, 0.16), vec3(1.0, 0.48, 0.25), smoothstep(0.42, 0.64, torn) * (0.5 + 0.5 * e));
    strength = (0.4 + 0.6 * smoothstep(0.42, 0.62, torn) * e) * smoothstep(0.0, 0.2, age) * (1.0 - smoothstep(0.7, 1.0, age));
    size = 1.3 + 0.5 * e;
  }

  vec3 seen = seenAt(q);
  float nears = AWAY / max(AWAY - seen.z, 12.0);
  vec2 page = toPage(seen.xy * nears * uWide / uUnit);
  size *= min(nears, 1.4);
  /* What is too near the view would be a disc, not a point. */
  strength *= 1.0 - smoothstep(1.6, 2.2, nears);
  strength *= mix(0.55, 1.1, smoothstep(0.75, 1.3, nears));
  /* As the view goes in, the motes come apart and grow a little. */
  size *= pow(max(uWide / 15.0, 0.6), 0.35);
  show(page, tint, strength * uShown, covers, size);
}
`;

export { COUNT, GALAXY };
