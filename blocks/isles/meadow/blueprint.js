// What the kid builds on the meadow. Cells are local to layout.origin: the house covers
// x 0..6, z 0..4 (front at z = 4), the tower x 7..9, z 0..2, and y 0 sits on the grass.
import { block, range, ring, placementsOf } from '../../engine/kit.js';

const HOUSE = { x0: 0, x1: 6, z0: 0, z1: 4 };
const TOWER = { x0: 7, x1: 9, z0: 0, z1: 2 };
const HOUSE_WINDOWS = new Set(['1,4', '5,4', '2,0', '4,0', '0,2', '6,2']);
const TOWER_WINDOWS = new Set(['8,2', '9,1']);
const DOOR = '3,4';
const TOWER_TOP = 8;
const CHIMNEY_TOP = { x: 5, y: 9, z: 1 };
const FLAG_POLE = { x: 8, y: 9, z: 1, height: 3 };

function wallType(x, z, y) {
  const corner = (x === HOUSE.x0 || x === HOUSE.x1) && (z === HOUSE.z0 || z === HOUSE.z1);
  if (corner) return 'log';
  const key = `${x},${z}`;
  if (key === DOOR && y < 3) return y === 1 ? 'doorLow' : 'doorHigh';
  if (y === 2 && HOUSE_WINDOWS.has(key)) return 'glass';
  return 'planks';
}

const roofRow = (y, z) => range(HOUSE.x0 - 1, HOUSE.x1 + 1).map((x) => block(x, y, z, 'roof'));

function tower() {
  const layers = range(0, TOWER_TOP).flatMap((y) =>
    ring(TOWER).map(([x, z]) => block(x, y, z, (y === 4 || y === 7) && TOWER_WINDOWS.has(`${x},${z}`) ? 'glass' : 'stoneBrick')));
  return [...layers, block(8, TOWER_TOP, 1, 'stoneBrick')];
}

const BATTLEMENTS = [[TOWER.x0, TOWER.z0], [TOWER.x1, TOWER.z0], [TOWER.x0, TOWER.z1], [TOWER.x1, TOWER.z1]];

// House first, then the tower, the flag and the finishing touches: about three placements per answer.
function placements() {
  const plan = placementsOf(4);

  plan.add('floor', range(HOUSE.z0, HOUSE.z1).flatMap((z) => range(HOUSE.x0, HOUSE.x1).map((x) => block(x, 0, z, 'cobble'))));
  for (let y = 1; y <= 3; y++) {
    plan.add('wall', ring(HOUSE).map(([x, z]) => block(x, y, z, wallType(x, z, y))));
  }

  plan.add('roof', [...roofRow(4, HOUSE.z0 - 1), ...roofRow(4, HOUSE.z0)]);
  plan.add('roof', [...roofRow(4, HOUSE.z1 + 1), ...roofRow(4, HOUSE.z1)]);
  plan.add('gable', [HOUSE.x0, HOUSE.x1].flatMap((x) => [block(x, 4, 1, 'planks'), block(x, 4, 2, 'glass'), block(x, 4, 3, 'planks'), block(x, 5, 2, 'planks')]));
  plan.add('roof', [...roofRow(5, 1), ...roofRow(5, 3)]);
  plan.add('roof', roofRow(6, 2));
  plan.add('chimney', range(6, CHIMNEY_TOP.y - 1).map((y) => block(CHIMNEY_TOP.x, y, CHIMNEY_TOP.z, 'brick')));

  plan.add('tower', tower(), 6);
  plan.add('tower', BATTLEMENTS.map(([x, z]) => block(x, TOWER_TOP + 1, z, 'stoneBrick')));
  plan.add('flag', range(0, FLAG_POLE.height - 1).map((i) => block(FLAG_POLE.x, FLAG_POLE.y + i, FLAG_POLE.z, 'post')));

  plan.add('garden', [block(-1, 0, 4, 'leaves'), block(-1, 0, 3, 'leaves'), block(7, 0, 4, 'leaves'), block(7, 0, 3, 'leaves')]);
  plan.add('lanterns', [block(2, 2, 5, 'lantern', [0, 0, -0.25]), block(4, 2, 5, 'lantern', [0, 0, -0.25])]);
  plan.add('gold', BATTLEMENTS.map(([x, z]) => block(x, TOWER_TOP + 2, z, 'gold')));
  return plan.list;
}

// Always there: a gravel path to the door and two lantern posts at its end.
function decor() {
  const path = range(5, 10).map((z) => block(3, 0, z, 'path'));
  const posts = [2, 4].flatMap((x) => [block(x, 0, 10, 'post'), block(x, 1, 10, 'lantern')]);
  return [...path, ...posts];
}

// A green banner with a little golden cube on it, 16 x 10 pixels.
function paintFlag(ctx) {
  ctx.fillStyle = '#3f9f38';
  ctx.fillRect(0, 0, 16, 10);
  ctx.fillStyle = '#2f7f2a';
  ctx.fillRect(0, 9, 16, 1);
  ctx.fillRect(15, 0, 1, 10);
  const cube = [
    ['#fff1a8', [[7, 2], [8, 2], [6, 3], [7, 3], [8, 3], [9, 3]]],
    ['#ffd447', [[6, 4], [7, 4], [6, 5], [7, 5], [6, 6], [7, 6], [7, 7]]],
    ['#e0a020', [[8, 4], [9, 4], [8, 5], [9, 5], [8, 6], [9, 6], [8, 7]]],
  ];
  for (const [color, cells] of cube) {
    ctx.fillStyle = color;
    for (const [x, y] of cells) ctx.fillRect(x, y, 1, 1);
  }
}

export const structure = {
  placements,
  decor,
  // About 20 right answers reach the flag, a good 90-second round.
  answers: 20,
  smoke: { at: [CHIMNEY_TOP.x, CHIMNEY_TOP.y, CHIMNEY_TOP.z], after: 'chimney' },
  flag: { at: [FLAG_POLE.x, FLAG_POLE.y, FLAG_POLE.z], height: FLAG_POLE.height, after: 'flag', paint: paintFlag },
};
