type Source = { fragment: string; varyings?: string[]; vertex: string };

const compile = (gl: WebGL2RenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type)!;

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (
    !gl.getShaderParameter(shader, gl.COMPILE_STATUS) &&
    !gl.isContextLost()
  ) {
    throw new Error(gl.getShaderInfoLog(shader) ?? 'A shader did not compile.');
  }

  return shader;
};

/** A linked program, and a setter for its uniforms by name. */
const createProgram = (
  gl: WebGL2RenderingContext,
  { fragment, varyings, vertex }: Source
) => {
  const program = gl.createProgram();

  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment));

  if (varyings) {
    gl.transformFeedbackVaryings(program, varyings, gl.INTERLEAVED_ATTRIBS);
  }

  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'A program did not link.');
  }

  const places = new Map<string, WebGLUniformLocation | null>();
  const place = (name: string) => {
    if (!places.has(name)) {
      places.set(name, gl.getUniformLocation(program, name));
    }

    return places.get(name) ?? null;
  };

  return {
    set: (values: Record<string, number | readonly number[]>) => {
      Object.entries(values).forEach(([name, value]) => {
        const numbers = typeof value === 'number' ? [value] : [...value];

        if (numbers.length === 6) {
          gl.uniform3fv(place(name), numbers);
        } else if (numbers.length === 3) {
          gl.uniform3fv(place(name), numbers);
        } else if (numbers.length === 2) {
          gl.uniform2fv(place(name), numbers);
        } else {
          gl.uniform1fv(place(name), numbers);
        }
      });
    },
    unit: (name: string, unit: number) => {
      gl.uniform1i(place(name), unit);
    },
    use: () => {
      gl.useProgram(program);
    },
  };
};

export { createProgram };
