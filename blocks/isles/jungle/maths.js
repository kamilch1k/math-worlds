// What the maths objects are made of in the jungle: bamboo walls, carved temple floors, cocoa-soil
// fields, mahogany and bamboo rafts, fruit crates. Each tile fills a face as one countable thing.
import { speckled, polished, patterned } from '../../engine/kit.js';
import { canes } from './textures.js';
import { PARROT_RIDER } from './animals.js';

// One bundle of bamboo: soft cane shading inside a dark frame, so a bundle never reads as four.
const SOFT_CANES = ['#f4dc84', '#e8ca68', '#dab856', '#c4a044'];

function bambooBundle(p) {
  canes(p, SOFT_CANES, '#cca844');
  p.each((x, y) => {
    if (x === 0 || y === 0 || x === 15 || y === 15) p.set(x, y, '#5c3c12');
    else if (y === 7 || y === 8) p.set(x, y, y === 7 ? '#c4663c' : '#8a3c1e');
    else if (y === 1) p.set(x, y, '#fff0a8');
  });
}

// One carved stone: a turquoise spiral set into warm temple stone.
const SPIRAL = (x, y) => {
  const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
  return (d === 4.5 && !(x === 12 && y > 8)) || (d === 1.5 && x > 5);
};
const templeStone = patterned(polished(['#e4b27a', '#dca870', '#ecbc84'], '#ffdcaa', '#8a5a30', '#fff0d0'), SPIRAL, '#12988c');

function mossStone(p) {
  polished(['#a4b09a', '#9aa690', '#aebaa4'], '#d4e0c4', '#4c5844', '#e4f0d4')(p);
  p.speckle(['#8a9680'], 16);
  for (let x = 1; x < 15; x++) {
    const depth = 2 + (x % 5 === 0 ? 2 : x % 3 === 0 ? 1 : 0);
    for (let y = 1; y < depth; y++) p.set(x, y, y === 1 ? '#8ed048' : '#4f9c2c');
  }
}

// One thick mahogany plank with long grain and a peg at each end.
function mahogany(p) {
  polished(['#c4683a', '#b85e32', '#d07442'], '#f09c64', '#6a2c14', '#ffc494')(p);
  for (const [x, from, to] of [[4, 2, 13], [7, 4, 10], [11, 3, 14]]) {
    for (let y = from; y < to; y++) p.set(x, y, '#9a4620');
  }
  for (const y of [2, 13]) p.set(8, y, '#4a1c0a');
}

// A woven fruit basket-crate with a mango in the middle.
function fruitCrate(p) {
  p.each((x, y) => p.set(x, y, ((x >> 1) + (y >> 1)) % 2 ? '#d9a050' : '#bd8236'));
  p.each((x, y) => {
    const d = Math.hypot(x - 7.5, y - 8.5);
    if (x < 2 || y < 2 || x > 13 || y > 13) p.set(x, y, x === 0 || y === 0 || x === 15 || y === 15 ? '#5a3210' : '#8a5420');
    else if (d < 4) p.set(x, y, d > 3 ? '#d84a1a' : x + y < 14 ? '#ffd42e' : '#ff8a1a');
  });
  for (const [x, y] of [[8, 3], [9, 3], [10, 2], [11, 3], [8, 4]]) p.set(x, y, '#3f9a2c');
}

// Soil of dark cocoa, furrowed, so the golden crop stands out against the moss.
function cocoaSoil(p) {
  p.fill(['#6a3418', '#5c2c14', '#743c1e']);
  p.each((x, y) => {
    if (x % 5 === 2) p.set(x, y, '#46200c');
    else if (x % 5 === 3 && y % 3 === 0) p.set(x, y, '#96562c');
    if (x === 0 || y === 0 || x === 15 || y === 15) p.set(x, y, '#3a1a0a');
  });
}

const amberPane = patterned(
  polished(['#ffc43a', '#ffb82a', '#ffd052'], '#fff0b4', '#a8660a', '#ffffff'),
  (x, y) => x + y === 11 || x + y === 13,
  '#ffe68a',
);

export const MATH_TEXTURES = {
  bambooBundle,
  templeStone,
  mossStone,
  mahogany,
  fruitCrate,
  cocoaSoil,
  redClay: speckled(['#d8703a', '#cc6430', '#e47c44'], [[['#a84c20'], 14]]),
  amberPane,
};

export const REAL = {
  soil: 'cocoaSoil',
  sand: 'redClay',
  under: 'mud',
  edge: 'ruin',
  wall: ['bambooBundle', 'mossStone'],
  floor: ['templeStone', 'mossStone'],
  plank: ['bambooBundle', 'mahogany'],
  pontoon: 'kapok',
  frame: { side: 'trunk', top: 'trunkTop', bottom: 'trunkTop' },
  pane: 'amberPane',
  crate: 'fruitCrate',
  rowShade: [1.15, 0.74],
  mortar: '#4e3a18',
  pallet: '#7a4620',
  wheat: ['#a8b42c', '#ffd42e', '#ff9a1a'],
  cropGlow: 0.06,
  sprout: '#78e03a',
  flowers: ['#ff3d7a', '#ffb01a', '#a86cff', '#ff6ad0'],
  heart: '#fff27a',
  sack: '#e8c888',
  seed: '#8a3c1a',
  mark: '#3fe8d0',
  sail: '#9ade48',
  // A raft seats two: the macaw and, from the engine, the island's monkey.
  friends: [PARROT_RIDER],
};

export const VIZ = {
  floor: 'moss', positive: 'bambooBundle', warm: 'redClay', card: 'templeStone', frame: 'trunk', cap: 'mossStone',
  roles: { beam: '#8a4c22', pan: '#f4dc9a', stand: '#6a8a5a', plate: '#fff8e0' },
};
