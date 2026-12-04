// Desert materials: rippled sand, banded sandstone cliffs, the temple's cut stone, and the
// one-to-a-face blocks the maths objects are made of.
import {
  speckled, coveredSide, cobbleOf, polished, patterned, lanternOf, ore,
} from '../../engine/kit.js';
import { GLYPHS } from './glyphs.js';

const SAND = ['#e6a95c', '#e3a458', '#e9ae62'];
const SAND_LIGHT = '#f3c47a';
const SAND_SHADE = '#d6954c';
const CREAM = ['#f6e0ae', '#f2d9a2', '#f9e6ba'];
const CREAM_EDGE = '#fff1cf';
const CREAM_JOINT = '#bf8f55';
const TERRA = ['#c4663c', '#bb5d35', '#cd7043'];
const TURQUOISE = '#1fb5ad';
const TURQUOISE_DARK = '#11807f';
const GOLD = ['#ffd447', '#f6c22e', '#ffe070'];

// Wind ripples: wavy light lines with a shadow under them, repeating across the tile.
function ripples(p) {
  p.fill(SAND);
  p.each((x, y) => {
    const wave = Math.round(1.6 * Math.sin((x / 16) * Math.PI * 2));
    const line = (y + wave + 16) % 8;
    if (line === 2 && p.r() < 0.85) p.set(x, y, SAND_LIGHT);
    if (line === 3 && p.r() < 0.8) p.set(x, y, SAND_SHADE);
  });
}

// Layered rock: bands from the top of the face down, each [height, tones].
const strata = (bands) => (p) => {
  let y = 0;
  for (const [height, tones] of bands) {
    for (let row = 0; row < height; row++, y++) {
      for (let x = 0; x < 16; x++) p.set(x, y, p.pick(tones));
    }
  }
  p.speckle([bands[0][1][0]], 10);
};

// Cut sandstone: two courses of big stones with a lit top edge.
const ashlar = (tones, edge, joint) => (p) => {
  p.fill(tones);
  p.each((x, y) => {
    const course = y < 8 ? 0 : 1;
    if (y % 8 === 7 || x === (course ? 3 : 11)) p.set(x, y, joint);
    else if (y % 8 === 0) p.set(x, y, edge);
  });
  p.speckle([joint], 5);
};

// A tile set into stone: one glazed star to a face, so a floor tile counts as one.
const mosaic = (tones, rim, star, heart) => patterned(
  polished(tones, rim, '#6a3a24'),
  (x, y) => {
    const dx = Math.abs(x - 7.5);
    const dy = Math.abs(y - 7.5);
    return Math.max(dx, dy) < 2.6 || dx + dy < 5.2;
  },
  star,
);

const withHeart = (base, color) => (p) => {
  base(p);
  for (const [x, y] of [[7, 7], [8, 7], [7, 8], [8, 8]]) p.set(x, y, color);
};

const glyphed = (base, rows, color, glow) => (p) => {
  base(p);
  rows.forEach((row, dy) => {
    [...row].forEach((letter, dx) => {
      if (letter !== '#') return;
      p.set(2 + dx, 2 + dy, color);
      if (glow) p.glow(2 + dx, 2 + dy, glow);
    });
  });
};

const CUT = ashlar(CREAM, CREAM_EDGE, CREAM_JOINT);

// A turquoise band with golden studs across cream stone.
function inlay(p) {
  CUT(p);
  for (let x = 0; x < 16; x++) {
    p.set(x, 4, '#c4663c');
    p.set(x, 11, '#c4663c');
    for (let y = 5; y < 11; y++) p.set(x, y, y === 5 ? '#4fd8cc' : y === 10 ? TURQUOISE_DARK : TURQUOISE);
  }
  for (const cx of [3, 11]) {
    for (const [dx, dy] of [[0, 7], [1, 7], [0, 8], [1, 8]]) p.lit(cx + dx, dy, dx + dy === 7 ? '#fff1a8' : '#ffcf3a');
  }
}

// The temple door: a dark opening with a warm light inside and a cream frame.
function doorway(upper) {
  return (p) => {
    p.each((x, y) => {
      const frame = x < 2 || x > 13 || (upper && y < 3);
      if (frame) {
        p.set(x, y, x === 0 || x === 15 || y === 0 ? CREAM_JOINT : CREAM[1]);
        return;
      }
      const deep = upper && y < 6 ? '#2c1622' : '#3d1f26';
      p.set(x, y, deep);
      if (!upper && y > 9) p.lit(x, y, y > 12 ? '#ffb648' : '#a8562c');
    });
    if (upper) for (let x = 2; x < 14; x++) p.set(x, 3, x % 3 ? TURQUOISE : '#ffd447');
  };
}

// A palm trunk seen from the side: stacked rings of old leaf bases.
function palmWood(p) {
  p.each((x, y) => {
    const notch = (y + (x % 8 < 4 ? 0 : 2)) % 4;
    p.set(x, y, notch === 3 ? '#5a3418' : notch === 0 ? '#b57a42' : p.pick(['#925c2e', '#9c6434']));
  });
}

// One split palm trunk to a face, its grain along the board and a rope lashing at each end.
function palmPlank(p) {
  p.each((x, y) => {
    const grain = ['#d79a58', '#c98c4c', '#dfa563', '#bd8044'][(x >> 1) % 4];
    p.set(x, y, x === 0 ? '#f0c282' : x === 15 ? '#8c5426' : p.r() < 0.08 ? '#a86c34' : grain);
    if (y === 2 || y === 13) p.set(x, y, x % 3 ? '#f6e2b0' : '#c8a868');
    if (y === 3 || y === 14) p.set(x, y, '#8c5426');
  });
}

// A bundle of dry reeds tied twice: the floats under the rafts.
function reeds(p) {
  p.each((x, y) => p.set(x, y, ['#d8b24e', '#b98f36', '#eaca6a', '#a37a2c'][x % 4]));
  p.each((x, y) => {
    if (y === 3 || y === 12) p.set(x, y, '#7a3f22');
    if (y === 4 || y === 13) p.set(x, y, '#5a2c18');
  });
}

// A woven basket, one to a face.
function basket(p) {
  p.each((x, y) => {
    const over = ((x >> 1) + (y >> 1)) % 2;
    p.set(x, y, over ? '#d79a4e' : '#b4742f');
    if (y < 3) p.set(x, y, y === 1 ? '#f0c276' : '#8a5222');
    if (x === 0 || x === 15 || y === 15) p.set(x, y, '#6e3c16');
  });
  for (let x = 1; x < 15; x++) p.set(x, 8, x % 2 ? TURQUOISE : '#c4463c');
}

// Dark watered earth with no furrows or cracks, so only the gaps between squares divide them.
const oasisSoil = speckled(['#6e4126', '#643a22', '#78482b'], [[['#8c5a34'], 12], [['#4e2c18'], 10]]);

function capstone(p) {
  polished(GOLD, '#fff3b0', '#c88d18', '#fffbe0')(p);
  p.each((x, y) => {
    const d = Math.abs(x - 7.5) + Math.abs(y - 7.5);
    if (d < 4) p.lit(x, y, d < 2 ? '#fffbe0' : '#ffcf3a');
  });
}

export const TEXTURES = {
  dune: ripples,
  strataCream: strata([[3, ['#f4cd88', '#efc580']], [4, ['#e9b56e', '#e4ad66']], [2, ['#c9814a']], [5, ['#f0c27c', '#ebbb74']], [2, ['#d99a58']]]),
  strataOrange: strata([[2, ['#f0a860']], [5, ['#da7c3e', '#d37538']], [3, ['#e8944e', '#e28d48']], [2, ['#b4592e']], [4, ['#d8783c', '#d07036']]]),
  strataRed: strata([[4, ['#b8533a', '#b04c34']], [2, ['#d87c52']], [6, ['#a9462f', '#a23f2a']], [2, ['#8c3426']], [2, ['#b8533a']]]),
  duneSide: coveredSide(['#d58a48', '#cc8242', '#dc934e'], SAND, [SAND_SHADE], ['#b86c36']),
  court: polished(['#c68e68', '#bf8762', '#cd9770'], '#dcac84', '#935e40', '#dcac84'),
  oasisTop: speckled(['#6db44a', '#7cc252', '#5fa642'], [[['#a6d860'], 14], [['#e6b062'], 22]]),
  oasisSide: coveredSide(['#b9743c', '#ad6a35', '#c47e44'], ['#6db44a', '#7cc252'], ['#5fa642']),
  pondBed: cobbleOf(['#c9a56a', '#b8945c', '#d6b478'], '#8a6a40'),
  // The temple.
  ashlar: CUT,
  terraStone: ashlar(TERRA, '#e58a58', '#8c3c22'),
  inlay,
  carvedSun: glyphed(polished(CREAM, CREAM_EDGE, CREAM_JOINT), GLYPHS.sun, '#c4663c', '#ff9a3c'),
  carvedCamel: glyphed(polished(CREAM, CREAM_EDGE, CREAM_JOINT), GLYPHS.camel, TURQUOISE_DARK, '#1f8f88'),
  carvedPalm: glyphed(polished(CREAM, CREAM_EDGE, CREAM_JOINT), GLYPHS.palm, '#a9502e', null),
  templeDoor: doorway(false),
  templeDoorTop: doorway(true),
  capstone,
  brazier: lanternOf('#7a4a1e', '#a8682a', ['#fff3c0', '#ffbf3a', '#ff6a1a']),
  // Maths objects: one unit to a face.
  bigSandstone: polished(['#f4d99e', '#efd294', '#f7dfa8'], '#fff0c8', '#a9743c'),
  bigTerra: polished(['#cf6a3e', '#c66238', '#d77446'], '#f09866', '#7a321e'),
  mosaicTurq: withHeart(mosaic(['#f3dca8', '#eed5a0', '#f6e2b2'], '#fff1cf', TURQUOISE, '#ffd447'), '#ffd447'),
  mosaicTerra: withHeart(mosaic(['#f3dca8', '#eed5a0', '#f6e2b2'], '#fff1cf', '#cf5a34', '#fff1cf'), '#fff1cf'),
  palmPlank,
  palmWood,
  palmEnd: patterned(polished(['#c4864a', '#bb7e44'], '#e8b676', '#6e3e1a'), (x, y) => Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) % 3 < 1, '#925c2e'),
  reeds,
  basket,
  lapis: polished(['#2ec4c0', '#28b6b6', '#38d0ca'], '#bdf6ee', '#12706e'),
  oasisSoil,
  redSoil: speckled(['#c25c38', '#b85432', '#cb6640'], [[['#dc7c50'], 12], [['#92401f'], 10]]),
  scarabOre: ore(ashlar(CREAM, CREAM_EDGE, CREAM_JOINT), ['#2ee6d0', '#ff5a8a', '#ffd447', '#8a7dff']),
};

const all = (tile, tint, extra) => ({ all: tile, tint, ...extra });

export const BLOCKS = {
  dune: { top: 'dune', side: 'duneSide', bottom: 'duneSide', tint: '#e6a95c' },
  strataCream: all('strataCream', '#efc580'),
  strataOrange: all('strataOrange', '#da7c3e'),
  strataRed: all('strataRed', '#b04c34'),
  court: { top: 'court', side: 'strataOrange', bottom: 'strataOrange', tint: '#c68e68' },
  oasis: { top: 'oasisTop', side: 'oasisSide', bottom: 'duneSide', tint: '#7cc252' },
  pondBed: all('pondBed', '#c9a56a'),
  // Temple blocks.
  ashlar: all('ashlar', '#f4dca6'),
  terra: all('terraStone', '#c4663c'),
  inlay: all('inlay', '#1fb5ad'),
  carvedSun: { side: 'carvedSun', top: 'ashlar', bottom: 'ashlar', tint: '#f4dca6' },
  carvedCamel: { side: 'carvedCamel', top: 'ashlar', bottom: 'ashlar', tint: '#f4dca6' },
  carvedPalm: { side: 'carvedPalm', top: 'ashlar', bottom: 'ashlar', tint: '#f4dca6' },
  door: { side: 'templeDoor', top: 'ashlar', bottom: 'ashlar', tint: '#c9935a' },
  doorTop: { side: 'templeDoorTop', top: 'ashlar', bottom: 'ashlar', tint: '#c9935a' },
  stair: { all: 'ashlar', tint: '#f4dca6', size: [1, 0.5, 1] },
  column: { side: 'carvedPalm', top: 'ashlar', bottom: 'ashlar', tint: '#f4dca6', size: [0.5, 1, 0.5] },
  gildedSlab: { all: 'gold', tint: '#ffd447', size: [1, 0.45, 1] },
  gildedCap: { all: 'capstone', tint: '#ffd447', size: [0.6, 0.6, 0.6] },
  capCube: { all: 'capstone', tint: '#ffd447', size: [1.3, 0.9, 1.3] },
  gildedTip: { all: 'capstone', tint: '#fff1a8', size: [0.55, 0.85, 0.55] },
  obelisk: { side: 'carvedCamel', top: 'ashlar', bottom: 'ashlar', tint: '#f4dca6', size: [0.56, 1, 0.56] },
  obeliskTip: { all: 'capstone', tint: '#ffd447', size: [0.4, 0.55, 0.4] },
  brazier: { side: 'brazier', top: 'brazier', bottom: 'terraStone', tint: '#ffbf3a', size: [0.56, 0.5, 0.56] },
  pedestal: { all: 'terraStone', tint: '#c4663c', size: [0.4, 0.8, 0.4] },
  pathStone: { all: 'ashlar', tint: '#f4dca6', size: [0.96, 0.1, 0.96] },
  scarabOre: all('scarabOre', '#2ee6d0'),
};
