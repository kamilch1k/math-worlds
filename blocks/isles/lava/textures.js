import {
  speckled, coveredSide, cracked, glowCracks, cobbleOf, bricksOf, bark, rings, polished, patterned, windowOf, ore,
} from '../../engine/kit.js';

const BASALT = ['#554b5c', '#4a4152', '#605568'];
const BASALT_DARK = ['#302936', '#38303f'];
const TUFF = ['#bca391', '#b09786', '#c6ae9c'];
const EMBER = ['#ff7a1a', '#ffb02e', '#ff4d1a'];
const OBSIDIAN = patterned(
  polished(['#2a1a40', '#33204d', '#211433'], '#7a55bd', '#100a1c', '#d9bcff'),
  (x, y) => (x * 2 + y) % 11 === 0,
  '#5a3a92',
);

// Sparse glowing leaves on black twigs.
function emberLeaves(p) {
  p.fill(['#5a2320', '#6b2a22', '#4a1c1c']);
  for (let i = 0; i < 38; i++) p.lit(p.int(16), p.int(16), p.pick(EMBER));
}

export const TEXTURES = {
  basalt: cracked(BASALT, BASALT_DARK, 6),
  basaltTop: cobbleOf(['#675a6a', '#5b4f60', '#726274'], '#2c2432'),
  ash: speckled(['#6b5c5c', '#625355', '#74656a'], [[['#8c7c7a'], 14], [['#473b3e'], 10]]),
  tuff: speckled(TUFF, [[['#d8c2ae'], 12], [['#92796c'], 10]]),
  tuffSide: coveredSide(BASALT, TUFF, ['#92796c', '#8a6f63']),
  magma: glowCracks(['#3b2a30', '#33232a', '#442e34'], EMBER, 3),
  obsidian: OBSIDIAN,
  emberBrick: bricksOf(['#a5362c', '#932d28', '#b44232'], '#3a1416'),
  blackBrick: bricksOf(['#4c3b4c', '#443442', '#574456'], '#1e1522', { height: 8, shine: '#715a72' }),
  emberGlass: windowOf('#3a1416', '#5a2020', ['#ffd36b', '#ff7a1a']),
  // Even grain without cracks, so the gaps between counted squares are the only lines.
  emberSoil: speckled(['#6e2f2a', '#642a26', '#7a352e'], [[['#8f4436'], 12], [['#4e1f1d'], 10]]),
  cinder: speckled(['#c8662f', '#bc5d29', '#d47035'], [[['#e5874a'], 12], [['#9c4a22'], 8]]),
  // One pane to a face, so the windows of a counting wall count as one each.
  emberPane: polished(['#ff9d2e', '#f78f22', '#ffab3c'], '#ffd98a', '#a8461a'),
  charLog: bark(['#33282b', '#221b1e', '#43353a']),
  charTop: rings(['#2a2124', '#1e181b'], ['#5a463e', '#4a3832']),
  emberLeaves,
  magmaOre: ore(OBSIDIAN, ['#ffb02e', '#ff5a1a', '#ffe14d', '#ff6ad5']),
};

export const BLOCKS = {
  basalt: { top: 'basaltTop', side: 'basalt', bottom: 'basalt', tint: '#453d4a' },
  tuff: { top: 'tuff', side: 'tuffSide', bottom: 'basalt', tint: '#bca391' },
  ash: { all: 'ash', tint: '#6b5c5c' },
  magma: { all: 'magma', tint: '#ff7a1a' },
  obsidian: { all: 'obsidian', tint: '#7a55bd' },
  emberBrick: { all: 'emberBrick', tint: '#c24a34' },
  blackBrick: { all: 'blackBrick', tint: '#715a72' },
  emberGlass: { side: 'emberGlass', top: 'emberBrick', tint: '#ffd36b' },
  charLog: { side: 'charLog', top: 'charTop', tint: '#43353a' },
  emberLeaves: { all: 'emberLeaves', sway: 0.6, tint: '#ff7a1a' },
  magmaOre: { all: 'magmaOre', tint: '#7a55bd' },
  spire: { all: 'obsidian', tint: '#7a55bd', size: [0.44, 1, 0.44] },
  step: { all: 'blackBrick', tint: '#715a72', size: [1, 0.35, 1] },
  slab: { all: 'blackBrick', tint: '#715a72', size: [0.96, 0.12, 0.96] },
  charPost: { side: 'charLog', top: 'charTop', tint: '#43353a', size: [0.22, 1, 0.22] },
};
