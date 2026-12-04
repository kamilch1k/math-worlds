// Life on the snow isle: the polar bear, a skating penguin, floes, gulls, the whale, the aurora at
// round end and the snow whirl that streaks set off.
import * as THREE from 'three';
import { boxModel, createFlock, MOTION } from '../../engine/kit.js';
import { PENGUIN } from './animals.js';
import { POND } from './layout.js';
import { createBear } from './bear.js';
import { createFloes } from './floes.js';
import { createWhale } from './whale.js';
import { createAurora } from './aurora.js';

const BEAR_HOME = { x: -7.4, z: 7.6 };
const BEAR_RANGE = 0.9;
const SKATE = { radius: 1.7, speed: 0.9, size: 0.95 };
const WHIRL = { time: 2.4, rate: 90, radius: 6.5, height: 11, spin: 5 };
const WHIRL_COLORS = ['#ffffff', '#bfeaff', '#7dfcc8', '#c9a4ff'].map((hex) => new THREE.Color(hex));

// A penguin skating rings on the pond, now and then with a twirl.
function createSkater(scene, terrain) {
  const node = boxModel(PENGUIN);
  node.scale.setScalar(SKATE.size);
  scene.add(node);
  const y = terrain.surface(POND.x, POND.z);
  return {
    update(dt, time) {
      const angle = time * SKATE.speed;
      node.position.set(POND.x + Math.sin(angle) * SKATE.radius, y, POND.z + Math.cos(angle) * SKATE.radius);
      const twirl = Math.max(0, Math.sin(time * 0.8) - 0.8) * 5 * Math.PI * 2;
      node.rotation.set(0, angle + Math.PI / 2 + twirl, Math.sin(time * 5) * 0.14);
    },
  };
}

// A column of snowflakes spiralling up round the build.
function createWhirl(particles, area) {
  let left = 0;
  let debt = 0;

  function flake() {
    const angle = Math.random() * Math.PI * 2;
    const radius = WHIRL.radius * (0.7 + Math.random() * 0.5);
    const y = area.y + Math.random() * WHIRL.height * (1 - left / WHIRL.time);
    particles.glow.emit(area.x + Math.cos(angle) * radius, y, area.z + Math.sin(angle) * radius,
      -Math.sin(angle) * WHIRL.spin, 1.6, Math.cos(angle) * WHIRL.spin,
      WHIRL_COLORS[Math.floor(Math.random() * WHIRL_COLORS.length)], 0.9 + Math.random() * 0.6, 0.12 + Math.random() * 0.14, MOTION.trail, 1.2);
  }

  return {
    start() {
      left = WHIRL.time;
    },
    update(dt) {
      if (left <= 0) return;
      left -= dt;
      for (debt += dt * WHIRL.rate; debt >= 1; debt -= 1) flake();
    },
  };
}

export function extras(game) {
  const { scene, particles, terrain, area } = game;
  const bear = createBear({ scene, ground: terrain.surface, view: game.view }, BEAR_HOME, BEAR_RANGE);
  const whale = createWhale(game);
  const aurora = createAurora(game);
  const whirl = createWhirl(particles, area);
  const parts = [
    bear,
    whale,
    aurora,
    whirl,
    createSkater(scene, terrain),
    createFloes(game),
    createFlock(scene, { count: 5, color: '#f4f8ff', center: [-2, 13, -5], radius: 18, size: 0.65 }),
  ];

  // Streak rewards call this (see streak() in index.js).
  game.whirl = () => {
    whirl.start();
    bear.wave();
  };

  const calm = () => aurora.show(false);

  return {
    update(dt, time) {
      for (const part of parts) part.update(dt, time);
    },
    onMenu: calm,
    onRoundStart: calm,
    onRoundEnd() {
      aurora.show(true);
      bear.wave();
      whale.surface();
    },
    onPlaced(tag) {
      if (tag === 'snowman') bear.wave();
    },
    onBuildDone() {
      whirl.start();
      bear.wave();
    },
  };
}
