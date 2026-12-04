// Life in the jungle: the forest across the river, vines and giant plants, the macaw and the toucan,
// butterflies, a capybara, jumping fish, the mist of the falls and the streak rewards.
import * as THREE from 'three';
import { createFlutter, createLeapers, createWanderers, MOTION } from '../../engine/kit.js';
import { createHorizon } from './horizon.js';
import { createVines } from './vines.js';
import { createFlora, PERCH } from './flora.js';
import { createMacaw, createToucan } from './birds.js';
import { CAPYBARA } from './animals.js';
import { FLOWS } from './layout.js';

const BUTTERFLIES = ['#3fb4ff', '#ffb01a', '#3fb4ff', '#ff5fb4', '#fff27a'];
const BURST = ['#3fb4ff', '#ffb01a', '#ff5fb4', '#fff27a', '#7dffb0'].map((hex) => new THREE.Color(hex));
const MIST = new THREE.Color('#e8fff8');
const GLINT = new THREE.Color('#d8ff6a');
const MIST_RATE = 7;
const FIREFLY_RATE = 14;
const BLOOM = { time: 1.6, rate: 90 };
// Its post, the fallen log over the river and the beam of the old gateway.
const PERCHES = [[PERCH.x, 2 + PERCH.height, PERCH.z], [-11.4, 2.5, 2.5], [9.5, 6, -7.5]];
const RIVER_FISH = [
  { s: [0.66, 0.34, 0.2], p: [0, 0, 0], c: 0x2ec4e8 },
  { s: [0.68, 0.1, 0.21], p: [0, 0.02, 0], c: 0xff4a3a },
  { s: [0.2, 0.2, 0.15], p: [0.4, 0, 0], c: 0x8ae8ff },
  { s: [0.2, 0.4, 0.06], p: [-0.42, 0, 0], c: 0xff4a3a },
  { s: [0.08, 0.08, 0.22], p: [0.32, 0.06, 0], c: 0x14242c },
];

// Calls `emit` at a steady rate of times a second.
function every(rate, emit) {
  let debt = 0;
  return (dt) => {
    for (debt += dt * rate; debt >= 1; debt -= 1) emit();
  };
}

// Spray that drifts up from the foot of each fall.
function mist(particles) {
  return every(MIST_RATE, () => {
    const { at: [x, z], width, bottom } = FLOWS.falls[Math.floor(Math.random() * FLOWS.falls.length)];
    particles.lit.emit(x + (Math.random() - 0.5) * width, bottom + 0.3, z + 0.3 + Math.random() * 0.5,
      (Math.random() - 0.5) * 0.4, 0.35 + Math.random() * 0.3, 0.25, MIST, 1.6, 0.14 + Math.random() * 0.12, MOTION.smoke);
  });
}

// Fireflies over the whole clearing once evening comes.
function fireflies(particles) {
  return every(FIREFLY_RATE, () => {
    particles.glow.emit(-14 + Math.random() * 26, 2.4 + Math.random() * 6, -9 + Math.random() * 18,
      (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.7,
      GLINT, 2.4, 0.11, MOTION.firefly, 2.6);
  });
}

// Butterflies pour out of the giant flowers for a moment.
function createBloom(particles, flowers) {
  let left = 0;
  const flutter = { gravity: -0.6, drag: 0.5, spin: 9, grow: 0, sway: 1.6 };
  const pour = every(BLOOM.rate, () => {
    const from = flowers[Math.floor(Math.random() * flowers.length)];
    particles.glow.emit(from.x, from.y, from.z, (Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3,
      BURST[Math.floor(Math.random() * BURST.length)], 1.6 + Math.random(), 0.2, flutter, 1.1);
  });
  return {
    start() {
      left = BLOOM.time;
    },
    update(dt) {
      if (left <= 0) return;
      left -= dt;
      pour(dt);
    },
  };
}

export function extras(game) {
  const { scene, particles, terrain, area, view, biome } = game;
  createHorizon(scene);
  createVines(scene, terrain);
  const bloom = createBloom(particles, createFlora(scene, terrain));
  const macaw = createMacaw(scene, { perches: PERCHES, area, view });
  const parts = [
    macaw,
    bloom,
    createToucan(scene, { center: [-3, 13, -4], radius: 15, speed: 0.22 }),
    createFlutter(scene, { count: 12, colors: BUTTERFLIES, center: [-3, 2.6, 2], radius: 10, height: 3, size: 0.28 }),
    createWanderers(scene, {
      animals: [{ parts: CAPYBARA, at: [10.2, 4.4] }],
      ground: terrain.surface,
      radius: 0.8,
      scale: 1.15,
      speed: 0.45,
    }),
    createLeapers(scene, particles, {
      count: 1,
      y: biome.liquid.y,
      ring: { x: 0, z: 0, radius: [21, 25], arc: [-1.35, -0.55] },
      parts: RIVER_FISH,
      every: [1.5, 4],
      splash: ['#ffffff', '#c8fff0'],
    }),
  ];
  const spray = mist(particles);
  const glow = fireflies(particles);
  let evening = false;

  // Streak rewards call this (see streak() in index.js).
  game.bloom = () => {
    bloom.start();
    macaw.loop();
  };

  const day = () => {
    evening = false;
  };

  return {
    update(dt, time) {
      for (const part of parts) part.update(dt, time);
      spray(dt);
      if (evening) glow(dt);
    },
    onMenu: day,
    onRoundStart: day,
    onRoundEnd() {
      evening = true;
      bloom.start();
    },
    onCorrect() {
      macaw.cheer();
    },
    onBuildDone() {
      bloom.start();
      macaw.loop();
    },
  };
}
