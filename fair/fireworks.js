import * as THREE from 'three';
import { randomSource } from './art.js';

const SLOTS = 5;
const STARS = 28;
const COLORS = [0xff847a, 0xffbf6d, 0x73e1c7, 0xfba8dc, 0xa6bcff];

export function createFireworks(scene, renderer) {
  const sparks = new THREE.BufferGeometry();
  const positions = new Float32Array(SLOTS * STARS * 3);
  const colors = new Float32Array(SLOTS * STARS * 3);
  const intensity = new Float32Array(SLOTS * STARS);
  sparks.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  sparks.setAttribute('hue', new THREE.BufferAttribute(colors, 3).setUsage(THREE.DynamicDrawUsage));
  sparks.setAttribute('intensity', new THREE.BufferAttribute(intensity, 1).setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { scale: { value: renderer.getPixelRatio() } },
    vertexShader: `
      attribute vec3 hue;
      attribute float intensity;
      varying vec3 color;
      varying float strength;
      uniform float scale;
      void main() {
        vec4 point = modelViewMatrix * vec4(position, 1.);
        color = hue;
        strength = intensity;
        gl_PointSize = clamp(180. / -point.z, 3., 11.) * scale;
        gl_Position = projectionMatrix * point;
      }
    `,
    fragmentShader: `
      varying vec3 color;
      varying float strength;
      void main() {
        float r = length(gl_PointCoord - .5) * 2.;
        float light = (1. - smoothstep(.04, 1., r)) * strength;
        gl_FragColor = vec4(color * 1.8, light);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const particles = new THREE.Points(sparks, material);
  particles.frustumCulled = false;
  particles.visible = false;
  scene.add(particles);

  const bursts = Array.from({ length: SLOTS }, () => null);
  const random = randomSource(6781);
  let next = 0;

  return {
    launch(x, y, z, hue, delay = 0) {
      const index = next % SLOTS;
      next += 1;
      const color = new THREE.Color(COLORS[hue % COLORS.length]);
      const directions = Array.from({ length: STARS }, (_, i) => {
        const angle = ((i % 14) + 0.35 * random()) * Math.PI / 7;
        const speed = (i < 14 ? 2.7 : 1.65) * (0.82 + random() * 0.3);
        colors.set([...color], (index * STARS + i) * 3);
        return [Math.sin(angle) * speed, Math.cos(angle) * speed, (random() - 0.5) * 1.7];
      });
      bursts[index] = { x, y, z, directions, time: -delay };
      sparks.getAttribute('hue').needsUpdate = true;
    },
    reset() {
      bursts.fill(null);
      particles.visible = false;
    },
    update(dt) {
      let active = false;
      for (let index = 0; index < bursts.length; index++) {
        const burst = bursts[index];
        let elapsed = -1;
        if (burst) {
          burst.time += dt;
          elapsed = burst.time;
          if (elapsed > 1.5) bursts[index] = null;
          else if (elapsed >= 0) active = true;
        }
        for (let i = 0; i < STARS; i++) {
          const point = index * STARS + i;
          intensity[point] = 0;
          if (elapsed < 0 || elapsed > 1.5) continue;
          const p = point * 3;
          const { x, y, z } = burst;
          if (elapsed < 0.33) {
            if (i > 4) continue;
            positions[p] = x;
            positions[p + 1] = y - (0.33 - elapsed + i * 0.027) * 12;
            positions[p + 2] = z;
            intensity[point] = 0.88 - i * 0.16;
            continue;
          }
          const age = elapsed - 0.33;
          const travel = 1 - Math.exp(-2.25 * age);
          const [vx, vy, vz] = burst.directions[i];
          positions[p] = x + vx * travel;
          positions[p + 1] = y + vy * travel - age * age * 1.0;
          positions[p + 2] = z + vz * travel;
          intensity[point] = (1 - age / 1.17) * (0.48 + 0.48 * Math.sin(age * 18 + i) ** 2);
        }
      }
      particles.visible = active;
      if (!active) return;
      sparks.getAttribute('position').needsUpdate = true;
      sparks.getAttribute('intensity').needsUpdate = true;
    },
  };
}
