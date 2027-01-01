/**
 * The stars behind everything, in the direction light comes from before the hole bends it. Each is a point on the page
 * where the light comes straight, and what the hole does to the sky it does to the star: near the ring it's drawn out
 * into an arc round the hole.
 */
const STARS = `
uint mixed(uint x) {
  x = (x ^ (x >> 16u)) * 0x45d9f3bu;
  x = (x ^ (x >> 16u)) * 0x45d9f3bu;
  return x ^ (x >> 16u);
}

/*
 * One set of stars, on a cube round the view whose sides are cut into cells that hold one star at most. \`few\` is how many
 * cells stay empty, \`dot_\` a star's size on the sky, and \`halo\` how much of a glow it has.
 */
vec3 starsOf(vec3 way, vec3 acrossX, vec3 acrossY, float cells, float few, float dot_, float halo) {
  vec3 size = abs(way);
  int side = size.x > size.y && size.x > size.z ? 0 : size.y > size.z ? 1 : 2;
  vec3 turned = side == 0 ? way.yzx : side == 1 ? way.zxy : way;
  acrossX = side == 0 ? acrossX.yzx : side == 1 ? acrossX.zxy : acrossX;
  acrossY = side == 0 ? acrossY.yzx : side == 1 ? acrossY.zxy : acrossY;

  vec2 flat_ = turned.xy / turned.z;
  vec2 spot = (flat_ * 0.5 + 0.5) * cells;
  vec2 cell = floor(spot);
  uint seed = mixed(uint(cell.x) + 128u * uint(cell.y) + 16384u * uint(side * 2 + (turned.z > 0.0 ? 1 : 0)) + uint(cells));
  float a = float(seed & 1023u) / 1023.0;
  float b = float((seed >> 10u) & 1023u) / 1023.0;
  float c = float((seed >> 20u) & 1023u) / 1023.0;
  if (c < few) {
    return vec3(0.0);
  }
  c = (c - few) / (1.0 - few);

  /* What one pixel covers of the sky, so a star smaller than that is dimmed and not lost between two. */
  float scale = 0.25 * uRatio * cells / abs(turned.z);
  vec2 stepX = (acrossX.xy - flat_ * acrossX.z) * scale * sign(turned.z);
  vec2 stepY = (acrossY.xy - flat_ * acrossY.z) * scale * sign(turned.z);
  float wide = dot_ * 0.5 * cells * (0.45 + 0.8 * c * c);
  float xx = stepX.x * stepX.x + stepY.x * stepY.x + wide * wide;
  float yy = stepX.y * stepX.y + stepY.y * stepY.y + wide * wide;
  float xy = stepX.x * stepX.y + stepY.x * stepY.y;
  float area = xx * yy - xy * xy;
  vec2 off = spot - cell - mix(vec2(0.25), vec2(0.75), vec2(a, b));
  float away = (yy * off.x * off.x - 2.0 * xy * off.x * off.y + xx * off.y * off.y) / area;
  /* Few are bright and most are faint. */
  float bright = 0.12 + 1.5 * pow(c, 6.0);
  float from = length(off);
  float ends = smoothstep(0.25, 0.1, from);
  float light = bright * exp(-0.5 * away) * wide * wide / sqrt(area) * ends;
  /* The glow ends before its cell does. */
  light += halo * bright * bright * 0.14 / (1.0 + from * from / (wide * wide * 9.0)) * ends * ends;
  /* Hot ones are a little blue and cool ones a little warm. */
  return light * mix(mix(vec3(1.0, 0.9, 0.8), vec3(0.82, 0.9, 1.0), a), vec3(1.0), 0.2);
}

/* The galaxy edge on: a faint band of stars too far to tell apart, with dust in front of it. */
float galaxyAt(vec3 way) {
  float up = dot(way, normalize(vec3(0.5, 0.25, 0.83))) + 0.1;
  float large = textureLod(uClouds, way * 0.45 + 0.2, 0.0).r;
  float small = textureLod(uClouds, way * 1.7 + 0.6, 0.0).r;
  float band = exp(-up * up / 0.05);
  float dust = smoothstep(0.42, 0.62, 0.6 * large + 0.4 * small + 0.1 * exp(-up * up / 0.004));
  return band * (0.35 + 1.3 * small) * (1.0 - 0.8 * dust);
}

/* Near, further and furthest. \`straight\` is the same way with nothing to bend it, which says how much sky a pixel covers. */
vec3 starsAt(vec3 way, vec3 straight) {
  vec3 acrossX = dFdx(way);
  vec3 acrossY = dFdy(way);
  float dot_ = sqrt(length(cross(dFdx(straight), dFdy(straight)))) * uRatio;
  float galaxy = galaxyAt(way);
  return 2.8 * starsOf(way, acrossX, acrossY, 11.0, 0.5, 1.25 * dot_, 1.0)
    + starsOf(way, acrossX, acrossY, 27.0, 0.35, 0.9 * dot_, 0.0)
    + (0.2 + 0.5 * galaxy) * starsOf(way, acrossX, acrossY, 80.0, 0.3, 0.7 * dot_, 0.0)
    + 0.055 * galaxy * vec3(1.0, 0.95, 0.9);
}
`;

export { STARS };
