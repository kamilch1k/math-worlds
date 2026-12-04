// The voxel ground: a jungle river island with a tiered waterfall cliff, a karst needle and the
// giant trees that close off its back.
import { fbm, inRect } from '../../engine/kit.js';
import { CLIFF, SHELF, NEEDLE, WATER } from './layout.js';
import { plantTrees } from './trees.js';

const SEA_BED = -1;
const FRONT_EDGE = 12;
const WATER_RECTS = Object.values(WATER);
const WADE = 1.1;

// How far outside the island's outline a point is: 0 or less is on land.
function outside(cx, cz) {
  const wobble = (fbm(cx * 0.17 + 9, cz * 0.17 - 4) - 0.5) * 4;
  const round = (Math.hypot(cx / 19.5, (cz + 4) / 18) - 1) * 18 + wobble;
  const bays = (fbm(cx * 0.31 - 2, 5) - 0.5) * 6;
  const front = cz - FRONT_EDGE + (inRect(WATER.mouth, Math.floor(cx), Math.floor(cz)) ? 0 : bays);
  return Math.max(round, front);
}

function cliffTop(x, z, cx, cz) {
  const ragged = fbm(cx * 0.5, cz * 0.5);
  if (inRect(CLIFF, x, z)) {
    const edge = x <= CLIFF.x0 + 1 || x >= CLIFF.x1 - (ragged > 0.5 ? 1 : 0) || z <= CLIFF.z0 + 1;
    return edge ? CLIFF.top - 3 + Math.round(ragged * 2) : CLIFF.top;
  }
  if (!inRect(SHELF, x, z)) return 0;
  const edge = x <= SHELF.x0 || (x >= SHELF.x1 && z > SHELF.z0);
  return edge ? SHELF.top - 2 : SHELF.top;
}

function needleTop(cx, cz) {
  const d = Math.hypot(cx - NEEDLE.x, cz - NEEDLE.z);
  if (d > NEEDLE.r) return 0;
  return d < NEEDLE.r * 0.55 ? NEEDLE.top : NEEDLE.top - 3;
}

// The jungle floor rises in soft steps behind the clearing.
function floorHeight(cx, cz) {
  const back = Math.max(0, -cz - 8) / 4 + Math.max(0, cx - 10) / 5 * Math.max(0, -cz) / 6;
  return 2 + Math.min(2, Math.floor(back * (0.5 + fbm(cx * 0.2, cz * 0.2))));
}

// The surface height of the water over a cell, or 0 where there is none.
function waterAt(x, z) {
  return WATER_RECTS.find((rect) => inRect(rect, x, z))?.y ?? 0;
}

function column(x, z) {
  const cx = x + 0.5;
  const cz = z + 0.5;
  const out = outside(cx, cz);
  const water = waterAt(x, z);
  if (water) {
    // A pool keeps one block of water under its surface.
    return { top: Math.round(water) - 2, bottom: SEA_BED, kind: 'bed' };
  }
  if (out > WADE) return null;
  if (out > 0) return { top: SEA_BED, bottom: SEA_BED, kind: 'shoal' };
  const rock = Math.max(cliffTop(x, z, cx, cz), needleTop(cx, cz));
  if (rock) return { top: rock - 1, bottom: SEA_BED, kind: 'rock' };
  const bank = WATER_RECTS.some((rect) => x >= rect.x0 - 1 && x <= rect.x1 + 1 && z >= rect.z0 - 1 && z <= rect.z1 + 1);
  if (bank) return { top: 1, bottom: SEA_BED, kind: fbm(cx * 0.7, cz * 0.7) > 0.52 ? 'bank' : 'moss' };
  const flat = inRect({ x0: -8, x1: 9, z0: -8, z1: 12 }, x, z);
  const height = flat ? 2 : floorHeight(cx, cz);
  const sandy = out > -1.2 && fbm(cx * 0.4 + 3, cz * 0.4) > 0.44;
  return { top: sandy ? 0 : height - 1, bottom: SEA_BED, kind: sandy ? 'bank' : 'moss' };
}

// Rock bands by height, so the strata run level across the cliff and the needle.
const BANDS = ['rockDark', 'rock', 'rock', 'rockPale', 'rock', 'rockDark'];

function blockAt({ top, kind }, y, random) {
  const surface = y === top;
  if (kind === 'rock') {
    if (surface) return 'ledge';
    return top - y < 3 && random() < 0.12 ? 'mossRock' : BANDS[Math.max(0, y) % BANDS.length];
  }
  if (kind === 'bed') return surface ? 'riverBed' : 'mud';
  if (kind === 'shoal' || kind === 'bank') return surface ? 'riverSand' : 'mud';
  if (surface) return random() < 0.16 ? 'litter' : 'moss';
  return top - y < 2 ? 'mud' : 'rockDark';
}

export const terrain = {
  min: [-23, SEA_BED, -23],
  max: [20, 20, 16],
  seed: 41,
  glow: 1.5,
  column,
  block: blockAt,
  features: plantTrees,
};
