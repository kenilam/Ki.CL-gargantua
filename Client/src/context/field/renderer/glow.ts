import { createProgram } from './program';

/**
 * Light that bleeds into what is round it, as it does in an eye or a lens. The picture is drawn aside first, and then
 * onto the page with softer and softer copies of its bright parts over it.
 */
const GLOW = `#version 300 es
precision highp float;
uniform sampler2D uPicture;
uniform vec2 uSize;
uniform float uRatio;
out vec4 colour;

/* The small copies are blocks of pixels, so each is read at a few places and blended. */
vec4 softAt(vec2 at, float level) {
  vec2 off = exp2(level) / (uSize * uRatio);
  return 0.25 * textureLod(uPicture, at, level)
    + 0.125 * (textureLod(uPicture, at + vec2(off.x, 0.0), level) + textureLod(uPicture, at - vec2(off.x, 0.0), level)
      + textureLod(uPicture, at + vec2(0.0, off.y), level) + textureLod(uPicture, at - vec2(0.0, off.y), level))
    + 0.0625 * (textureLod(uPicture, at + off, level) + textureLod(uPicture, at - off, level)
      + textureLod(uPicture, at + vec2(off.x, -off.y), level) + textureLod(uPicture, at + vec2(-off.x, off.y), level));
}

void main() {
  vec2 at = gl_FragCoord.xy / (uSize * uRatio);
  vec4 sharp = texelFetch(uPicture, ivec2(gl_FragCoord.xy), 0);
  /* As wide on every screen, however many pixels it has. */
  float first = log2(uRatio);
  vec4 soft = vec4(0.0);
  for (int i = 2; i < 7; i++) {
    vec4 copy = softAt(at, first + float(i));
    /* Only what shines glows. The dark of the hole covers what is behind it and has no light to give. */
    float shines = max(copy.r, max(copy.g, copy.b));
    soft += vec4(copy.rgb, shines) * smoothstep(0.05, 0.7, shines) * 0.2;
  }
  soft *= 0.75;
  colour = vec4(sharp.rgb + soft.rgb * (1.0 - sharp.rgb), sharp.a + soft.a * (1.0 - sharp.a));
}
`;

const createGlow = (gl: WebGL2RenderingContext, vertex: string) => {
  const program = createProgram(gl, { fragment: GLOW, vertex });
  const target = gl.createFramebuffer();
  let texture: WebGLTexture | null = null;
  let held = { height: 0, width: 0 };

  const resize = (width: number, height: number) => {
    if (held.width === width && held.height === height) {
      return;
    }

    gl.deleteTexture(texture);
    texture = gl.createTexture();
    held = { height, width };
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(
      gl.TEXTURE_2D,
      Math.floor(Math.log2(Math.max(width, height))) + 1,
      gl.RGBA8,
      width,
      height
    );
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0
    );
  };

  return {
    /** Draws what `write` draws, and its glow. */
    draw: (write: () => void, ratio: number) => {
      gl.activeTexture(gl.TEXTURE0);
      resize(gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      write();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.generateMipmap(gl.TEXTURE_2D);
      program.use();
      program.set({
        uRatio: ratio,
        uSize: [gl.drawingBufferWidth / ratio, gl.drawingBufferHeight / ratio],
      });
      program.unit('uPicture', 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
};

export { createGlow };
