// What the child builds: a three-tier pagoda on a stone terrace, with upturned red roofs, a gold
// spire and paper lanterns. Cells are local to layout.origin; the front is at +z.
import { block, range, ring, inRect, placementsOf } from '../../engine/kit.js';

const BASE = { x0: 0, x1: 8, z0: 1, z1: 6 };
const LOW = { x0: 1, x1: 7, z0: 1, z1: 5 };
const MIDDLE = { x0: 2, x1: 6, z0: 2, z1: 4 };
const HIGH = { x0: 3, x1: 5, z0: 2, z1: 4 };
// Eaves reach past their walls; heights are cell rows.
const ROOFS = [
  { x0: -1, x1: 9, z0: 0, z1: 6, y: 3 },
  { x0: 1, x1: 7, z0: 1, z1: 5, y: 6 },
  { x0: 2, x1: 6, z0: 1, z1: 5, y: 9 },
];
const CAP = { x0: 3, x1: 5, z0: 2, z1: 4, y: 10 };
const MIDX = 4;
const MIDZ = 3;
const DOOR_X = 4;

const corner = (rect, x, z) => (x === rect.x0 || x === rect.x1) && (z === rect.z0 || z === rect.z1);
const cells = ({ x0, x1, z0, z1 }) => range(z0, z1).flatMap((z) => range(x0, x1).map((x) => [x, z]));

// The ground floor: a door between pillars, round windows beside it and on the sides.
function lowWall(x, z, y) {
  if (corner(LOW, x, z)) return 'pillar';
  const front = z === LOW.z1;
  if (front && x === DOOR_X) return y === 1 ? 'shojiLow' : 'shojiHigh';
  if (front && Math.abs(x - DOOR_X) === 1) return 'pillar';
  const window = y === 2 && (front ? Math.abs(x - DOOR_X) === 2 : z === MIDZ || x === DOOR_X);
  return window ? 'moonWindow' : 'plaster';
}

// Upper floors: paper screens under a lacquer frieze.
const upperWall = (rect, x, z, top) => {
  if (top) return corner(rect, x, z) ? 'pillar' : 'frieze';
  if (corner(rect, x, z)) return 'pillar';
  return x === DOOR_X || z === MIDZ ? 'shojiHigh' : 'plaster';
};

// Eave ring first, then the full courses inside it.
function roof(rect) {
  const outer = ring(rect);
  const inner = cells({ x0: rect.x0 + 1, x1: rect.x1 - 1, z0: rect.z0 + 1, z1: rect.z1 - 1 });
  return [
    ...outer.map(([x, z]) => block(x, rect.y, z, 'eave')),
    ...inner.map(([x, z]) => block(x, rect.y, z, 'roofCourse')),
  ];
}

// The corners curl up: a dark ridge end on each corner of the eave, reaching outward, with a gold tip.
function curls(rect) {
  const lifted = (x, z, level, type, reach, drop) =>
    block(x, rect.y + level, z, type, [x === rect.x0 ? -reach : reach, drop, z === rect.z0 ? -reach : reach]);
  return [rect.x0, rect.x1].flatMap((x) => [rect.z0, rect.z1].flatMap((z) => [
    lifted(x, z, 1, 'roofTip', 0.28, -0.6),
    lifted(x, z, 2, 'roofCurl', 0.46, -1.24),
  ]));
}

function walls(plan, tag, rect, from, kind) {
  for (let y = from; y < from + 2; y++) plan.add(tag, ring(rect).map(([x, z]) => block(x, y, z, kind(x, z, y))));
}

function lantern(x, z, roofY) {
  return block(x, roofY - 1, z, 'paperLantern', [0, 0.36, 0]);
}

function placements() {
  const plan = placementsOf(4);
  const [first, second, third] = ROOFS;

  // The middle of the terrace is never seen under the hall.
  const floor = cells(BASE).filter(([x, z]) => !inRect(MIDDLE, x, z));
  plan.add('base', floor.map(([x, z]) => block(x, 0, z, 'granite')), 6);
  walls(plan, 'hall', LOW, 1, lowWall);
  plan.add('roof1', roof(first), 5);
  plan.add('curl', curls(first));
  walls(plan, 'middle', MIDDLE, 4, (x, z, y) => upperWall(MIDDLE, x, z, y === 5));
  plan.add('roof2', roof(second));
  plan.add('curl', curls(second));
  walls(plan, 'high', HIGH, 7, (x, z, y) => upperWall(HIGH, x, z, y === 8));
  plan.add('roof3', roof(third));
  plan.add('curl', curls(third));
  plan.add('cap', [
    ...ring(CAP).map(([x, z]) => block(x, CAP.y, z, 'eave')),
    block(MIDX, CAP.y, MIDZ, 'roofCourse'),
  ]);
  plan.add('spire', [
    block(MIDX, 11, MIDZ, 'spirePost'),
    block(MIDX, 12, MIDZ, 'spireRing'),
    block(MIDX, 13, MIDZ, 'spirePost'),
    block(MIDX, 14, MIDZ, 'spireOrb'),
  ], 2);
  plan.add('lanterns', [
    lantern(first.x0, first.z1, first.y),
    lantern(first.x1, first.z1, first.y),
    lantern(second.x0, second.z1, second.y),
    lantern(second.x1, second.z1, second.y),
  ], 2);
  return plan.list;
}

export const structure = {
  placements,
  answers: 22,
  glow: [0.3, 2.1],
  sound: { f: 330, step: 26, to: 160, type: 'triangle', gain: 0.13 },
};
