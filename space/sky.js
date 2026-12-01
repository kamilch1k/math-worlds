import * as THREE from 'three';
import { NOISE_GLSL } from './noise.js';

// The nebula is drawn once into a cube map at load, so the frame cost is one cheap background lookup.
const NEBULA_FACE = 512;
const NEBULA_TURN = 0.004;
// Travel wraps at a multiple of every layer span, so stars never jump.
const TRAVEL_WRAP = 1440;
const LAYERS = [
  { count: 1500, span: 360, height: 220, near: -80, far: -160, size: 1.8, glow: 0.9 },
  { count: 650, span: 160, height: 100, near: -28, far: -70, size: 2.8, glow: 1.2 },
  { count: 200, span: 80, height: 44, near: -7, far: -24, size: 3.8, glow: 1.6 },
];
const STAR_TINTS = ['#ffffff', '#ffffff', '#cfe6ff', '#ffd6f5', '#b8fff6', '#fff1c2'].map((c) => new THREE.Color(c));
const GALAXIES = [
  { pos: [-85, 44, -230], size: 52, tilt: 1.0, roll: 0.5, spin: 0.05, a: '#9a74ff', b: '#3fd8ff' },
  { pos: [110, -30, -260], size: 40, tilt: 0.6, roll: -0.8, spin: -0.04, a: '#ff6fcf', b: '#7a5cff' },
  { pos: [35, 78, -300], size: 34, tilt: 0.5, roll: 1.9, spin: 0.06, a: '#4ff0d0', b: '#ffd36b' },
];

const NEBULA_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const NEBULA_FRAGMENT = /* glsl */ `
${NOISE_GLSL}
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float n1 = fbm3(d * 1.7 + 3.1);
  float n2 = fbm3(d * 3.4 + n1 * 1.8);
  float n3 = fbm3(d * 7.0 + n2 * 2.0);
  float cloud = smoothstep(0.36, 0.78, n2);
  float band = exp(-pow(d.y * 1.5 + d.x * 0.5 - (n1 - 0.5) * 1.3, 2.0) * 2.2);
  vec3 col = mix(vec3(0.006, 0.004, 0.022), vec3(0.016, 0.008, 0.04), d.y * 0.5 + 0.5);
  vec3 violet = vec3(0.34, 0.08, 0.6);
  vec3 teal = vec3(0.02, 0.32, 0.4);
  vec3 pink = vec3(0.6, 0.1, 0.34);
  col += mix(teal, violet, smoothstep(0.35, 0.65, n1)) * cloud * (0.25 + 0.75 * band) * 0.6;
  col += pink * pow(cloud, 3.0) * smoothstep(0.45, 0.7, n3) * 0.55;
  col *= 1.0 - 0.6 * smoothstep(0.55, 0.75, n3) * cloud;
  col += vec3(0.55, 0.65, 1.0) * pow(band, 5.0) * 0.05;
  gl_FragColor = vec4(col, 1.0);
}`;

const STAR_VERTEX = /* glsl */ `
attribute float aSize;
attribute float aSeed;
attribute vec3 aColor;
uniform float uTravel;
uniform float uSpan;
uniform float uTime;
uniform float uScale;
varying vec3 vColor;
varying float vGlint;
void main() {
  vec3 p = position;
  p.x = mod(p.x - uTravel + uSpan * 0.5, uSpan) - uSpan * 0.5;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float twinkle = 0.6 + 0.4 * sin(uTime * (1.2 + aSeed * 2.6) + aSeed * 61.0);
  gl_PointSize = aSize * uScale * (0.75 + 0.25 * twinkle);
  vColor = aColor * (0.55 + 0.6 * twinkle);
  vGlint = step(3.4, aSize);
}`;

const STAR_FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vGlint;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float core = smoothstep(0.5, 0.0, d);
  core *= core;
  float spikes = vGlint * (max(0.0, 1.0 - abs(c.x) * 12.0) + max(0.0, 1.0 - abs(c.y) * 12.0)) * smoothstep(0.5, 0.1, d) * 0.7;
  float a = core + spikes;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor * a, 1.0);
}`;

const GALAXY_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const GALAXY_FRAGMENT = /* glsl */ `
uniform vec3 uColA;
uniform vec3 uColB;
uniform float uAngle;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  float a = atan(p.y, p.x);
  float arms = sin(2.0 * a - log(r + 0.02) * 6.5 + uAngle) * 0.5 + 0.5;
  arms = pow(arms, 2.5) * smoothstep(1.0, 0.1, r);
  float core = exp(-r * r * 30.0);
  float halo = exp(-r * r * 5.0) * 0.3;
  vec3 col = mix(uColA, uColB, smoothstep(0.0, 0.8, r)) * (arms * 0.8 + halo) + vec3(1.0, 0.92, 0.85) * core * 1.4;
  gl_FragColor = vec4(col * 0.7, 1.0);
}`;

function bakeNebula(renderer) {
  const scene = new THREE.Scene();
  const geometry = new THREE.SphereGeometry(10, 64, 32);
  const material = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: NEBULA_VERTEX, fragmentShader: NEBULA_FRAGMENT });
  scene.add(new THREE.Mesh(geometry, material));
  const target = new THREE.WebGLCubeRenderTarget(NEBULA_FACE, { type: THREE.HalfFloatType });
  new THREE.CubeCamera(0.1, 100, target).update(renderer, scene);
  geometry.dispose();
  material.dispose();
  return target.texture;
}

function makeStarLayer({ count, span, height, near, far, size, glow }) {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * span;
    positions[i * 3 + 1] = (Math.random() - 0.5) * height;
    positions[i * 3 + 2] = far + Math.random() * (near - far);
    // Mostly small stars with a few big sparkly ones.
    sizes[i] = size * (0.5 + Math.pow(Math.random(), 4) * 1.6);
    seeds[i] = Math.random();
    const tint = STAR_TINTS[i % STAR_TINTS.length];
    colors[i * 3] = tint.r * glow;
    colors[i * 3 + 1] = tint.g * glow;
    colors[i * 3 + 2] = tint.b * glow;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.ShaderMaterial({
    uniforms: { uTravel: { value: 0 }, uSpan: { value: span }, uTime: { value: 0 }, uScale: { value: 1 } },
    vertexShader: STAR_VERTEX,
    fragmentShader: STAR_FRAGMENT,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

function makeGalaxy(geometry, { pos, size, tilt, roll, a, b }) {
  const material = new THREE.ShaderMaterial({
    uniforms: { uColA: { value: new THREE.Color(a) }, uColB: { value: new THREE.Color(b) }, uAngle: { value: 0 } },
    vertexShader: GALAXY_VERTEX,
    fragmentShader: GALAXY_FRAGMENT,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...pos);
  mesh.scale.setScalar(size);
  mesh.rotation.set(tilt, 0, roll, 'ZXY');
  return mesh;
}

/** Nebula background, three parallax star layers and a few spinning galaxies. */
export function createSky({ scene, renderer }) {
  scene.background = bakeNebula(renderer);
  const layers = LAYERS.map(makeStarLayer);
  const galaxyGeometry = new THREE.PlaneGeometry(1, 1);
  const galaxies = GALAXIES.map((galaxy) => makeGalaxy(galaxyGeometry, galaxy));
  scene.add(...layers, ...galaxies);
  let travel = 0;

  return {
    update(dt, time, speed) {
      travel = (travel + speed * dt) % TRAVEL_WRAP;
      scene.backgroundRotation.y = time * NEBULA_TURN;
      const scale = renderer.getPixelRatio();
      for (const layer of layers) {
        const u = layer.material.uniforms;
        u.uTravel.value = travel;
        u.uTime.value = time;
        u.uScale.value = scale;
      }
      for (let i = 0; i < galaxies.length; i++) {
        galaxies[i].material.uniforms.uAngle.value = time * GALAXIES[i].spin;
      }
    },
  };
}
