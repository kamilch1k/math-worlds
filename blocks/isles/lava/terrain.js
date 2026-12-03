import { fbm, inRect } from '../../engine/kit.js';
import { LAYOUT, VOLCANO, CRATER, BASIN, BASIN_RIM } from './layout.js';

const BOTTOM = -3;
const ISLAND_R = 14;
// [x, z, height] of basalt column clusters, kept behind and beside the fortress.
const COLUMNS = [[9, -7, 5], [10, -6, 3], [8, -8, 3], [11, -2, 4], [12, -1, 2], [-2, -10, 4], [-1, -11, 6], [1, -10, 3]];
const CHARRED = [[11, -4], [-9, 5], [5, -10], [-6, -9]];
const SPIKES = [[11, 3, 2], [-5, -11, 3], [-11, 6, 2]];

// The volcano's step height at distance h from its middle: a rim around the crater, then slopes.
function cone(h) {
  if (h < 3) return 8;
  if (h < 4) return 6;
  if (h < 5) return 4;
  return h < 6 ? 2 : null;
}

function column(x, z) {
  const cx = x + 0.5;
  const cz = z + 0.5;
  if (inRect(CRATER, x, z)) return { top: 7, kind: 'volcano' };
  if (inRect(BASIN, x, z)) return { top: 0, kind: 'ash' };
  const slope = cone(Math.hypot(cx - VOLCANO.x, cz - VOLCANO.z));
  if (slope) return { top: slope, kind: 'volcano' };
  if (inRect(BASIN_RIM, x, z)) return { top: 1, kind: 'rock' };
  const wobble = fbm(cx * 0.13 + 9, cz * 0.13 + 2);
  const d = Math.hypot(cx, cz) * (0.84 + wobble * 0.32);
  if (d > ISLAND_R) return null;
  if (inRect(LAYOUT.plot, x, z)) return { top: 1, kind: 'plaza' };
  if (d > ISLAND_R - 1.8) return { top: 0, kind: 'ash' };
  return { top: wobble > 0.6 ? 2 : 1, kind: 'rock' };
}

function blockAt({ top, kind }, y, random) {
  if (y < top) return kind === 'volcano' && random() < 0.05 ? 'magma' : 'basalt';
  if (kind === 'plaza') return 'tuff';
  if (kind === 'ash') return 'ash';
  if (kind === 'volcano') return random() < 0.16 ? 'magma' : 'basalt';
  return random() < 0.07 ? 'magma' : 'basalt';
}

function pillar(world, x, z, height, name) {
  const ground = world.top(x, z);
  if (ground === null) return;
  for (let y = ground + 1; y <= ground + height; y++) world.set(x, y, z, name);
}

// A burnt tree: black trunk and two bare arms with glowing tips.
function charred(world, x, z) {
  const ground = world.top(x, z);
  if (ground === null) return;
  const height = 3 + Math.floor(world.random() * 2);
  pillar(world, x, z, height, 'charLog');
  const crown = ground + height;
  for (const [dx, dy, dz] of [[1, -1, 0], [2, 0, 0], [-1, 0, 0], [-1, 1, 0], [0, 0, 1]]) world.fill(x + dx, crown + dy, z + dz, 'charLog');
  for (const [dx, dy, dz] of [[0, 1, 0], [2, 1, 0], [-1, 2, 0], [0, 1, 1]]) world.fill(x + dx, crown + dy, z + dz, 'emberLeaves');
}

function features(world) {
  for (const [x, z, height] of COLUMNS) pillar(world, x, z, height, 'basalt');
  for (const [x, z, height] of SPIKES) pillar(world, x, z, height, 'obsidian');
  for (const [x, z] of CHARRED) charred(world, x, z);
}

export const terrain = { min: [-26, BOTTOM, -26], seed: 17, glow: 2, column, block: blockAt, features };
