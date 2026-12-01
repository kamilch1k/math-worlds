import * as THREE from 'three';
import { time, rng } from './util.js';

const SNOW = 1400;
const SNOW_BOX = new THREE.Vector3(60, 22, 50);
const RISING = 150;
const RISE_HEIGHT = 20;
const BURSTS = 360;
const BURST_LIFE = 2.2;

// Shared sprite: kind 0 draws a bubble ring with a highlight, kind 1 a soft glowing speck.
const SPRITE_FRAGMENT = `
varying float vAlpha;
varying float vKind;
varying vec3 vColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float glow = smoothstep(0.5, 0.0, d);
  float ring = smoothstep(0.5, 0.4, d) * smoothstep(0.2, 0.42, d);
  float shine = smoothstep(0.13, 0.0, length(c - vec2(-0.14, -0.14)));
  float bubble = ring * 0.9 + shine + glow * 0.12;
  float a = mix(bubble, glow * glow, vKind) * vAlpha;
  gl_FragColor = vec4(vColor * a, 1.0);
}`;

const FADE_GLSL = `
uniform float uPixels;
uniform float uFog;
float pointSize(float size, float depth) {
  return size * uPixels * projectionMatrix[1][1] * 0.5 / depth;
}
float distanceFade(float depth) {
  return exp(-depth * depth * uFog * uFog) * smoothstep(0.4, 1.5, depth);
}`;

const SNOW_VERTEX = `
attribute float aSeed;
uniform float uTime;
uniform vec3 uBox;
varying float vAlpha;
varying float vKind;
varying vec3 vColor;
${FADE_GLSL}
void main() {
  vec3 p = position;
  p.y = mod(p.y - uTime * (0.12 + aSeed * 0.12), uBox.y);
  p.x += sin(uTime * 0.2 + aSeed * 30.0) * 0.7;
  p.z += cos(uTime * 0.17 + aSeed * 20.0) * 0.7;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = pointSize(0.03 + aSeed * 0.05, -mv.z);
  vAlpha = distanceFade(-mv.z) * 0.55;
  vKind = 1.0;
  vColor = vec3(0.85, 0.97, 1.0);
}`;

const RISE_VERTEX = `
attribute float aSeed;
uniform float uTime;
varying float vAlpha;
varying float vKind;
varying vec3 vColor;
${FADE_GLSL}
void main() {
  float h = mod(uTime * (0.8 + aSeed * 0.7) + aSeed * 40.0, ${RISE_HEIGHT.toFixed(1)});
  vec3 p = position + vec3(sin(h * 2.0 + aSeed * 20.0) * 0.12, h, cos(h * 1.7 + aSeed * 9.0) * 0.12);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = pointSize((0.08 + aSeed * 0.1) * (1.0 + h * 0.03), -mv.z);
  vAlpha = distanceFade(-mv.z) * smoothstep(${RISE_HEIGHT.toFixed(1)}, ${(RISE_HEIGHT - 4).toFixed(1)}, h) * smoothstep(0.0, 0.4, h);
  vKind = 0.0;
  vColor = vec3(0.8, 0.98, 1.0);
}`;

// Bursts live entirely on the GPU: each particle knows its start time and velocity.
const BURST_VERTEX = `
attribute vec4 aVelocity;
attribute vec3 aColor;
attribute vec2 aLook;
uniform float uTime;
varying float vAlpha;
varying float vKind;
varying vec3 vColor;
${FADE_GLSL}
void main() {
  float age = uTime - aVelocity.w;
  if (age < 0.0 || age > ${BURST_LIFE.toFixed(1)}) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  float drift = (1.0 - exp(-2.5 * age)) / 2.5;
  float rise = aLook.y < 0.5 ? 0.9 : 0.25;
  vec3 p = position + aVelocity.xyz * drift + vec3(sin(age * 6.0 + aVelocity.x * 9.0) * 0.06, rise * age, 0.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = pointSize(aLook.x, -mv.z);
  vAlpha = distanceFade(-mv.z) * (1.0 - smoothstep(${(BURST_LIFE * 0.5).toFixed(2)}, ${BURST_LIFE.toFixed(1)}, age));
  vKind = aLook.y;
  vColor = aColor;
}`;

function pointsMaterial(vertexShader, uniforms) {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader: SPRITE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

function points(geometry, material) {
  const mesh = new THREE.Points(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

function seeds(count, random) {
  return new THREE.BufferAttribute(Float32Array.from({ length: count }, random), 1);
}

/** Marine snow, bubble streams from vents and on-demand bursts (bubbles or sparkles). */
export function createParticles(scene, renderer, vents, fogDensity) {
  const random = rng(41);
  const common = { uTime: time, uPixels: { value: 800 }, uFog: { value: fogDensity } };

  const snowGeometry = new THREE.BufferGeometry();
  const snowPos = new Float32Array(SNOW * 3);
  for (let i = 0; i < SNOW; i++) {
    snowPos[i * 3] = (random() - 0.5) * SNOW_BOX.x;
    snowPos[i * 3 + 1] = random() * SNOW_BOX.y;
    snowPos[i * 3 + 2] = (random() - 0.7) * SNOW_BOX.z;
  }
  snowGeometry.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  snowGeometry.setAttribute('aSeed', seeds(SNOW, random));
  scene.add(points(snowGeometry, pointsMaterial(SNOW_VERTEX, { ...common, uBox: { value: SNOW_BOX } })));

  const riseGeometry = new THREE.BufferGeometry();
  const risePos = new Float32Array(RISING * 3);
  for (let i = 0; i < RISING; i++) {
    const vent = vents[i % vents.length];
    risePos.set([vent.x + (random() - 0.5) * 0.3, vent.y, vent.z + (random() - 0.5) * 0.3], i * 3);
  }
  riseGeometry.setAttribute('position', new THREE.BufferAttribute(risePos, 3));
  riseGeometry.setAttribute('aSeed', seeds(RISING, random));
  scene.add(points(riseGeometry, pointsMaterial(RISE_VERTEX, common)));

  const burstGeometry = new THREE.BufferGeometry();
  const origin = new THREE.BufferAttribute(new Float32Array(BURSTS * 3), 3);
  const velocity = new THREE.BufferAttribute(new Float32Array(BURSTS * 4).fill(-99), 4);
  const color = new THREE.BufferAttribute(new Float32Array(BURSTS * 3), 3);
  const look = new THREE.BufferAttribute(new Float32Array(BURSTS * 2), 2);
  burstGeometry.setAttribute('position', origin);
  burstGeometry.setAttribute('aVelocity', velocity);
  burstGeometry.setAttribute('aColor', color);
  burstGeometry.setAttribute('aLook', look);
  scene.add(points(burstGeometry, pointsMaterial(BURST_VERTEX, common)));
  let next = 0;
  const tint = new THREE.Color();

  return {
    /**
     * Sends count particles out from at. Options: color, speed, size, sparkle (soft glow instead of bubble rings),
     * delay (seconds before they appear).
     */
    burst(at, count, { color: hex = '#e6fdff', speed = 1.5, size = 0.12, sparkle = false, delay = 0 } = {}) {
      tint.set(hex);
      for (let i = 0; i < count; i++) {
        const k = next;
        next = (next + 1) % BURSTS;
        const theta = Math.random() * Math.PI * 2;
        const lift = Math.random() * 2 - 0.6;
        const v = speed * (0.4 + Math.random() * 0.6);
        origin.setXYZ(k, at.x, at.y, at.z);
        velocity.setXYZW(k, Math.cos(theta) * v, lift * v, Math.sin(theta) * v, time.value + delay + Math.random() * 0.15);
        color.setXYZ(k, tint.r, tint.g, tint.b);
        look.setXY(k, size * (0.5 + Math.random()), sparkle ? 1 : 0);
      }
      origin.needsUpdate = true;
      velocity.needsUpdate = true;
      color.needsUpdate = true;
      look.needsUpdate = true;
    },
    update() {
      common.uPixels.value = renderer.domElement.height;
    },
  };
}
