// Floating isles: flat tops, rocky undersides that taper to hanging points, and cloudlets below.
import { fbm, inRect } from '../../engine/kit.js';
import { MAIN, CASTLE, GROVE, PERCH, STREAM, CASTLE_STREAM, LAYOUT } from './layout.js';
import { buildCastle } from './castle.js';

const BOTTOM = -14;
const MAIN_SQUASH = 1.15;
const ORE_CHANCE = 0.07;
const TREES = [[-9, -5], [-4, -8], [5, -8], [9, -5], [14, -16]];
// Little rocks adrift: [x, y, z].
const PEBBLES = [[-13, -3, 9], [13, -4, 6], [-12, 3, -16], [8, 6, -18], [-23, -1, -3], [19, 1, -8]];
// Cloud tufts drifting against the undersides: [x, y, z, half length].
const TUFTS = [[-10, -6, 6, 3], [8, -8, 7, 2], [-17, -9, -7, 3], [-18, -9, 6, 2], [13, -5, -12, 2], [2, -12, 5, 3]];

// The underside: deep under the middle, thin at the rim, with hanging points here and there.
function underside(x, z, rel, r, top) {
  const bulk = (1 - Math.min(1, rel) ** 1.5) * r * 0.85;
  const rough = fbm(x * 0.55 + 4, z * 0.55 - 9);
  const point = rough > 0.64 ? (rough - 0.64) * 16 : 0;
  return Math.max(BOTTOM, top - Math.round(1 + bulk + rough * 2 + point));
}

function islet({ x: ix, z: iz, r, top }, x, z) {
  const d = Math.hypot(x + 0.5 - ix, z + 0.5 - iz) + (fbm(x * 0.3, z * 0.3) - 0.5) * 1.5;
  return d > r ? null : { top, bottom: underside(x, z, d / r, r, top), kind: 'grass' };
}

function mainIsle(x, z) {
  const wobble = fbm(x * 0.17 + 11, z * 0.17 + 5);
  const d = Math.hypot(x + 0.5 - MAIN.x, (z + 0.5 - MAIN.z) * MAIN_SQUASH) * (0.9 + wobble * 0.2);
  const banks = x >= STREAM.x0 - 1 && x <= STREAM.x1 + 1 && z >= STREAM.z0 - 1 && z <= STREAM.z1;
  const beyondFall = x >= STREAM.x0 && x <= STREAM.x1 && z > STREAM.z1;
  const flat = inRect(LAYOUT.plot, x, z);
  if (beyondFall || (d > MAIN.r && !banks && !flat)) return null;
  const stream = inRect(STREAM, x, z);
  const raised = !flat && !banks && wobble > 0.62 && z < 0;
  const top = stream ? 0 : raised ? 2 : 1;
  return { top, bottom: underside(x, z, d / MAIN.r, MAIN.r, 1), kind: stream ? 'bed' : 'grass' };
}

function castleIsle(x, z) {
  if (x >= CASTLE_STREAM.x0 && x <= CASTLE_STREAM.x1) {
    if (z > CASTLE_STREAM.z1 && z <= CASTLE.z + CASTLE.r + 1) return null;
    if (inRect(CASTLE_STREAM, x, z)) return { top: CASTLE.top - 1, bottom: CASTLE.top - 4, kind: 'bed' };
  }
  return islet(CASTLE, x, z);
}

const column = (x, z) => mainIsle(x, z) ?? castleIsle(x, z) ?? islet(GROVE, x, z) ?? islet(PERCH, x, z);

function blockAt({ top, bottom, kind }, y, random) {
  const depth = top - y;
  if (depth === 0) return kind === 'bed' ? 'skyRock' : 'skyGrass';
  if (depth < 3 && y > bottom + 1) return 'skyDirt';
  if (random() < ORE_CHANCE) return 'sunOre';
  return y <= bottom + 1 ? 'deepRock' : 'skyRock';
}

// A silver tree with a round crown of blossom.
function plantTree(world, x, z) {
  const ground = world.top(x, z);
  if (ground === null) return;
  const crown = ground + 3;
  for (let y = ground + 1; y < crown; y++) world.set(x, y, z, 'silverLog');
  const tone = world.random() < 0.5 ? 'blossom' : 'mintLeaves';
  for (let dx = -2; dx <= 2; dx++) {
    for (let dy = -1; dy <= 2; dy++) {
      for (let dz = -2; dz <= 2; dz++) {
        const d = Math.hypot(dx, dy * 1.3, dz);
        if (d < 1.9 || (d < 2.4 && world.random() < 0.3)) world.fill(x + dx, crown + dy, z + dz, tone);
      }
    }
  }
}

function pebble(world, [x, y, z]) {
  for (const [dx, dy, dz] of [[0, 0, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]]) world.fill(x + dx, y + dy, z + dz, dy ? 'deepRock' : 'skyRock');
  world.fill(x, y + 1, z, 'skyGrass');
}

function tuft(world, [x, y, z, half]) {
  for (let dx = -half; dx <= half; dx++) {
    world.fill(x + dx, y, z, 'puff');
    if (Math.abs(dx) < half) {
      world.fill(x + dx, y, z + 1, 'puff');
      world.fill(x + dx - 1, y + 1, z, 'puff');
    }
  }
}

function features(world) {
  buildCastle(world);
  for (const [x, z] of TREES) plantTree(world, x, z);
  for (const spot of PEBBLES) pebble(world, spot);
  for (const spot of TUFTS) tuft(world, spot);
}

export const terrain = { min: [-26, BOTTOM, -26], seed: 23, glow: 1.5, column, block: blockAt, features };
