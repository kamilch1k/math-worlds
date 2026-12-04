import {
  speckled, coveredSide, cracked, bark, rings, planksOf, cobbleOf, bricksOf, shinglesOf, polished, patterned,
  windowOf, ore,
} from '../../engine/kit.js';

// Kept below pure white so sunlit snow still shows its grain under the bloom.
const SNOW = ['#e4eefb', '#dee9f8', '#e9f2fd'];
const SNOW_SHADE = ['#cbdcf3', '#d3e2f5'];
const ICE = ['#7cc3ea', '#6fb6e2', '#8bcdef'];
const ICE_DEEP = ['#4d93c9', '#5aa0d2'];
const ROCK = ['#5f6f8c', '#566582', '#697a97'];
const EARTH = ['#6d6470', '#625a67', '#776e79'];
const NEEDLES = ['#1f6050', '#256e58', '#1a5244'];

const snowSurface = speckled(SNOW, [[SNOW_SHADE, 10], [['#f4f9ff'], 8]]);

// Icicles of different lengths hanging under a snowy lip.
const icicled = (base, lip) => (p) => {
  base(p);
  for (let x = 0; x < 16; x++) {
    const depth = lip + (p.r() < 0.35 ? 1 : 0);
    for (let y = 0; y < depth; y++) p.set(x, y, p.pick(SNOW));
    if (x % 3 !== 1) continue;
    const length = 2 + p.int(4);
    for (let y = depth; y < depth + length; y++) p.set(x, y, y < depth + length - 1 ? '#cdeeff' : '#93d0f4');
  }
};

// Blue ice in uneven layers with white seams.
function glacier(p) {
  p.each((x, y) => {
    const band = (y + Math.floor(Math.sin(x * 0.8) * 1.3) + 16) % 16;
    const tones = band % 8 < 4 ? ICE : ICE_DEEP;
    p.set(x, y, band % 8 === 0 ? '#bfe6fb' : p.pick(tones));
  });
  p.speckle(['#d9f4ff'], 5);
}

// A frozen waterfall: vertical ribs of ice.
function iceFall(p) {
  p.each((x, y) => {
    const rib = [3, 2, 1, 0, 1, 2][(x + (y > 9 ? 1 : 0)) % 6];
    p.set(x, y, ['#6fbbe8', '#9fdbf8', '#cdefff', '#f2fcff'][rib]);
  });
  p.speckle(['#5aa6da'], 10);
}

// Smooth pond ice with skate scratches.
function pondIce(p) {
  p.fill(['#9bd9ee', '#94d3ea', '#a2def1']);
  for (const [x0, y0, step] of [[1, 12, 1], [7, 6, 1], [4, 2, -1], [10, 14, 1]]) {
    for (let i = 0; i < 5; i++) p.set(x0 + i, y0 - Math.floor(i / 2) * step, '#e6fbff');
  }
}

// Round logs lying in a wall, with pale chinking between them.
function logWall(p) {
  const shades = ['#c08350', '#ac7040', '#99602f', '#7d4a24'];
  p.each((x, y) => {
    const band = y % 5;
    const knot = band === 2 && (x + Math.floor(y / 5) * 7) % 13 === 0;
    p.set(x, y, band === 4 ? '#4a2c18' : knot ? '#5f371b' : shades[band]);
  });
  p.speckle(['#b87a48', '#8e552a'], 14);
}

// Dark needles with pale frosted tips in drooping rows.
function spruce(p) {
  p.fill(NEEDLES);
  p.each((x, y) => {
    if (y % 5 === 3 && (x + Math.floor(y / 5) * 2) % 4 < 2) p.set(x, y, '#3f9a72');
    if (y % 5 === 4 && x % 4 === 1) p.set(x, y, '#123c32');
  });
  p.speckle(['#8fd0bc'], 5);
}

// A snowy lip over spruce needles.
function spruceSnowSide(p) {
  spruce(p);
  for (let x = 0; x < 16; x++) {
    const depth = 3 + p.int(3) - (x % 5 === 0 ? 2 : 0);
    for (let y = 0; y < depth; y++) p.set(x, y, p.pick(SNOW));
  }
}

// One ice block to a face: a clear rim and two glints, so a wall of them counts block by block.
const iceUnit = patterned(
  polished(['#69bdea', '#60b3e4', '#74c5ee'], '#cdefff', '#2d6fa4'),
  (x, y) => (x + y === 9 || x + y === 11) && x < 8,
  '#c4ebfd',
);

function sprucePlank(p) {
  polished(['#a56a3c', '#9a6036', '#ae7343'], '#d49b66', '#5a3418')(p);
  for (const x of [4, 8, 12]) {
    for (let y = 2 + (x % 3); y < 14; y++) p.set(x, y, '#87522c');
  }
}

// A braced spruce crate with snow settled on its lid.
function snowCrate(p) {
  planksOf(['#c98f52', '#bb8246', '#d69c5e'], '#7d5130', '#b37840')(p);
  p.each((x, y) => {
    const frame = x < 2 || x > 13 || y > 13;
    if (frame || Math.abs(x - y) < 2) p.set(x, y, '#8a5628');
  });
  for (let x = 0; x < 16; x++) {
    const depth = 2 + ((x * 5) % 7 < 3 ? 1 : 0);
    for (let y = 0; y < depth; y++) p.set(x, y, p.pick(SNOW));
  }
}

export const TEXTURES = {
  snowTop: snowSurface,
  snowSide: icicled(speckled(EARTH, [[['#8a828c'], 10]]), 4),
  frozenEarth: cracked(EARTH, ['#4b4552', '#9fb8d8']),
  slate: cracked(ROCK, ['#3d4a66', '#44526e'], 5),
  slateSnow: coveredSide(ROCK, SNOW, SNOW_SHADE),
  glacier,
  floeTop: speckled(['#c8ecfb', '#bfe6f8', '#d2f1fd'], [[['#9fd4f0'], 12], [['#ffffff'], 6]]),
  iceFall,
  pondIce,
  deepWater: speckled(['#12456b', '#0f3c5f'], [[['#2d7ca6'], 6]]),
  spruce,
  spruceSnow: spruceSnowSide,
  spruceBark: bark(['#5b3a2a', '#47291c', '#6b4533']),
  iceSpire: patterned(polished(['#6fe0e8', '#5fd2e0', '#85ecf0'], '#d9fffd', '#2a93a8'), (x, y) => (x * 2 + y) % 9 === 0, '#c5fbf8'),
  frostOre: ore(polished(['#2d6aa8', '#275e98', '#3476b4'], '#8fd4f6', '#163c6a'), ['#7dfcc8', '#8fe6ff', '#c9a4ff', '#ff9ad8']),

  logWall,
  logEnd: rings(['#6d4122', '#5a331a'], ['#e0b077', '#bd8650']),
  cabinFloor: planksOf(['#b98250', '#ab7545', '#c38d5a'], '#6a4224', '#9c673c'),
  roofRed: shinglesOf(['#c9423f', '#b83735', '#d6504a'], { gap: '#6e1c22', corner: '#8a2528', edge: '#f07a66' }),
  cabinWindow: windowOf('#6a3f22', '#8a5630', ['#ffe39a', '#ffab3d']),
  chimneyStone: cobbleOf(['#7e8798', '#6f788a', '#8d96a6'], '#434a5a'),
  iglooBrick: bricksOf(['#d3e6fa', '#c4dbf6', '#e2f0ff'], '#7da6d6', { height: 8, shine: '#f6fbff' }),
  iglooHole: speckled(['#15233f', '#1b2c4c'], []),
  snowBall: speckled(['#e9f2fd', '#e2edfb', '#f0f7ff'], [[['#c6d9f0'], 14]]),
  coal: polished(['#232630', '#1b1d26', '#2b2f3a'], '#4a5060', '#101117'),
  carrot: speckled(['#ff8a1e', '#f57c12', '#ff9a36'], [[['#c95c05'], 8]]),
  scarf: patterned(speckled(['#e0383c', '#d22f35', '#ea464a']), (x) => x % 6 < 2, '#ffd447'),
  stick: bark(['#6e4a2a', '#553620', '#805a36']),
  icicle: speckled(['#d9f5ff', '#bfeaff', '#eefcff'], [[['#93d3f6'], 12]]),

  // What the maths objects are made of: even grain, one thing to a face.
  iceUnit,
  snowUnit: polished(['#f6faff', '#f0f7ff', '#fbfdff'], '#ffffff', '#86a8d8'),
  slateUnit: polished(['#7787a6', '#6d7d9c', '#8191b0'], '#a8b6d0', '#3d4a66'),
  frozenSoil: speckled(['#6a4a3c', '#604234', '#745242'], [[['#8f7264'], 10], [['#4a3128'], 10]]),
  packedIce: speckled(['#5ca9dd', '#539fd5', '#66b2e3'], [[['#9fd6f6'], 14]]),
  sprucePlank,
  snowCrate,
  frostPane: polished(['#ffc459', '#fbb847', '#ffd06c'], '#fff0c0', '#9a5a1e'),
};
