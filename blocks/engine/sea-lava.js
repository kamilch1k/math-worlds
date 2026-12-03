import * as THREE from 'three';
import { uTime } from './materials.js';
import { createSeaPlane } from './shore.js';

// Drifting dark crust plates with glowing seams (cells of moving points), hotter near the shore.
const fragmentShader = `
uniform vec3 uCrust, uHot, uBright;

vec2 hash2(vec2 p) {
  return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}

// Distance to the nearest cell border, and that cell's own random value.
vec2 plates(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float nearest = 9.0;
  float second = 9.0;
  float id = 0.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 cell = vec2(float(x), float(y));
      vec2 seed = hash2(i + cell);
      vec2 point = cell + 0.5 + 0.38 * sin(uTime * 0.25 + 6.2831 * seed) - f;
      float d = length(point);
      if (d < nearest) { second = nearest; nearest = d; id = seed.x; }
      else if (d < second) second = d;
    }
  }
  return vec2(second - nearest, id);
}

void main() {
  vec2 p = floor(vWorld.xz * 3.0) / 3.0;
  float dist = distance(cameraPosition, vWorld);
  // Bent coordinates keep the plates from looking like a regular net.
  vec2 bend = vec2(sin(p.y * 0.23 + uTime * 0.12), sin(p.x * 0.19 - uTime * 0.1)) * 2.2;
  vec2 big = plates((p + bend) * 0.2 + vec2(uTime * 0.02, 0.0));
  float seam = 1.0 - smoothstep(0.02, 0.11, big.x);
  float glowEdge = 1.0 - smoothstep(0.0, 0.4, big.x);
  float breathe = 0.5 + 0.5 * sin(uTime * 0.9 + big.y * 20.0);
  vec3 col = mix(uCrust, uHot * 0.55, glowEdge * 0.5 + step(0.82, big.y) * breathe * 0.7);
  // The seams flare and fade along their length, so the sea never reads as a net.
  float flare = 0.5 + 0.5 * sin(p.x * 0.31 + uTime * 0.6) * sin(p.y * 0.27 - uTime * 0.45);
  col = mix(col, mix(uHot, uBright * 1.3, flare), seam * (0.45 + 0.55 * flare));
  float shore = shoreAt(vWorld.xz);
  float rim = smoothstep(1.8, 0.3, shore + sin(uTime * 1.5 + p.x + p.y) * 0.25);
  col = mix(col, uBright * 1.35, rim * 0.85);
  // Far away the pattern melts into one warm glow instead of shimmering.
  col = mix(col, mix(uCrust, uHot, 0.3), smoothstep(35.0, 110.0, dist));
  col *= mix(1.0, uLight, 0.25);
  float fog = smoothstep(uFogNear, uFogFar, dist);
  gl_FragColor = vec4(mix(col, uFogColor, fog), 1.0);
}`;

/** A glowing lava sea. colors: { crust, hot, bright }. */
export function createLavaSea(scene, terrain, sky, { y, colors }) {
  createSeaPlane(scene, terrain, y, {
    fragmentShader,
    uniforms: {
      uTime,
      uLight: sky.light,
      uCrust: { value: new THREE.Color(colors.crust) },
      uHot: { value: new THREE.Color(colors.hot) },
      uBright: { value: new THREE.Color(colors.bright) },
    },
  });
}
