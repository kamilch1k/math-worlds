// The two bonuses beside the cabin: an igloo on the right and a snowman on the left (structure cells).
import { block, range } from '../../engine/kit.js';

// The igloo's middle and the snowman's spot.
const IGLOO = { x: 9, z: 4 };
const SNOWMAN = { x: -2, z: 6 };
// How far the upper ring of the igloo leans in, so the walls curve like a dome.
const LEAN = 0.24;

// One ring of the dome: the 5 x 5 outline without corners, plus the cells that close the gaps behind them.
function domeRing(y, lean) {
  const cells = range(-2, 2).flatMap((dx) => range(-2, 2).map((dz) => [dx, dz]))
    .filter(([dx, dz]) => {
      const far = Math.max(Math.abs(dx), Math.abs(dz));
      const corner = Math.abs(dx) === 2 && Math.abs(dz) === 2;
      return (far === 2 && !corner) || (Math.abs(dx) === 1 && Math.abs(dz) === 1);
    });
  return cells.map(([dx, dz]) => {
    const pull = (d) => (Math.abs(d) === 2 ? -Math.sign(d) * lean : 0);
    return block(IGLOO.x + dx, y, IGLOO.z + dz, 'iglooBrick', [pull(dx), 0, pull(dz)]);
  });
}

export function addIgloo(plan) {
  plan.add('igloo', domeRing(0, 0));
  plan.add('igloo', domeRing(1, LEAN));
  plan.add('igloo', range(-1, 1).flatMap((dz) => range(-1, 1).map((dx) => block(IGLOO.x + dx, 2, IGLOO.z + dz, 'iglooBrick'))), 3);
  plan.add('igloo', [block(IGLOO.x, 3, IGLOO.z, 'iglooCap')]);
  plan.add('igloo', [
    block(IGLOO.x, 0, IGLOO.z + 3, 'iglooPorch', [0, 0, -0.05]),
    block(IGLOO.x, 0, IGLOO.z + 4, 'iglooHole', [0, 0, -0.58]),
  ]);
}

export function addSnowman(plan) {
  const { x, z } = SNOWMAN;
  plan.add('snowman', [block(x, 0, z, 'snowBase')]);
  plan.add('snowman', [block(x, 1, z, 'snowBelly', [0, -0.08, 0])]);
  plan.add('snowman', [block(x, 2, z, 'snowHead', [0, -0.35, 0])]);
  // The small parts live in neighbouring cells and are nudged onto the balls.
  plan.add('snowman', [
    block(x - 1, 2, z, 'coalDot', [0.84, 0.02, 0.37]),
    block(x + 1, 2, z, 'coalDot', [-0.84, 0.02, 0.37]),
    block(x, 2, z + 1, 'carrotNose', [0, -0.18, -0.44]),
    block(x, 1, z + 1, 'coalDot', [0, 0.18, -0.52]),
  ]);
  plan.add('snowman', [
    block(x, 2, z - 1, 'scarfRing', [0, -0.44, 1]),
    block(x - 1, 1, z, 'stickArm', [0.2, 0.42, 0]),
    block(x + 1, 1, z, 'stickArm', [-0.2, 0.42, 0]),
  ]);
  plan.add('snowman', [
    block(x, 3, z, 'hatBrim', [0, -0.72, 0]),
    block(x, 4, z, 'hatTop', [0, -1.63, 0]),
  ]);
}
