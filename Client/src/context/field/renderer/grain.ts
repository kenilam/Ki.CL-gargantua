import { HEAT } from './heat';
import { PAIR } from './pair';
import { SHARED } from './shared';
import { SKY } from './sky';

/** Draws every grain where its light arrives, as bright as the gas there would be. */
const GRAIN = `${SHARED}
${SKY}
${PAIR}
${HEAT}
layout(location = 0) in vec4 aSpot;
layout(location = 1) in vec4 aMotion;
layout(location = 2) in vec3 aHome;
layout(location = 3) in vec4 aColour;
layout(location = 4) in vec3 aLast;
layout(location = 5) in vec4 aLastColour;

uniform float uLanded;
uniform float uGrains;
uniform float uPoint;
uniform float uZoom;
uniform float uClose;
/* How far a chapter's words have come, how solid they are, and whether only their grains are drawn. */
uniform float uEnding;
uniform float uEndingBack;
uniform float uFront;
/* How much of what the merger threw out is in front of the hole. */
uniform float uVeil;

out vec4 vColour;
/* Whether it's large enough to look square. */
flat out float vRound;

void main() {
  uint id = uint(gl_VertexID);
  float c = chance(id * 4u + 3u);
  float e = chance(id * 4u + 4u);
  bool word = aHome.z > 0.5;
  float state = aSpot.w;
  float came = loosens(aHome.xy * uRatio);
  float falling = uReached - (word ? came : 0.0);
  float seen = aMotion.w;

  /* At home, it's faint dust or part of a letter. */
  vec3 dust = vec3(0.86);
  vec2 page = aSpot.xy;
  vec3 colour = word ? aColour.rgb : dust;
  float strength = word ? 0.9 : 0.07 * (0.6 + 0.8 * c);
  float size = word ? 1.3 : 1.0;

  /* Past 1 it's behind the view. */
  float behind = 0.0;

  /* What was hole or gas a moment ago cools back into dust. */
  float cooled = state < 0.5 ? smoothstep(0.0, 1.0, seen) : 1.0;
  seen = state < 0.5 ? 1.0 : seen;
  bool core = float(gl_VertexID) < uCore;

  if (state > 3.5) {
    /* The jet: hottest along its middle and near the hole. */
    float far = abs(aSpot.z) / 60.0;
    float middle = 1.0 - smoothstep(0.0, 1.0 + 4.6 * sqrt(far), length(aSpot.xy));
    vec3 view = toView(aSpot.xyz);
    vec2 lit = bend(view, false, 1.0);
    /*
     * The gas comes out in bursts. Near the hole a jet hardly shines, and most of its light is made further out. The one
     * behind is hidden there by the hole as well.
     */
    float burst = 0.35 + 1.3 * drift(vec2(far * 22.0 - uTime * 9.0, sign(aSpot.z) * 7.0));
    float shone = 0.15 * smoothstep(SHADOW * 0.99, SHADOW * 1.03, length(lit)) + 0.85 * smoothstep(SHADOW, SHADOW * 1.4, length(lit));
    page = pageOf(view, lit);
    behind = view.z * uNear;
    colour = heat(0.35 + 0.65 * middle * (1.0 - 0.6 * far));
    strength = (0.25 + 0.75 * middle) * pow(1.0 - far, 1.3) * jetPower() * burst * shone;
    size = 1.4;
  } else if (state > 2.5 || (state < 0.5 && core && cooled < 1.0)) {
    vec2 view = fromPage(aSpot.xy);
    vec3 spot = shadowAt(id);
    if (state > 2.5) {
      page = toPage(aSpot.xy);
      view = aSpot.xy;
    }
    float joined = state > 2.5 ? smoothstep(9.0, 1.0, distance(view, spot.xy)) * smoothstep(0.1, 1.0, falling) : 1.0 - cooled;
    colour = mix(dust, vec3(0.0), smoothstep(0.0, 0.35, joined));
    /* One on its way in glows until it crosses the edge. */
    colour = mix(colour, heat(0.35 + 0.4 * spot.z), state > 2.5 ? joined * (1.0 - smoothstep(0.55, 0.95, spot.z)) * clearOf(view) : 0.0);
    strength = mix(strength, 0.97 * mix(mix(0.3, 0.1, uGrown), 1.0, smoothstep(0.5, 0.95, spot.z)) * smoothstep(0.0, 0.2, spot.z), joined);
    /* The dark has to stay closed when the view comes closer. */
    /* Going home, they shrink to dust again before they have gone far. */
    size = mix(size, 2.1 * pow(uZoom, 0.85), state > 2.5 ? joined : 1.0 - smoothstep(0.0, 0.3, cooled));
    /* Before there's a hole they're the gas the two stars lose. */
    float star = state > 2.5 ? shines() * joined : 0.0;
    if (star > 0.0) {
      vec3 spare = tailAt(id);
      page = mix(page, toPage(spare.xy), star);
      colour = mix(colour, vec3(0.74, 0.86, 1.0), star);
      strength = mix(strength, spare.z * uFormed, star);
      size = mix(size, 1.1, star);
    }
  } else if (state > 0.5) {
    float share = smoothstep(0.0, 1.4, falling) * (state > 1.5 ? 1.0 : 0.9);
    int own = ownOf(id);
    bool bound = boundTo(id, word);
    float mass = bound ? shareOf(own) : 1.0;
    /* Gas is as hot as its own hole makes it, so near and far are measured from that one, by its mass. */
    vec2 from = aSpot.xy - (bound ? (own == 0 ? uHoles[0].xy : uHoles[1].xy) : vec2(0.0));
    vec3 q = ripple(aSpot.xyz, e, share * (bound ? uGrown : 1.0));
    float r = max(length(from) / mass, 0.5);
    vec3 view = toView(q);
    bool goes = !word && chance(id * 4u + 7u) < 0.27;
    bool round = goes && uGrown > 0.4;
    page = pageOf(view, bend(view, round, share));
    behind = view.z * uNear;

    /* A thin disk's heat (Shakura and Sunyaev 1973): nothing at the inner edge, most just outside it, then fading. */
    float inner = mix(bound ? 4.4 : max(3.0, uCavity * 0.8), STABLE - 0.7, uGrown);
    float x = min(inner / r, 1.0);
    float power = x * x * x * (1.0 - sqrt(x)) / 0.0567;
    /* What gravity and its own turning do to the light: gas coming toward the viewer is brighter. */
    float v = min(0.55, 1.0 / sqrt(r));
    float toward = toView(vec3(-from.y, from.x, 0.0) / (r * mass) * v).z;
    float shift = sqrt(max(1.0 - 3.0 / max(r, 3.4), 0.12)) / (1.0 - toward);
    float uneven = trails(from / mass, r);
    float bright = pow(power, 0.5) * pow(shift, 1.7) * exp(4.6 * (uneven - 0.5)) * 2.2;
    /* The merger's waves shake the gas, which heats and flares as they pass. */
    float flare = burstAt(length(aSpot.xy));
    float glow = 1.0 - exp(-bright * (1.0 + 14.0 * flare * flare));

    /* Further out it's cool dust, seen by how the waves slope it. */
    vec2 wave = waveAt(length(aSpot.xy));
    float slope = 0.5 + 0.5 * sin(2.0 * (atan(aSpot.y, aSpot.x) - wave.x) + 0.6);
    float swell = clamp(wave.y * 0.16, 0.0, 1.0);
    float far = mix(0.09, 0.07 + 0.5 * slope * slope, swell) * (1.0 - 0.6 * smoothstep(50.0, 115.0, r)) * mix(1.0, 0.45, uGrown * (1.0 - swell));
    float part = smoothstep(mix(bound ? 18.0 : 13.0, 13.0, uGrown), mix(bound ? 34.0 : 24.0, 24.0, uGrown), r);

    float warm = clamp(pow(power, 0.3) * shift * (0.55 + 0.9 * uneven) + 0.5 * flare, 0.0, 1.0);
    vec3 gas = mix(heat(warm), vec3(0.8, 0.77, 0.74), part);
    float lit = max(glow * (1.0 - 0.75 * part) * 0.8, far * (0.5 + c)) + 1.1 * flare * (0.3 + 0.7 * c);

    /* Gas between two holes that touch is swallowed by whichever it's nearest to. */
    for (int i = 0; i < 2; i++) {
      lit *= mix(1.0, smoothstep(0.95, 1.15, distance(aSpot.xyz, vec3(uHoles[i].xy, 0.0)) / LOOKS[i]), shines() * uFormed);
      float near = distance(aSpot.xyz, vec3(uHoles[i].xy, 0.0)) / max(shareOf(i), 0.1);
      lit *= mix(smoothstep(2.4, 4.0, near), 1.0, smoothstep(0.8, 1.0, uGrown));
    }
    /* While they join, their dark closes over what is left between them. */
    float joining = smoothstep(7.0, 3.5, uApart) * (1.0 - smoothstep(0.7, 1.0, uGrown));
    lit *= mix(1.0, clearOf(fromPage(page)), joining * uFormed * smoothstep(3.0, 5.0, uReached));

    float melted = word ? smoothstep(0.3, 3.2, falling) : 1.0;
    colour = mix(colour, gas, melted);
    strength = mix(strength, min(lit, 1.0), melted);
    size = mix(1.0, 1.5, part);

    if (goes) {
      /* Unseen while it changes from one image to the other, then the one from round the back comes up slowly. */
      float settling = smoothstep(uMerger + 0.2, uMerger + 3.6, uReached);
      strength *= round ? 1.4 * settling * (1.0 - 0.45 * part) : 1.0 - smoothstep(0.2, 0.4, uGrown);
    }
  } else if (!word && cooled < 1.0) {
    /* It keeps its glow for a moment, and cools as it flies. */
    colour = mix(heat(0.35 + 0.4 * e), dust, cooled);
    strength *= 1.0 + 2.0 * (1.0 - cooled);
  }

  if (word) {
    /* A letter's grains make way for it where they have landed. */
    strength *= step(came, uLanded) * aColour.a;
  }

  /* Seen from far off, the hole and its gas are lost in the light of the galaxy. */
  if (state > 0.5) {
    strength *= smoothstep(0.05, 0.2, uZoom) * (1.0 - uVeil * (1.0 - smoothstep(14.0, 34.0, length(fromPage(page)))));
  }

  /* Up close the traced view draws everything. Grains are only dust in it on the way there. */
  if (state > 0.5) {
    strength *= 1.0 - uClose * (core ? 1.0 : min(1.0, 0.6 + uNear * 5.0));
  }

  strength *= seen * uGrains * (1.0 - smoothstep(0.65, 0.85, behind));
  /* Grains on their way to a chapter's words leave the light they were part of. */
  float flown = !core && aLast.z > 0.5 && state > 0.5 ? arrives(uEnding, chance(id * 4u + 15u)) : 0.0;
  if (flown > 0.0) {
    /* They come in along a curve, as they were turning. */
    vec2 away = (page - aLast.xy) * (1.0 - flown);
    float curl = 1.1 * flown * (1.0 - flown);
    page = aLast.xy + mat2(cos(curl), sin(curl), -sin(curl), cos(curl)) * away;
    colour = mix(heat(0.8), aLastColour.rgb, flown);
    strength = 0.9 * smoothstep(0.0, 0.25, flown) * mix(1.0, aLastColour.a, flown) * uGrains * (1.0 - lands(aLast.xy, uEndingBack));
    size = 1.3;
  }
  bool front = uEnding > 0.0 && !core && aLast.z > 0.5;
  if (front != (uFront > 0.5)) {
    strength = 0.0;
  }
  /* Gas adds its light to what is behind it, up to a point. */
  float cover = state > 0.5 && state < 2.5 ? 0.7 : 1.0;
  vColour = vec4(colour * strength, strength * cover);
  gl_Position = strength < 0.004
    ? vec4(2.0, 2.0, 0.0, 1.0)
    : vec4(page.x / uSize.x * 2.0 - 1.0, 1.0 - page.y / uSize.y * 2.0, 0.0, 1.0);
  gl_PointSize = uPoint * size;
  vRound = step(3.5, gl_PointSize);
}
`;

const GRAIN_FRAGMENT = `#version 300 es
precision mediump float;
in vec4 vColour;
flat in float vRound;
out vec4 colour;
void main() {
  if (vRound > 0.5 && distance(gl_PointCoord, vec2(0.5)) > 0.5) {
    discard;
  }
  colour = vColour;
}
`;

export { GRAIN, GRAIN_FRAGMENT };
