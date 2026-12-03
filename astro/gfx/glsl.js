// GLSL shared by the texture recipes and the live shaders.

export const NOISE = /* glsl */ `
vec3 hash33(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}

float gradient(vec3 cell, vec3 f, vec3 corner) {
  return dot(hash33(cell + corner) * 2.0 - 1.0, f - corner);
}

// Gradient noise, about -0.7..0.7.
float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(gradient(i, f, vec3(0, 0, 0)), gradient(i, f, vec3(1, 0, 0)), u.x),
        mix(gradient(i, f, vec3(0, 1, 0)), gradient(i, f, vec3(1, 1, 0)), u.x), u.y),
    mix(mix(gradient(i, f, vec3(0, 0, 1)), gradient(i, f, vec3(1, 0, 1)), u.x),
        mix(gradient(i, f, vec3(0, 1, 1)), gradient(i, f, vec3(1, 1, 1)), u.x), u.y),
    u.z);
}

float fbm(vec3 p, int octaves) {
  float sum = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 8; i++) {
    if (i >= octaves) break;
    sum += amp * noise(p);
    p = p * 2.03 + vec3(1.7, 9.2, 4.1);
    amp *= 0.5;
  }
  return sum * 2.0;
}
`;

// Places on a unit sphere, in degrees: latitude north, longitude east (three.js sphere UVs).
export const GEO = /* glsl */ `
vec3 place(float lat, float lon) {
  float a = radians(lat);
  float o = radians(lon);
  return vec3(cos(a) * cos(o), sin(a), -cos(a) * sin(o));
}
float latOf(vec3 p) { return degrees(asin(clamp(p.y, -1.0, 1.0))); }
float lonOf(vec3 p) { return degrees(atan(-p.z, p.x)); }
float arc(vec3 p, float lat, float lon) { return degrees(acos(clamp(dot(p, place(lat, lon)), -1.0, 1.0))); }
// 1 inside a round patch of r degrees, fading out around its edge.
float spot(vec3 p, float lat, float lon, float r) { return 1.0 - smoothstep(r * 0.75, r * 1.2, arc(p, lat, lon)); }
// Distance from the middle of an oval, 1 on its rim.
float ovalDist(vec3 p, float lat, float lon, float halfLon, float halfLat) {
  float dLon = mod(lonOf(p) - lon + 540.0, 360.0) - 180.0;
  return length(vec2(dLon * cos(radians(lat)) / halfLon, (latOf(p) - lat) / halfLat));
}
float oval(vec3 p, float lat, float lon, float halfLon, float halfLat) {
  return 1.0 - smoothstep(0.75, 1.15, ovalDist(p, lat, lon, halfLon, halfLat));
}

// Craters scattered in a grid of cells: x is the height (bowl and raised rim), y the fresh bright rim.
vec2 craters(vec3 p, float freq, float density, float seed) {
  vec3 q = p * freq;
  vec3 base = floor(q - 0.5);
  vec2 result = vec2(0.0);
  for (int n = 0; n < 8; n++) {
    vec3 cell = base + vec3(float(n & 1), float((n >> 1) & 1), float((n >> 2) & 1));
    vec3 r = hash33(cell + seed);
    vec3 s = hash33(cell + seed + 17.3);
    if (s.x > density) continue;
    float radius = 0.18 + 0.32 * s.y * s.y;
    float d = length(q - (cell + 0.2 + 0.6 * r)) / radius;
    if (d > 1.6) continue;
    float bowl = d < 1.0 ? d * d - 0.8 : 0.2 * exp(-(d - 1.0) * 5.0);
    float rim = exp(-(d - 1.0) * (d - 1.0) * 40.0);
    result += vec2((bowl + rim * 0.25) * radius, rim * step(0.82, s.z) + rim * 0.2);
  }
  return result;
}

// Bright ejecta streaks running out of a young crater.
float rays(vec3 p, float lat, float lon, float reach, float seed) {
  vec3 centre = place(lat, lon);
  vec3 east = normalize(cross(vec3(0.0, 1.0, 0.0), centre));
  vec3 north = cross(centre, east);
  float angle = atan(dot(p, north), dot(p, east));
  float d = arc(p, lat, lon);
  float streak = smoothstep(0.02, 0.42, noise(vec3(cos(angle) * 9.0, sin(angle) * 9.0, seed)));
  // Patchy along its length, so a ray reads as thrown dust and not as a drawn line.
  float patchy = clamp(0.7 + noise(p * 26.0 + seed) * 1.4, 0.0, 1.0);
  return streak * patchy * (1.0 - smoothstep(reach * 0.2, reach, d)) + (1.0 - smoothstep(1.0, 4.0, d));
}
`;
