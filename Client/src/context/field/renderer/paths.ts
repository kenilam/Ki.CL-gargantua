import { ANGLES, DISTANCES, toTable } from 'gargantua/light';

/** The table of light paths, for the card to look up where a grain is seen. */
const createPaths = (gl: WebGL2RenderingContext) => {
  const texture = gl.createTexture();

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R32F,
    DISTANCES,
    ANGLES,
    0,
    gl.RED,
    gl.FLOAT,
    toTable()
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  return texture;
};

export { createPaths };
