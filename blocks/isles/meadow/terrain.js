import { fbm, inRect } from '../../engine/kit.js';
import { LAYOUT, HILL, CHANNEL, POND, POND_RIM } from './layout.js';

const BOTTOM = -5;
const ISLAND_R = 13;
// Trees stand behind and beside the house so none hides the hero from the front camera.
const TREES = [[8, -7], [10, 2], [-11, -6], [-6, -9], [-8, 7], [2, -10], [11, -3], [-9, 4]];
const ORE_CHANCE = 0.07;
const BLUFF = { x: 9.2, z: -2.4 };

// Top block and soil kind of one column, or null for open sea.
function column(x, z) {
  const cx = x + 0.5;
  const cz = z + 0.5;
  const wobble = fbm(cx * 0.11 + 3, cz * 0.11 - 7);
  const d = Math.hypot(cx, cz) * (0.88 + wobble * 0.24);
  const hill = Math.hypot(cx - HILL.x, cz - HILL.z);
  if (inRect(POND, x, z)) return { top: 0, kind: 'sand' };
  if (hill < HILL.r) return { top: inRect(CHANNEL, x, z) ? HILL.top - 1 : HILL.top, kind: 'hill' };
  if (inRect(POND_RIM, x, z)) return { top: 1, kind: 'grass' };
  if (d > ISLAND_R + 6) return null;
  if (d > ISLAND_R) return { top: Math.max(BOTTOM + 1, -1 - Math.floor((d - ISLAND_R) * 0.7)), kind: 'sand' };
  if (d > ISLAND_R - 2.2) return { top: 0, kind: 'sand' };
  if (hill < HILL.r + 1.4) return { top: HILL.top - 3, kind: 'hill' };
  if (inRect(LAYOUT.plot, x, z)) return { top: 1, kind: 'grass' };
  const bluff = Math.hypot(cx - BLUFF.x, (cz - BLUFF.z) * 0.68);
  if (bluff < 2.7) return { top: bluff < 1.6 ? 4 : 2, kind: 'hill' };
  return { top: wobble > 0.62 ? 2 : 1, kind: 'grass' };
}

function blockAt({ top, kind }, y, random) {
  const depth = top - y;
  const sand = kind === 'sand';
  if (sand && depth < 3) return 'sand';
  if (!sand && depth === 0) return 'grass';
  if (!sand && depth < (kind === 'hill' ? 2 : 3)) return 'dirt';
  return y > 0 && random() < ORE_CHANCE ? 'ore' : 'stone';
}

function plantTree(world, x, ground, z) {
  const height = 3 + Math.floor(world.random() * 2);
  const crown = ground + height;
  for (let y = ground; y < crown; y++) world.set(x, y, z, 'log');
  const leaf = (dx, dy, dz) => world.fill(x + dx, crown + dy, z + dz, 'leaves');
  for (let dy = -2; dy <= 0; dy++) {
    const r = dy === 0 ? 1 : 2;
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        const corner = Math.abs(dx) === r && Math.abs(dz) === r;
        if (!corner || world.random() < 0.35) leaf(dx, dy, dz);
      }
    }
  }
  leaf(0, 1, 0);
  leaf(1, 1, 0);
  leaf(0, 1, -1);
}

function features(world) {
  for (const [x, z] of TREES) {
    const col = world.column(x, z);
    if (col && col.kind !== 'sand' && !inRect(world.layout.plot, x, z)) plantTree(world, x, col.top + 1, z);
  }
  // Mossy sea stacks at the bluff's foot show through the island's clear shallows.
  for (const [x, z, height] of [[12, 3, 3], [13, 3, 2], [13, 2, 1], [12, 6, 2], [11, 6, 1], [11, 7, 1], [-12, 5, 2]]) {
    for (let y = 0; y < height; y++) world.fill(x, y, z, 'stone');
    if (height > 1) world.fill(x, height, z, 'grass');
  }
}

export const terrain = { column, block: blockAt, features };
