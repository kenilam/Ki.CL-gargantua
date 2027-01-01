import { HEAT } from './heat';
import { SHARED } from './shared';
import { SKY } from './sky';

/** The map covers this much of the disk, in GM/c², and a quarter turn more than one, so an arc never has to wrap. */
const BANDS = { from: 2.9, to: 17.2, turns: 1.25 };
const SIZE = { across: 1280, along: 1024 };

const float = (value: number) => {
  return value.toFixed(5);
};

/** What the map's writer and its reader agree on. */
const MAP = `
const float FROM = ${float(BANDS.from)};
const float TO = ${float(BANDS.to)};
const float TURNS = ${float(BANDS.turns)};
const float ROW = ${float((BANDS.to - BANDS.from) / SIZE.along)};
const float COLUMN = ${float(BANDS.turns / SIZE.across)};
`;

/** Draws every grain of the disk as an arc along its own orbit, on a map of the disk: turns across, distance up. */
const ARCS = `${SHARED}
${SKY}
${HEAT}
${MAP}
layout(location = 0) in vec4 aSpot;
layout(location = 1) in vec4 aMotion;
/* How far the arcs have grown, and how many grains there are. */
uniform float uDrawn;
uniform float uCount;
out float vLight;
out float vAlong;

void main() {
  uint id = uint(gl_InstanceID);
  float r = length(aSpot.xy);
  gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
  if (aSpot.w < 1.5 || aSpot.w > 2.5 || r < FROM || r > TO) {
    return;
  }

  /* Long arcs cover the map with fewer grains, so some give their light to the rest. */
  float kept = mix(1.0, 0.4, uDrawn);
  float stays = 1.0 - smoothstep(kept - 0.1, kept, chance(id * 4u + 13u) * 0.9);
  if (stays <= 0.0) {
    return;
  }

  float long_ = max(1.5 * COLUMN, 0.13 * uDrawn * (0.4 + 1.2 * chance(id * 4u + 14u)));
  long_ = min(long_, TURNS - 1.0);
  float head = atan(aSpot.y, aSpot.x) / (2.0 * PI);
  float start = fract(head - long_);

  /* Divided by how many would lie on one place, so the map is about 1 everywhere however many grains there are. */
  float out_ = clamp((r - STABLE + 0.6) / 18.0, 0.01, 1.0);
  float crowd = uCount * 0.027 * pow(out_, -0.333) * ROW * long_ * (kept - 0.05);
  float own = exp(4.6 * (trails(aSpot.xy, r) - 0.5));
  /* Neighbouring orbits shine alike, which makes bands of them. */
  float band = exp(uDrawn * (2.6 * (drift(vec2(r * 7.0, 3.0)) - 0.5) + 1.8 * (drift(vec2(r * 23.0, 9.0)) - 0.5)));
  vLight = own * band * stays * aMotion.w / crowd;
  vAlong = float(gl_VertexID);
  gl_Position = vec4(
    (start + long_ * vAlong) / TURNS * 2.0 - 1.0,
    (r - FROM) / (TO - FROM) * 2.0 - 1.0,
    0.0,
    1.0
  );
}
`;

const ARCS_FRAGMENT = `#version 300 es
precision highp float;
uniform float uDrawn;
in float vLight;
in float vAlong;
out vec4 light;
void main() {
  /* Brightest near its head, where the grain is. */
  float shape = 2.6 * smoothstep(0.0, 0.75, vAlong) * smoothstep(1.0, 0.8, vAlong) / 1.36;
  light = vec4(vLight * mix(1.0, shape, smoothstep(0.0, 0.1, uDrawn)));
}
`;

/** The disk's light where the grains have drawn it. \`pixel\` is how much of the disk one pixel sees, in GM/c². */
const BANDS_AT = `${MAP}
uniform sampler2D uBands;
/* Nothing where the graphics card can't draw the map, and the disk is smooth. */
uniform float uBanded;

float bandsAt(vec2 q, float r, float pixel) {
  /* Inside the last stable orbit no grain stays, so what falls in carries on the light of the last ones. */
  float held = max(r, STABLE - 0.45);
  float turn = fract(atan(q.y, q.x) / (2.0 * PI) + 0.35 * (held - r));
  float level = log2(max(pixel / ROW, 1.0));
  float up = (held - FROM) / (TO - FROM);
  float light = textureLod(uBands, vec2(turn / TURNS, up), level).r;
  if (turn < TURNS - 1.0) {
    light += textureLod(uBands, vec2((turn + 1.0) / TURNS, up), level).r;
  }
  return mix(1.0, light, uBanded);
}
`;

const createBands = (gl: WebGL2RenderingContext) => {
  const drawable = Boolean(
    gl.getExtension('EXT_color_buffer_float') ??
    gl.getExtension('EXT_color_buffer_half_float')
  );
  const texture = gl.createTexture();
  const target = gl.createFramebuffer();

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 6, gl.R16F, SIZE.across, SIZE.along);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  return {
    drawable,
    /** Draws the map anew with what `write` draws, each adding its light to what is there. */
    draw: (write: () => void) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        texture,
        0
      );
      gl.viewport(0, 0, SIZE.across, SIZE.along);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.blendFunc(gl.ONE, gl.ONE);
      write();
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    texture,
  };
};

export { ARCS, ARCS_FRAGMENT, BANDS_AT, createBands };
