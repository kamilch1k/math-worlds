import * as THREE from 'three';
import { NOISE_GLSL } from './noise.js';
import { SUN_DIR } from './lighting.js';
import { pickOf } from './motion.js';

// Shader planets. Each kind has a few palettes: [surface A, surface B, detail, atmosphere].
export const PLANET_KINDS = {
  gas: {
    id: 0,
    ring: true,
    name: { ru: 'Полосатый великан', en: 'Stripy Giant' },
    palettes: [
      ['#ffb86b', '#ff6f91', '#fff0c9', '#ffb0d9'],
      ['#7ad7ff', '#7a6bff', '#e9f6ff', '#9fd8ff'],
      ['#ffd36b', '#d9895b', '#fff5dc', '#ffd9a0'],
    ],
  },
  moon: {
    id: 1,
    name: { ru: 'Луна в кратерах', en: 'Crater Moon' },
    palettes: [
      ['#c9c3e0', '#77709a', '#ffffff', '#b6a8ff'],
      ['#e2d2b6', '#8f7d6b', '#fff4e0', '#ffd8a8'],
    ],
  },
  ice: {
    id: 2,
    name: { ru: 'Ледяная планета', en: 'Ice World' },
    palettes: [
      ['#8fc8ec', '#4f95dc', '#2f6fc8', '#7fdcff'],
      ['#aeb4f2', '#8590ea', '#5a48d6', '#b9b2ff'],
    ],
  },
  lava: {
    id: 3,
    name: { ru: 'Огненная планета', en: 'Lava World' },
    palettes: [
      ['#4a2236', '#1f0f1d', '#ff7a2e', '#ff6a3d'],
      ['#36204f', '#150b24', '#ff4fa0', '#ff5fd2'],
    ],
  },
  ocean: {
    id: 4,
    name: { ru: 'Планета-океан', en: 'Ocean World' },
    palettes: [
      ['#0d58b8', '#46d36f', '#f5e3a1', '#7fd6ff'],
      ['#0b7896', '#a6e85f', '#ffe9b0', '#9ff7ff'],
    ],
  },
};

const RING_INNER = 1.35;
const RING_OUTER = 2.3;
const HALO_SCALE = 1.22;
const SPIN = 0.12;

const SURFACE_VERTEX = /* glsl */ `
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vWorld;
void main() {
  vObj = position;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const SURFACE_FRAGMENT = /* glsl */ `
${NOISE_GLSL}
uniform int uKind;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
uniform vec3 uAtmo;
uniform vec3 uSun;
uniform float uSeed;
uniform float uTime;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vWorld;

vec3 surface(vec3 p, out vec3 glow) {
  glow = vec3(0.0);
  float s = uSeed;
  if (uKind == 0) {
    float warp = fbm3(p * vec3(1.5, 4.0, 1.5) + s) - 0.5;
    float y = p.y + warp * 0.24;
    float b1 = sin(y * 11.0 + s) * 0.5 + 0.5;
    float b2 = sin(y * 27.0 + s * 2.0) * 0.5 + 0.5;
    vec3 c = mix(uA, uB, smoothstep(0.2, 0.8, b1));
    c = mix(c, uC, smoothstep(0.55, 0.95, b2) * 0.55);
    vec3 spot = (p - normalize(vec3(0.55, -0.28, 0.78))) * vec3(1.0, 2.2, 1.0);
    float sp = length(spot) + (fbm3(p * 6.0 + s) - 0.5) * 0.14;
    c = mix(c, uB * 1.2, smoothstep(0.27, 0.2, sp));
    c = mix(c, uC, smoothstep(0.12, 0.05, sp));
    return c;
  }
  if (uKind == 1) {
    vec3 c = mix(uA, uB, fbm3(p * 3.0 + s));
    vec2 big = cells3(p * 3.2 + s);
    vec2 small = cells3(p * 8.0 + s * 1.7);
    float bowl = smoothstep(0.34, 0.22, big.x) * 0.32 + smoothstep(0.3, 0.18, small.x) * 0.18;
    float rim = smoothstep(0.42, 0.34, big.x) - smoothstep(0.34, 0.28, big.x);
    return c * (1.0 - bowl) + uC * rim * 0.18;
  }
  if (uKind == 2) {
    vec2 cr = cells3(p * 4.5 + s);
    float crack = 1.0 - smoothstep(0.0, 0.07, cr.y - cr.x);
    vec3 c = mix(uA, uB, fbm3(p * 2.5 + s));
    c = mix(c, uC, crack * 0.75);
    return mix(c, vec3(0.66, 0.78, 0.9), smoothstep(0.7, 0.8, abs(p.y) + (fbm3(p * 5.0) - 0.5) * 0.2));
  }
  if (uKind == 3) {
    float n = fbm3(p * 3.0 + s);
    vec2 cr = cells3(p * 3.2 + (n - 0.5) * 1.6 + s);
    float crack = 1.0 - smoothstep(0.0, 0.06 + 0.06 * n, cr.y - cr.x);
    float seas = smoothstep(0.6, 0.72, n);
    float pulse = 0.75 + 0.25 * sin(uTime * 2.0 + n * 12.0);
    glow = uC * ((crack * 2.2 + seas * 1.4) * pulse);
    vec3 rock = mix(uA, uB, smoothstep(0.3, 0.7, fbm3(p * 7.0 + s)));
    return rock * (1.0 - max(crack, seas));
  }
  float n = fbm3(p * 2.2 + s);
  float land = smoothstep(0.5, 0.53, n);
  float shore = smoothstep(0.46, 0.5, n) - land;
  vec3 c = mix(uA, uA * 1.7 + vec3(0.0, 0.06, 0.08), smoothstep(0.3, 0.5, n));
  c = mix(c, uB * (0.75 + 0.5 * fbm3(p * 9.0)), land);
  c += uC * shore * 0.6;
  float cloud = smoothstep(0.55, 0.75, fbm3(p * 3.2 + vec3(uTime * 0.03, 0.0, s)));
  return mix(c, vec3(1.0), cloud * 0.85);
}

void main() {
  vec3 p = normalize(vObj);
  vec3 n = normalize(vNormalW);
  vec3 v = normalize(cameraPosition - vWorld);
  vec3 glow;
  vec3 albedo = surface(p, glow);
  float diff = max(dot(n, uSun) * 0.8 + 0.2, 0.0);
  vec3 col = albedo * (vec3(0.12, 0.08, 0.22) + diff * 1.05);
  float fres = pow(1.0 - max(dot(n, v), 0.0), 2.5);
  col += uAtmo * fres * (0.3 + diff * 0.9);
  gl_FragColor = vec4(col + glow, 1.0);
}`;

const HALO_VERTEX = /* glsl */ `
varying float vFacing;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vFacing = dot(normalize(normalMatrix * normal), normalize(-mv.xyz));
  gl_Position = projectionMatrix * mv;
}`;

// Back faces of a slightly bigger sphere: brightest right at the planet edge, fading outward.
const HALO_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uEdge;
varying float vFacing;
void main() {
  float g = pow(clamp(-vFacing / uEdge, 0.0, 1.0), 2.2);
  gl_FragColor = vec4(uColor * g * 0.6, 1.0);
}`;

const RING_VERTEX = /* glsl */ `
varying vec3 vLocal;
varying vec3 vWorld;
void main() {
  vLocal = position;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

// Banded ring that darkens where the planet blocks the sun.
const RING_FRAGMENT = /* glsl */ `
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uSun;
uniform vec3 uCenter;
uniform float uRadius;
uniform float uSeed;
varying vec3 vLocal;
varying vec3 vWorld;
void main() {
  float r = (length(vLocal.xy) - ${RING_INNER.toFixed(2)}) / ${(RING_OUTER - RING_INNER).toFixed(2)};
  float bands = 0.55 + 0.45 * sin(r * 38.0 + uSeed) * sin(r * 13.0 + uSeed * 3.0);
  float gap = smoothstep(0.0, 0.04, abs(r - 0.62));
  float edge = smoothstep(0.0, 0.06, r) * smoothstep(1.0, 0.85, r);
  float a = bands * gap * edge * 0.85;
  vec3 d = vWorld - uCenter;
  float b = dot(d, uSun);
  float shade = 1.0;
  if (b < 0.0) {
    float h = dot(d, d) - b * b;
    shade = 0.25 + 0.75 * smoothstep(uRadius * uRadius * 0.85, uRadius * uRadius * 1.05, h);
  }
  gl_FragColor = vec4(mix(uA, uB, r) * shade * 1.1, a);
}`;

const sphereGeometry = new THREE.SphereGeometry(1, 64, 48);
const haloGeometry = new THREE.SphereGeometry(HALO_SCALE, 48, 24);
const ringGeometry = new THREE.RingGeometry(RING_INNER, RING_OUTER, 128, 1);
const center = new THREE.Vector3();

/** A planet group of radius 1 (scale the group to size it). */
export function createPlanet(kindName, seed = Math.random() * 100) {
  const kind = PLANET_KINDS[kindName];
  const [a, b, c, atmo] = pickOf(kind.palettes);
  const group = new THREE.Group();

  const surface = new THREE.Mesh(sphereGeometry, new THREE.ShaderMaterial({
    uniforms: {
      uKind: { value: kind.id },
      uA: { value: new THREE.Color(a) },
      uB: { value: new THREE.Color(b) },
      uC: { value: new THREE.Color(c) },
      uAtmo: { value: new THREE.Color(atmo) },
      uSun: { value: SUN_DIR },
      uSeed: { value: seed },
      uTime: { value: 0 },
    },
    vertexShader: SURFACE_VERTEX,
    fragmentShader: SURFACE_FRAGMENT,
  }));
  surface.rotation.z = 0.2;

  const halo = new THREE.Mesh(haloGeometry, new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(atmo) }, uEdge: { value: Math.sqrt(1 - 1 / (HALO_SCALE * HALO_SCALE)) } },
    vertexShader: HALO_VERTEX,
    fragmentShader: HALO_FRAGMENT,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  }));
  group.add(surface, halo);

  let ring = null;
  if (kind.ring) {
    ring = new THREE.Mesh(ringGeometry, new THREE.ShaderMaterial({
      uniforms: {
        uA: { value: new THREE.Color(c) },
        uB: { value: new THREE.Color(atmo) },
        uSun: { value: SUN_DIR },
        uCenter: { value: new THREE.Vector3() },
        uRadius: { value: 1 },
        uSeed: { value: seed },
      },
      vertexShader: RING_VERTEX,
      fragmentShader: RING_FRAGMENT,
      side: THREE.DoubleSide,
      depthWrite: false,
      transparent: true,
    }));
    ring.rotation.set(-1.25, 0.25, 0.2);
    group.add(ring);
  }

  return {
    group,
    kind: kindName,
    name: kind.name,
    spin: SPIN,
    update(dt, time) {
      surface.rotation.y += dt * this.spin;
      surface.material.uniforms.uTime.value = time;
      if (ring) {
        group.getWorldPosition(center);
        ring.material.uniforms.uCenter.value.copy(center);
        ring.material.uniforms.uRadius.value = group.scale.x;
      }
    },
    dispose() {
      group.removeFromParent();
      surface.material.dispose();
      halo.material.dispose();
      ring?.material.dispose();
    },
  };
}
