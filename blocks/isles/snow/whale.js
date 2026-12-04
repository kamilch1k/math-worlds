// A blue whale that surfaces out at sea, blows and dives again.
import * as THREE from 'three';
import { boxModel, joint, MOTION } from '../../engine/kit.js';
import { FLOES } from './floes.js';

const BLUE = 0x5686c4;
const DARK = 0x3d649a;
const BELLY = 0xd7e6f6;
const TIME = 5;
const SIZE = 1.6;
// It comes up in front of whoever is looking: this far out, turned from the camera's own bearing.
const RANGE = 20;
const BEARINGS = [-1.35, 1.35, -1.1, 1.1, -1.6, 1.6];
// Room the whale needs round it, so it never comes up through a floe.
const ROOM = 4;
const IDLE = [16, 30];

const BODY = [
  { s: [2, 1.3, 3.2], p: [0, 0, 0], c: BLUE },
  { s: [1.7, 1.1, 1], p: [0, -0.05, 2], c: BLUE },
  { s: [1.85, 0.5, 3], p: [0, -0.5, 0.4], c: BELLY },
  { s: [1.5, 0.16, 0.3], p: [0, -0.16, 2.46], c: DARK },
  { s: [0.04, 0.22, 0.22], p: [-0.87, 0.12, 2.1], c: 0x10131c },
  { s: [0.04, 0.22, 0.22], p: [0.87, 0.12, 2.1], c: 0x10131c },
  { s: [1.3, 0.9, 1.1], p: [0, 0.05, -2], c: BLUE },
  { s: [0.8, 0.55, 1], p: [0, 0.12, -2.9], c: DARK },
  { s: [0.3, 0.34, 0.6], p: [0, 0.74, -0.9], c: DARK },
  { s: [0.9, 0.12, 0.6], p: [-1.35, -0.4, 0.8], c: DARK, r: [0, 0.4, 0.3] },
  { s: [0.9, 0.12, 0.6], p: [1.35, -0.4, 0.8], c: DARK, r: [0, -0.4, -0.3] },
];
const FLUKE = [
  { s: [1.1, 0.18, 0.62], p: [-0.55, 0, -0.2], c: DARK, r: [0, -0.35, 0] },
  { s: [1.1, 0.18, 0.62], p: [0.55, 0, -0.2], c: DARK, r: [0, 0.35, 0] },
];

export function createWhale({ scene, particles, biome, view }) {
  const water = biome.liquid.y;
  const body = boxModel(BODY);
  const fluke = joint(body, [0, 0.15, -3.45], FLUKE);
  body.scale.setScalar(SIZE);
  body.rotation.order = 'YXZ';
  body.visible = false;
  scene.add(body);

  const spray = new THREE.Color('#f2fbff');
  let t = TIME;
  let next = 6;
  let visit = 0;

  // The next bearing, from the camera's, with clear water.
  function clearBearing() {
    const camera = view();
    const facing = Math.atan2(camera.x, camera.z);
    for (let i = 0; i < BEARINGS.length; i++) {
      const bearing = facing + BEARINGS[visit++ % BEARINGS.length];
      const x = Math.sin(bearing) * RANGE;
      const z = Math.cos(bearing) * RANGE;
      if (FLOES.every(([fx, fz, radius]) => Math.hypot(fx - x, fz - z) > radius + ROOM)) return bearing;
    }
    return null;
  }

  function surface() {
    if (t < TIME) return;
    const bearing = clearBearing();
    if (bearing === null) return;
    body.position.set(Math.sin(bearing) * RANGE, water, Math.cos(bearing) * RANGE);
    // Swims round the island, broadside to the camera, so the whole back shows.
    body.rotation.y = bearing + Math.PI / 2;
    body.visible = true;
    t = 0;
  }

  function splash(count, spread, lift) {
    for (let i = 0; i < count; i++) {
      particles.lit.emit(body.position.x + (Math.random() - 0.5) * spread, water + 0.2, body.position.z + (Math.random() - 0.5) * spread,
        (Math.random() - 0.5) * 2, lift * (0.5 + Math.random() * 0.5), (Math.random() - 0.5) * 2, spray, 0.9, 0.22, MOTION.splash);
    }
  }

  function blow() {
    const ahead = 1.6 * SIZE;
    for (let i = 0; i < 3; i++) {
      particles.lit.emit(body.position.x + Math.sin(body.rotation.y) * ahead, body.position.y + 0.9, body.position.z + Math.cos(body.rotation.y) * ahead,
        (Math.random() - 0.5) * 1.8, 6 + Math.random() * 3, (Math.random() - 0.5) * 1.8, spray, 1.1, 0.2 + Math.random() * 0.12, MOTION.splash);
    }
  }

  return {
    surface,
    update(dt, time) {
      if (t >= TIME) {
        if ((next -= dt) <= 0) {
          next = IDLE[0] + Math.random() * (IDLE[1] - IDLE[0]);
          surface();
        }
        return;
      }
      const before = t;
      t += dt;
      const p = Math.min(1, t / TIME);
      body.position.y = water - 2 + Math.sin(p * Math.PI) ** 0.6 * 2.2;
      body.position.x += Math.sin(body.rotation.y) * dt * 0.8;
      body.position.z += Math.cos(body.rotation.y) * dt * 0.8;
      body.rotation.x = (p - 0.5) * 0.6;
      fluke.rotation.x = Math.sin(time * 3) * 0.3 + Math.max(0, p - 0.65) * 2.4;
      if (t > 1 && t < 2.6) blow();
      if ((before < 0.3 && t >= 0.3) || (before < TIME - 0.7 && t >= TIME - 0.7)) splash(30, 4, 5);
      if (p >= 1) body.visible = false;
    },
  };
}
