import { bark, bricksOf, cobbleOf, doorHalf, leafy, lanternOf, shinglesOf, speckled, windowOf } from '../../engine/kit.js';

const LIMESTONE = ['#e7d0a6', '#f1dcb2', '#dec79d'];
const TERRACOTTA = ['#bc5846', '#a34438', '#cd6350'];
const OCHRE = ['#dca447', '#f2bd57', '#ffc96c', '#da9d36'];
const OAK = ['#775439', '#805c3d', '#6c4b35'];

export const TEXTURES = {
  harvestLime: bricksOf(LIMESTONE, '#af987a', { height: 8, shine: '#fff1ca' }),
  harvestSlab: cobbleOf(['#aba697', '#a29c89', '#bdaf9c'], '#807465'),
  harvestTimber: bark(OAK),
  harvestWall: bricksOf(TERRACOTTA, '#76392e', { height: 8, shine: '#ef8a67' }),
  harvestRoof: shinglesOf(['#42817b', '#33716e', '#50988b'], { gap: '#2a514f', corner: '#294e49', edge: '#7ac2a6' }),
  harvestWindow: windowOf('#6d4b31', '#92704a'),
  harvestDoorLow: doorHalf(false, OAK),
  harvestDoorHigh: doorHalf(true, OAK),
  harvestLantern: lanternOf('#5f4433', '#322b27', ['#fff1c2', '#ffcf78', '#e18545']),
  harvestLeaf: leafy(['#b18e46', '#be9e53', '#d4a14d', '#cc9e58'], ['#efd174', '#f3bc62'], ['#8b763d', '#9b783a']),
  harvestLeafLight: leafy(['#86a445', '#9aaf55', '#c4ba53'], ['#cfcb67', '#f4d66c'], ['#6b873d', '#7f963e']),
  harvestHay(p) {
    speckled(OCHRE, [[['#ffc968', '#ba762e'], 24]])(p);
    for (const y of [4, 11]) for (let x = 0; x < 16; x++) {
      p.set(x, y, '#87522f');
      p.set(x, y + 1, '#c2893d');
    }
  },
};

export const BLOCKS = {
  harvestLime: { all: 'harvestLime', tint: '#e7d0a6' },
  harvestWall: { all: 'harvestWall', tint: '#bc5846' },
  harvestRoof: { all: 'harvestRoof', tint: '#50988b' },
  harvestTimber: { side: 'harvestTimber', top: 'logTop', tint: '#805c3d' },
  harvestSlab: { all: 'harvestSlab', tint: '#aba697' },
  harvestGrass: { side: 'farmTurfSide', top: 'farmTurf', bottom: 'farmLoam', tint: '#71a948' },
  harvestDirt: { all: 'farmLoam', tint: '#9e643f' },
  harvestRock: { all: 'farmRock', tint: '#9a9082' },
  harvestDark: { all: 'stone', tint: '#81736b' },
  harvestField: { side: 'farmLoam', top: 'farmFurrows', tint: '#995b33' },
  harvestLeaf: { all: 'harvestLeaf', sway: 0.8, tint: '#be9e53' },
  harvestLeafLight: { all: 'harvestLeafLight', sway: 0.7, tint: '#9aaf55' },
  harvestHay: { all: 'harvestHay', tint: '#f2bd57' },
  harvestWindow: { side: 'harvestWindow', top: 'planks', tint: '#abd7ca' },
  harvestDoorLow: { side: 'harvestDoorLow', top: 'planks', tint: '#805c3d' },
  harvestDoorHigh: { side: 'harvestDoorHigh', top: 'planks', tint: '#805c3d' },
  harvestLantern: { side: 'harvestLantern', top: 'logTop', tint: '#ffcf78', size: [0.44, 0.63, 0.44] },
  harvestRail: { all: 'planks', tint: '#bb8246', size: [0.9, 0.16, 0.12] },
  harvestBridge: { all: 'bigPlank', tint: '#c98f52', size: [1, 0.32, 1] },
};

function wheat(px) {
  for (const [x, tip] of [[3, 5], [7, 1], [11, 4]]) {
    for (let y = tip + 3; y < 16; y++) {
      px(x, y, '#8d9635');
      px(x + 1, y, '#c2ac49');
    }
    for (let y = tip; y < tip + 6; y++) {
      px(x, y, '#ffda70');
      px(x + 1, y, '#eeb64a');
      if (y % 2) px(x - 1, y, '#ffe395');
    }
    px(x + 2, tip + 6, '#c2ac49');
    px(x + 3, tip + 5, '#abb64d');
  }
}

export const PLANTS = { range: 20, on: (column) => column.kind === 'field', sprites: [{ draw: wheat, chance: 1, size: [0.98, 1.27] }] };
