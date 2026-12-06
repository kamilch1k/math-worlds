// Tiles every island has: building materials and the blocks of the 3D problem pictures.
// An island's `textures` add to these, and may repaint one by using its name.
import {
  speckled, coveredSide, cracked, bark, rings, leafy, planksOf, cobbleOf, bricksOf, shinglesOf,
  polished, patterned, windowOf, doorHalf, lanternOf,
} from './painters.js';

const STONE = ['#8f9095', '#82838a', '#9c9ca2', '#76777e'];
const STONE_DARK = ['#5f6067', '#66676e'];
const BARK = ['#6e4a2a', '#5d3d22', '#7d5733'];
const AMETHYST = patterned(polished(['#a874ea', '#9a63e0', '#b585f0'], '#ead8ff', '#5a2d99'), (x, y) => (x + y) % 6 === 0, '#8a52d4');
const DOOR = ['#5a3820', '#6e4527', '#9a6236', '#8c5830'];

// The '?' on the mystery block, 6 x 8 pixels.
const QUESTION = ['.####.', '##..##', '....##', '...##.', '..##..', '..##..', '......', '..##..'];

function question(p) {
  AMETHYST(p);
  const pixels = QUESTION.flatMap((row, dy) => [...row].flatMap((c, dx) => (c === '#' ? [[5 + dx, 4 + dy]] : [])));
  // A dark outline one pixel wide all round the white mark.
  for (const [x, y] of pixels) {
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) p.set(x + ox, y + oy, '#3b1a6e');
  }
  for (const [x, y] of pixels) p.set(x, y, '#ffffff');
}

export const COMMON_TILES = {
  dirt: speckled(['#8b5a34', '#7c4e2c', '#986640', '#6e4426'], [[STONE_DARK, 6]]),
  stone: cracked(STONE, STONE_DARK),
  sand: speckled(['#f2dca2', '#ead08e', '#f7e5b4', '#e4c784'], [[['#d4b574', '#cdae6c'], 12]]),
  gravel: speckled(['#b0a28a', '#a1937b', '#bfb29b', '#93856e'], [[STONE_DARK, 6]]),
  logSide: bark(BARK),
  logTop: rings(BARK, ['#d9b27a', '#c49a62']),
  leaves: leafy(['#3f9a3c', '#4aa845', '#368a34', '#55b44c'], ['#76cf5e', '#6cc456'], ['#2a6f2c', '#2f7a30']),
  planks: planksOf(['#c98f52', '#bb8246', '#d69c5e'], '#7d5130', '#b37840'),
  cobble: cobbleOf(STONE, '#5a5b61'),
  glass: windowOf('#8a5a32', '#a06a3c'),
  roof: shinglesOf(['#3f86a8', '#367897', '#4994b6'], { gap: '#24526a', corner: '#2c5f7a', edge: '#6fb3d2' }),
  brick: bricksOf(['#b4503a', '#a54632', '#c25d44'], '#d8c6aa'),
  stoneBrick: bricksOf(['#a3a4aa', '#95969d', '#adaeb4'], '#64656c', { height: 8, shine: '#c0c1c6' }),
  doorLow: doorHalf(false, DOOR),
  doorHigh: doorHalf(true, DOOR),
  lantern: lanternOf('#4a403a', '#2e2926', ['#fff6c8', '#ffd36b', '#ff9a3c']),
  gold: polished(['#ffd447', '#f6c22e', '#ffe070'], '#fff1a8', '#c98f1c', '#fffbe0'),
  crystal: patterned(
    polished(['#5fd3f5', '#4cc4ec', '#74def9'], '#d4f6ff', '#1f86b8'),
    (x, y) => Math.abs(x - 7.5) + Math.abs(y - 7.5) === 6,
    '#2a9fd0',
  ),
  emerald: patterned(
    polished(['#46cf63', '#3bc057', '#55db70'], '#c4f7c9', '#1f8a3a', '#f2fff0'),
    (x, y) => Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) === 4.5,
    '#2aa548',
  ),
  amethyst: AMETHYST,
  question,
  // One large brick filling a face, so a block of it counts as one.
  bigBrick(p) {
    polished(['#c2573e', '#b9503a', '#cb5f45'], '#e8957a', '#7a2e20')(p);
    p.speckle(['#a94733', '#d26a4f'], 22);
  },
  // One stone slab and one board filling a face: floors, paths and rafts count by these.
  bigStone: polished(['#a9aab1', '#9d9ea5', '#b4b5bb'], '#d6d7dc', '#66676e'),
  bigPlank(p) {
    polished(['#c98f52', '#c08748', '#d29859'], '#e9bd80', '#7d5130')(p);
    for (const x of [4, 9, 12]) {
      for (let y = 2 + (x % 3); y < 14; y++) p.set(x, y, '#b0773c');
    }
    for (const y of [2, 13]) p.set(7, y, '#5a3a1c');
  },
  farmTurf: speckled(['#609f43', '#71a948', '#69a63e', '#80ac4f'], [[['#a0bb52', '#52833c'], 21]]),
  farmTurfSide: coveredSide(['#966040', '#ab6a4a', '#875035'], ['#609f43', '#71a948', '#80ac4f'], ['#4d813e', '#588d3f'], ['#ad8260', '#775b48']),
  farmLoam: speckled(['#9e643f', '#8a593d', '#ad7048', '#9c704f'], [[['#765846', '#c08e66'], 26]]),
  farmRock: cracked(['#9a9082', '#8a8177', '#a49886', '#928578'], ['#72665c', '#827466']),
  farmFurrows(p) {
    p.each((x, y) => {
      const rim = x === 0 || y === 0 || x === 15 || y === 15;
      const colors = x % 5 < 2 ? ['#6e3f27', '#7b4829'] : ['#995b33', '#a26237', '#ac6637'];
      p.set(x, y, rim ? '#74452d' : p.pick(colors));
    });
  },
  farmWater(p) {
    p.fill(['#39b8ad', '#42bdb5', '#51c7b6']);
    for (let i = 0; i < 11; i++) {
      const x = p.int(14);
      const y = p.int(16);
      p.set(x, y, '#a9e5c7');
      p.set(x + 1, y, '#66d6c0');
    }
  },
  // White with a little grain: small things tint it any colour.
  plain: speckled(['#ffffff', '#f6f6f6', '#fcfcfc'], [[['#e8e8e8'], 14]]),
  crate(p) {
    planksOf(['#d79a55', '#c88b48', '#e0a763'], '#8a5a2e', '#bb7f3e')(p);
    p.each((x, y) => {
      const frame = x < 2 || y < 2 || x > 13 || y > 13;
      if (frame || Math.abs(x - y) < 2) p.set(x, y, frame && (x === 0 || y === 0 || x === 15 || y === 15) ? '#5a3818' : '#9a6630');
    });
  },
  snow(p) {
    polished(['#e3ebf4', '#dae4ef', '#eaf0f7'], '#ffffff', '#a9bdd6')(p);
    p.speckle(['#c6d5e6', '#cfdcea'], 14);
  },
  // The scale pictures: ice below zero, warm clay above, gold set in stone at zero, and glass.
  ice(p) {
    polished(['#9fd8f6', '#91cff2', '#acdff8'], '#e4f6ff', '#5fa8d8')(p);
    for (const [x0, y0] of [[2, 9], [8, 3], [10, 11]]) {
      for (let s = 0; s < 4; s++) p.set(x0 + s, y0 - s, '#e8f8ff');
    }
  },
  clay(p) {
    p.fill(['#f08a3c', '#e57f33', '#f5964a']);
    p.each((x, y) => {
      if (y % 5 === 4) p.set(x, y, '#c9642a');
      else if (x === 0 || x === 15 || y === 0 || y === 15) p.set(x, y, '#d06d2c');
    });
  },
  zeroStone(p) {
    p.each((x, y) => {
      const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      if (d > 5.5) p.set(x, y, d === 7.5 ? '#5f6067' : p.pick(['#a3a4aa', '#95969d', '#adaeb4']));
      else if (d === 5.5) p.set(x, y, '#4a4b52');
      else if (x + y < 9) p.set(x, y, '#ffe070');
      else if (x + y > 21) p.set(x, y, '#d6a12a');
      else p.set(x, y, p.pick(['#ffd447', '#f6c22e', '#ffe070']));
    });
    for (let i = 0; i < 3; i++) p.set(4 + i, 4, '#fffbe0');
  },
  glassPane(p) {
    p.each((x, y) => {
      const rim = x === 0 || y === 0 || x === 15 || y === 15;
      const shine = (x + y === 6 || x + y === 8) && x > 1 && y > 1;
      p.set(x, y, rim ? 'rgba(236, 250, 255, 0.95)' : shine ? 'rgba(255, 255, 255, 0.7)' : 'rgba(200, 236, 255, 0.12)');
    });
  },
};

/** Block kinds every island has (side / top / bottom tile names, puff colour, optional bottom-anchored size). */
export const COMMON_BLOCKS = {
  cobble: { all: 'cobble', tint: '#9a9aa0' },
  stone: { all: 'stone', tint: '#8f9095' },
  dirt: { all: 'dirt', tint: '#8b5a34' },
  sand: { all: 'sand', tint: '#ead08e' },
  log: { side: 'logSide', top: 'logTop', tint: '#7a5533' },
  leaves: { all: 'leaves', sway: 1, tint: '#4aa845' },
  planks: { all: 'planks', tint: '#d39a5b' },
  glass: { side: 'glass', top: 'planks', tint: '#bfe9ff' },
  doorLow: { side: 'doorLow', top: 'planks', tint: '#9a6236' },
  doorHigh: { side: 'doorHigh', top: 'planks', tint: '#9a6236' },
  roof: { all: 'roof', tint: '#4994b6' },
  brick: { all: 'brick', tint: '#b4503a' },
  stoneBrick: { all: 'stoneBrick', tint: '#a3a4aa' },
  gold: { all: 'gold', tint: '#ffd447' },
  lantern: { side: 'lantern', top: 'logTop', tint: '#ffd36b', size: [0.5, 0.6, 0.5] },
  post: { side: 'logSide', top: 'logTop', tint: '#7a5533', size: [0.22, 1, 0.22] },
  path: { all: 'gravel', tint: '#b0a28a', size: [0.96, 0.1, 0.96] },
};
