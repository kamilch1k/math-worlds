// The mushroom house. Cells are local to layout.origin: a rounded stalk house (x 1..8, z 0..4) with a
// round door at the front, a dotted red cap on top and a thin blue-capped lookout at its right side.
import { block, range, placementsOf } from '../../engine/kit.js';
import { capShell } from './dome.js';

const HOUSE = { x0: 1, x1: 8, z0: 0, z1: 4 };
const WALL_TOP = 3;
const ROOF = { y: WALL_TOP + 1, cx: 5, cz: 2.5, layers: [[5.4, 3.8], [4.8, 3.2], [3.6, 2.4], [2, 1.4]] };
const WINDOWS = [[2, 2, 4], [7, 2, 4], [8, 2, 2], [1, 2, 2], [3, 2, 0], [6, 2, 0]];
const DOOR = [['doorBottomLeft', 'doorBottomRight'], ['doorTopLeft', 'doorTopRight']];
const LOOKOUT = { x: 10, z: 1, capY: 6 };
const CHIMNEY = { x: 2, y: 7, z: 1 };
const FLAG_POLE = { x: 5, y: 8, z: 2, height: 3 };
// White dots on the roof, picked by cell so they scatter evenly.
const isDot = (x, y, z) => (x * 5 + z * 3 + y * 7) % 8 === 0;

function wallLayer(y) {
  const cells = [];
  const { x0, x1, z0, z1 } = HOUSE;
  for (let x = x0; x <= x1; x++) {
    for (let z = z0; z <= z1; z++) {
      const sideX = x === x0 || x === x1;
      const sideZ = z === z0 || z === z1;
      const door = z === z1 && (x === 4 || x === 5) && y < DOOR.length;
      if (sideX === sideZ || door) continue;
      const window = WINDOWS.some(([wx, wy, wz]) => wx === x && wy === y && wz === z);
      cells.push(block(x, y, z, window ? 'roundWindow' : 'houseWall'));
    }
  }
  return cells;
}

function roof() {
  return capShell(ROOF.layers, ROOF.cx, ROOF.cz).map(({ x, y, z }) => {
    const type = y === 0 ? 'redRim' : isDot(x, y, z) ? 'roofSpot' : 'redCap';
    return block(x, ROOF.y + y, z, type);
  });
}

function lookoutCap() {
  const { x, z, capY } = LOOKOUT;
  const brim = range(-1, 1).flatMap((dz) => range(-1, 1).map((dx) => block(x + dx, capY, z + dz, 'blueRim')));
  return [...brim, block(x, capY + 1, z, 'blueSpot')];
}

function placements() {
  const plan = placementsOf(3);
  for (let y = 0; y <= WALL_TOP; y++) {
    plan.add('wall', wallLayer(y));
    if (y < DOOR.length) plan.add('door', [block(4, y, 4, DOOR[y][0]), block(5, y, 4, DOOR[y][1])], 2);
    plan.add('lookout', [block(LOOKOUT.x, y, LOOKOUT.z, y === 3 ? 'roundWindow' : 'houseWall')]);
  }
  plan.add('lookout', range(WALL_TOP + 1, LOOKOUT.capY - 1).map((y) => block(LOOKOUT.x, y, LOOKOUT.z, 'houseWall')), 2);
  const cap = roof();
  for (let layer = 0; layer < ROOF.layers.length; layer++) plan.add('roof', cap.filter((b) => b.y === ROOF.y + layer));
  plan.add('lookout', lookoutCap(), 5);
  plan.add('chimney', [0, 1].map((dy) => block(CHIMNEY.x, CHIMNEY.y + dy, CHIMNEY.z, 'chimney')), 2);
  plan.add('bulbs', [block(3, 1, 5, 'tealBulb', [0, 0, -0.25]), block(6, 1, 5, 'tealBulb', [0, 0, -0.25])], 2);
  plan.add('bulbs', [block(1, 3, 5, 'pinkBulb', [0, -0.1, -0.4]), block(8, 3, 5, 'pinkBulb', [0, -0.1, -0.4])], 2);
  // Two baby toadstools sprout beside the front corners.
  for (const x of [0, 9]) plan.add('toadstool', [block(x, 0, 4, 'stalkPost'), block(x, 1, 4, 'lampCap')], 2);
  plan.add('flag', range(0, FLAG_POLE.height - 1).map((i) => block(FLAG_POLE.x, FLAG_POLE.y + i, FLAG_POLE.z, 'stalkPost')));
  return plan.list;
}

// Always there: stepping stones to the door and two mushroom lamps at the end of the path.
function decor() {
  const stones = range(5, 10).map((z) => block(z % 2 ? 4 : 5, 0, z, 'pebble', [z % 2 ? 0.25 : -0.25, 0, 0]));
  const lamps = [3, 6].flatMap((x) => [block(x, 0, 10, 'stalkPost'), block(x, 1, 10, 'lampCap')]);
  return [...stones, ...lamps];
}

// A purple banner with a red toadstool, 16 x 10 pixels.
function paintFlag(ctx) {
  const rects = [
    ['#7a3a9a', [0, 0, 16, 10]], ['#6affe0', [0, 0, 16, 1]], ['#6affe0', [0, 9, 16, 1]],
    ['#ec4a40', [6, 2, 4, 1]], ['#ec4a40', [5, 3, 6, 1]], ['#ec4a40', [4, 4, 8, 2]],
    ['#ffffff', [6, 3, 1, 1]], ['#ffffff', [9, 4, 2, 1]], ['#fbeed6', [7, 6, 2, 2]],
  ];
  for (const [color, rect] of rects) {
    ctx.fillStyle = color;
    ctx.fillRect(...rect);
  }
}

export const structure = {
  placements,
  decor,
  answers: 22,
  glow: [0.3, 2.4],
  sound: { f: 260, step: 22, to: 150, type: 'sine', gain: 0.14 },
  smoke: { at: [CHIMNEY.x, CHIMNEY.y + 2, CHIMNEY.z], after: 'chimney', color: '#f2c8ff' },
  flag: { at: [FLAG_POLE.x, FLAG_POLE.y, FLAG_POLE.z], height: FLAG_POLE.height, after: 'flag', paint: paintFlag },
};
