// Koi circling in the pond, and the great golden one that leaps out of it as a reward.
import * as THREE from 'three';
import { MOTION } from '../../engine/kit.js';
import { createSwarm } from './swarm.js';
import { POND_MIDDLE, POND_Y } from './layout.js';

// Body colour, patch colour, size, orbit radii, speed (negative swims the other way) and start.
const KOI = [
  { body: '#ff7a1c', patch: '#fff4ea', size: 1, rx: 2.3, rz: 2, speed: 0.34, at: 0 },
  { body: '#fff4ea', patch: '#e8382a', size: 1.15, rx: 1.7, rz: 2.4, speed: -0.27, at: 1.9 },
  { body: '#e8382a', patch: '#fff4ea', size: 0.85, rx: 2.7, rz: 1.4, speed: 0.42, at: 3.4 },
  { body: '#ffc02c', patch: '#ff7a1c', size: 0.9, rx: 1.2, rz: 1.3, speed: -0.5, at: 4.6 },
  { body: '#fff4ea', patch: '#2a2430', size: 0.8, rx: 2.4, rz: 2.5, speed: 0.22, at: 5.5 },
];
const GOLDEN = { body: '#ffd447', patch: '#ff8a1c', size: 2.6 };
// A koi in its own coordinates, nose toward +z: [x, y, z, w, h, d, uses the patch colour, how much it wags].
const SHAPE = [
  [0, 0, 0.04, 0.26, 0.13, 0.44, false, 0],
  [0, 0, 0.32, 0.2, 0.11, 0.16, false, 0],
  [0, 0, -0.25, 0.15, 0.1, 0.18, false, 0.5],
  [0, 0, -0.43, 0.3, 0.05, 0.18, true, 1],
  [0, 0.02, 0.08, 0.17, 0.12, 0.2, true, 0],
  [0.19, -0.03, 0.12, 0.14, 0.04, 0.1, true, 0],
  [-0.19, -0.03, 0.12, 0.14, 0.04, 0.1, true, 0],
];
const LEAP = { time: 1.5, height: 4.6, from: { x: -9.5, z: 4 }, to: { x: -9.3, z: -0.8 } };
const SPLASH = ['#ffffff', '#c8fff4'].map((hex) => new THREE.Color(hex));

export function createKoi(scene, particles) {
  const fish = [...KOI, GOLDEN];
  const swarm = createSwarm(scene, fish.length * SHAPE.length);
  fish.forEach((koi, i) => {
    SHAPE.forEach((part, k) => swarm.paint(i * SHAPE.length + k, part[6] ? koi.patch : koi.body));
  });
  let leap = LEAP.time;

  function draw(i, x, y, z, yaw, pitch, size, wag) {
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    SHAPE.forEach(([px, py, pz, w, h, d, , bend], k) => {
      const side = (px + wag * bend * 0.16) * size;
      const along = pz * size;
      swarm.put(i * SHAPE.length + k,
        x + sin * along * Math.cos(pitch) + cos * side,
        y + py * size - Math.sin(pitch) * along,
        z + cos * along * Math.cos(pitch) - sin * side,
        w * size, h * size, d * size, yaw + wag * bend * 0.5, pitch);
    });
  }

  function splash(x, z) {
    for (let i = 0; i < 18; i++) {
      particles.lit.emit(x, POND_Y + 0.1, z, (Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4,
        SPLASH[i % 2], 0.7, 0.18, MOTION.splash);
    }
  }

  function drawGolden(dt, time) {
    const index = KOI.length;
    if (leap >= LEAP.time) {
      draw(index, 0, -5, 0, 0, 0, 0, 0);
      return;
    }
    leap += dt;
    const p = Math.min(1, leap / LEAP.time);
    const { from, to, height } = LEAP;
    const x = from.x + (to.x - from.x) * p;
    const z = from.z + (to.z - from.z) * p;
    // Nose up on the way out, nose down on the way in.
    draw(index, x, POND_Y + Math.sin(p * Math.PI) * height, z, Math.atan2(to.x - from.x, to.z - from.z) + 0.9,
      -Math.cos(p * Math.PI) * 1.1, GOLDEN.size, Math.sin(time * 18));
    particles.glow.emit(x, POND_Y + Math.sin(p * Math.PI) * height, z, (Math.random() - 0.5), -0.5, (Math.random() - 0.5),
      SPLASH[1], 0.6, 0.14, MOTION.trail, 1.4);
    if (p === 1) splash(x, z);
  }

  return {
    leap() {
      leap = 0;
      splash(LEAP.from.x, LEAP.from.z);
    },
    update(dt, time) {
      KOI.forEach((koi, i) => {
        const angle = koi.at + time * koi.speed;
        const x = POND_MIDDLE.x + Math.sin(angle) * koi.rx;
        const z = POND_MIDDLE.z + Math.cos(angle) * koi.rz;
        const way = Math.sign(koi.speed);
        const yaw = Math.atan2(Math.cos(angle) * koi.rx * way, -Math.sin(angle) * koi.rz * way);
        draw(i, x, POND_Y + 0.05, z, yaw, 0, koi.size * 1.55, Math.sin(time * 6 + i * 2));
      });
      drawGolden(dt, time);
    },
  };
}
