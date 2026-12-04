// What the kid builds on the snow isle: a log cabin with a smoking chimney, then the bonuses.
// Cells are local to layout.origin: the cabin covers x 0..6, z 0..4 (front at z = 4), y 0 sits on the snow.
import { block, range, ring, placementsOf } from '../../engine/kit.js';
import { addIgloo, addSnowman } from './bonuses.js';

const CABIN = { x0: 0, x1: 6, z0: 0, z1: 4 };
const WINDOWS = new Set(['1,4', '5,4', '2,0', '4,0', '0,2', '6,2']);
const DOOR = '3,4';
const CHIMNEY = { x: 5, z: 1, from: 6, top: 8 };
const FLAG_POLE = { x: 12, y: 0, z: 6, height: 5 };
const EAVES = [CABIN.z0 - 1, CABIN.z1 + 1];
const RIDGE = { y: 6, z: 2 };

function wallType(x, z, y) {
  const key = `${x},${z}`;
  if (key === DOOR && y < 3) return y === 1 ? 'doorLow' : 'doorHigh';
  const corner = (x === CABIN.x0 || x === CABIN.x1) && (z === CABIN.z0 || z === CABIN.z1);
  if (corner) return 'logEnd';
  return y === 2 && WINDOWS.has(key) ? 'cabinWindow' : 'logWall';
}

const longRow = (y, z, type) => range(CABIN.x0 - 1, CABIN.x1 + 1).map((x) => block(x, y, z, type));

const gables = () => [CABIN.x0, CABIN.x1].flatMap((x) => [
  block(x, 4, 1, 'logWall'), block(x, 4, 2, 'cabinWindow'), block(x, 4, 3, 'logWall'), block(x, 5, 2, 'logWall'),
]);

// Icicles hang from the front eave, clear of the door.
const icicles = () => [-1, 0, 1, 5, 6, 7].map((x) => block(x, 3, CABIN.z1 + 1, 'icicle', [x % 2 ? 0.18 : -0.18, 0.54 + (x % 2 ? 0 : 0.12), 0.34]));

// Floor, walls, roof, chimney, then igloo, snowman and finishing touches: about three placements per answer.
function placements() {
  const plan = placementsOf(4);

  plan.add('floor', range(CABIN.z0, CABIN.z1).flatMap((z) => range(CABIN.x0, CABIN.x1).map((x) => {
    const edge = x === CABIN.x0 || x === CABIN.x1 || z === CABIN.z0 || z === CABIN.z1;
    return block(x, 0, z, edge ? 'chimneyStone' : 'cabinFloor');
  })), 5);
  for (let y = 1; y <= 3; y++) {
    plan.add('wall', ring(CABIN).map(([x, z]) => block(x, y, z, wallType(x, z, y))));
  }

  for (const z of [CABIN.z0 - 1, CABIN.z0, CABIN.z1, CABIN.z1 + 1]) plan.add('roof', longRow(4, z, 'roofRed'), 5);
  plan.add('gable', gables());
  plan.add('roof', longRow(5, 1, 'roofRed'), 5);
  plan.add('roof', longRow(5, 3, 'roofRed'), 5);
  plan.add('roof', longRow(RIDGE.y, RIDGE.z, 'roofRed'), 5);
  plan.add('chimney', range(CHIMNEY.from, CHIMNEY.top).map((y) => block(CHIMNEY.x, y, CHIMNEY.z, 'chimneyStone')), 3);
  plan.add('snowcap', longRow(RIDGE.y + 1, RIDGE.z, 'roofSnow'), 5);
  for (const z of EAVES) plan.add('snowcap', longRow(5, z, 'roofSnow'), 5);
  plan.add('chimney', [block(CHIMNEY.x, CHIMNEY.top + 1, CHIMNEY.z, 'chimneyRim')]);
  plan.add('lights', [block(2, 2, 5, 'lantern', [0, 0, -0.25]), block(4, 2, 5, 'lantern', [0, 0, -0.25])]);
  plan.add('icicles', icicles(), 3);

  addIgloo(plan);
  addSnowman(plan);
  plan.add('flag', range(0, FLAG_POLE.height - 1).map((y) => block(FLAG_POLE.x, y, FLAG_POLE.z, 'post')));
  return plan.list;
}

// Always there: a plank walk to the door and two lantern posts at its end.
function decor() {
  const walk = range(5, 10).map((z) => block(3, 0, z, 'path'));
  const posts = [2, 4].flatMap((x) => [block(x, 0, 10, 'post'), block(x, 1, 10, 'lantern')]);
  return [...walk, ...posts];
}

// A night-blue pennant with a white snowflake, 16 x 10 pixels.
function paintFlag(ctx) {
  ctx.fillStyle = '#23569c';
  ctx.fillRect(0, 0, 16, 10);
  ctx.fillStyle = '#e0383c';
  ctx.fillRect(0, 8, 16, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(7, 1, 2, 7);
  ctx.fillRect(4, 4, 8, 1);
  for (const [x, y] of [[5, 2], [10, 2], [5, 6], [10, 6], [6, 3], [9, 3], [6, 5], [9, 5]]) ctx.fillRect(x, y, 1, 1);
}

export const structure = {
  placements,
  decor,
  answers: 22,
  glow: [0.22, 2.4],
  // A soft packed-snow knock.
  sound: { f: 320, step: 22, to: 150, type: 'triangle', gain: 0.12 },
  smoke: { at: [CHIMNEY.x, CHIMNEY.top + 1, CHIMNEY.z], after: 'chimney', color: '#eef3fb' },
  flag: { at: [FLAG_POLE.x, FLAG_POLE.y, FLAG_POLE.z], height: FLAG_POLE.height, after: 'flag', paint: paintFlag },
};
