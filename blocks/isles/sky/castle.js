// The little sky castle on the back-left isle: a keep, two towers and a gate wall.
import { range } from '../../engine/kit.js';
import { CASTLE } from './layout.js';

const BASE = CASTLE.top + 1;
// `windows` are heights above the base; `point` is how many roof blocks rise above the eaves.
const TOWERS = [
  { x0: -19, x1: -17, z0: -15, z1: -13, height: 7, windows: [2, 5], point: 2 },
  { x0: -22, x1: -21, z0: -13, z1: -12, height: 4, windows: [1], point: 1 },
  { x0: -15, x1: -14, z0: -15, z1: -14, height: 5, windows: [1, 3], point: 1 },
];
const WALL = { x0: -20, x1: -15, z: -12, gate: -18 };

// Walls, a wide roof course, a point and a golden knob.
function tower(world, { x0, x1, z0, z1, height, windows, point }) {
  const eaves = BASE + height;
  for (let y = BASE; y <= eaves; y++) {
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) world.set(x, y, z, y < eaves ? 'marble' : 'castleRoof');
    }
  }
  const x = Math.floor((x0 + x1) / 2);
  const z = Math.floor((z0 + z1) / 2);
  for (const up of range(1, point)) world.set(x, eaves + up, z, 'castleRoof');
  world.set(x, eaves + point + 1, z, 'gold');
  for (const up of windows) world.set(x, BASE + up, z1, 'castleWindow');
}

export function buildCastle(world) {
  for (const shape of TOWERS) tower(world, shape);
  for (let x = WALL.x0; x <= WALL.x1; x++) {
    const door = x === WALL.gate ? 'castleDoor' : 'marble';
    world.set(x, BASE, WALL.z, door);
    world.set(x, BASE + 1, WALL.z, door);
    if ((x - WALL.x0) % 2 === 0) world.set(x, BASE + 2, WALL.z, 'marble');
  }
}
