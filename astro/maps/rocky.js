// Painting recipes for the bare rocky worlds: Moon, Mercury, Mars. Alpha is height (0.5 is level).

export const MOON = /* glsl */ `
// The dark lava seas, where they really are.
float maria(vec3 q) {
  float m = oval(q, 20.0, -57.0, 24.0, 30.0); // Oceanus Procellarum
  m = max(m, spot(q, 34.0, -17.0, 18.0)); // Imbrium
  m = max(m, spot(q, 28.0, 17.0, 11.5)); // Serenitatis
  m = max(m, spot(q, 9.0, 31.0, 13.0)); // Tranquillitatis
  m = max(m, spot(q, -7.0, 51.0, 11.0)); // Fecunditatis
  m = max(m, oval(q, 17.0, 59.0, 9.0, 7.5)); // Crisium
  m = max(m, spot(q, -15.0, 35.0, 6.0)); // Nectaris
  m = max(m, spot(q, -20.0, -17.0, 11.0)); // Nubium
  m = max(m, spot(q, -24.0, -39.0, 7.0)); // Humorum
  m = max(m, spot(q, -10.0, -23.0, 8.0)); // Cognitum
  m = max(m, spot(q, 13.0, 4.0, 5.0)); // Vaporum
  m = max(m, spot(q, 8.0, -30.0, 9.0)); // Insularum
  m = max(m, oval(q, 56.0, -5.0, 34.0, 4.5)); // Frigoris
  m = max(m, spot(q, -19.0, -93.0, 6.0)); // Orientale
  m = max(m, spot(q, 27.0, 148.0, 6.0)); // Moscoviense
  m = max(m, spot(q, -34.0, 163.0, 6.0)); // Ingenii
  return m;
}

vec4 paint(vec3 p, vec2 uv) {
  vec3 warp = vec3(fbm(p * 7.0, 5), fbm(p * 7.0 + 19.0, 5), fbm(p * 7.0 + 41.0, 5));
  vec3 q = normalize(p + warp * 0.11);
  float sea = clamp(maria(q) * (0.85 + fbm(p * 13.0, 5) * 0.7), 0.0, 1.0);
  vec2 big = craters(p, 5.0, 0.45, 1.0);
  vec2 mid = craters(p, 13.0, 0.6, 5.0);
  vec2 small = craters(p, 34.0, 0.7, 9.0);
  vec2 tiny = craters(p, 80.0, 0.7, 13.0);
  float old = 1.0 - sea * 0.75;
  float height = (big.x * 0.55 + mid.x * 0.35) * old + small.x * 0.16 + tiny.x * 0.07 + fbm(p * 9.0, 5) * 0.05 * old;

  float tone = 0.66 + fbm(p * 4.0, 6) * 0.12 + noise(p * 90.0) * 0.07;
  tone = mix(tone, 0.37 + fbm(p * 9.0, 5) * 0.14, sea);
  tone -= 0.12 * spot(q, -53.0, -169.0, 30.0); // South Pole-Aitken basin
  tone += (mid.y * 0.12 + small.y * 0.1) * old;

  tone += rays(p, -43.3, -11.4, 80.0, 2.0) * 0.2 // Tycho
    + rays(p, 9.6, -20.1, 26.0, 4.0) * 0.11 // Copernicus
    + rays(p, 8.1, -38.0, 14.0, 6.0) * 0.07 // Kepler
    + rays(p, 23.7, -47.4, 9.0, 8.0) * 0.13 // Aristarchus
    + rays(p, -8.9, 61.0, 14.0, 10.0) * 0.08; // Langrenus
  tone = mix(tone, 0.42, spot(q, 51.6, -9.4, 2.6)); // Plato's dark floor
  tone = mix(tone, 0.4, spot(q, -5.4, -68.6, 4.0)); // Grimaldi
  // Clavius, Tycho and Copernicus
  height -= 0.12 * spot(p, -58.4, -14.4, 4.0) + 0.1 * spot(p, -43.3, -11.4, 1.8) + 0.1 * spot(p, 9.6, -20.1, 2.0);

  vec3 colour = vec3(tone) * mix(vec3(1.0, 0.985, 0.95), vec3(0.93, 0.95, 1.0), sea);
  return vec4(colour, 0.5 + height);
}
`;

export const MERCURY = /* glsl */ `
vec4 paint(vec3 p, vec2 uv) {
  vec3 q = normalize(p + vec3(fbm(p * 5.0, 4), fbm(p * 5.0 + 9.0, 4), fbm(p * 5.0 + 5.0, 4)) * 0.08);
  vec2 big = craters(p, 4.0, 0.5, 21.0);
  vec2 mid = craters(p, 11.0, 0.7, 22.0);
  vec2 small = craters(p, 28.0, 0.8, 23.0);
  vec2 tiny = craters(p, 70.0, 0.8, 24.0);
  float basin = arc(q, 30.5, 170.0); // Caloris
  float height = big.x * 0.5 + mid.x * 0.34 + small.x * 0.18 + tiny.x * 0.08
    + 0.05 * exp(-pow((basin - 18.0) / 2.5, 2.0));

  vec3 colour = mix(vec3(0.47, 0.41, 0.36), vec3(0.7, 0.61, 0.51), 0.5 + fbm(p * 3.0, 6));
  colour = mix(colour, vec3(0.72, 0.62, 0.48), 1.0 - smoothstep(13.0, 17.0, basin));
  colour = mix(colour, vec3(0.37, 0.36, 0.37), smoothstep(0.1, 0.4, fbm(p * 2.2 + 4.0, 5)));
  colour += mid.y * 0.13 + small.y * 0.12 + big.y * 0.05;
  colour += rays(p, -11.3, -31.0, 60.0, 3.0) * 0.2 + rays(p, 58.0, 16.0, 70.0, 5.0) * 0.14;
  colour *= 0.94 + noise(p * 110.0) * 0.16;
  return vec4(colour, 0.5 + height);
}
`;

export const MARS = /* glsl */ `
float darkLand(vec3 q) {
  float d = oval(q, 9.0, 69.0, 9.0, 15.0); // Syrtis Major
  d = max(d, oval(q, 46.0, -25.0, 22.0, 13.0)); // Mare Acidalium
  d = max(d, oval(q, -24.0, -35.0, 28.0, 11.0)); // Mare Erythraeum
  d = max(d, oval(q, -8.0, 22.0, 26.0, 5.0)); // Sinus Sabaeus
  d = max(d, oval(q, -3.0, 0.0, 9.0, 5.0)); // Sinus Meridiani
  d = max(d, oval(q, -22.0, 142.0, 34.0, 9.0)); // Mare Cimmerium
  d = max(d, oval(q, -28.0, -155.0, 30.0, 8.0)); // Mare Sirenum
  d = max(d, oval(q, -18.0, 103.0, 20.0, 11.0)); // Mare Tyrrhenum
  d = max(d, oval(q, -27.0, -88.0, 9.0, 7.0)); // Solis Lacus
  d = max(d, oval(q, 47.0, 112.0, 26.0, 11.0)); // Utopia
  d = max(d, oval(q, -52.0, 30.0, 60.0, 8.0));
  return d;
}

float toSegment(vec3 p, vec3 a, vec3 b) {
  vec3 ab = b - a;
  return length(p - a - ab * clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0));
}

// Valles Marineris.
float canyon(vec3 q) {
  float d = toSegment(q, place(-6.0, -101.0), place(-8.0, -88.0));
  d = min(d, toSegment(q, place(-8.0, -88.0), place(-13.0, -73.0)));
  d = min(d, toSegment(q, place(-13.0, -73.0), place(-14.0, -58.0)));
  d = min(d, toSegment(q, place(-14.0, -58.0), place(-6.0, -43.0)));
  return min(d, toSegment(q, place(-9.0, -77.0), place(-7.0, -64.0)) * 1.4);
}

vec4 paint(vec3 p, vec2 uv) {
  vec3 warp = vec3(fbm(p * 6.0, 5), fbm(p * 6.0 + 13.0, 5), fbm(p * 6.0 + 29.0, 5));
  vec3 q = normalize(p + warp * 0.19);
  float south = smoothstep(10.0, -15.0, latOf(q));
  vec2 big = craters(p, 6.0, 0.45, 31.0);
  vec2 mid = craters(p, 16.0, 0.6, 32.0);
  vec2 small = craters(p, 40.0, 0.6, 33.0);
  float height = (big.x * 0.3 + mid.x * 0.2) * (0.35 + south) + small.x * 0.08 + fbm(p * 8.0, 6) * 0.07;

  vec3 colour = mix(vec3(0.74, 0.39, 0.2), vec3(0.87, 0.55, 0.29), 0.5 + fbm(p * 3.5, 6));
  float dark = darkLand(q) * (0.45 + 0.9 * smoothstep(-0.35, 0.25, fbm(p * 11.0, 6)));
  dark += smoothstep(0.05, 0.4, fbm(q * 4.0 + 2.0, 6)) * 0.35;
  colour = mix(colour, vec3(0.37, 0.22, 0.17), clamp(dark, 0.0, 0.92));
  colour = mix(colour, vec3(0.93, 0.66, 0.41), spot(q, -42.0, 70.0, 20.0)); // Hellas
  colour = mix(colour, vec3(0.9, 0.62, 0.4), spot(q, -50.0, -43.0, 9.0)); // Argyre
  height -= 0.14 * spot(p, -42.0, 70.0, 20.0) + 0.08 * spot(p, -50.0, -43.0, 9.0);
  colour += (mid.y * 0.07 + small.y * 0.04) * (0.4 + south);

  float rift = canyon(normalize(p + warp * 0.035));
  float jagged = rift + fbm(p * 22.0, 4) * 0.022;
  float deep = 1.0 - smoothstep(0.004, 0.04, jagged);
  colour = mix(colour, vec3(0.46, 0.2, 0.12), deep * 0.85);
  colour = mix(colour, vec3(0.95, 0.66, 0.42), exp(-pow((jagged - 0.045) / 0.01, 2.0)) * 0.4);
  height += -0.2 * deep + 0.05 * exp(-pow((jagged - 0.045) / 0.012, 2.0));

  // Olympus Mons and the three Tharsis volcanoes: lat, lon, radius.
  vec3 peaks[4] = vec3[4](vec3(18.6, -134.0, 5.5), vec3(11.0, -104.5, 3.2), vec3(0.8, -113.0, 3.0), vec3(-9.0, -121.0, 3.4));
  for (int i = 0; i < 4; i++) {
    float d = arc(p, peaks[i].x, peaks[i].y) / peaks[i].z;
    height += max(0.0, 1.0 - d) * 0.22 - (1.0 - smoothstep(0.1, 0.2, d)) * 0.08;
    colour = mix(colour, vec3(0.5, 0.25, 0.15), (1.0 - smoothstep(0.1, 0.22, d)) * 0.9 + exp(-pow((d - 1.0) * 5.0, 2.0)) * 0.35);
  }

  float far = latOf(p) + fbm(p * 12.0, 4) * 6.0;
  float cap = max(smoothstep(76.0, 79.0, far), smoothstep(79.0, 82.0, -far));
  colour *= 0.93 + noise(p * 100.0) * 0.17;
  colour = mix(colour, vec3(0.96, 0.95, 0.93), cap);
  return vec4(colour, 0.5 + height);
}
`;
