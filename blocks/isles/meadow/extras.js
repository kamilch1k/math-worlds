// Little animals of the meadow: butterflies, two lambs, gulls overhead and fish that jump.
import { createFlutter, createFlock, createLeapers, createWanderers } from '../../engine/kit.js';

const WOOL = 0xfbf7ee;
const FACE = 0x6b5446;
const LEGS = [[-0.18, -0.2], [0.18, -0.2], [-0.18, 0.2], [0.18, 0.2]];

export const LAMB = [
  { s: [0.62, 0.46, 0.76], p: [0, 0.52, 0], c: WOOL },
  { s: [0.5, 0.14, 0.62], p: [0, 0.8, 0], c: WOOL },
  { s: [0.36, 0.34, 0.3], p: [0, 0.72, 0.46], c: FACE },
  { s: [0.42, 0.16, 0.22], p: [0, 0.93, 0.42], c: WOOL },
  { s: [0.07, 0.08, 0.02], p: [-0.09, 0.76, 0.615], c: 0xffffff },
  { s: [0.07, 0.08, 0.02], p: [0.09, 0.76, 0.615], c: 0xffffff },
  { s: [0.04, 0.05, 0.02], p: [-0.09, 0.75, 0.625], c: 0x1f1612 },
  { s: [0.04, 0.05, 0.02], p: [0.09, 0.75, 0.625], c: 0x1f1612 },
  { s: [0.16, 0.08, 0.08], p: [-0.24, 0.84, 0.4], c: FACE },
  { s: [0.16, 0.08, 0.08], p: [0.24, 0.84, 0.4], c: FACE },
  ...LEGS.map(([x, z]) => ({ s: [0.14, 0.3, 0.14], p: [x, 0.15, z], c: FACE })),
];

const FISH = [
  { s: [0.7, 0.34, 0.2], p: [0, 0, 0], c: 0xff9a3c },
  { s: [0.2, 0.2, 0.16], p: [0.42, 0, 0], c: 0xffc46a },
  { s: [0.2, 0.42, 0.06], p: [-0.44, 0, 0], c: 0xe8641f },
  { s: [0.08, 0.08, 0.22], p: [0.34, 0.05, 0], c: 0x2b1d16 },
];

export function extras(game) {
  const { scene, particles, terrain, biome } = game;
  const parts = [
    createFlutter(scene, { count: 9, colors: ['#ffd447', '#ff8fc8', '#8fd8ff', '#ffffff'], center: [0, 2.4, 3], radius: 9 }),
    createWanderers(scene, {
      animals: [{ parts: LAMB, at: [-7.5, 3.5] }, { parts: LAMB, at: [8.5, 3.5] }],
      ground: terrain.surface,
      radius: 1.3,
      scale: 1.15,
    }),
    createFlock(scene, { count: 6, center: [0, 15, -6], radius: 20, size: 0.6 }),
    createLeapers(scene, particles, {
      count: 2,
      y: biome.liquid.y,
      // Off to the left: the sea in front is where rafts float.
      ring: { x: 0, z: 0, radius: [18, 21], arc: [-1.7, -0.75] },
      parts: FISH,
      every: [2, 7],
      splash: ['#ffffff', '#c8f2ff'],
    }),
  ];
  return {
    update(dt, time) {
      for (const part of parts) part.update(dt, time);
    },
  };
}
