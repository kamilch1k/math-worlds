// Everything that lives in the desert: the dune field, palms, the caravan, tumbleweeds, falcons,
// oasis butterflies, river fish, wind-blown sand, the night sky and the streak rewards.
import * as THREE from 'three';
import { createFlutter, createFlock, createLeapers, rng } from '../../engine/kit.js';
import { createHorizon, heightAt } from './horizon.js';
import { createGreenery } from './greenery.js';
import { createCaravan } from './caravan.js';
import { createTumbleweeds } from './tumbleweed.js';
import { createRewards } from './rewards.js';
import { createNight } from './night.js';
import { duneProfile } from './dunes.js';

const FISH = [
  { s: [0.72, 0.32, 0.2], p: [0, 0, 0], c: 0x3fd0c0 },
  { s: [0.2, 0.2, 0.16], p: [0.42, 0, 0], c: 0xbff6e6 },
  { s: [0.2, 0.42, 0.06], p: [-0.44, 0, 0], c: 0xff9a3c },
  { s: [0.08, 0.08, 0.22], p: [0.34, 0.05, 0], c: 0x14262a },
];
const SPRAY = ['#ffe2a8', '#f6c880'].map((hex) => new THREE.Color(hex));
const SPRAY_RATE = 12;
// Grains that fly downwind and settle again.
const BLOWN = { gravity: 0.7, drag: 0.3, spin: 3, grow: 0 };

// Spots on the dune crests round the back, where the wind tears sand off.
function crests() {
  const random = rng(67);
  const spots = [];
  while (spots.length < 60) {
    const x = (random() - 0.5) * 70;
    const z = -10 - random() * 30;
    if (duneProfile(x, z) > 0.86 && heightAt(x, z) > 3) spots.push(new THREE.Vector3(x, heightAt(x, z), z));
  }
  return spots;
}

export function extras(game) {
  const { scene, particles, terrain, atlas, biome } = game;
  createHorizon(scene, atlas);
  createGreenery(scene, terrain);
  const rewards = createRewards(game);
  const night = createNight(scene);
  const parts = [
    createCaravan(scene),
    createTumbleweeds(scene, particles, terrain),
    createFlock(scene, { count: 3, color: '#7a4a2a', center: [-6, 19, -8], radius: 15, size: 0.9, speed: 0.12 }),
    createFlutter(scene, { count: 6, colors: ['#ff7fb6', '#4fe0d0', '#ffd447'], center: [-11, 2.6, 1], radius: 3.2, height: 2 }),
    createLeapers(scene, particles, {
      count: 2,
      y: biome.liquid.y,
      // Far down the river: the water in front of the temple is where rafts float.
      ring: { x: 0, z: 0, radius: [26, 30], arc: [-1.05, -0.7] },
      parts: FISH,
      every: [2, 6],
      splash: ['#ffffff', '#bff6ee'],
    }),
    rewards,
    night,
  ];
  const spots = crests();
  let debt = 0;

  game.sandWhirl = rewards.whirl;
  game.sunPillar = rewards.light;

  const day = () => {
    night.set(false);
    rewards.setNight(false);
    rewards.reset();
  };

  return {
    update(dt, time) {
      for (const part of parts) part.update(dt, time);
      for (debt += dt * SPRAY_RATE; debt >= 1; debt -= 1) {
        const spot = spots[Math.floor(Math.random() * spots.length)];
        particles.lit.emit(spot.x, spot.y + 0.1, spot.z, 2.5 + Math.random() * 2, 0.4 + Math.random() * 0.7, 0.8,
          SPRAY[Math.floor(Math.random() * SPRAY.length)], 1.1, 0.18 + Math.random() * 0.16, BLOWN);
      }
    },
    onRoundStart: day,
    onMenu: day,
    onRoundEnd() {
      night.set(true);
      rewards.setNight(true);
    },
    onBuildDone() {
      rewards.light(Infinity);
      rewards.whirl();
    },
  };
}
