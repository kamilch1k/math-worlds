// The stepped sandstone temple with a golden capstone. Cells are local to layout.origin: the base
// covers x 0..10, z 0..6 (front at z = 6), each tier steps in, and a pillared shrine crowns it.
import { block, range, ring, placementsOf } from '../../engine/kit.js';

const BASE = { x0: 0, x1: 10, z0: 0, z1: 6 };
const HALL = { x0: 1, x1: 9, z0: 1, z1: 5 };
const UPPER = { x0: 2, x1: 8, z0: 2, z1: 4 };
const CROWN = { x0: 3, x1: 7, z0: 2, z1: 4 };
const SHRINE = { x0: 4, x1: 6, z0: 2, z1: 4 };
const MIDDLE = 5;
// Foot of the golden capstone, where the pillar of light starts.
export const CAPSTONE = { x: MIDDLE, y: 11, z: 3 };

const cells = ({ x0, x1, z0, z1 }) => range(z0, z1).flatMap((z) => range(x0, x1).map((x) => [x, z]));
const corners = ({ x0, x1, z0, z1 }) => [[x0, z1], [x1, z1], [x0, z0], [x1, z0]];
const isCorner = (rect, x, z) => (x === rect.x0 || x === rect.x1) && (z === rect.z0 || z === rect.z1);

// The great hall's wall block: the door in front, carved signs beside it and on the sides.
function hallWall(x, z, y) {
  if (isCorner(HALL, x, z)) return 'terra';
  if (z === HALL.z1) {
    if (x === MIDDLE) return y === 1 ? 'door' : 'doorTop';
    if (x === MIDDLE - 2) return y === 2 ? 'carvedSun' : 'ashlar';
    if (x === MIDDLE + 2) return y === 2 ? 'carvedPalm' : 'ashlar';
  }
  if (y === 2 && (x === HALL.x0 || x === HALL.x1) && z === 3) return 'carvedCamel';
  return 'ashlar';
}

function upperWall(x, z, y) {
  if (isCorner(UPPER, x, z)) return 'terra';
  if (y === 3) return 'inlay';
  return z === UPPER.z1 && x % 2 === 1 ? 'carvedSun' : 'ashlar';
}

const layer = (rect, y, type) => ring(rect).map(([x, z]) => block(x, y, z, type(x, z, y)));

// Two obelisks stand on the front corners of the base.
function obelisk(x) {
  return [...range(1, 3).map((y) => block(x, y, BASE.z1, 'obelisk')), block(x, 4, BASE.z1, 'obeliskTip')];
}

function placements() {
  const plan = placementsOf(3);

  plan.add('base', cells(BASE).reverse().map(([x, z]) => block(x, 0, z, isCorner(BASE, x, z) ? 'ashlar' : 'terra')));
  plan.add('stairs', range(MIDDLE - 1, MIDDLE + 1).map((x) => block(x, 0, BASE.z1 + 1, 'stair')));

  for (let y = 1; y <= 2; y++) plan.add('hall', layer(HALL, y, hallWall));
  plan.add('roof', layer(UPPER, 3, upperWall));
  plan.add('roof', layer(UPPER, 4, upperWall));
  // This tier is solid: it closes the hollow below, and the shrine stands on it.
  plan.add('crown', cells(CROWN).map(([x, z]) => block(x, 5, z, z === CROWN.z1 && x % 2 === 1 ? 'inlay' : 'ashlar')));
  for (let y = 6; y <= 7; y++) {
    plan.add('shrine', corners(SHRINE).map(([x, z]) => block(x, y, z, 'column')), 2);
  }
  plan.add('shrine', [block(MIDDLE, 6, 2, 'doorTop'), block(MIDDLE, 7, 2, 'carvedSun')], 2);
  plan.add('canopy', cells(SHRINE).map(([x, z]) => block(x, 8, z, isCorner(SHRINE, x, z) ? 'terra' : 'inlay')));

  plan.add('obelisks', obelisk(BASE.x0), 2);
  plan.add('obelisks', obelisk(BASE.x1), 2);
  plan.add('braziers', [MIDDLE - 2, MIDDLE + 2].map((x) => block(x, 1, BASE.z1, 'brazier')), 1);
  plan.add('trim', [...corners(HALL).map(([x, z]) => block(x, 3, z, 'gildedCap')), ...corners(UPPER).map(([x, z]) => block(x, 5, z, 'gildedCap'))], 2);

  // The golden capstone: a slab, a cube resting on it and a point on top.
  plan.add('capstone', cells(SHRINE).map(([x, z]) => block(x, 9, z, 'gildedSlab')));
  plan.add('capstone', [block(MIDDLE, 10, 3, 'capCube', [0, -0.55, 0])], 1);
  plan.add('capstone', [block(CAPSTONE.x, CAPSTONE.y, CAPSTONE.z, 'gildedTip', [0, -0.65, 0])], 1);
  return plan.list;
}

// Always there: a paved processional way with two lamp pedestals at its end.
function decor() {
  const way = range(8, 11).map((z) => block(MIDDLE, 0, z, 'pathStone'));
  const lamps = [MIDDLE - 1, MIDDLE + 1].flatMap((x) => [block(x, 0, 12, 'pedestal'), block(x, 1, 12, 'brazier', [0, -0.2, 0])]);
  return [...way, ...lamps];
}

export const structure = {
  placements,
  decor,
  answers: 22,
  glow: [0.35, 2.3],
  sound: { f: 250, step: 22, to: 150, type: 'triangle', gain: 0.13 },
};
