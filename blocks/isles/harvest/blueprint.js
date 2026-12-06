import { block, placementsOf, range, ring } from '../../engine/kit.js';

const MILL = { x0: 0, x1: 4, z0: 0, z1: 4 };
const BARN = { x0: 6, x1: 10, z0: 0, z1: 3 };
export const AXLE = [2.5, 5.75, 6.22];

function wall(x, y, z, shape, type) {
  const front = z === shape.z1;
  const mid = (shape.x1 + shape.x0) / 2;
  const corner = (x === shape.x0 || x === shape.x1) && (z === shape.z0 || front);
  if (front && x === mid && y <= 2) return y === 1 ? 'harvestDoorLow' : 'harvestDoorHigh';
  if (corner || (type === 'harvestLime' && (y === 4 || y === 6))) return 'harvestTimber';
  if (y === 3 && (front || x === shape.x1) && (Math.abs(x - mid) === 1 || z === 2)) return 'harvestWindow';
  return type;
}

function placements() {
  const plan = placementsOf(4);
  for (const shape of [MILL, BARN]) {
    plan.add('foundation', range(shape.x0, shape.x1).flatMap((x) => range(shape.z0, shape.z1).map((z) => block(x, 0, z, 'harvestSlab'))));
  }
  for (let y = 1; y <= 3; y++) {
    plan.add('mill', ring(MILL).map(([x, z]) => block(x, y, z, wall(x, y, z, MILL, 'harvestLime'))));
    plan.add('barn', ring(BARN).map(([x, z]) => block(x, y, z, wall(x, y, z, BARN, 'harvestWall'))));
  }
  for (const [x, y] of [[5, 4], [6, 4], [7, 5], [8, 6], [9, 5], [10, 4], [11, 4]]) {
    plan.add('barn-roof', range(-1, 4).map((z) => block(x, y, z, 'harvestRoof')));
  }
  for (const z of [0, 3]) {
    plan.add('barn-gable', [block(7, 4, z, 'harvestWall'), block(8, 4, z, 'harvestWindow'), block(9, 4, z, 'harvestWall'), block(8, 5, z, 'harvestWall')]);
  }
  for (let y = 4; y <= 6; y++) {
    plan.add('mill', ring(MILL).map(([x, z]) => block(x, y, z, wall(x, y, z, MILL, 'harvestLime'))));
  }
  for (const [y, lo, hi] of [[7, -1, 5], [8, 0, 4], [9, 1, 3]]) {
    plan.add('mill-roof', ring({ x0: lo, x1: hi, z0: lo, z1: hi }).map(([x, z]) => block(x, y, z, 'harvestRoof')));
  }
  plan.add('mill-crown', [block(2, 10, 2, 'harvestRoof'), block(2, 11, 2, 'gold')]);
  plan.add('mill-lights', [block(1, 2, 5, 'harvestLantern'), block(3, 2, 5, 'harvestLantern'), block(8, 2, 4, 'harvestLantern')]);
  return plan.list;
}

function decor() {
  const path = range(5, 10).map((z) => block(2, 0, z, 'path'));
  const bridge = range(10, 14).flatMap((x) => [block(x, 0, 6, 'harvestBridge'), block(x, 0, 7, 'harvestBridge')]);
  const posts = [10, 14].flatMap((x) => [5, 8].flatMap((z) => [block(x, 0, z, 'post'), block(x, 1, z, 'harvestLantern')]));
  const rails = range(11, 13).flatMap((x) => [block(x, 0, 5, 'harvestRail', [0, 0.65, 0.25]), block(x, 0, 8, 'harvestRail', [0, 0.65, -0.25])]);
  const hay = [block(6, 0, 5, 'harvestHay'), block(7, 0, 5, 'harvestHay'), block(6, 1, 5, 'harvestHay')];
  return [...path, ...bridge, ...posts, ...rails, ...hay];
}

export const structure = { placements, decor, answers: 20, glow: [0.45, 2.1] };
