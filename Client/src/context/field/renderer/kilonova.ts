import { MOTES } from './motes';

const COUNT = 360_000;

/**
 * What two merging neutron stars throw out: a blast wave, sparks, and a cloud. What leaves along the orbit is rich in
 * the heaviest elements and glows red, and the rest blue. Its size comes from the story, but the motes go on streaming
 * out through it, so it still explodes while the scroll rests.
 */
const KILONOVA = `${MOTES}
uniform float uFront;
uniform float uHeat;
uniform float uRadius;
uniform float uWave;

const uint TRAIL = 24u;

void main() {
  float turn = pick(10);
  vec3 way = anyWay();
  vec3 tint;
  float far;
  float strength;
  float size = 1.1;

  if (turn < 0.16) {
    /* The front. It isn't even: it runs ahead where it met less. */
    float torn = textureLod(uClouds, way * 0.5 + 0.6, 0.0).r;
    float behind = pow(pick(2), 3.0);
    far = uFront * (0.86 + 0.28 * torn) * (1.0 - 0.3 * behind);
    tint = mix(vec3(0.85, 0.95, 1.0), vec3(0.25, 0.45, 1.0), behind);
    strength = uWave * (0.9 - 0.6 * behind) * (0.4 + 0.6 * pick(4));
    size = 1.1 + pick(5);
  } else if (turn < 0.28) {
    /* Weaker waves that follow it, one after another. */
    float shell = fract(uTime * 0.3 + floor(pick(3) * 3.0) / 3.0);
    float torn = textureLod(uClouds, way * 0.5 + 0.2 + shell * 0.15, 0.0).r;
    float behind = pow(pick(2), 2.5);
    far = uRadius * 1.9 * shell * (0.8 + 0.4 * torn) * (1.0 - 0.22 * behind);
    tint = mix(vec3(0.8, 0.92, 1.0), vec3(0.3, 0.45, 1.0), behind);
    strength = 0.75 * uShown * (1.0 - uWave) * smoothstep(0.05, 0.3, shell) * pow(1.0 - shell, 1.3) * (1.0 - 0.7 * behind);
    size = 1.1 + 0.7 * pick(5);
  } else if (turn < 0.5) {
    /* Sparks. Motes that share a way follow each other along it, and it's thrown again and again. */
    uint ray = uint(gl_VertexID) / TRAIL;
    float fast = chance(ray * 7u + 3u);
    float flies = uTime * (0.28 + 0.4 * fast) + chance(ray * 7u + 5u);
    uint throw_ = ray * 7u + uint(floor(flies)) * 7919u;
    float out_ = fract(flies);
    float up = 2.0 * chance(throw_ + 1u) - 1.0;
    float round_ = 2.0 * PI * chance(throw_ + 2u);
    way = vec3(sqrt(1.0 - up * up) * vec2(cos(round_), sin(round_)), up);
    float behind = pick(2);
    float reach = min(uFront, uRadius * 2.3);
    far = reach * (0.15 + 1.05 * out_) * (1.0 - 0.25 * behind);
    tint = mix(vec3(1.0), mix(vec3(0.35, 0.6, 1.0), vec3(1.0, 0.55, 0.3), step(0.6, chance(throw_ + 4u))), sqrt(behind));
    strength = max(uWave, uShown) * pow(1.0 - behind, 1.5) * smoothstep(0.0, 0.1, out_) * (1.0 - smoothstep(0.55, 1.0, out_));
    size = 2.2 - behind;
  } else {
    /* The cloud. A mote comes in at the middle, runs to the edge and comes in again. */
    float age = fract(pick(2) + uTime * (0.07 + 0.06 * pick(9)));
    float depth = pow(age, 0.6);
    /* The middle turns faster, and the lumps change as it goes. */
    float winds = uTime * 0.16 / (0.35 + depth);
    way.xy = mat2(cos(winds), sin(winds), -sin(winds), cos(winds)) * way.xy;
    vec3 still_ = way;
    still_.xy = mat2(cos(winds * 0.6), -sin(winds * 0.6), sin(winds * 0.6), cos(winds * 0.6)) * still_.xy;
    float large = textureLod(uClouds, still_ * 0.33 + vec3(0.31, 0.31, uTime * 0.012), 0.0).r;
    float small = textureLod(uClouds, still_ * 0.95 + vec3(0.17, 0.17, -uTime * 0.03), 0.0).r;
    /* Round lumps with creases between them. */
    float lumps = 0.6 * abs(2.0 * large - 1.0) + 0.9 * abs(2.0 * small - 1.0);
    far = uRadius * depth * (0.62 + 1.25 * lumps);
    way.z *= 0.82;
    float red = smoothstep(0.42, 0.1, abs(way.z) + 0.25 * (small - 0.5));
    float crest = clamp(lumps * 2.2 * depth, 0.0, 1.0);
    tint = mix(vec3(0.16, 0.3, 0.95), vec3(0.72, 0.9, 1.0), crest);
    tint = mix(tint, mix(vec3(0.75, 0.12, 0.2), vec3(1.0, 0.62, 0.35), crest), 0.85 * red);
    tint = mix(tint, vec3(1.0), max(uHeat * (1.0 - 0.6 * depth), 0.75 * smoothstep(0.35, 0.05, depth)));
    strength = uShown * (0.3 + 0.75 * pick(4)) * (0.45 + 1.2 * lumps) * smoothstep(0.0, 0.08, age) * (1.0 - smoothstep(0.8, 1.0, age));
    size += 1.1 * pick(5) * pick(5);
  }

  vec3 view = toView(way * far);
  /* The near side is in front of the rest. */
  strength *= 0.55 + 0.45 * smoothstep(-0.6, 0.6, view.z / max(far, 0.001));
  /* As it thins, the hole shows in the middle. */
  float clears = 1.0 - smoothstep(0.3, 0.9, uShown);
  float dark = length(view.xy) < SHADOW * smoothstep(0.3, 0.9, uGrown) ? (view.z < 0.0 ? 1.0 : 0.8) * clears : 0.0;
  show(toPage(view.xy), tint, strength * (1.0 - dark), 0.35, size);
}
`;

export { COUNT, KILONOVA };
