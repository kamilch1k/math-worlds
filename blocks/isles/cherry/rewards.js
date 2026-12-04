// What the garden gives back: a whirl of petals round the pagoda, and carp streamers that run up
// their pole and swim in the wind once the build is done.
import * as THREE from 'three';
import { MOTION, approach } from '../../engine/kit.js';
import { createSwarm } from './swarm.js';

const WHIRL = { time: 2.6, rate: 80, radius: 7, height: 12, spin: 5.5 };
const PETALS = ['#ff9ec6', '#ffd2e5', '#ffffff', '#f36fa8'].map((hex) => new THREE.Color(hex));

export function createPetalWhirl(particles, area) {
  let left = 0;
  let debt = 0;

  function petal() {
    const angle = Math.random() * Math.PI * 2;
    const radius = WHIRL.radius * (0.7 + Math.random() * 0.5);
    const y = area.y + Math.random() * WHIRL.height * (1 - left / WHIRL.time);
    particles.lit.emit(area.x + Math.cos(angle) * radius, y, area.z + Math.sin(angle) * radius,
      -Math.sin(angle) * WHIRL.spin, 1.7, Math.cos(angle) * WHIRL.spin,
      PETALS[Math.floor(Math.random() * PETALS.length)], 1 + Math.random() * 0.7, 0.16 + Math.random() * 0.14, MOTION.trail, 1.15);
  }

  return {
    start() {
      left = WHIRL.time;
    },
    update(dt) {
      if (left <= 0) return;
      left -= dt;
      for (debt += dt * WHIRL.rate; debt >= 1; debt -= 1) petal();
    },
  };
}

// The pole stands behind the pagoda's right wing, clear of its eaves.
const POLE = { x: 8.1, z: -3.2, base: 2, height: 11.5 };
const SEGMENTS = 7;
// Height on the pole, length, thickness, back and belly colours, highest first.
const CARPS = [
  { y: 10.6, length: 3.7, size: 0.8, back: '#2b3a68', belly: '#e8f0ff' },
  { y: 9.1, length: 3.2, size: 0.68, back: '#e0382c', belly: '#ffe4d0' },
  { y: 7.8, length: 2.7, size: 0.58, back: '#1f8aa8', belly: '#d8fbf4' },
];
const PER_CARP = SEGMENTS + 4;

export function createStreamers(scene) {
  const swarm = createSwarm(scene, CARPS.length * PER_CARP + 2, { shadow: true });
  const first = CARPS.length * PER_CARP;
  swarm.paint(first, '#7a4a30');
  swarm.paint(first + 1, '#ffc83a');
  CARPS.forEach((carp, c) => {
    for (let i = 0; i < SEGMENTS; i++) swarm.paint(c * PER_CARP + i, i % 2 && i < SEGMENTS - 1 ? carp.belly : carp.back);
    ['#ffffff', '#1c120e', '#ffc83a', carp.belly].forEach((hex, k) => swarm.paint(c * PER_CARP + SEGMENTS + k, hex));
  });
  let goal = 0;
  let raised = 0;

  function drawCarp(carp, c, time) {
    const slot = c * PER_CARP;
    const y = POLE.base + 1 + (carp.y - 1) * raised;
    const step = (carp.length / SEGMENTS) * raised;
    const wave = (i) => Math.sin(time * 5 - i * 0.8 + c * 2) * 0.05 * i;
    for (let i = 0; i < SEGMENTS; i++) {
      // The tail narrows, then forks wide.
      const thick = carp.size * (i === SEGMENTS - 1 ? 0.95 : 1 - i * 0.09) * raised;
      swarm.put(slot + i, POLE.x + 0.25 + (i + 0.5) * step, y + wave(i), POLE.z, step * 1.05, thick,
        i === SEGMENTS - 1 ? thick * 0.18 : thick * 0.75, 0, 0, Math.cos(time * 5 - i * 0.8 + c * 2) * 0.12);
    }
    const eye = carp.size * raised;
    const front = POLE.x + 0.25 + step * 0.5;
    const side = POLE.z + eye * 0.38;
    swarm.put(slot + SEGMENTS, front, y + eye * 0.14, side, eye * 0.38, eye * 0.38, 0.06);
    swarm.put(slot + SEGMENTS + 1, front + eye * 0.03, y + eye * 0.14, side + 0.035, eye * 0.18, eye * 0.18, 0.04);
    swarm.put(slot + SEGMENTS + 2, POLE.x + 0.25, y, POLE.z, 0.12 * raised, eye * 1.12, eye * 0.88);
    swarm.put(slot + SEGMENTS + 3, front + step * 1.7, y - eye * 0.12 + wave(2), side - eye * 0.02, step * 1.3, eye * 0.2, 0.07);
  }

  return {
    raise() {
      goal = 1;
    },
    lower() {
      goal = 0;
      raised = 0;
    },
    update(dt, time) {
      raised = approach(raised, goal, 2.2, dt);
      swarm.mesh.visible = raised > 0.01;
      if (!swarm.mesh.visible) return;
      const height = POLE.height * Math.min(1, raised * 1.6);
      swarm.put(first, POLE.x, POLE.base + height / 2, POLE.z, 0.2, height, 0.2);
      swarm.put(first + 1, POLE.x, POLE.base + height + 0.18, POLE.z, 0.44, 0.44, 0.44, time * 2);
      CARPS.forEach((carp, c) => drawCarp(carp, c, time));
    },
  };
}
