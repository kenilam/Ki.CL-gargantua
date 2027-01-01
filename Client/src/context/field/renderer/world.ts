import { SHARED } from './shared';
import { SKY } from './sky';
import { SURFACE } from './surface';

/**
 * The planet, the same from its arrival to low orbit. `uTo` is where its light comes from, which already counts how the
 * hole bends it. `uStretch` is what that does to its shape, and the rest is a ball seen straight on.
 */
const WORLD = `${SHARED}
${SKY}
${SURFACE}
/* From the view to its middle, in its radii. */
uniform vec3 uTo;
/* How many times longer it looks away from the hole, and round it. */
uniform vec2 uStretch;
/* The way to the hole from it, in the disk's plane. */
uniform vec2 uInward;
/* How far into its low orbit the view is. */
uniform float uOver;
uniform float uSeen;
out vec4 colour;

/* The way to the same place on a planet whose light isn't bent, with the hole straight ahead. */
vec3 unbent(vec3 way) {
  vec2 aside = normalize(uTo.xy);
  float middle = acos(clamp(-normalize(uTo).z, -1.0, 1.0));
  float out_ = middle + (acos(clamp(-way.z, -1.0, 1.0)) - middle) / uStretch.x;
  float round_ = atan(aside.x * way.y - aside.y * way.x, dot(aside, way.xy)) / uStretch.y;
  vec2 toward = aside * cos(round_) + vec2(-aside.y, aside.x) * sin(round_);
  return vec3(toward * sin(out_), -cos(out_));
}

void main() {
  vec2 aim = fromPage(vec2(gl_FragCoord.x, uSize.y * uRatio - gl_FragCoord.y) / uRatio);
  float from = 1.0 / max(uNear, 0.001);
  vec3 way = unbent(wayOf(aim, from));
  float closest = dot(uTo, way);
  float off = length(uTo - way * closest);
  float pixel = max(closest, 0.1) / (from * uUnit * uRatio);
  float edge = clamp(fwidth(off), 0.3 * pixel, 4.0 * pixel);
  if (closest <= 0.0 || off > 1.0 + 0.1 * uOver + 2.0 * edge) {
    discard;
  }
  vec3 n = normalize(way * (closest - sqrt(max(0.0, 1.0 - off * off))) - uTo);
  vec3 side = fromView(n);
  vec3 eye = -fromView(way);
  vec2 ahead = vec2(uInward.y, -uInward.x);
  /* From far off it's much smaller than a pixel, and only as bright as the share of one it fills. */
  float cover = clamp((1.0 - off) / edge + 0.5, 0.0, 1.0) * min(1.0, 3.14 / (pixel * pixel));
  vec3 sum = surfaceOf(
    vec3(dot(side.xy, uInward), dot(side.xy, ahead), side.z),
    vec3(dot(eye.xy, uInward), dot(eye.xy, ahead), eye.z),
    max(0.0, -dot(n, way)), uOver, pixel
  ) * cover;
  /* Its thin air, lit from behind. */
  float air = uOver * 0.5 * exp(-max(off - 1.0, 0.0) / 0.012) * (1.0 - cover);
  sum += vec3(0.75, 0.82, 0.86) * air;
  colour = vec4(sum, cover + air) * uSeen;
}
`;

export { WORLD };
