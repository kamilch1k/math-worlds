// Jungle materials: the ground, rock and forest tiles, and the tiles of the treehouse village.
import {
  speckled, coveredSide, cobbleOf, bark, rings, planksOf, polished, lanternOf, ore, pane,
} from '../../engine/kit.js';

const MOSS = ['#4fa832', '#57b336', '#489c2e', '#5ebb3a'];
const MOSS_LIGHT = ['#96d84a', '#a8e254'];
const MOSS_DARK = ['#34862a', '#2f7a28'];
const MUD = ['#8a4a2a', '#7a3f24', '#985430', '#6c371f'];
const ROCK = ['#7f8a84', '#75807b', '#8a948d', '#6c7773'];

const moss = speckled(MOSS, [[MOSS_LIGHT, 18], [MOSS_DARK, 20]]);

// Cliff rock: level seams with moss creeping into them.
const strata = (tones, seam) => (p) => {
  p.fill(tones);
  for (let x = 0; x < 16; x++) {
    p.set(x, 5 + (x % 7 < 3 ? 1 : 0), seam);
    p.set(x, 12 - (x % 5 < 2 ? 1 : 0), seam);
  }
  p.speckle(['#a4aea4'], 8);
  p.speckle(['#58704c', '#6a8a48'], 7);
};

// Broad leaves seen from outside: a dark mass with many little blades, each with a lit tip.
const foliage = ([dark, mid, light, tip]) => (p) => {
  p.fill([dark, dark, mid]);
  for (let i = 0; i < 20; i++) {
    const x = p.int(16);
    const y = p.int(16);
    const lean = p.r() < 0.5 ? 1 : -1;
    for (let s = 0; s < 3; s++) {
      p.set(x + s * lean, y + s, s === 0 ? tip : light);
      p.set(x + s * lean + 1, y + s, mid);
    }
  }
};

const blossoms = (p) => {
  foliage(['#1f6a30', '#2c8a38', '#44a840', '#7ccc4c'])(p);
  for (const [x, y] of [[2, 3], [10, 1], [6, 8], [13, 10], [3, 12]]) {
    for (const [dx, dy] of [[1, 0], [0, 1], [2, 1], [1, 2]]) p.set(x + dx, y + dy, '#ff5fa8');
    p.set(x + 1, y + 1, '#ffe14d');
  }
};

const kapok = (p) => {
  bark(['#9a8266', '#6f5a46', '#ab9376'])(p);
  p.speckle(['#5c8c36', '#74a840'], 14);
};

// An old carved stone with moss on its shoulders.
const ruinStone = (p) => {
  polished(['#98a08c', '#8c9482', '#a2aa96'], '#bcc4ac', '#545c4c', '#c8d0b8')(p);
  p.speckle(['#7a8270'], 18);
  for (let x = 0; x < 16; x++) {
    const depth = p.int(4);
    for (let y = 0; y < depth; y++) p.set(x, y, p.pick(MOSS));
  }
};

// A smiling sun face cut into the stone; its eyes gleam at night.
function glyph(p) {
  ruinStone(p);
  const cut = '#4a5242';
  for (let i = 5; i <= 10; i++) {
    p.set(i, 4, cut);
    p.set(i, 12, cut);
    p.set(3, i - 1, cut);
    p.set(12, i - 1, cut);
  }
  for (const x of [6, 9]) p.lit(x, 7, '#5ff0c0');
  for (const [x, y] of [[6, 9], [7, 10], [8, 10], [9, 9]]) p.set(x, y, cut);
}

// Four bamboo canes side by side, with their joints at different heights.
export const canes = (p, [shine, mid, shade, gap], joint) => {
  p.each((x, y) => {
    const cane = x >> 2;
    const inner = x % 4;
    p.set(x, y, inner === 3 ? gap : inner === 0 ? shine : inner === 1 ? mid : shade);
    if (inner !== 3 && (y + cane * 5) % 11 === 0) p.set(x, y, joint);
  });
};

const BAMBOO = ['#f7e089', '#e2bf58', '#bd9238', '#6e5222'];
const wall = (p) => canes(p, BAMBOO, '#8a6a26');

const doorway = (upper) => (p) => {
  wall(p);
  p.each((x, y) => {
    const inside = x >= 3 && x <= 12 && (!upper || y >= 3 + (x < 5 || x > 10 ? 2 : 0));
    if (inside) p.set(x, y, x % 3 === 0 ? '#c4442e' : '#e0603a');
    if (inside && upper && y % 6 === 4) p.set(x, y, '#ffd447');
    if (inside && !upper && y % 6 === 1) p.set(x, y, '#ffd447');
    if ((x === 2 || x === 13) && (!upper || y > 3)) p.set(x, y, '#5c3418');
  });
};

const window = (p) => {
  wall(p);
  p.each((x, y) => {
    if (x >= 3 && x <= 12 && y >= 3 && y <= 12) p.set(x, y, '#6a3a1c');
  });
  pane(p, 4, 4, 11, 11);
  for (let i = 4; i <= 11; i++) {
    p.set(i, 7, '#6a3a1c');
    p.set(7, i, '#6a3a1c');
  }
};

const STRAW = ['#e8b84a', '#d9a63a', '#f4cc62', '#c8922e'];

const thatchTop = (p) => {
  p.fill(STRAW);
  p.each((x, y) => {
    if ((x * 3 + y) % 7 === 0) p.set(x, y, '#9a6a20');
    else if ((x * 3 + y) % 7 === 1) p.set(x, y, '#ffe08a');
  });
};

// Straw hanging in bundles, with a ragged dark fringe.
const thatchSide = (p) => {
  for (let x = 0; x < 16; x++) {
    const tone = p.pick(STRAW);
    const end = 12 + p.int(4);
    for (let y = 0; y < 16; y++) p.set(x, y, y > end ? '#6a4414' : y < 2 ? '#ffe08a' : p.r() < 0.18 ? '#a8781e' : tone);
  }
  for (let x = 0; x < 16; x++) p.set(x, 8 + (x % 3 === 0 ? 1 : 0), '#8a5c1a');
};

// Two rails and three rungs against the dark of the bark behind.
const ladder = (p) => {
  p.fill(['#3a2214', '#432818']);
  p.each((x, y) => {
    const rail = (x >= 1 && x <= 3) || (x >= 12 && x <= 14);
    const rung = y % 5 === 2 || y % 5 === 3;
    if (rail) p.set(x, y, x === 1 || x === 12 ? '#ffd592' : '#d59a50');
    else if (rung) p.set(x, y, y % 5 === 2 ? '#ffdc9c' : '#b87c38');
  });
};

const rope = (p) => {
  p.each((x, y) => p.set(x, y, ['#f4d99a', '#d8b66c', '#b08a44', '#8a682c'][(x + y) % 4]));
};

const flame = (p) => {
  p.each((x, y) => {
    const d = Math.hypot(x - 7.5, y - 10) / 9;
    p.lit(x, y, d < 0.3 ? '#fff6c0' : d < 0.6 ? '#ffb42c' : '#ff6a1a');
  });
};

const bananas = (p) => {
  p.each((x, y) => p.set(x, y, x % 4 === 3 ? '#c89a14' : x % 4 === 0 ? '#fff07a' : '#ffd42e'));
  for (let x = 0; x < 16; x++) {
    p.set(x, 15, '#6a4a14');
    p.set(x, 0, '#5c8c24');
  }
};

export const TEXTURES = {
  moss,
  mossSide: coveredSide(MUD, MOSS, MOSS_DARK, ['#b06a40']),
  litter: (p) => {
    moss(p);
    p.speckle(['#c98a2c', '#e0b040', '#a8602a'], 14);
    p.speckle(['#ff7ab8', '#ffffff'], 3);
  },
  mud: speckled(MUD, [[['#aa6a40'], 8], [['#4c2614'], 10]]),
  // The cliff's ledges: moss spilling over bare rock instead of over soil.
  ledgeSide: coveredSide(ROCK, MOSS, MOSS_DARK, ['#a4aea4']),
  rock: strata(ROCK, '#505a56'),
  rockPale: strata(['#a7ad9c', '#9ca393', '#b2b8a6'], '#737a6a'),
  rockDark: strata(['#5c6a68', '#536160', '#66746f'], '#394442'),
  mossRock: (p) => {
    strata(ROCK, '#505a56')(p);
    for (let i = 0; i < 60; i++) p.set(p.int(16), p.int(9), p.pick(MOSS));
  },
  riverSand: speckled(['#e4c98c', '#d9bc7c', '#eed59a'], [[['#a8916a', '#8a9a8a'], 16]]),
  riverBed: cobbleOf(['#7a8a6a', '#8a7a5a', '#5f7a6c', '#96865e'], '#3c4a38'),
  kapok,
  kapokTop: rings(['#7a6450', '#8c745c'], ['#e0b878', '#c89c60']),
  mossLog: (p) => {
    kapok(p);
    for (let i = 0; i < 70; i++) p.set(p.int(16), p.int(6), p.pick(MOSS));
  },
  leafDeep: foliage(['#0f4a2c', '#166038', '#1f7840', '#38984a']),
  leafMid: foliage(['#1b6028', '#257c30', '#359638', '#6cbe40']),
  leafLime: foliage(['#348028', '#48a02e', '#68bc34', '#b4e04a']),
  blossom: blossoms,
  ruin: ruinStone,
  glyph,
  amberOre: ore(polished(['#b46a24', '#a85e1c', '#c0762c'], '#ffd48a', '#6a3808'), ['#ffe14d', '#2ee6a0', '#ffe14d', '#ff5a8a', '#7fe8ff']),
  steppingStone: cobbleOf(['#c4c8b4', '#b4b8a4', '#d0d4c0'], '#6c7860'),

  trunk: (p) => {
    bark(['#8a5230', '#663a20', '#a0663c'])(p);
    for (let y = 0; y < 16; y++) {
      p.set((y >> 1) + 3, y, '#4a8a2a');
      if (y % 4 === 1) p.set((y >> 1) + 4, y, '#7cc040');
    }
  },
  trunkTop: rings(['#663a20', '#7a4828'], ['#eec488', '#d4a468']),
  deck: planksOf(['#e8a654', '#d89444', '#f4b866'], '#7a4416', '#c07c30'),
  bambooWall: wall,
  doorLow2: doorway(false),
  doorHigh2: doorway(true),
  hutWindow: window,
  thatch: thatchTop,
  thatchSide,
  ladder,
  rope,
  flame,
  bananas,
  paperLantern: lanternOf('#5c2a14', '#8a3a1c', ['#fff6c0', '#ffc43a', '#ff6a3a']),
};

const cube = (all, tint, extra) => ({ all, tint, ...extra });

export const BLOCKS = {
  moss: { side: 'mossSide', top: 'moss', bottom: 'mud', tint: '#57b336' },
  litter: { side: 'mossSide', top: 'litter', bottom: 'mud', tint: '#57b336' },
  mud: cube('mud', '#8a4a2a'),
  ledge: { side: 'ledgeSide', top: 'moss', bottom: 'rock', tint: '#57b336' },
  rock: cube('rock', '#7f8a84'),
  rockPale: cube('rockPale', '#a7ad9c'),
  rockDark: cube('rockDark', '#5c6a68'),
  mossRock: cube('mossRock', '#6a8a58'),
  riverSand: cube('riverSand', '#e4c98c'),
  riverBed: cube('riverBed', '#7a8a6a'),
  kapok: { side: 'kapok', top: 'kapokTop', tint: '#9a8266' },
  mossLog: { side: 'mossLog', top: 'kapokTop', tint: '#74a840', size: [1.06, 0.5, 0.8] },
  leafDeep: cube('leafDeep', '#1f7840', { sway: 0.7 }),
  leafMid: cube('leafMid', '#359638', { sway: 0.8 }),
  leafLime: cube('leafLime', '#68bc34', { sway: 1 }),
  blossom: cube('blossom', '#ff5fa8', { sway: 0.8 }),
  bushMid: cube('leafMid', '#359638'),
  bushLime: cube('leafLime', '#68bc34'),
  ruin: cube('ruin', '#98a08c'),
  glyph: { side: 'glyph', top: 'ruin', tint: '#98a08c' },
  amberOre: cube('amberOre', '#ffb81a'),

  trunk: { side: 'trunk', top: 'trunkTop', tint: '#8a5230' },
  root: { side: 'trunk', top: 'trunkTop', tint: '#8a5230', size: [1, 0.55, 1] },
  deck: cube('deck', '#e8a654', { size: [1, 0.34, 1] }),
  bridgePlank: cube('deck', '#e8a654', { size: [0.8, 0.16, 1] }),
  bambooWall: { side: 'bambooWall', top: 'deck', tint: '#e2bf58' },
  hutDoorLow: { side: 'doorLow2', top: 'deck', tint: '#e0603a' },
  hutDoorHigh: { side: 'doorHigh2', top: 'deck', tint: '#e0603a' },
  hutWindow: { side: 'hutWindow', top: 'deck', tint: '#e2bf58' },
  thatch: { side: 'thatchSide', top: 'thatch', tint: '#e8b84a' },
  eave: { side: 'thatchSide', top: 'thatch', tint: '#e8b84a', size: [1.04, 0.6, 1.04] },
  roofKnot: { side: 'thatchSide', top: 'thatch', tint: '#e8b84a', size: [0.7, 0.7, 0.7] },
  ladder: { side: 'ladder', top: 'deck', tint: '#d59a50', size: [0.82, 1, 0.12] },
  railPost: cube('rope', '#d8b66c', { size: [0.18, 0.8, 0.18] }),
  rail: cube('rope', '#d8b66c', { size: [1, 0.1, 0.1] }),
  hutPost: { side: 'bambooWall', top: 'deck', tint: '#e2bf58', size: [0.34, 1, 0.34] },
  paperLantern: cube('paperLantern', '#ffc43a', { size: [0.46, 0.56, 0.46] }),
  crown: cube('leafLime', '#68bc34'),
  crownDeep: cube('leafMid', '#359638'),
  crownFlower: cube('blossom', '#ff5fa8'),
  bananaBunch: cube('bananas', '#ffd42e', { size: [0.42, 0.62, 0.42] }),
  hangVine: cube('leafLime', '#68bc34', { size: [0.2, 1, 0.12] }),
  torchPole: { side: 'bambooWall', top: 'deck', tint: '#e2bf58', size: [0.2, 1, 0.2] },
  torchFire: cube('flame', '#ffb42c', { size: [0.34, 0.4, 0.34] }),
  stepStone: cube('steppingStone', '#c4c8b4', { size: [0.8, 0.09, 0.8] }),
};
