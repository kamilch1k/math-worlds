import * as THREE from 'three';
import { rand } from './motion.js';

// One pooled point cloud (one draw call) for exhaust, sparkles, confetti, dust and fireworks.
const MAX = 1800;
const TAU = Math.PI * 2;

const VERTEX = /* glsl */ `
attribute vec3 aColor;
attribute float aSize;
attribute float aAlpha;
uniform float uScale;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uScale / max(-mv.z, 0.1);
  vColor = aColor;
  vAlpha = aAlpha;
}`;

// Soft dot with a four-point sparkle cross.
const FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float disc = smoothstep(0.5, 0.05, d);
  float spark = (max(0.0, 1.0 - abs(c.x) * 9.0) + max(0.0, 1.0 - abs(c.y) * 9.0)) * smoothstep(0.5, 0.0, d);
  float a = (disc * disc * 0.8 + spark * 0.6) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor * a, 1.0);
}`;

const dir = new THREE.Vector3();

export function createParticles(scene, renderer, camera) {
  const position = new Float32Array(MAX * 3);
  const color = new Float32Array(MAX * 3);
  const size = new Float32Array(MAX);
  const alpha = new Float32Array(MAX);
  const velocity = new Float32Array(MAX * 3);
  const life = new Float32Array(MAX);
  const span = new Float32Array(MAX);
  const baseSize = new Float32Array(MAX);
  const drag = new Float32Array(MAX);
  const gravity = new Float32Array(MAX);

  const geometry = new THREE.BufferGeometry();
  const attr = (array, width) => new THREE.BufferAttribute(array, width).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', attr(position, 3));
  geometry.setAttribute('aColor', attr(color, 3));
  geometry.setAttribute('aSize', attr(size, 1));
  geometry.setAttribute('aAlpha', attr(alpha, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 1 } },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 2;
  scene.add(points);

  let next = 0;
  let colorDirty = false;

  function emit(x, y, z, vx, vy, vz, seconds, pointSize, tint, dragRate = 1.5, fall = 0) {
    const i = next;
    next = (next + 1) % MAX;
    position[i * 3] = x;
    position[i * 3 + 1] = y;
    position[i * 3 + 2] = z;
    velocity[i * 3] = vx;
    velocity[i * 3 + 1] = vy;
    velocity[i * 3 + 2] = vz;
    color[i * 3] = tint.r;
    color[i * 3 + 1] = tint.g;
    color[i * 3 + 2] = tint.b;
    life[i] = seconds;
    span[i] = seconds;
    baseSize[i] = pointSize;
    drag[i] = dragRate;
    gravity[i] = fall;
    colorDirty = true;
  }

  function burstDirection(kind, i, count) {
    if (kind === 'ring') {
      const a = (i / count) * TAU + rand(-0.08, 0.08);
      return dir.set(Math.cos(a), Math.sin(a), rand(-0.25, 0.25));
    }
    if (kind === 'fountain') {
      const a = rand(0, TAU);
      const r = rand(0.1, 0.55);
      return dir.set(Math.cos(a) * r, 1, Math.sin(a) * r).normalize();
    }
    const u = rand(-1, 1);
    const a = rand(0, TAU);
    const s = Math.sqrt(1 - u * u);
    return dir.set(s * Math.cos(a), u, s * Math.sin(a));
  }

  /**
   * kind: 'ring' (flat halo), 'sphere', 'fountain' (up with gravity) or 'confetti' (sphere that falls).
   * palette is a list of THREE.Color; brighter than 1 blooms.
   */
  function burst(kind, origin, palette, count, speed, pointSize = 0.22, seconds = 1) {
    const falls = kind === 'fountain' || kind === 'confetti';
    for (let i = 0; i < count; i++) {
      const d = burstDirection(kind, i, count);
      const v = speed * rand(0.55, 1.1);
      emit(origin.x, origin.y, origin.z, d.x * v, d.y * v, d.z * v,
        seconds * rand(0.7, 1.2), pointSize * rand(0.6, 1.3), palette[i % palette.length],
        falls ? 1.1 : 2.2, falls ? -4.5 : 0);
    }
  }

  function update(dt) {
    const view = camera.view;
    const fullHeight = view?.enabled ? view.fullHeight : renderer.domElement.clientHeight;
    material.uniforms.uScale.value = renderer.getPixelRatio() * fullHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    for (let i = 0; i < MAX; i++) {
      if (life[i] <= 0) continue;
      life[i] -= dt;
      if (life[i] <= 0) {
        alpha[i] = 0;
        continue;
      }
      const slow = Math.exp(-drag[i] * dt);
      const k = i * 3;
      velocity[k] *= slow;
      velocity[k + 1] = velocity[k + 1] * slow + gravity[i] * dt;
      velocity[k + 2] *= slow;
      position[k] += velocity[k] * dt;
      position[k + 1] += velocity[k + 1] * dt;
      position[k + 2] += velocity[k + 2] * dt;
      const t = life[i] / span[i];
      alpha[i] = Math.min(1, t * 2.5);
      size[i] = baseSize[i] * (0.35 + 0.65 * t);
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aAlpha.needsUpdate = true;
    geometry.attributes.aSize.needsUpdate = true;
    if (colorDirty) {
      geometry.attributes.aColor.needsUpdate = true;
      colorDirty = false;
    }
  }

  function clear() {
    life.fill(0);
    alpha.fill(0);
  }

  return { emit, burst, update, clear };
}

// Palette helper: hex strings to colours, scaled above 1 so they bloom.
export function glowPalette(hexes, boost = 1.6) {
  return hexes.map((hex) => new THREE.Color(hex).multiplyScalar(boost));
}
