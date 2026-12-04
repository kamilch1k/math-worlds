// Purple mycelium hummocks on a rounded, lobed coast, spore pools, and a forest of giant mushrooms.
import { fbm, inRect } from '../../engine/kit.js';
import { LAYOUT, LOBES, MOUNDS, POOLS, GIANTS, ISLETS } from './layout.js';
import { capShell } from './dome.js';

const BOTTOM = -3;
const SHORE = 1.3;
const FRONT_Z = 5;
const SPOT_CHANCE = 0.16;
// Cap layers as shares of the radius, from the rim upward.
const PROFILES = { red: [1, 0.9, 0.7, 0.4], brown: [1, 0.72, 0.3], blue: [1, 0.94, 0.76, 0.46] };
// A fallen hollow log on the left front.
const LOG = { x0: -12, x1: -8, z: 6 };

// How far inside the coast a point is (negative over the lake).
function inland(x, z) {
  const wobble = (fbm(x * 0.2 + 3, z * 0.2 + 7) - 0.5) * 1.8;
  return Math.max(...LOBES.map(([lx, lz, r]) => r - Math.hypot(x - lx, z - lz))) + wobble;
}

function hummock(x, z) {
  const rise = Math.max(0, ...MOUNDS.map(([mx, mz, r, h]) => h * (1 - (Math.hypot(x - mx, z - mz) / r) ** 2)));
  return 1 + Math.round(rise);
}

const nearPool = (x, z) => POOLS.some((p) => x >= p.x0 - 1 && x <= p.x1 + 1 && z >= p.z0 - 1 && z <= p.z1 + 1);

// A cap standing on a thin stalk out of the lake: only the stalk reaches down.
function islet(x, z) {
  for (const { x: ix, z: iz, radius, kind } of ISLETS) {
    const d = Math.hypot(x - ix, z - iz);
    if (d <= radius) return { top: 1, bottom: d < 0.8 ? BOTTOM : 1, kind: 'islet', cap: kind };
  }
  return null;
}

function column(x, z) {
  const cx = x + 0.5;
  const cz = z + 0.5;
  if (POOLS.some((pool) => inRect(pool, x, z))) return { top: 0, kind: 'pool' };
  const depth = inland(cx, cz);
  if (inRect(LAYOUT.plot, x, z)) return { top: 1, kind: 'plot' };
  if (depth < 0 && !nearPool(x, z)) return islet(x, z);
  if (depth < SHORE && !nearPool(x, z)) return { top: 0, kind: 'shore' };
  const top = nearPool(x, z) || z >= FRONT_Z ? 1 : hummock(cx, cz);
  return { top, kind: fbm(cx * 0.24 + 11, cz * 0.24 + 5) > 0.63 ? 'moss' : 'myc' };
}

function blockAt({ top, kind, cap }, y, random) {
  if (kind === 'islet') {
    if (y < top) return 'stalk';
    return random() < SPOT_CHANCE ? `${cap}Spot` : `${cap}Rim`;
  }
  if (y < top) return random() < 0.04 ? 'glowSoil' : 'soil';
  if (kind === 'shore' || kind === 'pool') return 'lilacSand';
  return kind === 'moss' ? 'moss' : 'myc';
}

function stalk(world, x, z, ground, height, radius) {
  const reach = Math.floor(radius);
  for (let dx = -reach; dx <= reach; dx++) {
    for (let dz = -reach; dz <= reach; dz++) {
      if (dx * dx + dz * dz > radius * radius) continue;
      // Sunk to its own ground, so a stalk on a slope never floats.
      for (let y = (world.top(x + dx, z + dz) ?? ground) + 1; y <= ground + height; y++) world.set(x + dx, y, z + dz, 'stalk');
    }
  }
}

function giant(world, { x, z, height, stem, radius, kind }) {
  const ground = world.top(x, z);
  if (ground === null) return;
  stalk(world, x, z, ground, height, stem);
  const layers = PROFILES[kind].map((share) => [radius * share, radius * share]).filter(([r]) => r >= 0.7);
  for (const cell of capShell(layers, x + 0.5, z + 0.5)) {
    const spot = cell.y > 0 && world.random() < SPOT_CHANCE;
    const name = cell.y === 0 ? `${kind}Rim` : spot ? `${kind}Spot` : `${kind}Cap`;
    world.set(cell.x, ground + height + 1 + cell.y, cell.z, name);
  }
}

function fallenLog(world) {
  for (let x = LOG.x0; x <= LOG.x1; x++) {
    const ground = world.top(x, LOG.z);
    if (ground === null) continue;
    world.set(x, ground + 1, LOG.z, 'oldLog');
    if (x % 2 === 0) world.fill(x, ground + 2, LOG.z, 'shelf');
  }
}

function features(world) {
  for (const spec of GIANTS) giant(world, spec);
  fallenLog(world);
}

export const terrain = { min: [-26, BOTTOM, -26], seed: 23, glow: 1.1, column, block: blockAt, features };
