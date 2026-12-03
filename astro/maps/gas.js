// Painting recipes for the cloud worlds: Venus and the four giants.

// A soft stripe between two latitudes.
const STRIPE = /* glsl */ `
float stripe(float lat, float from, float to) {
  return smoothstep(from - 1.5, from + 1.5, lat) * (1.0 - smoothstep(to - 1.5, to + 1.5, lat));
}
`;

export const VENUS = /* glsl */ `
vec4 paint(vec3 p, vec2 uv) {
  float lat = latOf(p);
  vec3 q = vec3(p.x, p.y * 2.6, p.z);
  vec3 warp = vec3(fbm(q * 1.8, 4), fbm(q * 1.8 + 7.0, 4), fbm(q * 1.8 + 15.0, 4));
  float flow = fbm(q * 2.4 + warp * 2.2 + vec3(0.0, abs(p.y) * 2.5, 0.0), 6);
  float wisps = fbm(vec3(p.x, p.y * 6.0, p.z) * 4.0 + warp * 3.0, 5);
  vec3 colour = mix(vec3(0.82, 0.62, 0.34), vec3(0.98, 0.9, 0.68), smoothstep(-0.35, 0.35, flow));
  colour = mix(colour, vec3(1.0, 0.96, 0.84), smoothstep(0.05, 0.45, wisps) * 0.6);
  colour = mix(colour, vec3(0.92, 0.87, 0.72), smoothstep(48.0, 75.0, abs(lat) + flow * 12.0));
  return vec4(colour, 0.5);
}
`;

export const JUPITER = /* glsl */ `
${STRIPE}
vec4 paint(vec3 p, vec2 uv) {
  float turbulence = fbm(vec3(p.x, p.y * 5.0, p.z) * 4.5, 6);
  float eddies = fbm(vec3(p.x, p.y * 3.0, p.z) * 13.0 + turbulence * 2.0, 5);
  // The flow bends round the Great Red Spot.
  float spotDist = ovalDist(p, -22.0, 30.0, 14.0, 8.0);
  float swirl = 1.0 - smoothstep(0.0, 2.0, spotDist);
  float lat = latOf(p) + turbulence * 4.5 + eddies * 1.8 + swirl * 5.0 * sign(latOf(p) + 22.0);

  vec3 colour = vec3(0.86, 0.8, 0.7);
  colour = mix(colour, vec3(0.95, 0.92, 0.84), stripe(lat, -6.0, 6.0));
  colour = mix(colour, vec3(0.72, 0.5, 0.33), stripe(lat, 7.0, 18.0));
  colour = mix(colour, vec3(0.68, 0.46, 0.31), stripe(lat, -18.0, -8.0));
  colour = mix(colour, vec3(0.94, 0.89, 0.8), stripe(lat, 18.0, 24.0));
  colour = mix(colour, vec3(0.93, 0.87, 0.77), stripe(lat, -27.0, -19.0));
  colour = mix(colour, vec3(0.7, 0.55, 0.42), stripe(lat, 24.0, 31.0));
  colour = mix(colour, vec3(0.72, 0.57, 0.43), stripe(lat, -34.0, -28.0));
  colour = mix(colour, vec3(0.66, 0.57, 0.49), stripe(lat, 36.0, 41.0));
  colour = mix(colour, vec3(0.68, 0.58, 0.48), stripe(lat, -45.0, -40.0));
  colour = mix(colour, vec3(0.57, 0.52, 0.5), smoothstep(46.0, 62.0, abs(lat)));
  colour = mix(colour, vec3(0.42, 0.41, 0.45), smoothstep(62.0, 80.0, abs(lat)));
  colour = mix(colour, vec3(0.77, 0.6, 0.42), stripe(lat, -1.5, 1.0) * 0.6);
  colour += eddies * 0.14 + noise(vec3(p.x, p.y * 14.0, p.z) * 11.0) * 0.09;

  // Great Red Spot: an oval storm with arms wound round its middle.
  vec3 centre = place(-22.0, 30.0);
  float turn = (1.0 - clamp(spotDist, 0.0, 1.0)) * 6.0;
  vec3 wound = p * cos(turn) + cross(centre, p) * sin(turn) + centre * dot(centre, p) * (1.0 - cos(turn));
  float arms = fbm(wound * 22.0, 5);
  vec3 storm = mix(vec3(0.72, 0.27, 0.17), vec3(0.88, 0.5, 0.32), smoothstep(-0.25, 0.3, arms));
  storm = mix(storm, vec3(0.62, 0.2, 0.14), 1.0 - smoothstep(0.15, 0.45, spotDist));
  colour = mix(colour, vec3(0.96, 0.9, 0.8), (1.0 - smoothstep(1.05, 1.6, spotDist)) * 0.8);
  colour = mix(colour, storm, 1.0 - smoothstep(0.82, 1.08, spotDist + arms * 0.18));
  for (int i = 0; i < 5; i++) {
    float lon = float(i) * 47.0 - 130.0;
    colour = mix(colour, vec3(0.97, 0.95, 0.9), oval(p, -34.0, lon, 3.6, 2.6) * 0.9);
  }
  return vec4(colour, 0.5);
}
`;

export const SATURN = /* glsl */ `
${STRIPE}
vec4 paint(vec3 p, vec2 uv) {
  float turbulence = fbm(vec3(p.x, p.y * 6.0, p.z) * 3.0, 5);
  float lat = latOf(p) + turbulence * 2.2;
  vec3 colour = vec3(0.88, 0.76, 0.53);
  colour = mix(colour, vec3(0.97, 0.89, 0.68), stripe(lat, -8.0, 10.0));
  colour = mix(colour, vec3(0.78, 0.62, 0.41), stripe(lat, 14.0, 24.0));
  colour = mix(colour, vec3(0.8, 0.65, 0.44), stripe(lat, -26.0, -15.0));
  colour = mix(colour, vec3(0.93, 0.83, 0.6), stripe(lat, 30.0, 40.0));
  colour = mix(colour, vec3(0.79, 0.67, 0.47), stripe(lat, -50.0, -42.0));
  colour = mix(colour, vec3(0.66, 0.62, 0.52), smoothstep(55.0, 68.0, abs(lat)));
  colour *= 0.96 + noise(vec3(0.0, p.y * 38.0, 0.0) + turbulence * 0.3) * 0.16;
  // The six-sided jet stream round the north pole.
  float angle = mod(radians(lonOf(p)), 1.0472) - 0.5236;
  float hexagon = (90.0 - latOf(p)) * cos(angle);
  colour = mix(colour, vec3(0.45, 0.52, 0.55), 1.0 - smoothstep(11.0, 13.0, hexagon));
  colour = mix(colour, vec3(0.9, 0.82, 0.62), exp(-pow((hexagon - 13.0) / 0.9, 2.0)));
  return vec4(colour, 0.5);
}
`;

export const URANUS = /* glsl */ `
${STRIPE}
vec4 paint(vec3 p, vec2 uv) {
  float lat = latOf(p) + fbm(vec3(p.x, p.y * 4.0, p.z) * 2.0, 4) * 2.0;
  vec3 colour = vec3(0.52, 0.77, 0.81);
  colour = mix(colour, vec3(0.68, 0.86, 0.87), smoothstep(38.0, 70.0, lat));
  colour = mix(colour, vec3(0.59, 0.82, 0.84), stripe(lat, -6.0, 8.0));
  colour = mix(colour, vec3(0.5, 0.76, 0.82), stripe(lat, -40.0, -28.0));
  colour *= 0.98 + noise(vec3(0.0, p.y * 22.0, 0.0)) * 0.07;
  colour = mix(colour, vec3(0.9), oval(p, 30.0, 10.0, 7.0, 2.5) * 0.5);
  return vec4(colour, 0.5);
}
`;

export const NEPTUNE = /* glsl */ `
${STRIPE}
vec4 paint(vec3 p, vec2 uv) {
  float turbulence = fbm(vec3(p.x, p.y * 4.0, p.z) * 3.0, 5);
  float lat = latOf(p) + turbulence * 3.0;
  vec3 colour = vec3(0.2, 0.39, 0.82);
  colour = mix(colour, vec3(0.28, 0.52, 0.9), stripe(lat, -12.0, 18.0));
  colour = mix(colour, vec3(0.15, 0.29, 0.68), stripe(lat, -55.0, -38.0));
  colour = mix(colour, vec3(0.33, 0.55, 0.87), smoothstep(62.0, 80.0, abs(lat)));
  colour *= 0.93 + fbm(vec3(p.x, p.y * 9.0, p.z) * 4.0 + turbulence, 5) * 0.3;
  // Great Dark Spot with its bright companion clouds, and thin high streaks.
  colour = mix(colour, vec3(0.08, 0.17, 0.46), oval(p, -20.0, 20.0, 17.0, 8.0));
  float wisp = smoothstep(0.0, 0.35, fbm(vec3(p.x, p.y * 11.0, p.z) * 6.0, 5));
  float cloudy = max(oval(p, -30.0, 26.0, 18.0, 3.0), max(oval(p, 27.0, -40.0, 34.0, 2.6), oval(p, -52.0, 90.0, 40.0, 2.4)));
  colour = mix(colour, vec3(0.94, 0.97, 1.0), cloudy * (0.35 + wisp * 0.65));
  return vec4(colour, 0.5);
}
`;
