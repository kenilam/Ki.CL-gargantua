/** Puts the words' picture into the texture bound to TEXTURE_2D, `width` by `height` canvas pixels. */
type Write = (
  gl: WebGL2RenderingContext,
  size: { height: number; width: number }
) => void;

/** The words' picture on the card, and a way to read it back for where its ink is. */
const createWords = (gl: WebGL2RenderingContext) => {
  const texture = gl.createTexture();
  const frame = gl.createFramebuffer();
  let size = { height: 0, width: 0 };

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  return {
    read: () => {
      const pixels = new Uint8Array(size.width * size.height * 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        texture,
        0
      );
      gl.readPixels(
        0,
        0,
        size.width,
        size.height,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        pixels
      );
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);

      return pixels;
    },
    texture,
    write: (
      write: Write,
      { height, width }: { height: number; width: number }
    ) => {
      size = { height, width };
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        width,
        height,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null
      );
      write(gl, size);
    },
  };
};

export { createWords };
export type { Write };
