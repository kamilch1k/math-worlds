import * as THREE from 'three';

// One clock uniform shared by every reef shader.
export const time = { value: 0 };

// Small seeded random so the reef looks the same on every visit.
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const smooth = (x) => {
  const k = clamp01(x);
  return k * k * (3 - 2 * k);
};
export const easeOutBack = (x) => {
  const k = clamp01(x) - 1;
  return 1 + 2.7 * k * k * k + 1.7 * k * k;
};

// Frame-rate independent approach of value towards target.
export const damp = (value, target, rate, dt) => lerp(value, target, 1 - Math.exp(-rate * dt));

/**
 * Adds GLSL to a built-in three.js material. Calls stack, so a material can get
 * several parts (sway, caustics, glow). Each part has a unique key for the program cache.
 * Hooks: vertexPars, vertex (after begin_vertex), vertexEnd (after project_vertex),
 * fragmentPars, fragment (after emissivemap_fragment), fragmentEnd (before opaque_fragment).
 */
export function shade(material, part) {
  const parts = (material.userData.parts ??= []);
  parts.push(part);
  material.onBeforeCompile = (shader) => {
    for (const p of parts) {
      Object.assign(shader.uniforms, p.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${p.vertexPars ?? ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${p.vertex ?? ''}`)
        .replace('#include <project_vertex>', `#include <project_vertex>\n${p.vertexEnd ?? ''}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${p.fragmentPars ?? ''}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${p.fragment ?? ''}`)
        .replace('#include <opaque_fragment>', `${p.fragmentEnd ?? ''}\n#include <opaque_fragment>`);
    }
  };
  material.customProgramCacheKey = () => parts.map((p) => p.key).join('|');
  return material;
}

// Declares uTime once even when several parts of one material need it.
export const TIME_PARS = `
#ifndef REEF_TIME
#define REEF_TIME
uniform float uTime;
#endif
`;

// GLSL that gives the world position of a vertex, instanced or not.
export const WORLD_POS_GLSL = `
  vec4 reefWorld = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    reefWorld = instanceMatrix * reefWorld;
  #endif
  reefWorld = modelMatrix * reefWorld;
`;

export function canvasTexture(width, height, paint, repeat = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  if (repeat !== 1) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat, repeat);
  }
  return texture;
}

// Soft round glow for sprites (pearl halo, chest light).
export function glowTexture() {
  return canvasTexture(128, 128, (ctx, w) => {
    const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
  });
}

// Adds a constant per-vertex attribute so merged parts keep their role.
export function tagGeometry(geometry, name, values) {
  const count = geometry.attributes.position.count;
  const data = new Float32Array(count * values.length);
  for (let i = 0; i < count; i++) data.set(values, i * values.length);
  geometry.setAttribute(name, new THREE.BufferAttribute(data, values.length));
  return geometry;
}

// Matrix for something facing dir (unit vector), scaled by s, at position p.
export function setFacing(matrix, p, dir, s) {
  let rx = dir.z;
  let rz = -dir.x;
  const rl = Math.hypot(rx, rz) || 1;
  rx /= rl;
  rz /= rl;
  const ux = dir.y * rz;
  const uy = dir.z * rx - dir.x * rz;
  const uz = -dir.y * rx;
  matrix.set(
    rx * s, ux * s, dir.x * s, p.x,
    0, uy * s, dir.y * s, p.y,
    rz * s, uz * s, dir.z * s, p.z,
    0, 0, 0, 1,
  );
}
