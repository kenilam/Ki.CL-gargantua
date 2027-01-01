import { BANDS_AT } from './bands';
import { CLOUDS } from './clouds';
import { HEAT } from './heat';
import { SHARED } from './shared';
import { SKY } from './sky';
import { STARS } from './stars';

const CLOSE_SCREEN = `#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
}
`;

/**
 * The settled hole from close by, where grains are too few to fill the page. It follows the light of every pixel back
 * past the hole, and where that light meets the disk it reads the map the grains have drawn.
 */
const CLOSE = `${SHARED}
${SKY}
${HEAT}
${BANDS_AT}
${CLOUDS}
${STARS}
/* How much of this view has taken over from the grains. */
uniform float uClose;
out vec4 colour;

/* Nothing is drawn further from the hole than this. */
const float REACH = 19.0;
const int STEPS = 200;

/* The light of the gas at a place in the disk, seen along \`ray\`, and how much there is of it. */
vec4 gasAt(vec3 q, vec3 ray, float pixel) {
  float r = length(q.xy);
  if (r < 2.05 || r > 17.0) {
    return vec4(0.0);
  }
  float dense = densityAt(q, r, log2(pixel * GRAIN * 64.0), 1.0);
  dense *= mix(1.0, smoothstep(0.03, 0.3, abs(r - STABLE)), uCleared) * (1.0 - smoothstep(7.0, 17.0, r)) * smoothstep(2.05, 3.0, r);
  /* The grains say where there's more of it, in lanes along the orbits. */
  float lanes = bandsAt(q.xy, r, max(pixel, 0.05));
  dense *= clamp(0.3 + 0.8 * lanes, 0.0, 1.3);
  if (dense < 0.004) {
    return vec4(0.0);
  }
  /* A thin disk's heat (Shakura and Sunyaev 1973). Inside the last stable orbit gas still glows a little as it falls in. */
  float x = min((STABLE - 0.25) / r, 1.0);
  float power = max(x * x * x * (1.0 - sqrt(x)) / 0.0567, 0.75 * smoothstep(2.05, 2.8, r) * smoothstep(5.0, 3.6, r));
  /* Gas coming toward the viewer is brighter, and light climbing away from the hole is dimmer. */
  float v = min(0.55, 1.0 / sqrt(r - 2.0 + 1.0));
  float toward = -dot(vec3(-q.y, q.x, 0.0) / r, ray) * v;
  float shift = sqrt(max(1.0 - 3.0 / max(r, 3.4), 0.12)) / (1.0 - toward);
  float light = mix(1.0, lanes, 0.6);
  /* The ring lights the clouds from the inside, so the side away from it is in shade, and so is what lies under others. */
  float before = densityAt(q * vec3(vec2(1.0 - 0.5 / r), 1.5), r, 1.0, 0.0);
  float shade = mix(1.25, 0.22, before * smoothstep(3.0, 5.0, r));
  float bright = pow(power, 0.62) * pow(shift, 2.2) * light * 1.9 * shade;
  float glow = 1.0 - exp(-bright);
  float warm = clamp(pow(power, 0.3) * shift * (0.6 + 0.4 * shade), 0.0, 1.0);
  return vec4(heat(warm) * (0.16 * shade + glow), dense);
}

void main() {
  vec2 page = vec2(gl_FragCoord.x, uSize.y * uRatio - gl_FragCoord.y) / uRatio;
  vec2 aim = fromPage(page);
  float from = 1.0 / max(uNear, 0.001);
  vec3 eye = vec3(0.0, 0.0, from);
  float aside = length(aim);
  vec3 way = wayOf(aim, from);
  vec3 sum = vec3(0.0);
  float cover = 0.0;
  /* Space is stretched toward the hole, so what the eye sees at an angle left at a wider one in these coordinates. */
  way = normalize(vec3(way.xy, way.z * sqrt(max(0.05, 1.0 - 2.0 / from))));

  /* Light far from the hole goes straight, so it starts where that ends. */
  float middle = -dot(eye, way);
  float miss = dot(eye, eye) - middle * middle;
  bool passes = from > REACH && (miss > REACH * REACH || middle < 0.0);
  vec3 at = fromView(eye + way * (passes ? 0.0 : max(0.0, middle - sqrt(max(0.0, REACH * REACH - miss)))));
  vec3 straight = fromView(way);
  vec3 viewer = fromView(eye);
  vec3 speed = fromView(way);
  vec3 turning = cross(at, speed);
  float turned = dot(turning, turning);

  /* How much of the disk's light the ray passes close to, which the eye can't see faint stars beside. */
  float haze = 0.0;

  for (int i = 0; i < STEPS && !passes; i++) {
    float r = length(at);
    if (r < 2.02) {
      cover = 1.0;
      break;
    }
    if ((r > REACH + 0.1 && dot(at, speed) > 0.0) || cover > 0.99) {
      break;
    }
    /* Light's path past a hole that doesn't spin (Schwarzschild). */
    float tick = clamp(0.09 * (r - 1.2), 0.03, 1.4);
    /* Short steps through the clouds, and none so long that it jumps over them. */
    float round_ = length(at.xy);
    if (round_ < 18.0) {
      float tall = heightAt(round_);
      tick = min(tick, max(0.36 * tall + 0.02, 0.75 * (abs(at.z) - 1.2 * tall)));
    }
    /* Each pixel starts at its own place, or the steps would show as layers. */
    tick *= i == 0 ? 0.3 + 0.7 * chanceAt(ivec2(gl_FragCoord.xy)) : 1.0;
    vec3 half_ = speed - 1.5 * turned * at / pow(r, 5.0) * tick;
    vec3 next = at + half_ * tick;
    float there = length(next);
    vec3 going = half_ - 1.5 * turned * next / pow(there, 5.0) * tick;

    vec3 halfway = 0.5 * (at + next);
    float wide_ = length(halfway.xy);
    haze += length(next - at) * exp(-abs(halfway.z) / (0.12 * wide_)) * (1.0 - smoothstep(6.0, 17.0, wide_));
    float high = heightAt(wide_);
    if (wide_ < 17.0 && min(abs(at.z), abs(next.z)) < 1.3 * high) {
      float far = distance(halfway, viewer);
      vec4 gas = gasAt(halfway, normalize(next - at), far / (from * uUnit * uRatio) * 1.5);
      float thick = 1.0 - exp(-gas.a * length(next - at) * 1.1 / high);
      sum += gas.rgb * thick * (1.0 - cover);
      cover += thick * (1.0 - cover);
    }

    at = next;
    speed = going;
  }

  /* The ring is bright enough to glare. */
  float dark = 2.0 * tan(0.5 * asin(min(1.0, SHADOW / from * sqrt(max(0.05, 1.0 - 2.0 / from)))));
  float beyond = abs(aside / from - dark) / dark;
  float glare = smoothstep(0.14, 0.26, uNear) * (0.8 * exp(-beyond / 0.1) + 0.34 * exp(-beyond / 0.45));
  sum += heat(0.85) * glare * (1.0 - cover * step(aside / from, dark) * 0.5);
  cover += glare * (1.0 - cover);

  /* Stars only show where the disk and the ring leave the sky dark. */
  vec3 stars = starsAt(normalize(speed), straight);
  bool gone = passes || (length(at) > 8.0 && dot(at, speed) > 0.0);
  float washed = exp(-0.45 * haze - 1.2 * exp(-beyond / 0.15) * smoothstep(0.14, 0.26, uNear));
  stars = gone ? 1.0 - exp(-stars * washed * pow(1.0 - min(cover, 1.0), 2.0) * 1.6) : vec3(0.0);
  float star = max(stars.r, max(stars.g, stars.b));
  sum += stars;
  cover += star * (1.0 - cover);

  colour = vec4(sum, cover) * uClose;
}
`;

export { CLOSE, CLOSE_SCREEN };
