// What the kid builds: an airship on its cradle. Cells are local to layout.origin; the bow points
// to +x, so the camera sees the whole side. Hull first, then rigging, the striped envelope and the extras.
import { block, range, ring, placementsOf } from '../../engine/kit.js';

export const ENGINE = { x: -1, y: 3, z: 2 };
export const BURNER = { x: 5, y: 5, z: 2 };
const CRADLES = [2, 8];
const FLAG_POLE = { x: 5, y: 11, z: 2, height: 2 };
const PORTHOLES = new Set([3, 5, 7]);

// One flat slice of the envelope: its outline without the corners, or the whole closed cap.
const SILK_LAYERS = [
  { y: 6, x0: 2, x1: 8, z0: 1, z1: 3, solid: true },
  { y: 7, x0: 1, x1: 9, z0: 0, z1: 4 },
  { y: 8, x0: 0, x1: 10, z0: 0, z1: 4 },
  { y: 9, x0: 1, x1: 9, z0: 0, z1: 4 },
  { y: 10, x0: 2, x1: 8, z0: 1, z1: 3, solid: true },
];
const stripe = (x) => (Math.floor((x + 1) / 2) % 2 ? 'silkRed' : 'silkCream');

const row = (x0, x1, y, z, type) => range(x0, x1).map((x) => block(x, y, z, type));

function silk({ y, x0, x1, z0, z1, solid }) {
  const corner = (x, z) => (x === x0 || x === x1) && (z === z0 || z === z1);
  const cells = solid
    ? range(x0, x1).flatMap((x) => range(z0, z1).map((z) => [x, z]))
    : ring({ x0, x1, z0, z1 }).filter(([x, z]) => !corner(x, z));
  return cells.sort((a, b) => a[0] - b[0]).map(([x, z]) => block(x, y, z, stripe(x)));
}

// Narrow keel, a belly with portholes, then a wide trimmed gunwale around the deck.
function hull(plan) {
  plan.add('cradle', CRADLES.flatMap((x) => [1, 2, 3].map((z) => block(x, 0, z, 'marble'))), 3);
  plan.add('cradle', CRADLES.flatMap((x) => [1, 3].map((z) => block(x, 1, z, 'marble'))), 2);
  plan.add('keel', row(2, 8, 1, 2, 'hullDark'), 4);
  const side = (z) => range(1, 9).map((x) => block(x, 2, z, PORTHOLES.has(x) ? 'porthole' : 'hull'));
  plan.add('belly', [...side(3), block(1, 2, 2, 'hull'), block(9, 2, 2, 'hull')]);
  plan.add('belly', side(1));
  plan.add('gunwale', [...row(1, 8, 3, 4, 'hullTrim'), ...[1, 2, 3].map((z) => block(0, 3, z, 'hullTrim'))]);
  plan.add('gunwale', [...row(1, 8, 3, 0, 'hullTrim'), block(9, 3, 1, 'hullTrim'), block(9, 3, 3, 'hullTrim'), block(10, 3, 2, 'hullTrim')]);
  plan.add('deck', [...range(1, 3).flatMap((z) => row(1, 8, 3, z, 'deck')), block(9, 3, 2, 'deck')]);
}

function cabin(plan) {
  const walls = ring({ x0: 0, x1: 2, z0: 1, z1: 3 }).map(([x, z]) => block(x, 4, z, x === 1 || z === 2 ? 'cabinWindow' : 'hull'));
  plan.add('cabin', walls, 4);
  plan.add('cabin', range(1, 3).flatMap((z) => row(0, 2, 5, z, 'cabinRoof')));
  const rails = [4, 6, 8].flatMap((x) => [block(x, 4, 4, 'rail'), block(x, 4, 0, 'rail')]);
  plan.add('rails', [...rails, block(9, 4, 1, 'rail'), block(9, 4, 3, 'rail')], 4);
}

function rigging(plan) {
  for (const x of [3, 7]) {
    plan.add('ropes', [1, 3].flatMap((z) => [block(x, 4, z, 'rope'), block(x, 5, z, 'rope')]), 4);
  }
  plan.add('burner', [block(BURNER.x, 4, BURNER.z, 'brass'), block(BURNER.x, BURNER.y, BURNER.z, 'lantern')], 2);
}

function placements() {
  const plan = placementsOf(5);
  hull(plan);
  cabin(plan);
  rigging(plan);
  for (const layer of SILK_LAYERS) plan.add('silk', silk(layer));
  plan.add('nose', [block(11, 8, 2, 'brass'), block(-1, 8, 2, 'brass')], 2);
  plan.add('fins', [block(0, 8, 4, 'silkBlue'), block(0, 8, 0, 'silkBlue'), block(-1, 8, 4, 'silkBlue'), block(-1, 8, 0, 'silkBlue')], 4);
  plan.add('fins', [block(1, 11, 2, 'silkBlue'), block(0, 11, 2, 'silkBlue'), block(0, 12, 2, 'silkBlue')], 3);
  plan.add('engine', [block(ENGINE.x, ENGINE.y, ENGINE.z, 'brass')]);
  plan.add('flag', range(0, FLAG_POLE.height - 1).map((i) => block(FLAG_POLE.x, FLAG_POLE.y + i, FLAG_POLE.z, 'post')));
  plan.add('lamps', [block(10, 4, 2, 'lantern'), block(0, 6, 3, 'lantern')], 2);
  plan.add('gold', [block(11, 3, 2, 'gold')]);
  return plan.list;
}

// Always there: a pale stone path to the cradle with two lamps at its end.
function decor() {
  const path = range(5, 10).map((z) => block(5, 0, z, 'skyPath'));
  const lamps = [4, 6].flatMap((x) => [block(x, 0, 10, 'post'), block(x, 1, 10, 'lantern')]);
  return [...path, ...lamps];
}

// A blue pennant with a white cloud and a gold star, 16 x 10 pixels.
function paintFlag(ctx) {
  const rects = [
    ['#3d78dc', [[0, 0, 16, 10]]],
    ['#2f5fb8', [[0, 9, 16, 1], [15, 0, 1, 10]]],
    ['#ffffff', [[3, 5, 9, 3], [5, 3, 4, 2], [9, 4, 2, 1]]],
    ['#ffd447', [[12, 2, 2, 2], [11, 3, 4, 1]]],
  ];
  for (const [color, list] of rects) {
    ctx.fillStyle = color;
    for (const rect of list) ctx.fillRect(...rect);
  }
}

export const structure = {
  placements,
  decor,
  answers: 22,
  glow: [0.25, 2.4],
  sound: { f: 300, step: 24, to: 150, type: 'sine', gain: 0.13 },
  smoke: { at: [ENGINE.x, ENGINE.y, ENGINE.z], after: 'engine', color: '#ffffff' },
  flag: { at: [FLAG_POLE.x, FLAG_POLE.y, FLAG_POLE.z], height: FLAG_POLE.height, after: 'flag', paint: paintFlag },
};
