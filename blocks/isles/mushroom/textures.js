// Tiles and blocks of the isle: purple mycelium, spore sand, stalks and the red, brown and blue caps.
import { speckled, coveredSide, bark, rings, polished, ore } from '../../engine/kit.js';
import { HOUSE_TILES, HOUSE_BLOCKS } from './house-tiles.js';
import { MATHS_TILES } from './maths-tiles.js';

const SOIL = ['#4a2658', '#42204f', '#532d62'];
const MYC = ['#8e55a6', '#824b9a', '#9a60b2'];
const GILL = ['#f4dcc4', '#c89a8a'];
const BLUE_GILL = ['#baf8ff', '#3a8ac0'];

// A dome of one colour with a few lighter and darker flecks.
const capSkin = (tones, light, dark) => speckled(tones, [[light, 14], [dark, 10]]);

// The edge of a cap: its skin hanging over a fringe of pale gills.
const rim = (skin, [pale, line], lit = false) => (p) => {
  skin(p);
  for (let x = 0; x < 16; x++) {
    for (let y = 11; y < 16; y++) {
      const color = x % 3 === 0 || y === 11 ? line : pale;
      if (lit) p.lit(x, y, color);
      else p.set(x, y, color);
    }
  }
};

const gills = ([pale, line], lit = false) => (p) => {
  p.each((x, y) => {
    const color = x % 4 === 0 ? line : pale;
    if (lit && x % 4 === 2) p.lit(x, y, color);
    else p.set(x, y, color);
  });
};

// One big round fleck in the middle of a cap tile.
const spotted = (skin, color, edge, glow = null) => (p) => {
  skin(p);
  p.each((x, y) => {
    const d = Math.hypot(x - 7.5, y - 7.5);
    if (d > 5) return;
    const shade = d > 3.9 ? edge : color;
    p.set(x, y, shade);
    if (glow) p.glow(x, y, glow);
  });
};

const RED = capSkin(['#e2463c', '#d83c36', '#ea5044'], ['#f4705a'], ['#b82a30']);
const BROWN = capSkin(['#b87a40', '#ad7038', '#c4874a'], ['#dca466'], ['#8a5228']);
const BLUE_SKIN = capSkin(['#2a8ad8', '#2480cc', '#3496e2'], ['#4ab4f0'], ['#1c62ac']);

// Blue caps carry glowing dots that shine at night.
function blueCap(p) {
  BLUE_SKIN(p);
  for (const [x, y] of [[3, 4], [11, 2], [8, 9], [2, 12], [13, 12]]) {
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) p.lit(x + dx, y + dy, '#5ae8ff');
  }
}

function moss(p) {
  p.fill(['#2c9a8c', '#279084', '#33a696']);
  p.speckle(['#52c4ac'], 22);
  for (let i = 0; i < 7; i++) p.lit(p.int(16), p.int(16), '#6affe0');
}

function glowSoil(p) {
  p.fill(SOIL);
  for (let i = 0; i < 3; i++) {
    const x = 2 + p.int(11);
    const y = 2 + p.int(11);
    p.lit(x, y, '#7affee');
    p.lit(x + 1, y, '#3ac8d0');
    p.lit(x, y + 1, '#3ac8d0');
  }
}

export const TEXTURES = {
  mycTop: speckled(MYC, [[['#b884cc'], 18], [['#6c3a84'], 14], [['#e4c4ee'], 4]]),
  mycSide: coveredSide(SOIL, MYC, ['#a46ebc', '#6c3a84'], ['#7a4a86']),
  soil: speckled(SOIL, [[['#6c4274'], 12], [['#33163f'], 10]]),
  glowSoil,
  moss,
  mossSide: coveredSide(SOIL, ['#2c9a8c', '#33a696'], ['#52c4ac', '#279084']),
  lilacSand: speckled(['#d8b8e4', '#ceaedc', '#e2c4ec'], [[['#f4e0fa', '#b48cc8'], 18]]),
  stalkSide: bark(['#f0e0c8', '#d4bc9c', '#fbf0de']),
  stalkEnd: rings(['#d4bc9c', '#c8ae8c'], ['#fbf0de', '#ecd8bc']),
  redCap: RED,
  redSpot: spotted(RED, '#fff6ee', '#f6c8bc'),
  // The roof's dots light up a little at night; the wild caps' do not.
  roofSpot: spotted(RED, '#fff6ee', '#f6c8bc', '#6a5048'),
  redRim: rim(RED, GILL),
  brownCap: BROWN,
  brownSpot: spotted(BROWN, '#f4d8a4', '#d8aa6c'),
  brownRim: rim(BROWN, GILL),
  blueCap,
  blueSpot: spotted(BLUE_SKIN, '#d8fdff', '#5ae8ff', '#5ae8ff'),
  blueRim: rim(blueCap, BLUE_GILL, true),
  gills: gills(GILL),
  blueGills: gills(BLUE_GILL, true),
  oldLog: bark(['#6a4466', '#52304f', '#7c5478']),
  shelf: polished(['#f0b060', '#e8a452', '#f6bc70'], '#ffe0a8', '#b86a30'),
  sporeOre: ore(speckled(SOIL), ['#6affe0', '#ff8ae0', '#ffe066', '#8ab4ff']),
  ...HOUSE_TILES,
  ...MATHS_TILES,
};

const cap = (kind, gillTile, tint) => ({
  [`${kind}Cap`]: { side: `${kind}Cap`, top: `${kind}Cap`, bottom: gillTile, tint },
  [`${kind}Spot`]: { side: `${kind}Spot`, top: `${kind}Spot`, bottom: gillTile, tint },
  [`${kind}Rim`]: { side: `${kind}Rim`, top: `${kind}Cap`, bottom: gillTile, tint },
});

export const BLOCKS = {
  myc: { top: 'mycTop', side: 'mycSide', bottom: 'soil', tint: '#8e55a6' },
  moss: { top: 'moss', side: 'mossSide', bottom: 'soil', tint: '#2c9a8c' },
  soil: { all: 'soil', tint: '#4a2658' },
  glowSoil: { all: 'glowSoil', tint: '#4a2658' },
  lilacSand: { all: 'lilacSand', tint: '#d8b8e4' },
  stalk: { side: 'stalkSide', top: 'stalkEnd', tint: '#f0e0c8' },
  ...cap('red', 'gills', '#e2463c'),
  ...cap('brown', 'gills', '#b87a40'),
  ...cap('blue', 'blueGills', '#4ab4f0'),
  roofSpot: { side: 'roofSpot', top: 'roofSpot', bottom: 'gills', tint: '#e2463c' },
  oldLog: { all: 'oldLog', tint: '#6a4466' },
  shelf: { all: 'shelf', tint: '#f0b060' },
  sporeOre: { all: 'sporeOre', tint: '#8a5ab0' },
  ...HOUSE_BLOCKS,
};
