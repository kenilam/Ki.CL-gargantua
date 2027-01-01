import { SHARED } from './shared';

const SCREEN = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0);
}
`;

/** The words as the browser drew them, less what has come loose. */
const WORDS = `${SHARED}
uniform sampler2D uWords;
/* Letters that come loose later than this are solid. */
uniform float uLanded;
/* How solid the words are when that doesn't decide it: point by point, or all at once with less motion. */
uniform float uBack;
uniform float uPoints;
uniform float uFades;
/* A chapter's words lie over the scene, which is quieter behind them. */
uniform float uQuiet;
uniform vec3 uPage;
out vec4 colour;

void main() {
  vec2 at = vec2(gl_FragCoord.x, uSize.y * uRatio - gl_FragCoord.y);
  float solid = uFades > 0.5 ? uBack : uPoints > 0.5 ? lands(at, uBack) : step(uLanded, loosens(at));
  colour = texelFetch(uWords, clamp(ivec2(floor(at)), ivec2(0), textureSize(uWords, 0) - 1), 0) * solid;
  float quiet = uQuiet * 0.72 * smoothstep(0.62, 0.9, at.y / (uSize.y * uRatio));
  colour += vec4(uPage * quiet, quiet) * (1.0 - colour.a);
}
`;

export { SCREEN, WORDS };
