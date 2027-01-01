/** A place and whether it's at home, a speed and how visible it is. */
const MOTION = 8 * Float32Array.BYTES_PER_ELEMENT;

/** The grains' buffers: two for how they move, read from one while the other is written, and one each for home and color. */
const createGrains = (gl: WebGL2RenderingContext, count: number) => {
  const homes = gl.createBuffer();
  const colours = gl.createBuffer();
  /** Homes and colors in a chapter's words. */
  const chapters = { colours: gl.createBuffer(), homes: gl.createBuffer() };
  const motions = [gl.createBuffer(), gl.createBuffer()];
  const arrays = motions.map((motion) => {
    const array = gl.createVertexArray();

    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, motion);
    gl.bufferData(gl.ARRAY_BUFFER, count * MOTION, gl.DYNAMIC_COPY);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, MOTION, 0);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, MOTION, 16);
    gl.bindBuffer(gl.ARRAY_BUFFER, homes);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, colours);
    gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, chapters.homes);
    gl.bufferData(gl.ARRAY_BUFFER, count * 12, gl.STATIC_DRAW);
    gl.vertexAttribPointer(4, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, chapters.colours);
    gl.bufferData(gl.ARRAY_BUFFER, count * 4, gl.STATIC_DRAW);
    gl.vertexAttribPointer(5, 4, gl.UNSIGNED_BYTE, true, 0, 0);
    [0, 1, 2, 3, 4, 5].forEach((place) => {
      gl.enableVertexAttribArray(place);
    });

    return array;
  });
  /** The same motions, one grain to each arc. */
  const arcs = motions.map((motion) => {
    const array = gl.createVertexArray();

    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, motion);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, MOTION, 0);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, MOTION, 16);
    [0, 1].forEach((place) => {
      gl.enableVertexAttribArray(place);
      gl.vertexAttribDivisor(place, 1);
    });

    return array;
  });
  const feedback = gl.createTransformFeedback();
  let from = 0;

  gl.bindVertexArray(null);

  return {
    arcs: (drawn: number) => {
      gl.bindVertexArray(arcs[from]);
      gl.drawArraysInstanced(gl.LINES, 0, 2, drawn);
      gl.bindVertexArray(null);
    },
    draw: (drawn: number) => {
      gl.bindVertexArray(arrays[from]);
      gl.drawArrays(gl.POINTS, 0, drawn);
      gl.bindVertexArray(null);
    },
    rest: (
      {
        colours: ink,
        homes: seats,
      }: {
        colours: Uint8Array;
        homes: Float32Array;
      },
      told: boolean
    ) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, told ? chapters.homes : homes);
      gl.bufferData(gl.ARRAY_BUFFER, seats, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, told ? chapters.colours : colours);
      gl.bufferData(gl.ARRAY_BUFFER, ink, gl.STATIC_DRAW);
      /* A buffer bound here can't also be the one feedback writes to. */
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
    },
    step: (moved: number) => {
      gl.bindVertexArray(arrays[from]);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, feedback);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, motions[1 - from]);
      gl.enable(gl.RASTERIZER_DISCARD);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS, 0, moved);
      gl.endTransformFeedback();
      gl.disable(gl.RASTERIZER_DISCARD);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
      gl.bindVertexArray(null);
      from = 1 - from;
    },
  };
};

export { createGrains };
