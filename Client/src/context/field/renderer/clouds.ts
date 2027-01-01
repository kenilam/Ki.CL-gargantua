const SIZE = 64;

/** Small to large: how many bumps cross the block, and how much each size counts. */
const OCTAVES = [
  { bumps: 4, weight: 0.5 },
  { bumps: 8, weight: 0.27 },
  { bumps: 16, weight: 0.15 },
  { bumps: 32, weight: 0.08 },
];

/** A value for a corner of the grid, the same every time. */
const chance = (x: number, y: number, z: number, bumps: number) => {
  const wrapped = (value: number) => {
    return value % bumps;
  };
  let seed =
    Math.imul(wrapped(x) + 1, 374761393) ^
    Math.imul(wrapped(y) + 1, 668265263) ^
    Math.imul(wrapped(z) + 1, 2147483647) ^
    Math.imul(bumps, 1274126177);

  seed = Math.imul(seed ^ (seed >>> 13), 1274126177);

  return ((seed ^ (seed >>> 16)) >>> 0) / 4294967295;
};

const mix = (from: number, to: number, share: number) => {
  return from + (to - from) * share;
};

/** One size of bumps over the whole block, which repeats without a seam. */
const toLayer = (bumps: number) => {
  const step = SIZE / bumps;
  const corners = Float32Array.from({ length: bumps ** 3 }, (_, index) => {
    return chance(
      index % bumps,
      Math.floor(index / bumps) % bumps,
      Math.floor(index / bumps ** 2),
      bumps
    );
  });
  const at = (x: number, y: number, z: number) => {
    return corners[
      (x % bumps) + (y % bumps) * bumps + (z % bumps) * bumps ** 2
    ];
  };
  const places = Array.from({ length: SIZE }, (_, index) => {
    const corner = Math.floor(index / step);
    const share = index / step - corner;

    return { corner, share: share * share * (3 - 2 * share) };
  });

  return { at, places };
};

const toBlock = () => {
  const block = new Float32Array(SIZE ** 3);

  OCTAVES.forEach(({ bumps, weight }) => {
    const { at, places } = toLayer(bumps);

    places.forEach(({ corner: z, share: w }, k) => {
      places.forEach(({ corner: y, share: v }, j) => {
        places.forEach(({ corner: x, share: u }, i) => {
          const near = mix(
            mix(at(x, y, z), at(x + 1, y, z), u),
            mix(at(x, y + 1, z), at(x + 1, y + 1, z), u),
            v
          );
          const far = mix(
            mix(at(x, y, z + 1), at(x + 1, y, z + 1), u),
            mix(at(x, y + 1, z + 1), at(x + 1, y + 1, z + 1), u),
            v
          );

          block[i + j * SIZE + k * SIZE ** 2] += weight * mix(near, far, w);
        });
      });
    });
  });

  return Uint8Array.from(block, (value) => {
    return Math.round(value * 255);
  });
};

/** The gas as clouds: how dense it is at a place, turning with the disk. */
const CLOUDS = `
uniform highp sampler3D uClouds;
/* How far the dust along the planet's orbit has made way, so that the view can go down there and see out. */
uniform float uCleared;

/* How much of the block one GM/c² crosses. */
const float GRAIN = 0.13;

/* Half as thick as the disk is at \`r\`: thin by the hole, where gravity holds it down. */
float heightAt(float r) {
  return (0.06 + 0.1 * smoothstep(3.0, 7.0, r) * (r - 2.0)) * mix(1.0, 0.2 + 0.8 * smoothstep(0.0, 1.2, abs(r - STABLE)), uCleared);
}

/*
 * The inside turns faster and would wind a cloud into threads, so each set of clouds only lives a short while, and two
 * sets take turns.
 */
float billowsAt(vec3 q, float r, float level, float fine) {
  float rate = LIGHT / (pow(r, 1.5) + 1.0);
  float total = 0.0;
  for (int i = 0; i < 2; i++) {
    float life = uTime / 1.1 + float(i) * 0.5;
    float age = fract(life);
    float share = 1.0 - abs(2.0 * age - 1.0);
    float back = -rate * (age - 0.5) * 1.1;
    vec2 p = mat2(cos(back), sin(back), -sin(back), cos(back)) * q.xy;
    vec3 at = vec3(p, q.z * 1.5) * GRAIN + vec3(0.37, 0.61, 0.17) * (floor(life) * 2.0 + float(i));
    float large = textureLod(uClouds, at, level).r;
    /* The small ones are pushed about by the large, which curls them. */
    float small = fine > 0.0 ? textureLod(uClouds, at * 4.3 + large * 0.6, level + 2.1).r : 0.5;
    float least = fine > 0.0 ? textureLod(uClouds, at * 15.0 + small * 1.1, level + 3.9).r : 0.5;
    total += (0.5 * large + 0.3 * small + 0.2 * least) * share;
  }
  /* Two sets blended are flatter than one, most when they count the same. */
  float even = 1.0 - abs(2.0 * fract(uTime / 1.1) - 1.0);
  return (total - 0.5) * (1.0 + 0.4 * (1.0 - abs(2.0 * even - 1.0)));
}

/* Its edges are eaten away by the clouds, so the top of the disk is uneven. \`fine\` is 0 for a rough answer. */
float densityAt(vec3 q, float r, float level, float fine) {
  float up = abs(q.z) / heightAt(r);
  if (up > 1.3) {
    return 0.0;
  }
  float dense = 0.5 + 5.5 * billowsAt(q, r, level, fine) - 0.9 * up * up;
  return clamp(dense, 0.0, 1.0);
}
`;

const createClouds = (gl: WebGL2RenderingContext) => {
  const texture = gl.createTexture();

  gl.bindTexture(gl.TEXTURE_3D, texture);
  gl.texStorage3D(gl.TEXTURE_3D, 6, gl.R8, SIZE, SIZE, SIZE);
  gl.texSubImage3D(
    gl.TEXTURE_3D,
    0,
    0,
    0,
    0,
    SIZE,
    SIZE,
    SIZE,
    gl.RED,
    gl.UNSIGNED_BYTE,
    toBlock()
  );
  gl.texParameteri(
    gl.TEXTURE_3D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR
  );
  gl.generateMipmap(gl.TEXTURE_3D);

  return texture;
};

export { CLOUDS, createClouds };
