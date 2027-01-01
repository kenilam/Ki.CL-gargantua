import * as star from 'gargantua/star';

import { SHARED } from './shared';
import { SKY } from './sky';

const float = (value: number) => {
  return value.toFixed(5);
};

/** The two neutron stars, for every shader that draws something of them. */
const PAIR = `
const float LOOKS[2] = float[2](${star.LOOKS.map(float).join(', ')});

/* They shine until they fall in on themselves. */
float shines() {
  return 1.0 - smoothstep(0.12, 0.45, uGrown);
}

/* The way each star's magnetic north points. */
uniform vec3 uMagnets[2];

/* What the last orbits tear off a star's far side, which trails behind it. */
vec3 tailAt(uint id) {
  int own = chance(id * 4u + 21u) < 0.5 ? 0 : 1;
  float along = fract(chance(id * 4u + 22u) + uTime * 0.22);
  float away = 15.0 * along;
  float across = (chance(id * 4u + 23u) + chance(id * 4u + 24u) - 1.0) * (0.5 + 0.28 * away);
  vec2 centre = uHoles[own].xy;
  vec2 outward = centre / max(length(centre), 0.001);
  float far = length(centre) + LOOKS[own] * 0.9 + away + across;
  float behind = -0.17 * away;
  vec2 at = mat2(cos(behind), sin(behind), -sin(behind), cos(behind)) * outward * far;
  vec3 view = toView(vec3(at, 0.3 * across));
  /* It's seen only once it's clear of both stars. */
  float clear = 1.0;
  for (int i = 0; i < 2; i++) {
    clear *= smoothstep(1.0, 1.25, distance(view.xy, toView(vec3(uHoles[i].xy, 0.0)).xy) / LOOKS[i]);
  }
  return vec3(view.xy, 0.25 * clear * pow(1.0 - along, 1.5) * smoothstep(8.5, 6.0, uApart));
}
`;

/**
 * The surfaces of the two stars. Gravity bends the light that leaves them so far that more than half of each is seen
 * (Beloborodov 2002). Each pulls the other longer, more the closer they come, until they touch and run together.
 */
const SURFACES = `${SHARED}
${SKY}
${PAIR}
out vec4 colour;

const float BENDS[2] = float[2](${star.BENDS.map(float).join(', ')});

/* \`at\` is a place on a star as it looks, where 1 is its edge. */
vec3 surfaceAt(vec2 at, int own) {
  float off = min(length(at), 0.9999);
  float leaves = sqrt(1.0 - off * off);
  float turned = 1.0 - (1.0 - leaves) / (1.0 - BENDS[own]);
  vec3 n = fromView(vec3(at / max(length(at), 0.0001) * sqrt(max(0.0, 1.0 - turned * turned)), turned));
  vec3 north = uMagnets[own];
  float pole = abs(dot(n, north));
  /* It shines by its own heat, evenly, and hottest where the field comes out at both poles. */
  float warm = smoothstep(0.35, 0.97, pole);
  vec3 light = mix(vec3(0.62, 0.82, 1.0), vec3(0.9, 0.96, 1.0), pow(leaves, 0.7));
  return mix(light, vec3(1.0), warm);
}

void main() {
  vec2 view = fromPage(vec2(gl_FragCoord.x, uSize.y * uRatio - gl_FragCoord.y) / uRatio);
  float pixel = 1.0 / (uUnit * uRatio);
  float falls = smoothstep(0.12, 0.5, uGrown);
  vec2 between = uHoles[0].xy - uHoles[1].xy;
  vec2 toward = toView(vec3(between / max(length(between), 0.001), 0.0)).xy;
  float seen = length(toward);
  toward /= max(seen, 0.001);

  float edges[2];
  float depths[2];
  vec3 looks[2];
  for (int i = 0; i < 2; i++) {
    vec3 centre = toView(vec3(uHoles[i].xy, 0.0));
    float wide = max(mix(LOOKS[i], SHADOW * shareOf(i), falls) * uFormed, 0.01);
    float other = i == 0 ? (1.0 - HEAVY) / HEAVY : HEAVY / (1.0 - HEAVY);
    float pulled = min(0.3, 1.1 * other * pow(LOOKS[i] / max(uApart, 1.0), 3.0)) * seen * seen * (1.0 - falls);
    vec2 at = view - centre.xy;
    at += toward * dot(at, toward) * (1.0 / (1.0 + pulled) - 1.0);
    edges[i] = length(at) - wide;
    depths[i] = centre.z;
    looks[i] = surfaceAt(at / wide, i);
  }

  /* Apart, one is in front of the other. Once they touch they run together. */
  float touch = smoothstep(7.6, 5.8, uApart);
  float soft = 2.4 * touch + 0.0001;
  float first = clamp(0.5 + 0.5 * (edges[1] - edges[0]) / soft, 0.0, 1.0);
  float joined = mix(edges[1], edges[0], first) - soft * first * (1.0 - first);
  vec4 one = vec4(mix(looks[1], looks[0], first), 1.0) * clamp(0.5 - joined / pixel, 0.0, 1.0);
  /* Where they meet they heat each other. */
  float meets = pow(4.0 * first * (1.0 - first), 3.0);
  one.rgb = mix(one.rgb, vec3(0.93, 0.97, 1.0) * one.a, touch * (0.35 + 0.5 * meets));
  int front = depths[0] > depths[1] ? 0 : 1;
  float covers = clamp(0.5 - edges[front] / pixel, 0.0, 1.0);
  float behind = clamp(0.5 - edges[1 - front] / pixel, 0.0, 1.0);
  vec4 two = vec4(looks[front], 1.0) * covers + vec4(looks[1 - front], 1.0) * behind * (1.0 - covers);
  vec4 body = mix(two, one, touch);
  /* Only what shines through between the motes, which are the surface (\`pair-motes.ts\`). */
  body.rgb *= vec3(0.12, 0.2, 0.36);
  /* As they join, the motes are all there is of them. */
  body *= 1.0 - touch;

  /* Their light spills far past their edge, as it does in an eye or a lens, and a little over it. */
  float spills = 0.0;
  for (int i = 0; i < 2; i++) {
    float away = max(edges[i] + 1.6 * touch, 0.0) / LOOKS[i];
    spills += 0.6 * exp(-away * 7.0) + 0.3 * exp(-away * 2.2) + 0.1 * exp(-away * 0.8);
  }
  spills = min(spills, 1.0) * mix(1.0, 0.5, touch);
  vec3 halo = mix(vec3(0.3, 0.58, 1.0), vec3(0.85, 0.94, 1.0), spills * spills) * spills;
  body.rgb = (body.rgb + halo * (1.0 - body.a)) * shines();
  body.a += 0.7 * spills * (1.0 - body.a) * shines();
  /* By the time it's dark the hole's own grains have taken over. */
  colour = body * smoothstep(0.0, 0.3, uFormed) * (1.0 - smoothstep(0.5, 0.75, uGrown));
}
`;

export { PAIR, SURFACES };
