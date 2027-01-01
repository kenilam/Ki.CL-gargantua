/** Miller's planet up close: a shallow ocean under broken cloud. It always turns the same side to the hole, so its ground is fixed to that. */
const SURFACE = `
float solidAt(ivec3 cell) {
  return chance(uint(cell.x + 512) * 1973u + uint(cell.y + 512) * 9277u + uint(cell.z + 512) * 26699u);
}

float solid(vec3 at) {
  ivec3 cell = ivec3(floor(at));
  vec3 share = smoothstep(0.0, 1.0, fract(at));
  vec4 near = vec4(solidAt(cell), solidAt(cell + ivec3(1, 0, 0)), solidAt(cell + ivec3(0, 1, 0)), solidAt(cell + ivec3(1, 1, 0)));
  vec4 far = vec4(solidAt(cell + ivec3(0, 0, 1)), solidAt(cell + ivec3(1, 0, 1)), solidAt(cell + ivec3(0, 1, 1)), solidAt(cell + ivec3(1)));
  vec4 level = mix(near, far, share.z);
  vec2 row = mix(level.xz, level.yw, share.x);
  return mix(row.x, row.y, share.y);
}

/* The smallest detail a pixel can hold, in radii. */
float finest = 0.0;

float layers(vec3 at) {
  float total = 0.0;
  float weight = 0.5;
  for (int i = 0; i < 7; i++) {
    /* What is finer than a pixel would flicker. */
    total += weight * mix(0.5, solid(at), clamp(1.5 - finest * 5.0 * exp2(float(i)), 0.0, 1.0));
    at = at.yzx * 2.07 + 11.3;
    weight *= 0.5;
  }
  return total;
}

/*
 * \`n\` is a place on the planet: x toward the hole, y the way it moves, z along the disk's axis. \`eye\` is the way to the
 * viewer, \`facing\` is 1 where the ground faces it and 0 at the horizon, and \`over\` is 1 from a low orbit.
 */
vec3 surfaceOf(vec3 n, vec3 eye, float facing, float over, float pixel) {
  finest = pixel;
  /* The bright ring round the hole is its sun. It also moves so fast that the gas ahead of it shines brighter on it. */
  vec3 ring = vec3(0.995, 0.0, 0.1);
  float day = 0.95 * smoothstep(-0.12, 1.0, dot(n, ring)) + 0.75 * (1.0 - over) * smoothstep(-0.25, 0.85, dot(n, vec3(-0.47, 0.84, 0.28)));
  /* The ground goes by slowly. */
  float gone = uTime * 0.012;
  vec3 at = vec3(n.x * cos(gone) + n.z * sin(gone), n.y, n.z * cos(gone) - n.x * sin(gone));
  vec3 swirl = vec3(layers(at * 2.3 + 3.0), layers(at * 2.3 + 17.0), layers(at * 2.3 + 29.0)) - 0.5;
  float cloud = smoothstep(0.45, 0.7, layers(at * vec3(2.6, 2.6, 5.2) + swirl * 2.6 + 41.0));
  cloud = max(cloud, over * 0.75 * smoothstep(0.42, 0.72, layers(at * vec3(9.0, 15.0, 9.0) + swirl * 7.0 + 90.0)));
  /* Close by, the cloud shows its own grain. */
  float fine = over * (layers(at * 42.0 + swirl * 9.0) - 0.5);
  cloud = clamp(cloud + 0.9 * fine * (0.3 + cloud), 0.0, 1.0);
  float depth = layers(at * 5.0 + swirl + 71.0);
  vec3 sea = mix(vec3(0.07, 0.14, 0.18), vec3(0.25, 0.37, 0.41), smoothstep(0.3, 0.7, depth));
  vec3 ground = mix(sea, vec3(0.9, 0.91, 0.91), cloud * 0.9) * (1.0 + 0.7 * fine);
  vec3 colour = ground * (0.05 + day);
  /* The sea and the wet air mirror the ring, most toward the horizon under it. */
  float mirrors = max(dot(n, normalize(ring + eye)), 0.0);
  colour += vec3(1.0, 0.97, 0.93) * (0.55 * pow(mirrors, 60.0) * (1.0 - 0.6 * cloud) + 0.3 * pow(mirrors, 9.0) * over);
  /* Air, seen edge on. */
  colour += mix(vec3(0.42, 0.56, 0.64), vec3(0.8, 0.84, 0.86), over) * pow(1.0 - facing, 3.0) * (0.08 + 0.7 * day);
  return colour;
}
`;

export { SURFACE };
