// Pictures of far worlds. Nobody has seen their surfaces: these are drawings of what they might be.

export const OCEAN = /* glsl */ `
vec4 paint(vec3 p, vec2 uv) {
  vec3 warp = vec3(fbm(p * 2.5, 4), fbm(p * 2.5 + 8.0, 4), fbm(p * 2.5 + 3.0, 4));
  vec3 sea = mix(vec3(0.02, 0.18, 0.32), vec3(0.05, 0.45, 0.55), 0.5 + fbm(p * 2.0 + warp, 5));
  float cloud = smoothstep(0.05, 0.5, fbm(vec3(p.x, p.y * 2.5, p.z) * 3.0 + warp * 2.0, 7));
  return vec4(mix(sea, vec3(0.9, 0.95, 0.97), cloud), 1.0 - cloud);
}
`;

// An Earth-sized world: seas and land with reddish plants under its orange star.
export const GARDEN = /* glsl */ `
vec4 paint(vec3 p, vec2 uv) {
  float height = fbm(p * 1.9 + vec3(4.0, 1.0, 8.0), 7);
  float land = smoothstep(0.0, 0.03, height);
  vec3 sea = mix(vec3(0.03, 0.14, 0.3), vec3(0.08, 0.34, 0.45), smoothstep(-0.25, 0.0, height));
  vec3 soil = mix(vec3(0.55, 0.22, 0.2), vec3(0.72, 0.52, 0.28), smoothstep(-0.1, 0.25, fbm(p * 5.0, 5)));
  soil = mix(soil, vec3(0.38, 0.28, 0.24), smoothstep(0.18, 0.4, height));
  vec3 colour = mix(sea, soil, land);
  colour = mix(colour, vec3(0.93), smoothstep(66.0, 74.0, abs(latOf(p)) + fbm(p * 9.0, 4) * 10.0));
  float cloud = smoothstep(0.12, 0.55, fbm(vec3(p.x, p.y * 2.2, p.z) * 3.6 + 5.0, 7));
  return vec4(mix(colour, vec3(0.97), cloud * 0.85), (1.0 - land) * (1.0 - cloud));
}
`;

export const GAS_TAN = /* glsl */ `
vec4 paint(vec3 p, vec2 uv) {
  float turbulence = fbm(vec3(p.x, p.y * 5.0, p.z) * 3.0, 6);
  float band = noise(vec3(0.0, p.y * 9.0 + turbulence * 1.6, 1.0));
  vec3 colour = mix(vec3(0.52, 0.34, 0.3), vec3(0.93, 0.8, 0.62), smoothstep(-0.25, 0.25, band));
  return vec4(colour + turbulence * 0.12, 0.5);
}
`;

const rock = (low, high, seed) => /* glsl */ `
vec4 paint(vec3 p, vec2 uv) {
  vec2 big = craters(p, 4.0, 0.4, ${seed}.0);
  vec2 small = craters(p, 14.0, 0.5, ${seed + 3}.0);
  float tone = fbm(p * 2.5 + ${seed}.0, 6);
  vec3 colour = mix(vec3(${low}), vec3(${high}), smoothstep(-0.3, 0.3, tone)) + big.y * 0.06 + small.y * 0.05;
  return vec4(colour, 0.5 + big.x * 0.3 + small.x * 0.18 + tone * 0.08);
}
`;

export const ROCK_RUST = rock('0.45, 0.2, 0.14', '0.82, 0.52, 0.3', 51);
export const ROCK_GREY = rock('0.3, 0.3, 0.33', '0.62, 0.58, 0.55', 61);
export const ROCK_ICE = rock('0.45, 0.62, 0.74', '0.93, 0.96, 1.0', 71);
export const ROCK_NIGHT = rock('0.14, 0.17, 0.27', '0.4, 0.36, 0.5', 81);
