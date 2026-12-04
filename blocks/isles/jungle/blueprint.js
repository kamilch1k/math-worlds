// The treehouse village. Cells are local to layout.origin: the big hut tree stands on x 1..2, the
// lookout tree on x 10, both decks are at y 4 and a rope bridge sags between them. Front is +z.
import { block, range, ring, placementsOf } from '../../engine/kit.js';

const BIG = { x0: 1, x1: 2, z0: 1, z1: 2 };
const LOOKOUT = { x: 10, z: 2 };
const DECK_Y = 4;
const DECK_A = { x0: 0, x1: 4, z0: 0, z1: 4 };
const DECK_B = { x0: 8, x1: 12, z0: 0, z1: 4 };
const HUT = { x0: 0, x1: 3, z0: 0, z1: 3 };
const ROOF = { x0: -1, x1: 4, z0: -1, z1: 4 };
const BRIDGE_X = [5, 6, 7];
const BRIDGE_Z = [2, 3];
const SAG = [0.18, 0.3, 0.18];
const BIG_TOP = 9;
const LOOKOUT_TOP = 9;
const LADDER_A = 3;
const LADDER_B = 9;

const cells = ({ x0, x1, z0, z1 }) => range(z0, z1).flatMap((z) => range(x0, x1).map((x) => [x, z]));
const isBig = (x, z) => x >= BIG.x0 && x <= BIG.x1 && z >= BIG.z0 && z <= BIG.z1;
const isLookout = (x, z) => x === LOOKOUT.x && z === LOOKOUT.z;
const aroundTrunks = (rect) => cells(rect).filter(([x, z]) => !isBig(x, z) && !isLookout(x, z));
const layer = (rect, y, type, off) => aroundTrunks(rect).map(([x, z]) => block(x, y, z, type, off));

const bigTrunk = (y) => cells(BIG).map(([x, z]) => block(x, y, z, 'trunk'));
const lookoutTrunk = (y) => block(LOOKOUT.x, y, LOOKOUT.z, 'trunk');
const ladderStep = (x, y) => block(x, y, DECK_A.z1 + 1, 'ladder', [0, 0, -0.44]);

// Roots, both trunks and the two ladders, up to the decks.
function stems(plan) {
  const roots = [[0, 2], [3, 2], [1, 3], [2, 0], [9, 2], [11, 2], [10, 3]];
  plan.add('roots', roots.map(([x, z]) => block(x, 0, z, 'root')), 4);
  for (let y = 0; y < DECK_Y; y++) {
    plan.add('trunks', [...bigTrunk(y), lookoutTrunk(y)], 5);
    plan.add('ladders', [ladderStep(LADDER_A, y), ladderStep(LADDER_B, y)], 2);
  }
}

function decks(plan) {
  const top = [0, 0.66, 0];
  plan.add('trunks', [...bigTrunk(DECK_Y), lookoutTrunk(DECK_Y)], 5);
  plan.add('deck', layer(DECK_A, DECK_Y, 'deck', top), 5);
  plan.add('deck', layer(DECK_B, DECK_Y, 'deck', top), 5);
  plan.add('bridge', BRIDGE_X.flatMap((x, i) => BRIDGE_Z.map((z) => block(x, DECK_Y, z, 'bridgePlank', [0, 0.84 - SAG[i], 0]))), 3);
  // Rope handrails: the back one sits a cell higher in the plan so each rope has its own cell.
  plan.add('bridge', BRIDGE_X.flatMap((x, i) => [
    block(x, DECK_Y + 1, BRIDGE_Z[1], 'rail', [0, 0.55 - SAG[i], 0.46]),
    block(x, DECK_Y + 1, BRIDGE_Z[0], 'rail', [0, 0.55 - SAG[i], -0.46]),
  ]), 3);
}

function hutWall(x, z, y) {
  const front = z === HUT.z1;
  if (front && x === 1) return y === DECK_Y + 1 ? 'hutDoorLow' : 'hutDoorHigh';
  if (y === DECK_Y + 2 && ((front && x === 3) || (x === HUT.x0 && z === 1) || (x === HUT.x1 && z === 1))) return 'hutWindow';
  return 'bambooWall';
}

// The bamboo hut round the big trunk, and the open pavilion on the lookout deck.
function huts(plan) {
  for (let y = DECK_Y + 1; y <= DECK_Y + 2; y++) {
    plan.add('hut', ring(HUT).map(([x, z]) => block(x, y, z, hutWall(x, z, y))), 4);
    const posts = [[8, 1], [12, 1], [8, 3], [12, 3]].map(([x, z]) => block(x, y, z, 'hutPost'));
    plan.add('pavilion', [...posts, lookoutTrunk(y)], 5);
  }
  // Porch and lookout railings.
  const front = [[0, 4], [2, 4], [4, 4], [4, 2], [8, 4], [10, 4], [12, 4]];
  plan.add('rails', front.map(([x, z]) => block(x, DECK_Y + 1, z, 'railPost', [0, 0, 0.36])), 4);
  const bars = [[0, 4], [1, 4], [11, 4], [12, 4]];
  plan.add('rails', bars.map(([x, z]) => block(x, DECK_Y + 2, z, 'rail', [0, -0.26, 0.36])), 4);
}

function roofs(plan) {
  const eaves = DECK_Y + 3;
  plan.add('roof', layer(ROOF, eaves, 'eave'), 5);
  plan.add('roof', [...layer(HUT, eaves + 1, 'thatch', [0, -0.4, 0])], 4);
  const pavilion = { x0: 8, x1: 12, z0: 0, z1: 4 };
  plan.add('pavilion', [...layer(pavilion, eaves, 'eave'), lookoutTrunk(eaves)], 5);
  const cap = { x0: 9, x1: 11, z0: 1, z1: 3 };
  plan.add('pavilion', layer(cap, eaves + 1, 'roofKnot', [0, -0.4, 0]), 4);
}

// The living crowns that grow out of the roofs, and the crow's nest on the lookout.
function tops(plan) {
  for (let y = DECK_Y + 4; y <= BIG_TOP; y++) plan.add('crown', bigTrunk(y), 4);
  const wide = { x0: 0, x1: 3, z0: 0, z1: 3 };
  const leaf = (x, z) => ((x * 3 + z * 5) % 7 === 0 ? 'crownFlower' : (x + z) % 3 === 0 ? 'crownDeep' : 'crown');
  plan.add('crown', aroundTrunks(wide).map(([x, z]) => block(x, BIG_TOP, z, leaf(x, z))), 4);
  const spill = [[-1, 1], [4, 2], [1, 4], [2, -1]];
  plan.add('crown', spill.map(([x, z]) => block(x, BIG_TOP, z, 'crownDeep')), 4);
  plan.add('crown', cells(wide).filter(([x, z]) => !((x === 0 || x === 3) && (z === 0 || z === 3)))
    .map(([x, z]) => block(x, BIG_TOP + 1, z, leaf(z, x))), 4);
  plan.add('crown', cells(BIG).map(([x, z]) => block(x, BIG_TOP + 2, z, x === z ? 'crownFlower' : 'crown')), 4);

  plan.add('nest', [lookoutTrunk(DECK_Y + 4), lookoutTrunk(LOOKOUT_TOP)], 2);
  const nest = { x0: 9, x1: 11, z0: 1, z1: 3 };
  plan.add('nest', cells(nest).filter(([x, z]) => !isLookout(x, z)).map(([x, z]) => block(x, LOOKOUT_TOP, z, 'deck', [0, 0.66, 0])), 4);
  const posts = [[9, 1], [11, 1], [9, 3], [11, 3]].map(([x, z]) => block(x, LOOKOUT_TOP + 1, z, 'railPost'));
  plan.add('nest', posts, 4);
  plan.add('flag', range(1, 3).map((i) => block(LOOKOUT.x, LOOKOUT_TOP + i, LOOKOUT.z, 'torchPole')), 3);
}

// Lanterns under the decks, bananas by the door and vines trailing from the crown.
function trim(plan) {
  const lanterns = [[0, 4], [4, 4], [8, 4], [12, 4]].map(([x, z]) => block(x, DECK_Y - 1, z, 'paperLantern', [0, 0.42, 0.2]));
  plan.add('lanterns', lanterns, 2);
  plan.add('bananas', [block(2, DECK_Y + 2, 4, 'bananaBunch', [0, 0.2, -0.28]), block(4, DECK_Y + 2, 1, 'bananaBunch', [-0.25, 0.2, 0])], 2);
  const vines = [[-1, 4], [4, 4], [-1, -1]].flatMap(([x, z]) => [block(x, DECK_Y + 2, z, 'hangVine', [0, 0, 0.3])]);
  const trailing = [[-1, 1], [4, 2], [1, 4]].map(([x, z]) => block(x, BIG_TOP - 1, z, 'hangVine'));
  plan.add('vines', [...vines, ...trailing], 3);
}

function placements() {
  const plan = placementsOf(4);
  stems(plan);
  decks(plan);
  huts(plan);
  roofs(plan);
  tops(plan);
  trim(plan);
  return plan.list;
}

// Always there: stepping stones to the foot of the ladder and two bamboo torches.
function decor() {
  const stones = range(5, 11).map((z) => block(5 - (z > 7 ? 1 : 0), 0, z, 'stepStone', [(z % 2) * 0.2 - 0.1, 0, 0]));
  const torches = [3, 7].flatMap((x) => [
    block(x, 0, 10, 'torchPole'),
    block(x, 1, 10, 'torchFire'),
  ]);
  return [...stones, ...torches];
}

// A green banner with a golden banana-leaf sun, 16 x 10 pixels.
function paintFlag(ctx) {
  ctx.fillStyle = '#ff7a2c';
  ctx.fillRect(0, 0, 16, 10);
  ctx.fillStyle = '#d9461f';
  ctx.fillRect(0, 8, 16, 2);
  ctx.fillStyle = '#ffe14d';
  ctx.fillRect(5, 2, 6, 5);
  ctx.fillRect(6, 1, 4, 7);
  ctx.fillStyle = '#2f9a3c';
  for (const [x, y] of [[7, 6], [7, 5], [8, 4], [8, 3], [9, 2], [6, 4], [9, 4], [10, 3]]) ctx.fillRect(x, y, 1, 1);
}

export const structure = {
  placements,
  decor,
  answers: 22,
  glow: [0.3, 2.4],
  // A hollow knock of bamboo.
  sound: { f: 320, step: 26, to: 170, type: 'sine', gain: 0.14 },
  flag: { at: [LOOKOUT.x, LOOKOUT_TOP + 1, LOOKOUT.z], height: 3, after: 'flag', paint: paintFlag },
};
