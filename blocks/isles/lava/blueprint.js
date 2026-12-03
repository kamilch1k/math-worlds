// The obsidian portal fortress. Cells are local to layout.origin: two towers (x 0..2 and 8..10,
// z 0..2), a back wall between them, and the portal frame at the front (z 2, x 3..7).
import { block, range, ring, placementsOf } from '../../engine/kit.js';

const TOWERS = [{ x0: 0, x1: 2, z0: 0, z1: 2 }, { x0: 8, x1: 10, z0: 0, z1: 2 }];
const TOWER_TOP = 6;
const PORTAL = { x0: 3, x1: 7, top: 6, z: 2 };
const SPIRE = { x: 1, z: 1 };
const FLAG_POLE = { x: 9, y: 8, z: 1, height: 3 };

// The glowing portal fills this opening once everything is built.
export const OPENING = { x: PORTAL.x0 + 1, y: 1, width: PORTAL.x1 - PORTAL.x0 - 1, height: PORTAL.top - 1, z: PORTAL.z };

function towerLayer(tower, y) {
  const middle = tower.x0 + 1;
  return ring(tower).map(([x, z]) => {
    const corner = (x === tower.x0 || x === tower.x1) && (z === tower.z0 || z === tower.z1);
    const window = x === middle && z === tower.z1 && (y === 3 || y === 5);
    return block(x, y, z, corner ? 'obsidian' : window ? 'emberGlass' : 'emberBrick');
  });
}

const corners = ({ x0, x1, z0, z1 }) => [[x0, z0], [x1, z0], [x0, z1], [x1, z1]];

function portalFrame() {
  const sides = range(1, PORTAL.top - 1).flatMap((y) => [block(PORTAL.x0, y, PORTAL.z, 'obsidian'), block(PORTAL.x1, y, PORTAL.z, 'obsidian')]);
  return [...sides, ...range(PORTAL.x0, PORTAL.x1).map((x) => block(x, PORTAL.top, PORTAL.z, 'obsidian'))];
}

function backWall() {
  const wall = range(1, 3).flatMap((y) => range(PORTAL.x0, PORTAL.x1).map((x) => block(x, y, 0, y === 2 && x === 5 ? 'emberGlass' : 'blackBrick')));
  return [...wall, ...[3, 5, 7].map((x) => block(x, 4, 0, 'blackBrick'))];
}

function placements() {
  const plan = placementsOf(4);
  plan.add('floor', range(0, 2).flatMap((z) => range(0, 10).map((x) => block(x, 0, z, 'blackBrick'))), 3);
  plan.add('steps', range(PORTAL.x0, PORTAL.x1).map((x) => block(x, 0, 3, 'step')), 3);

  for (let y = 1; y <= TOWER_TOP; y++) {
    for (const tower of TOWERS) plan.add('tower', towerLayer(tower, y));
  }
  plan.add('wall', backWall(), 3);
  plan.add('portal', portalFrame(), 2);
  for (const tower of TOWERS) plan.add('battlement', corners(tower).map(([x, z]) => block(x, TOWER_TOP + 1, z, 'obsidian')), 2);
  plan.add('spire', [block(SPIRE.x, 7, SPIRE.z, 'emberBrick'), block(SPIRE.x, 8, SPIRE.z, 'spire'), block(SPIRE.x, 9, SPIRE.z, 'spire')]);
  plan.add('crown', [...range(4, 6).map((x) => block(x, PORTAL.top + 1, PORTAL.z, 'gold')), block(5, PORTAL.top + 2, PORTAL.z, 'gold')]);
  plan.add('lanterns', [block(3, 3, 3, 'lantern', [0, 0, -0.3]), block(7, 3, 3, 'lantern', [0, 0, -0.3])]);
  plan.add('lanterns', [block(1, 1, 3, 'lantern', [0, 0, -0.3]), block(9, 1, 3, 'lantern', [0, 0, -0.3])]);
  plan.add('tower', [block(FLAG_POLE.x, 7, FLAG_POLE.z, 'emberBrick')]);
  plan.add('flag', range(0, FLAG_POLE.height - 1).map((i) => block(FLAG_POLE.x, FLAG_POLE.y + i, FLAG_POLE.z, 'charPost')));
  return plan.list;
}

// Always there: a dark slab path to the portal with two lantern posts at its end.
function decor() {
  const path = range(5, 10).map((z) => block(5, 0, z, 'slab'));
  const posts = [4, 6].flatMap((x) => [block(x, 0, 10, 'charPost'), block(x, 1, 10, 'lantern')]);
  return [...path, ...posts];
}

// A black banner with a flame, 16 x 10 pixels.
function paintFlag(ctx) {
  ctx.fillStyle = '#2a1a40';
  ctx.fillRect(0, 0, 16, 10);
  ctx.fillStyle = '#e8561f';
  ctx.fillRect(0, 0, 16, 1);
  ctx.fillRect(0, 9, 16, 1);
  const flame = [
    ['#ff5a1a', [[8, 2], [7, 3], [8, 3], [6, 4], [7, 4], [8, 4], [9, 4], [6, 5], [9, 5], [10, 5], [6, 6], [10, 6], [7, 7], [8, 7], [9, 7]]],
    ['#ffd447', [[7, 5], [8, 5], [7, 6], [8, 6], [9, 6]]],
  ];
  for (const [color, cells] of flame) {
    ctx.fillStyle = color;
    for (const [x, y] of cells) ctx.fillRect(x, y, 1, 1);
  }
}

export const structure = {
  placements,
  decor,
  answers: 22,
  glow: [0.6, 2.6],
  sound: { f: 150, step: 12, to: 80, type: 'square', gain: 0.07 },
  smoke: { at: [SPIRE.x, 10, SPIRE.z], after: 'spire', color: '#b48cff' },
  flag: { at: [FLAG_POLE.x, FLAG_POLE.y, FLAG_POLE.z], height: FLAG_POLE.height, after: 'flag', paint: paintFlag },
};
