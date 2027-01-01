/** The gas, for every shader that draws it. */
const HEAT = `
/* A glow's color from how hot it is: near white with a little warmth. */
vec3 heat(float t) {
  return mix(
    mix(vec3(0.29, 0.22, 0.19), vec3(0.78, 0.67, 0.58), smoothstep(0.1, 0.5, t)),
    vec3(0.98, 0.95, 0.91),
    smoothstep(0.45, 1.0, t)
  );
}

/* The gas is uneven, and because the inside turns faster, its patches are drawn out into trails. Two sets take turns, so neither winds up for good. */
float trails(vec2 q, float r) {
  float rate = LIGHT / (pow(r, 1.5) + 1.0);
  float total = 0.0;
  for (int i = 0; i < 2; i++) {
    float life = uTime / 9.0 + float(i) * 0.5;
    float age = fract(life);
    float back = -rate * age * 9.0 * 0.5;
    vec2 p = mat2(cos(back), sin(back), -sin(back), cos(back)) * q / pow(r, 0.55) + floor(life) * 17.0 + float(i) * 53.0;
    total += (0.5 * drift(p * 1.6) + 0.3 * drift(p * 4.1 + 31.0) + 0.2 * drift(p * 9.0 + 67.0)) * (1.0 - abs(2.0 * age - 1.0));
  }
  return total;
}
`;

export { HEAT };
