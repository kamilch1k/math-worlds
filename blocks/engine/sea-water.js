import * as THREE from 'three';
import { uTime } from './materials.js';
import { createSeaPlane } from './shore.js';

const fragmentShader = `
uniform vec3 uSun, uSunColor, uHorizon, uZenith, uDeep, uShallow, uFoam;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), u.x), u.y);
}

vec2 slope(vec2 p, vec2 dir, float freq, float speed, float amp) {
  return dir * cos(dot(p, dir) * freq + uTime * speed) * amp;
}

void main() {
  vec2 p = vWorld.xz;
  vec2 g = slope(p, vec2(0.8, 0.6), 0.9, 1.3, 0.9)
    + slope(p, vec2(-0.5, 0.85), 1.7, 1.9, 0.5)
    + slope(p, vec2(0.2, -0.98), 3.1, 2.6, 0.25)
    + slope(p, vec2(-0.9, -0.3), 5.3, 3.4, 0.12);
  float dist = distance(cameraPosition, vWorld);
  // Ripples calm down with distance, so the far sea does not turn into stripes.
  float calm = exp(-dist / 55.0);
  vec3 n = normalize(vec3(-g.x * 0.12 * calm, 1.0, -g.y * 0.12 * calm));
  vec3 view = normalize(cameraPosition - vWorld);

  float shore = shoreAt(p);
  float shallow = smoothstep(5.0, 0.6, shore);
  vec3 col = mix(uDeep, uShallow, shallow);
  // Slow darker and lighter patches, in half-block pixels, give the open sea some depth.
  float patches = noise(floor(p * 2.0) / 2.0 * 0.22 + vec2(uTime * 0.06, uTime * 0.03));
  col *= (0.82 + patches * 0.36) * uLight;
  float fresnel = pow(1.0 - max(dot(n, view), 0.0), 4.0);
  col = mix(col, mix(uHorizon, uZenith, 0.55), fresnel * 0.55);
  float facing = max(dot(n, normalize(uSun + view)), 0.0);
  col += uSunColor * pow(facing, 240.0) * 3.5;
  float twinkle = step(0.94, hash(floor(p * 3.0) + floor(uTime * 4.0)));
  col += uSunColor * twinkle * pow(facing, 30.0) * 2.5 * calm;

  float band = sin(shore * 3.4 - uTime * 1.8) * 0.5 + 0.5;
  float foam = clamp(step(shore, 0.55) + step(0.66, band) * smoothstep(1.9, 0.8, shore), 0.0, 1.0);
  col = mix(col, uFoam * uLight, foam * 0.9);
  float alpha = max(mix(0.95, 0.72, shallow), foam);

  float fog = smoothstep(uFogNear, uFogFar, dist);
  gl_FragColor = vec4(mix(col, uFogColor, fog), mix(alpha, 1.0, fog));
}`;

/** A clear sea with shallows, foam rings and sun glitter. colors: { deep, shallow, foam }. */
export function createWaterSea(scene, terrain, sky, { y, colors }) {
  createSeaPlane(scene, terrain, y, {
    fragmentShader,
    uniforms: {
      uTime,
      uLight: sky.light,
      uSun: { value: sky.sunDir },
      uSunColor: { value: sky.sunColor },
      uHorizon: { value: sky.horizon },
      uZenith: { value: sky.zenith },
      uDeep: { value: new THREE.Color(colors.deep) },
      uShallow: { value: new THREE.Color(colors.shallow) },
      uFoam: { value: new THREE.Color(colors.foam) },
    },
    transparent: true,
    depthWrite: false,
  });
}
