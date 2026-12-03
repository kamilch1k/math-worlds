import * as THREE from 'three';
import { uTime, approach, MOTION } from '../../engine/kit.js';
import { OPENING } from './blueprint.js';

const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

// A pixel swirl, 8 pixels per block.
const fragmentShader = `
uniform float uTime;
uniform vec2 uBlocks;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 p = (floor(vUv * uBlocks * 8.0) + 0.5) / 8.0 - uBlocks * 0.5;
  float r = length(p * vec2(1.0, 0.7));
  float swirl = sin(atan(p.y, p.x) * 3.0 + r * 4.0 - uTime * 3.0) * 0.5 + 0.5;
  vec3 col = mix(vec3(0.12, 0.01, 0.35), vec3(0.65, 0.12, 0.9), swirl);
  col += vec3(1.0, 0.55, 1.0) * step(0.93, hash(p * 7.0 + floor(uTime * 6.0))) * 1.2;
  col += vec3(0.5, 0.2, 0.8) * smoothstep(1.2, 0.0, r);
  gl_FragColor = vec4(col, 0.94);
}`;

const SPARKS = ['#d07aff', '#ff8ae8', '#8a6aff'].map((hex) => new THREE.Color(hex));
const SPARK_RATE = 14;

/** The portal that lights up inside the finished frame. */
export function createPortal(game) {
  const { scene, layout, particles } = game;
  const { x, y, z, width, height } = OPENING;
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime, uBlocks: { value: new THREE.Vector2(width, height) } },
    vertexShader,
    fragmentShader,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height).translate(0, height / 2, 0), material);
  const centreX = layout.origin.x + x + width / 2;
  const floor = layout.origin.y + y;
  const front = layout.origin.z + z + 0.5;
  mesh.position.set(centreX, floor, front);
  mesh.visible = false;
  scene.add(mesh);
  let open = false;
  let debt = 0;

  return {
    open() {
      open = true;
      mesh.visible = true;
      mesh.scale.set(1, 0.01, 1);
    },
    close() {
      open = false;
      mesh.visible = false;
    },
    update(dt) {
      if (!open) return;
      mesh.scale.y = approach(mesh.scale.y, 1, 4, dt);
      for (debt += dt * SPARK_RATE; debt >= 1; debt -= 1) {
        particles.glow.emit(
          centreX + (Math.random() - 0.5) * width, floor + Math.random() * height, front + 0.1,
          (Math.random() - 0.5) * 0.8, (Math.random() - 0.3) * 0.8, 0.5 + Math.random(),
          SPARKS[Math.floor(Math.random() * SPARKS.length)], 1.2, 0.13, MOTION.firefly, 2,
        );
      }
    },
  };
}
