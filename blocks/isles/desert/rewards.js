// What a good streak brings: a golden sand whirl dancing across the courtyard and a pillar of light
// from the capstone; at night, shooting stars.
import * as THREE from 'three';
import { uTime, approach, MOTION } from '../../engine/kit.js';
import { CAPSTONE } from './blueprint.js';

const BEAM_HEIGHT = 46;
const WHIRL_TIME = 2.6;
const WHIRL_RATE = 150;
// The whirl crosses the front of the courtyard from one side to the other.
const WHIRL_PATH = { x0: -8, x1: 9, z: 3.8 };
const STAR_EVERY = 2.4;

const SAND = ['#ffd98a', '#f0b862', '#ffeabf'].map((hex) => new THREE.Color(hex));
const GOLD = ['#ffd447', '#fff1a8', '#4fe0d0'].map((hex) => new THREE.Color(hex));
const STAR = new THREE.Color('#e8e0ff');

const vertexShader = `
varying vec2 vUv;
varying float vFacing;
void main() {
  vUv = uv;
  vec3 normalView = normalize(normalMatrix * normal);
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  vFacing = abs(dot(normalView, normalize(-view.xyz)));
  gl_Position = projectionMatrix * view;
}`;

// Bands of light climbing the pillar, soft at its edges and fading into the sky.
const fragmentShader = `
uniform float uTime, uOpacity;
varying vec2 vUv;
varying float vFacing;
void main() {
  float rise = floor(vUv.y * 46.0 - uTime * 7.0);
  float band = 0.7 + 0.3 * step(0.5, fract(rise * 0.37));
  float alpha = pow(vFacing, 1.6) * pow(1.0 - vUv.y, 1.3) * band * uOpacity;
  gl_FragColor = vec4(vec3(1.0, 0.62, 0.16), alpha);
}`;

function createBeam(scene, top) {
  const uniforms = { uTime, uOpacity: { value: 0 } };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.45, BEAM_HEIGHT, 8, 1, true).translate(0, BEAM_HEIGHT / 2, 0), material);
  mesh.position.copy(top);
  mesh.visible = false;
  scene.add(mesh);
  return { mesh, opacity: uniforms.uOpacity };
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function createRewards(game) {
  const { scene, particles, layout } = game;
  const top = new THREE.Vector3(layout.origin.x + CAPSTONE.x + 0.5, layout.origin.y + CAPSTONE.y, layout.origin.z + CAPSTONE.z + 0.5);
  const beam = createBeam(scene, top);
  let beamLeft = 0;
  let whirlLeft = 0;
  let debt = 0;
  let sparkle = 0;
  let starClock = 0;
  let night = false;

  function whirl(dt) {
    whirlLeft -= dt;
    const q = 1 - Math.max(0, whirlLeft) / WHIRL_TIME;
    const x = WHIRL_PATH.x0 + (WHIRL_PATH.x1 - WHIRL_PATH.x0) * q;
    const z = WHIRL_PATH.z + Math.sin(q * 9) * 0.6;
    for (debt += dt * WHIRL_RATE; debt >= 1; debt -= 1) {
      const rise = Math.random();
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.25 + rise * rise * 1.3;
      const gold = Math.random() < 0.3;
      // Thrown along the ring, so the column reads as spinning.
      (gold ? particles.glow : particles.lit).emit(
        x + Math.cos(angle) * radius, layout.ground + rise * 4.4, z + Math.sin(angle) * radius,
        -Math.sin(angle) * (2 + radius * 2), 0.8 + Math.random(), Math.cos(angle) * (2 + radius * 2),
        pick(gold ? GOLD : SAND), 0.5 + Math.random() * 0.3, gold ? 0.2 : 0.26, MOTION.trail, gold ? 2 : 1,
      );
    }
  }

  function sparks(dt) {
    for (sparkle += dt * 16; sparkle >= 1; sparkle -= 1) {
      const angle = Math.random() * Math.PI * 2;
      particles.glow.emit(top.x + Math.cos(angle) * 0.8, top.y + Math.random() * 2, top.z + Math.sin(angle) * 0.8,
        -Math.sin(angle) * 1.4, 2 + Math.random() * 2.5, Math.cos(angle) * 1.4, pick(GOLD), 1.5, 0.15, MOTION.firefly, 2);
    }
  }

  function shootingStar() {
    const x = -50 + Math.random() * 60;
    const y = 24 + Math.random() * 14;
    for (let i = 0; i < 14; i++) {
      particles.glow.emit(x - i * 0.9, y + i * 0.34, -60, 26, -10, 0, STAR, 0.9 - i * 0.04, 0.55 - i * 0.03, MOTION.firefly, 2);
    }
  }

  return {
    // seconds the pillar stays lit; Infinity once the temple is finished.
    light(seconds) {
      beamLeft = Math.max(beamLeft, seconds);
    },
    whirl() {
      whirlLeft = WHIRL_TIME;
    },
    setNight(on) {
      night = on;
    },
    reset() {
      beamLeft = 0;
      whirlLeft = 0;
      beam.opacity.value = 0;
      beam.mesh.visible = false;
    },
    update(dt) {
      beamLeft = Math.max(0, beamLeft - dt);
      beam.opacity.value = approach(beam.opacity.value, beamLeft > 0 ? 0.6 : 0, 3, dt);
      beam.mesh.visible = beam.opacity.value > 0.01;
      if (beamLeft > 0) sparks(dt);
      if (whirlLeft > 0) whirl(dt);
      if (!night) return;
      starClock += dt;
      if (starClock > STAR_EVERY) {
        starClock = Math.random();
        shootingStar();
      }
    },
  };
}
