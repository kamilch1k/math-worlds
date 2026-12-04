// A walled garden island: a rock spire crowned by a great cherry, a koi pond, a raked gravel
// garden, a bamboo terrace and lone rock pillars out in the sea.
import { fbm, inRect } from '../../engine/kit.js';
import { SPIRE, SPRING, POND, GARDEN, GROVE, SHORES, ISLETS } from './layout.js';
import { plantCherry, plantPine } from './trees.js';

const BOTTOM = -3;
const ORE_CHANCE = 0.03;
// [x, z, size]: behind and beside the pagoda, none in front where the maths objects stand.
const CHERRIES = [[-5, -9, 2], [4, -10, 3], [12, -1, 2], [-14, -2, 1]];

// How far inside the island a point is: below 1 on land, 1 at the shore.
function shoreDistance(cx, cz) {
  return Math.min(...SHORES.map(({ x, z, rx, rz }) => Math.hypot((cx - x) / rx, (cz - z) / rz)));
}

const onLand = (x, z) => shoreDistance(x + 0.5, z + 0.5) < 1;

// Height of the spire over a point: sheer walls, a flat head and a skirt of fallen rock.
function spireTop(cx, cz) {
  const d = Math.hypot(cx - SPIRE.x, cz - SPIRE.z) + fbm(cx * 0.6, cz * 0.6) - 0.5;
  if (d < SPIRE.r * 0.82) return SPIRE.top;
  if (d < SPIRE.r) return SPIRE.top - 2;
  return d < SPIRE.r + 1.2 ? 2 : 0;
}

// Pillars taper: a head, a shoulder and a skirt at the waterline.
function islet(cx, cz) {
  for (const [x, z, r, top] of ISLETS) {
    const d = Math.hypot(cx - x, cz - z) + (fbm(cx * 0.7, cz * 0.7) - 0.5) * 1.8;
    if (d < r) return { top: d < r * 0.6 ? top : Math.ceil(top * 0.6), kind: 'karst' };
    if (d < r + 0.9) return { top: 1, kind: 'karst' };
  }
  return null;
}

function column(x, z) {
  const cx = x + 0.5;
  const cz = z + 0.5;
  if (inRect(SPRING, x, z)) return { top: SPIRE.top - 1, kind: 'spring' };
  if (POND.some((rect) => inRect(rect, x, z))) return { top: 0, kind: 'pond' };
  const spire = spireTop(cx, cz);
  if (spire) return { top: spire, kind: 'karst' };
  if (!onLand(x, z)) return islet(cx, cz);
  const edge = !onLand(x - 1, z) || !onLand(x + 1, z) || !onLand(x, z - 1) || !onLand(x, z + 1);
  if (edge) return { top: 1, kind: 'wall' };
  if (inRect(GARDEN, x, z)) return { top: 1, kind: 'gravel' };
  if (Math.hypot(cx - GROVE.x, cz - GROVE.z) < GROVE.r) return { top: 2, kind: 'moss' };
  return { top: 1, kind: 'moss' };
}

function blockAt({ top, kind }, y, random) {
  const depth = top - y;
  if (kind === 'karst' || kind === 'spring') {
    if (kind === 'karst' && depth === 0) return 'moss';
    if (y > 1 && random() < ORE_CHANCE) return 'jadeOre';
    return y % 3 === 1 && random() < 0.55 ? 'mossyKarst' : 'karst';
  }
  if (kind === 'pond') return depth === 0 ? 'pondBed' : 'karst';
  if (kind === 'wall') return depth === 0 ? 'bank' : 'embankment';
  if (depth === 0) return kind === 'gravel' ? 'raked' : 'moss';
  if (depth < 3) return 'dirt';
  return 'karst';
}

function features(world) {
  const ground = (x, z) => world.top(x, z) + 1;
  const sx = Math.floor(SPIRE.x);
  const sz = Math.floor(SPIRE.z) - 1;
  plantCherry(world, sx, ground(sx, sz), sz, 4);
  for (const [x, z, size] of CHERRIES) {
    if (world.column(x, z)) plantCherry(world, x, ground(x, z), z, size);
  }
  ISLETS.forEach(([x, z, r, top], i) => {
    const [px, pz] = [Math.floor(x), Math.floor(z)];
    if (i % 3 === 1) plantCherry(world, px, top + 1, pz, 2);
    else plantPine(world, px, top + 1, pz, r > 1.5 ? 3 : 2);
  });
  plantPine(world, -2, ground(-2, -10), -10, 4);
  plantPine(world, -13, ground(-13, 5), 5, 1);
  // Moss and pine tufts cling to ledges down the spire's face.
  for (const [x, y, z] of [[-8, 6, -6], [-8, 4, -5], [-13, 6, -6], [-9, 3, -4], [-13, 3, -5]]) {
    world.fill(x, y, z, 'pine');
    world.fill(x, y, z + 1, 'pine');
  }
}

export const terrain = { min: [-26, BOTTOM, -26], max: [26, 22, 26], seed: 23, glow: 1.6, column, block: blockAt, features };
