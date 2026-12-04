// Life in the sky: cloud sheep, white birds, butterflies, balloons, and the airship's own engine and burner.
import * as THREE from 'three';
import { boxModel, createFlock, createFlutter, createWanderers } from '../../engine/kit.js';
import { createBalloons } from './balloons.js';
import { addScenery } from './scenery.js';
import { ENGINE, BURNER } from './blueprint.js';
import { SHEEP } from './pet.js';
import { PERCH } from './layout.js';

const FLAME = ['#ffd447', '#ff9f43', '#fff3b0'].map((hex) => new THREE.Color(hex));
const FLAME_RATE = 9;
const SPIN = 11;

const BLADE = 0xfff0d0;
const PROPELLER = [
  { s: [0.5, 0.3, 0.3], p: [0.1, 0, 0], c: 0xe8b04a },
  { s: [0.12, 2.2, 0.34], p: [-0.14, 0, 0], c: BLADE },
  { s: [0.12, 0.34, 2.2], p: [-0.14, 0, 0], c: BLADE },
  { s: [0.16, 0.34, 0.34], p: [-0.2, 0, 0], c: 0xd8484f },
];

function createPropeller(game) {
  const { origin } = game.layout;
  const model = boxModel(PROPELLER);
  model.position.set(origin.x + ENGINE.x - 0.25, origin.y + ENGINE.y + 0.5, origin.z + ENGINE.z + 0.5);
  model.visible = false;
  game.scene.add(model);
  return {
    show(on) {
      model.visible = on;
    },
    update(dt) {
      if (model.visible) model.rotation.x += dt * SPIN;
    },
  };
}

// Little flames licking up from the burner once it is in place.
function createBurner(game) {
  const { origin } = game.layout;
  const at = new THREE.Vector3(origin.x + BURNER.x + 0.5, origin.y + BURNER.y + 0.6, origin.z + BURNER.z + 0.5);
  let on = false;
  let debt = 0;
  return {
    light(value) {
      on = value;
    },
    update(dt) {
      if (!on) return;
      for (debt += dt * FLAME_RATE; debt >= 1; debt -= 1) {
        game.particles.glow.emit(at.x + (Math.random() - 0.5) * 0.4, at.y, at.z + (Math.random() - 0.5) * 0.4,
          0, 0.9 + Math.random() * 0.5, 0, FLAME[Math.floor(Math.random() * FLAME.length)], 0.45, 0.2, game.MOTION.trail, 1.6);
      }
    },
  };
}

export function extras(game) {
  const { scene, terrain } = game;
  addScenery(scene);
  const balloons = createBalloons(game);
  const propeller = createPropeller(game);
  const burner = createBurner(game);
  const life = [
    createWanderers(scene, {
      animals: [{ parts: SHEEP, at: [-5.5, -7] }, { parts: SHEEP, at: [PERCH.x, PERCH.z] }],
      ground: terrain.surface,
      radius: 0.9,
      scale: 1.15,
      speed: 0.4,
    }),
    createFlock(scene, { count: 7, center: [-12, 14, -12], radius: 11, size: 0.65, speed: 0.22 }),
    createFlutter(scene, { count: 7, colors: ['#ffd447', '#7ac4ff', '#ff9ac8'], center: [0, 2.6, 3], radius: 9 }),
    balloons,
    propeller,
    burner,
  ];

  // Streak rewards call this (see streak() in index.js).
  game.releaseBalloons = () => balloons.release();

  function moor() {
    propeller.show(false);
    burner.light(false);
    balloons.clear();
  }

  return {
    update(dt, time) {
      for (const part of life) part.update(dt, time);
    },
    onPlaced(tag) {
      if (tag === 'burner') burner.light(true);
      if (tag === 'engine') propeller.show(true);
    },
    onBuildDone() {
      balloons.release();
    },
    onRoundStart: moor,
    onMenu: moor,
  };
}
