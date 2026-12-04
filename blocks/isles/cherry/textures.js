// Tiles and blocks of the blossom garden's ground: moss, raked gravel, cut stone, karst rock,
// cherry and pine trees. The pagoda's and the maths objects' tiles are in their own files.
import { speckled, coveredSide, leafy, rings, bricksOf, cobbleOf, ore, cracked } from '../../engine/kit.js';
import { PAGODA_TILES, PAGODA_BLOCKS } from './pagoda-tiles.js';
import { MATHS_TILES } from './maths-tiles.js';

const MOSS = ['#6cab45', '#74b44b', '#63a040', '#7dbc52'];
const MOSS_LIGHT = ['#93cc64', '#9fd470'];
const PETAL = ['#ffd0e4', '#ffabcd'];
const EARTH = ['#8a5a44', '#7b4e3a', '#97664e'];
const ROCK = ['#8d98a6', '#808b9a', '#9aa5b2', '#75808f'];

// Gravel raked into ridges: a pale crest over a shadowed groove every four pixels.
function raked(p) {
  p.each((x, y) => {
    const row = y % 4;
    const tone = row === 0 ? '#fffbf2' : row === 2 ? '#b3a68e' : row === 3 ? '#cfc4ae' : p.pick(['#e8dfcc', '#e2d8c3', '#ede5d4']);
    p.set(x, y, tone);
  });
}

// Tall weathered rock: upright streaks with moss caught on ledges.
function karst(p) {
  const shades = Array.from({ length: 16 }, () => p.pick(ROCK));
  p.each((x, y) => p.set(x, y, p.r() < 0.18 ? p.pick(ROCK) : shades[x]));
  for (let i = 0; i < 5; i++) {
    const x = p.int(16);
    const y = p.int(16);
    for (let s = 0; s < 2 + p.int(4); s++) p.set(x, y + s, '#5f6878');
  }
}

function mossyKarst(p) {
  karst(p);
  for (let x = 0; x < 16; x++) {
    const depth = p.int(5);
    for (let y = 0; y < depth; y++) p.set(x, y, p.pick(MOSS));
  }
}

// Cherry bark: dark plum brown with short pale dashes running round the trunk.
function cherryBark(p) {
  p.fill(['#5a3440', '#4e2c38', '#633a46']);
  for (let i = 0; i < 11; i++) {
    const x = p.int(16);
    const y = p.int(16);
    for (let s = 0; s < 3; s++) p.set(x + s, y, s === 1 ? '#a8727c' : '#8a5864');
  }
}

// A cloud of blossom: the base pinks with little five-petal flowers that shine at dusk.
const blossom = (tones, light, dark, heart) => (p) => {
  leafy(tones, light, dark)(p);
  for (let i = 0; i < 5; i++) {
    const x = 1 + p.int(14);
    const y = 1 + p.int(14);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) p.set(x + dx, y + dy, light[0]);
    p.set(x, y, heart);
    p.glow(x, y, '#c0507c');
  }
  for (let i = 0; i < 40; i++) p.glow(p.int(16), p.int(16), '#6a2848');
};

export const TEXTURES = {
  mossTop: speckled(MOSS, [[MOSS_LIGHT, 16], [['#549236'], 10], [PETAL, 5]]),
  mossSide: coveredSide(EARTH, MOSS, ['#4f8c34', '#5a9a3a']),
  raked,
  curbTop: bricksOf(['#c3c6cc', '#b8bbc2', '#ccced3'], '#868a94', { height: 8, shine: '#dcdee2' }),
  embankment: bricksOf(['#959aa4', '#888d98', '#a0a4ad'], '#555a66', { height: 8, shine: '#b2b5bd' }),
  karst,
  mossyKarst,
  pondBed: cobbleOf(['#3d6f74', '#4a7f80', '#35626a'], '#26494f'),
  cherryBark,
  cherryEnd: rings(['#5a3440', '#4e2c38'], ['#e8b4a0', '#d29884']),
  blossom: blossom(['#ff92c0', '#fb82b6', '#ffa0c8'], ['#ffd2e5', '#ffe6f0'], ['#e45c96', '#d24e8a'], '#ffe27a'),
  blossomPale: blossom(['#ffbad6', '#ffaecd', '#ffc8de'], ['#fff2f8', '#ffffff'], ['#f283b0', '#ea74a4'], '#ffd447'),
  blossomDeep: blossom(['#f36fa8', '#e9619d', '#f97fb2'], ['#ffaecd', '#ffc2da'], ['#c94682', '#b93a76'], '#ffe9a0'),
  pine: leafy(['#2f6f52', '#35795a', '#29644b'], ['#4f9470', '#5aa07a'], ['#1d4a3a', '#22533f']),
  jadeOre: ore(cracked(['#4f9a84', '#478c78', '#5aa690'], ['#2c6456']), ['#4dffc0', '#9dffe8', '#ff9ec8', '#fff2a0']),
  ...PAGODA_TILES,
  ...MATHS_TILES,
};

export const BLOCKS = {
  moss: { top: 'mossTop', side: 'mossSide', bottom: 'dirt', tint: '#74b44b' },
  raked: { top: 'raked', side: 'embankment', tint: '#e8e0cf' },
  // The island's rim: moss on top of the cut stone sea wall.
  bank: { top: 'mossTop', side: 'embankment', tint: '#74b44b' },
  embankment: { all: 'embankment', tint: '#959aa4' },
  karst: { all: 'karst', tint: '#8d98a6' },
  mossyKarst: { side: 'mossyKarst', top: 'mossTop', bottom: 'karst', tint: '#8d98a6' },
  pondBed: { all: 'pondBed', tint: '#4a7f80' },
  cherryLog: { side: 'cherryBark', top: 'cherryEnd', tint: '#5a3440' },
  blossom: { all: 'blossom', sway: 0.8, tint: '#ff9ec6' },
  blossomPale: { all: 'blossomPale', sway: 1, tint: '#ffc8de' },
  blossomDeep: { all: 'blossomDeep', sway: 0.7, tint: '#f36fa8' },
  pine: { all: 'pine', sway: 0.3, tint: '#35795a' },
  jadeOre: { all: 'jadeOre', tint: '#8d98a6' },
  ...PAGODA_BLOCKS,
};
