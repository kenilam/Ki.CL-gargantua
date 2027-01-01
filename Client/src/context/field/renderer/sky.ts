import { FURTHEST, NEAREST, SHADOW } from 'gargantua/light';
import * as debris from 'gargantua/debris';
import * as orbit from 'gargantua/orbit';

const float = (value: number) => {
  return value.toFixed(5);
};

/**
 * Where a grain near the holes is seen: lifted by the waves, then moved to where its light arrives from. Lengths are in
 * GM/c². The disk lies in x and y, with z along its axis; a view has x to the right, y down and z toward the viewer.
 */
const SKY = `
const float LIGHT = ${float(1 / orbit.UNIT)};
const float SHADOW = ${float(SHADOW)};
const float HEAVY = ${float(orbit.SHARES[0])};
const float STABLE = ${float(orbit.toStable(orbit.SPIN))};
const float HORIZON = ${float(orbit.toHorizon(orbit.SPIN))};
/* Seconds from the merger to the jets: the waves have left the page by then, and the disk that feeds them has settled. */
const float JETS = ${float(debris.LASTS + 2.8)};

uniform sampler2D uPaths;
uniform sampler2D uWaves;
uniform float uWavesLast;
uniform float uReached;
uniform float uMerger;
uniform float uFormed;
/* How far two holes have grown into one. */
uniform float uGrown;
uniform float uTime;
/* The gap between the holes. */
uniform float uApart;
/* How many of the first grains make the hole. */
uniform float uCore;
/* Where the disk starts: outside the pair while they circle, then at the last stable orbit. */
uniform float uCavity;
uniform vec2 uTilt;
uniform vec2 uRoll;
/* How far the view has gone round the disk's axis. */
uniform vec2 uFacing;
/* One over the view's distance from the hole, or nothing when it's far off. */
uniform float uNear;
uniform vec3 uHoles[2];

vec3 toView(vec3 q) {
  q.xy = vec2(q.x * uFacing.x + q.y * uFacing.y, q.y * uFacing.x - q.x * uFacing.y);
  return vec3(q.x, -(q.y * uTilt.x + q.z * uTilt.y), q.z * uTilt.x - q.y * uTilt.y);
}

vec3 fromView(vec3 d) {
  vec3 q = vec3(d.x, -d.y * uTilt.x - d.z * uTilt.y, d.z * uTilt.x - d.y * uTilt.y);
  return vec3(q.x * uFacing.x - q.y * uFacing.y, q.y * uFacing.x + q.x * uFacing.y, q.z);
}

vec2 toPage(vec2 d) {
  return uHole + mat2(uRoll.x, uRoll.y, -uRoll.y, uRoll.x) * d * uUnit;
}

vec2 fromPage(vec2 at) {
  return mat2(uRoll.x, -uRoll.y, uRoll.y, uRoll.x) * (at - uHole) / uUnit;
}

/* What is between the view and the hole looks larger the nearer it is. \`seen\` is where the light of \`d\` arrives. */
vec2 pageOf(vec3 d, vec2 seen) {
  return toPage(seen / max(1.0 - max(d.z, 0.0) * uNear, 0.12));
}

/*
 * The way the view looks at a place on the page, through a wide lens that keeps round things round (a stereographic
 * projection), since the hole fills almost half the sky from the planet. Far away it's the plain view the grains have.
 */
vec3 wayOf(vec2 aim, float from) {
  float aside = length(aim);
  float angle = 2.0 * atan(aside, 2.0 * from);
  return vec3(aim / max(aside, 0.0001) * sin(angle), -cos(angle));
}

/* The wave passing \`r\` now left the holes a while ago: its turn and its strength then. */
vec2 waveAt(float r) {
  float then = uReached - r / LIGHT;
  if (then <= 0.0) {
    return vec2(0.0);
  }
  int last = textureSize(uWaves, 0).x - 1;
  float at = min(then / uWavesLast, 1.0) * float(last);
  int low = int(at);
  vec2 wave = mix(texelFetch(uWaves, ivec2(low, 0), 0).xy, texelFetch(uWaves, ivec2(min(low + 1, last), 0), 0).xy, fract(at));
  return vec2(wave.x, wave.y * smoothstep(0.0, 0.8, then) * smoothstep(5.0, 18.0, r));
}

/* How far from a hole the viewer sees what is \`r\` away from it, at an angle from the line of sight. */
float impact(float r, float psi) {
  vec2 last = vec2(textureSize(uPaths, 0)) - 1.0;
  float held = clamp(r, ${float(NEAREST)}, ${float(FURTHEST)});
  vec2 at = vec2(log(held / ${float(NEAREST)}) / ${float(Math.log(FURTHEST / NEAREST))}, psi / (2.0 * PI)) * last;
  ivec2 low = ivec2(min(at, last - 1.0));
  vec2 share = at - vec2(low);
  return r / held * mix(
    mix(texelFetch(uPaths, low, 0).r, texelFetch(uPaths, low + ivec2(1, 0), 0).r, share.x),
    mix(texelFetch(uPaths, low + ivec2(0, 1), 0).r, texelFetch(uPaths, low + ivec2(1, 1), 0).r, share.x),
    share.y
  );
}

/* \`round\` follows the light that went past the far side of the hole instead. */
vec2 bend(vec3 d, bool round, float share) {
  vec2 moved = vec2(0.0);
  for (int i = 0; i < 2; i++) {
    float mass = uHoles[i].z * uFormed;
    if (mass > 0.0001) {
      vec3 from = d - toView(vec3(uHoles[i].xy, 0.0));
      float r = max(length(from), 0.01);
      float off = max(length(from.xy), 0.001);
      float psi = acos(clamp(from.z / r, -1.0, 1.0));
      if (round && i == 0) {
        moved -= from.xy / off * (impact(r / mass, 2.0 * PI - psi) * mass + off);
      } else {
        /* Past the table's end the shift stays what it was there, in units of the hole's mass, so it goes as the mass does. */
        float held = min(r / mass, ${float(FURTHEST)});
        moved += from.xy / off * (impact(held, psi) - held * off / r) * mass;
      }
    }
  }
  return d.xy + moved * share;
}

/* The burst of waves the merger sends out, as it passes \`r\`: it arrives at the speed of light and rings off behind its front. It leaves the edge of the pair as the two become one shape. */
float burstAt(float r) {
  float behind = (uReached - uMerger + 0.5) * LIGHT - max(r - 5.0, 0.0);
  return behind < 0.0 ? 0.0 : smoothstep(0.0, 2.5, behind) * exp(-behind / 17.0) * mix(1.0, 0.45, smoothstep(15.0, 90.0, r));
}

/* While the holes circle, grains answer a wave very differently, which makes soft folds. After, they move as one. */
vec3 ripple(vec3 q, float own, float share) {
  float r = max(length(q.xy), 0.01);
  vec2 wave = waveAt(r);
  float late = smoothstep(uMerger - 1.2, uMerger + 0.6, uReached - r / LIGHT);
  float reach = mix(0.45 + 1.7 * own, 1.0 + 0.25 * own, late) * wave.y * share;
  float beat = 2.0 * (atan(q.y, q.x) - wave.x);
  /* The burst throws what it meets about far more than any wave before it. */
  float burst = burstAt(r);
  float thrown = burst * smoothstep(3.0, 12.0, r) * (1.6 + 2.6 * sin(beat + 0.5 * own));
  return vec3(q.xy * (1.0 + (reach * sin(beat) + thrown) / r), q.z + 0.5 * reach * cos(beat) + 1.4 * burst * cos(beat));
}

/* Each grain near the holes belongs to one of them, the heavy one getting more. As they merge the light one's become the other's. */
int ownOf(uint id) {
  return chance(id * 4u + 9u) < HEAVY ? 0 : 1;
}

float shareOf(int own) {
  return mix(own == 0 ? HEAVY : 1.0 - HEAVY, 1.0, uGrown);
}

/* What isn't bound to one hole circles both, further out. */
bool boundTo(uint id, bool word) {
  return word || chance(id * 4u + 1u) < 0.72;
}

/* A few grains are thrown out along the axis after the holes merge. */
bool jetOf(uint id, bool word) {
  return !word && float(id) >= uCore && chance(id * 4u + 10u) < 0.09;
}

/* Bright at first, then a thin jet for as long as the hole has gas to eat. */
float jetPower() {
  float since = uReached - uMerger - JETS;
  return since < 0.0 ? 0.0 : 0.22 + 0.78 * exp(-max(since - 2.2, 0.0) * 0.9);
}

/* Whether a point of the view is outside the dark of either hole, with a soft edge. */
float clearOf(vec2 view) {
  float first = length(view - toView(vec3(uHoles[0].xy, 0.0)).xy) / (SHADOW * shareOf(0) * max(uFormed, 0.01));
  float second = length(view - toView(vec3(uHoles[1].xy, 0.0)).xy) / (SHADOW * shareOf(1) * max(uFormed, 0.01));
  return smoothstep(0.88, 1.0, min(first, second));
}

/*
 * Where a grain of the hole itself belongs, in the view. Most fill the dark, and the rest are always on their way in:
 * they circle the edge, faster the closer they get, and go dark as they cross it. The last value is how far along one is.
 */
vec3 shadowAt(uint id) {
  float a = chance(id * 4u + 2u);
  float b = chance(id * 4u + 4u);
  float angle = chance(id * 4u + 1u) * 2.0 * PI;
  bool heavy = chance(id * 4u + 3u) < HEAVY;
  float radius = SHADOW * 1.01 * shareOf(heavy ? 0 : 1) * uFormed;
  float along = 1.0;
  if (b < 0.4) {
    along = fract(uTime * (0.22 + 0.2 * a) + b * 61.0);
    radius *= 0.93 + 0.95 * pow(1.0 - along, 1.7) * (0.35 + 0.65 * a) * mix(1.0, 0.3, uGrown);
    angle -= 7.0 * along * along + 2.0 * along;
  } else {
    radius *= sqrt(a);
    angle -= uTime * 1.5;
  }
  vec2 centre = toView(vec3((heavy ? uHoles[0].xy : uHoles[1].xy), 0.0)).xy;
  return vec3(centre + radius * vec2(cos(angle), sin(angle)), along);
}
`;

export { SKY };
