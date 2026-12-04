// An ice shelf with sheer blue cliffs: a pointed mountain with a frozen waterfall, a skating pond,
// snowy spruce woods and a cluster of ice spires.
import { fbm, inRect } from '../../engine/kit.js';
import { LAYOUT, PEAKS, ICEFALL, STREAM, POND, ISLAND_R } from './layout.js';

const BOTTOM = -5;
const FISHING_HOLE = [-11, 3];
// [x, z, trunk height]: behind and beside the cabin, so no tree hides the build or the hero.
const SPRUCES = [
  [-5, -8, 7], [0, -9, 9], [5, -9, 7], [8, -11, 8], [11, -4, 8], [12, 2, 6], [-12, -1, 5],
];
const SPIRES = [[11, -9, 6], [12, -8, 3], [10, -10, 3], [9, -8, 2], [12, -10, 2]];
const ORE_CHANCE = 0.05;

// Height of the mountains over a point, or 0 away from them.
function peakHeight(cx, cz) {
  let height = 0;
  for (const peak of PEAKS) {
    const rough = fbm(cx * 0.45 + peak.x, cz * 0.45) * 2.4 - 1.2;
    height = Math.max(height, peak.height - Math.hypot(cx - peak.x, cz - peak.z) * peak.slope + rough);
  }
  return Math.round(height);
}

function column(x, z) {
  const cx = x + 0.5;
  const cz = z + 0.5;
  const high = peakHeight(cx, cz);
  if (inRect(ICEFALL, x, z)) return { top: Math.max(1, high - 1), kind: 'iceFall' };
  if (inRect(STREAM, x, z) || Math.hypot(cx - POND.x, cz - POND.z) < POND.r) return { top: 0, kind: 'pond' };
  const wobble = fbm(cx * 0.19 + 5, cz * 0.19 - 3);
  const d = Math.hypot(cx * 0.94, cz) * (0.8 + wobble * 0.4);
  if (high >= 2 && d < ISLAND_R + 2.5 && !inRect(LAYOUT.plot, x, z)) return { top: high, kind: 'mountain' };
  if (d > ISLAND_R + 2) return null;
  if (d > ISLAND_R) return { top: -2, kind: 'ledge' };
  if (inRect(LAYOUT.plot, x, z)) return { top: 1, kind: 'snow' };
  if (d > ISLAND_R - 1.6) return { top: 0, kind: 'shelf' };
  // Drifts pile up at the back only: the front stays flat for the maths objects.
  return { top: z < 5 && wobble > 0.6 ? 2 : 1, kind: 'snow' };
}

function blockAt({ top, kind }, y, random) {
  const depth = top - y;
  if (kind === 'iceFall') return depth < 3 ? 'iceFall' : 'glacier';
  if (kind === 'mountain') {
    if (depth === 0) return top >= 5 || random() < 0.7 ? 'slateSnow' : 'slate';
    if (y < 1) return 'glacier';
    if (top >= 10 && depth < 3) return 'slateSnow';
    if (random() < ORE_CHANCE) return 'frostOre';
    return y % 4 === 2 && random() < 0.6 ? 'slateSnow' : 'slate';
  }
  if (kind === 'pond') return depth === 0 ? 'pond' : 'glacier';
  if (kind === 'snow') {
    if (depth === 0) return 'snow';
    return y > 0 ? 'frozenEarth' : 'glacier';
  }
  return 'glacier';
}

// Radius of the boughs by blocks under the tip: a long point, then ever wider tiers with notches.
const TIERS = [0, 0, 1, 0, 1, 2, 1, 2, 2];
// Wide tiers are rounded squares, small ones a plus.
const inTier = (r, dx, dz) => Math.abs(dx) + Math.abs(dz) <= (r === 2 ? 3 : r) && Math.max(Math.abs(dx), Math.abs(dz)) <= r;

// A spruce: jagged tiers of boughs narrowing to a point.
function spruceTree(world, x, ground, z, height) {
  const boughs = [];
  const tip = ground + height;
  // The trunk stops short of the tip, so the point is all needles.
  for (let y = ground; y < tip - 3; y++) world.set(x, y, z, 'spruceLog');
  for (let y = ground + 1; y <= tip; y++) {
    const r = TIERS[Math.min(tip - y, TIERS.length - 1)];
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (!inTier(r, dx, dz) || world.get(x + dx, y, z + dz) === 'spruceLog') continue;
        world.fill(x + dx, y, z + dz, 'spruce');
        boughs.push([x + dx, y, z + dz]);
      }
    }
  }
  return boughs;
}

function features(world) {
  const boughs = SPRUCES.flatMap(([x, z, height]) => {
    const ground = world.top(x, z);
    return ground === null ? [] : spruceTree(world, x, ground + 1, z, height);
  });
  // Snow settles on every bough that has only sky above it.
  for (const [x, y, z] of boughs) {
    if (world.get(x, y, z) === 'spruce' && !world.get(x, y + 1, z)) world.set(x, y, z, 'spruceSnow');
  }
  for (const [x, z, height] of SPIRES) {
    const ground = world.top(x, z);
    if (ground === null) continue;
    for (let y = ground + 1; y <= ground + height; y++) world.set(x, y, z, 'iceSpire');
  }
  const [hx, hz] = FISHING_HOLE;
  world.set(hx, 0, hz, 'deepWater');
}

export const terrain = { min: [-26, BOTTOM, -26], seed: 41, column, block: blockAt, features };
