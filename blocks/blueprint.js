// What the kid builds, one step per right answer. Cells are local to BUILD_ORIGIN:
// the house covers x 0..6, z 0..4 (front at z = 4), the tower x 7..9, z 0..2, y 0 sits on the grass.

/** Block kinds: atlas tiles for side / top / bottom, the puff colour, and an optional size (bottom-anchored). */
export const BLOCKS = {
  cobble: { side: 'cobble', tint: '#9a9aa0' },
  log: { side: 'logSide', top: 'logTop', tint: '#7a5533' },
  planks: { side: 'planks', tint: '#d39a5b' },
  glass: { side: 'glass', top: 'planks', tint: '#bfe9ff' },
  doorLow: { side: 'doorLow', top: 'planks', tint: '#9a6236' },
  doorHigh: { side: 'doorHigh', top: 'planks', tint: '#9a6236' },
  roof: { side: 'roof', tint: '#d0583c' },
  brick: { side: 'brick', tint: '#b4503a' },
  stoneBrick: { side: 'stoneBrick', tint: '#a3a4aa' },
  gold: { side: 'gold', tint: '#ffd447' },
  leaves: { side: 'leaves', tint: '#4aa845' },
  lantern: { side: 'lantern', top: 'logTop', tint: '#ffd36b', size: [0.5, 0.6, 0.5] },
  post: { side: 'logSide', top: 'logTop', tint: '#7a5533', size: [0.22, 1, 0.22] },
  path: { side: 'gravel', tint: '#b0a28a', size: [0.96, 0.1, 0.96] },
};

const HOUSE = { x0: 0, x1: 6, z0: 0, z1: 4 };
const TOWER = { x0: 7, x1: 9, z0: 0, z1: 2 };
const HOUSE_WINDOWS = new Set(['1,4', '5,4', '2,0', '4,0', '0,2', '6,2']);
const TOWER_WINDOWS = new Set(['8,2', '9,1']);
const DOOR = '3,4';
const TOWER_TOP = 8;
// Step sizes chosen so a good 90 s round (about 20 right answers) reaches the flag.
const FLOOR_STEP = 18;
const WALL_STEP = 20;
const TOWER_LAYERS_STEP = 2;

export const CHIMNEY_TOP = { x: 5, y: 9, z: 1 };
export const FLAG_POLE = { x: 8, y: 9, z: 1, height: 3 };

const block = (x, y, z, type, off) => ({ x, y, z, type, off });

function range(from, to) {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

function chunk(list, size) {
  return range(0, Math.ceil(list.length / size) - 1).map((i) => list.slice(i * size, i * size + size));
}

// Ring of cells, front row first so each layer starts on the side facing the camera.
function ring({ x0, x1, z0, z1 }) {
  const cells = range(x0, x1).map((x) => [x, z1]);
  for (let z = z1 - 1; z >= z0; z--) cells.push([x1, z]);
  for (let x = x1 - 1; x >= x0; x--) cells.push([x, z0]);
  for (let z = z0 + 1; z < z1; z++) cells.push([x0, z]);
  return cells;
}

function wallType(x, z, y) {
  const corner = (x === HOUSE.x0 || x === HOUSE.x1) && (z === HOUSE.z0 || z === HOUSE.z1);
  if (corner) return 'log';
  const key = `${x},${z}`;
  if (key === DOOR && y < 3) return y === 1 ? 'doorLow' : 'doorHigh';
  if (y === 2 && HOUSE_WINDOWS.has(key)) return 'glass';
  return 'planks';
}

const roofRow = (y, z) => range(HOUSE.x0 - 1, HOUSE.x1 + 1).map((x) => block(x, y, z, 'roof'));

/** Steps in build order; each is { tag, blocks }. */
export function makeBlueprint() {
  const steps = [];
  const add = (tag, blocks) => steps.push({ tag, blocks });

  const floor = range(HOUSE.z0, HOUSE.z1).flatMap((z) => range(HOUSE.x0, HOUSE.x1).map((x) => block(x, 0, z, 'cobble')));
  chunk(floor, FLOOR_STEP).forEach((part) => add('floor', part));

  for (let y = 1; y <= 3; y++) {
    const layer = ring(HOUSE).map(([x, z]) => block(x, y, z, wallType(x, z, y)));
    chunk(layer, WALL_STEP).forEach((part) => add('wall', part));
  }

  add('roof', [...roofRow(4, HOUSE.z0 - 1), ...roofRow(4, HOUSE.z0)]);
  add('roof', [...roofRow(4, HOUSE.z1 + 1), ...roofRow(4, HOUSE.z1)]);
  add('gable', [HOUSE.x0, HOUSE.x1].flatMap((x) => [block(x, 4, 1, 'planks'), block(x, 4, 2, 'glass'), block(x, 4, 3, 'planks'), block(x, 5, 2, 'planks')]));
  add('roof', [...roofRow(5, 1), ...roofRow(5, 3)]);
  add('roof', roofRow(6, 2));
  add('chimney', range(6, CHIMNEY_TOP.y - 1).map((y) => block(CHIMNEY_TOP.x, y, CHIMNEY_TOP.z, 'brick')));

  const tower = range(0, TOWER_TOP).map((y) => {
    const layer = ring(TOWER).map(([x, z]) => block(x, y, z, (y === 4 || y === 7) && TOWER_WINDOWS.has(`${x},${z}`) ? 'glass' : 'stoneBrick'));
    if (y === TOWER_TOP) layer.push(block(8, y, 1, 'stoneBrick'));
    return layer;
  });
  const battlements = [[TOWER.x0, TOWER.z0], [TOWER.x1, TOWER.z0], [TOWER.x0, TOWER.z1], [TOWER.x1, TOWER.z1]];
  tower.push(battlements.map(([x, z]) => block(x, TOWER_TOP + 1, z, 'stoneBrick')));
  chunk(tower, TOWER_LAYERS_STEP).forEach((layers) => add('tower', layers.flat()));
  add('flag', range(0, FLAG_POLE.height - 1).map((i) => block(FLAG_POLE.x, FLAG_POLE.y + i, FLAG_POLE.z, 'post')));

  add('garden', [block(-1, 0, 4, 'leaves'), block(-1, 0, 3, 'leaves'), block(7, 0, 4, 'leaves'), block(7, 0, 3, 'leaves')]);
  add('lanterns', [block(2, 2, 5, 'lantern', [0, 0, -0.25]), block(4, 2, 5, 'lantern', [0, 0, -0.25])]);
  add('gold', battlements.map(([x, z]) => block(x, TOWER_TOP + 2, z, 'gold')));
  return steps;
}

// Always there: a gravel path to the door and two lantern posts at its end.
export function makeDecor() {
  const path = range(5, 10).map((z) => block(3, 0, z, 'path'));
  const posts = [2, 4].flatMap((x) => [block(x, 0, 10, 'post'), block(x, 1, 10, 'lantern')]);
  return [...path, ...posts];
}
