import * as THREE from 'three';
import { uTime } from './materials.js';
import { approach } from './shapes.js';

const FLASH_TIME = 0.7;

const vertexShader = `
attribute float aNext;
varying vec2 vUv;
varying float vNext;
void main() {
  vUv = uv;
  vNext = aNext;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}`;

// aNext: 1 = the next step (pulses warm), PREVIEW = the few steps after it (faint lines), 0 = not shown yet.
const PREVIEW = 0.3;
const LOOKAHEAD = 2;

const fragmentShader = `
uniform float uTime, uOpacity, uFlash;
varying vec2 vUv;
varying float vNext;
void main() {
  if (vNext < 0.01) discard;
  float isNext = step(0.99, vNext);
  vec2 edge2 = min(vUv, 1.0 - vUv);
  float line = 1.0 - smoothstep(0.035, 0.075, min(edge2.x, edge2.y));
  float pulse = isNext * (0.5 + 0.5 * sin(uTime * 5.0));
  vec3 col = mix(vec3(0.85, 0.93, 1.0), vec3(1.0, 0.86, 0.4), isNext);
  col = mix(col, vec3(0.95, 0.45, 0.3), uFlash * isNext);
  float alpha = (line * mix(0.11, 0.8, isNext) + 0.012 + pulse * 0.16 + uFlash * isNext * 0.3) * uOpacity;
  gl_FragColor = vec4(col, min(alpha, 0.9));
}`;

/** Outline of the next few steps to build, so the kid sees what comes next without a cage over the island. */
export function createGhost(planned, blockMatrix) {
  const geometry = new THREE.BoxGeometry(1.02, 1.02, 1.02);
  const next = new THREE.InstancedBufferAttribute(new Float32Array(planned.length), 1);
  geometry.setAttribute('aNext', next);
  const uniforms = { uTime, uOpacity: { value: 0 }, uFlash: { value: 0 } };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false });
  const mesh = new THREE.InstancedMesh(geometry, material, planned.length);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;

  const matrix = new THREE.Matrix4();
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  let opacity = 0;
  let flash = 0;
  let masked = false;

  return {
    mesh,
    reset() {
      planned.forEach((b, i) => mesh.setMatrixAt(i, blockMatrix(matrix, b)));
      mesh.instanceMatrix.needsUpdate = true;
    },
    hide(i) {
      mesh.setMatrixAt(i, hidden);
      mesh.instanceMatrix.needsUpdate = true;
    },
    // starts[i] is the first ghost index of step i; step is the one to build next.
    markNext(starts, step) {
      const end = (i) => starts[i + 1] ?? planned.length;
      next.array.fill(0);
      if (step < starts.length) {
        next.array.fill(PREVIEW, end(step), end(Math.min(step + LOOKAHEAD, starts.length - 1)));
        next.array.fill(1, starts[step], end(step));
      }
      next.needsUpdate = true;
    },
    flash() {
      flash = FLASH_TIME;
    },
    setOpacity(value) {
      opacity = value;
    },
    // Out of sight whatever the opacity says, until unmasked.
    mask(hidden) {
      masked = hidden;
    },
    update(dt) {
      uniforms.uOpacity.value = approach(uniforms.uOpacity.value, masked ? 0 : opacity, 3, dt);
      flash = Math.max(0, flash - dt);
      uniforms.uFlash.value = flash / FLASH_TIME;
      mesh.visible = uniforms.uOpacity.value > 0.01;
    },
  };
}
