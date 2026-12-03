// The smoking, erupting volcano, bubbles and fire hoppers in the lava, and the portal.
import * as THREE from 'three';
import { createLeapers, createFlutter, MOTION } from '../../engine/kit.js';
import { VOLCANO, CRATER_Y } from './layout.js';
import { createPortal } from './portal.js';

const SMOKE = ['#a98892', '#bc9aa0', '#8f707e'].map((hex) => new THREE.Color(hex));
const MAGMA = ['#ffb02e', '#ff5a1a', '#ffe14d'].map((hex) => new THREE.Color(hex));
const SMOKE_EVERY = 0.16;
const BUBBLE_RATE = 5;

// A round little fire fish with glowing sides.
const HOPPER = [
  { s: [0.62, 0.46, 0.4], p: [0, 0, 0], c: 0xff7a1a, g: true },
  { s: [0.3, 0.2, 0.42], p: [0.05, -0.12, 0], c: 0xffc23a, g: true },
  { s: [0.22, 0.32, 0.08], p: [-0.4, 0, 0], c: 0xd23a08, g: true },
  { s: [0.1, 0.12, 0.44], p: [0.2, 0.08, 0], c: 0x1c1016 },
];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function extras(game) {
  const { scene, particles, biome } = game;
  const crater = new THREE.Vector3(VOLCANO.x, CRATER_Y + 0.2, VOLCANO.z);
  const portal = createPortal(game);
  const life = [
    createLeapers(scene, particles, {
      count: 3,
      y: biome.liquid.y,
      // Off to the left: the lava in front is where rafts float.
      ring: { x: 0, z: 0, radius: [16, 20], arc: [-1.7, -0.75] },
      parts: HOPPER,
      every: [1.5, 5],
      splash: ['#ffb02e', '#ff5a1a'],
      glow: true,
    }),
    createFlutter(scene, { count: 5, colors: ['#ffb02e', '#ff6a3a'], center: [3, 3, 2], radius: 9 }),
    portal,
  ];
  let smokeClock = 0;
  let bubbleDebt = 0;
  let erupting = 0;

  function spurt(count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 3.5;
      particles.glow.emit(crater.x, crater.y, crater.z, Math.cos(angle) * speed, 7 + Math.random() * 6, Math.sin(angle) * speed,
        pick(MAGMA), 1.4 + Math.random(), 0.2 + Math.random() * 0.2, MOTION.splash, 1.8);
    }
  }

  function smoke() {
    particles.lit.emit(crater.x + Math.random() - 0.5, crater.y + 0.5, crater.z + Math.random() - 0.5,
      0.5 + Math.random() * 0.4, 1.2 + Math.random() * 0.5, (Math.random() - 0.5) * 0.3, pick(SMOKE), 4, 0.3, MOTION.smoke);
  }

  function bubble() {
    const angle = -1 + Math.random() * 2.8;
    const radius = 15 + Math.random() * 9;
    particles.glow.emit(Math.sin(angle) * radius, biome.liquid.y, Math.cos(angle) * radius,
      0, 0.5 + Math.random() * 0.6, 0, pick(MAGMA), 0.7 + Math.random() * 0.5, 0.35, MOTION.trail, 1.5);
  }

  // Streak rewards call this (see streak() in index.js).
  game.erupt = (seconds) => {
    erupting = seconds;
    game.shake(0.8);
  };

  return {
    update(dt, time) {
      for (const part of life) part.update(dt, time);
      smokeClock += dt;
      if (smokeClock > SMOKE_EVERY) {
        smokeClock = 0;
        smoke();
      }
      for (bubbleDebt += dt * BUBBLE_RATE; bubbleDebt >= 1; bubbleDebt -= 1) bubble();
      if (erupting > 0) {
        erupting -= dt;
        spurt(2);
      }
    },
    onRoundStart() {
      portal.close();
      erupting = 0;
    },
    onMenu() {
      portal.close();
    },
    onBuildDone() {
      portal.open();
      game.erupt(2.5);
    },
  };
}
