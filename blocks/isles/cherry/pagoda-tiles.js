// Tiles and blocks of the pagoda: vermilion tiled roofs, red lacquer pillars, cream walls,
// paper doors and round windows that glow at dusk, a stone base and gold finials.
import { speckled, bricksOf, polished } from '../../engine/kit.js';

const LACQUER = ['#a8281f', '#b52e24', '#9c231c'];
const PAPER = ['#fff1cf', '#fbe8bd'];
const PAPER_GLOW = '#ffb556';
const WOOD = '#6e2a1c';
const RIDGE = ['#8c1f1e', '#f2664a', '#d8402e', '#bb2f27'];

// Rows of round tiles running down the slope: valley, crest, flank, shade; overlaps every five rows.
function roofTile(p) {
  p.each((x, y) => {
    const tone = RIDGE[x % 4];
    p.set(x, y, y % 5 === 4 ? '#7a1a1c' : y % 5 === 0 && x % 4 === 1 ? '#ff8a66' : tone);
  });
}

// The eave's edge: the round ends of the tiles, each capped with a gold dot.
function roofEnd(p) {
  p.fill(['#7a1a1c', '#6d1619']);
  p.each((x, y) => {
    if (y < 3) p.set(x, y, y === 0 ? '#f2664a' : '#c4352a');
    if (y > 13) p.set(x, y, '#3d1416');
  });
  for (const cx of [2, 7, 12]) {
    p.each((x, y) => {
      const d = Math.hypot(x - cx - 0.5, y - 7.5);
      if (d < 2.6) p.set(x, y, d < 1.2 ? '#ffe070' : '#d8402e');
    });
  }
}

function lacquerPillar(p) {
  p.each((x, y) => p.set(x, y, x === 4 || x === 5 ? '#e0584a' : x < 2 || x > 13 ? '#7a1a16' : p.pick(LACQUER)));
}

// The frieze under a roof: a lacquer beam with gold studs.
function frieze(p) {
  p.each((x, y) => p.set(x, y, y < 2 || y > 13 ? '#5e1613' : p.pick(LACQUER)));
  for (const cx of [3, 11]) {
    for (let x = cx; x < cx + 3; x++) for (let y = 6; y < 9; y++) p.set(x, y, x === cx && y === 6 ? '#fff1a8' : '#f2bc34');
  }
}

const paper = (p, x, y) => {
  p.set(x, y, p.pick(PAPER));
  p.glow(x, y, PAPER_GLOW);
};

// A sliding paper door half: lattice above, a wooden panel at the foot of the lower one.
const shoji = (lower) => (p) => {
  p.each((x, y) => {
    const frame = x === 0 || x === 15 || x === 7 || x === 8 || (lower ? y > 14 : y < 1);
    const panel = lower && y > 9;
    const lattice = x % 4 === 3 || y % 5 === 4;
    if (frame) p.set(x, y, WOOD);
    else if (panel) p.set(x, y, y === 10 ? '#c4583c' : '#8c3524');
    else if (lattice) p.set(x, y, '#a8603c');
    else paper(p, x, y);
  });
};

// A cream wall with a round window.
function moonWindow(p) {
  p.each((x, y) => {
    const d = Math.hypot(x - 7.5, y - 7.5);
    if (d > 6.6) p.set(x, y, p.pick(['#f7ecd8', '#f2e5cd']));
    else if (d > 5) p.set(x, y, WOOD);
    else if (x === 7 || y === 7) p.set(x, y, '#a8603c');
    else paper(p, x, y);
  });
}

// A round red paper lantern with dark caps and ribs, lit from inside.
function paperLantern(p) {
  p.each((x, y) => {
    if (y < 2 || y > 13) {
      p.set(x, y, '#3a1c18');
      return;
    }
    const d = Math.abs(x - 7.5) / 8;
    const rib = y % 3 === 1;
    p.set(x, y, rib ? '#c22c22' : d < 0.3 ? '#ffb04a' : d < 0.65 ? '#ff6a34' : '#e2382a');
    p.glow(x, y, rib ? '#6a1c10' : d < 0.3 ? '#ffb040' : '#c8401c');
  });
}

export const PAGODA_TILES = {
  roofTile,
  roofEnd,
  roofUnder: speckled(['#5a2418', '#4e1f15', '#662a1c']),
  roofRidge: polished(['#5a2630', '#4e2029'], '#8c4a52', '#2e1218', '#ffd447'),
  pillar: lacquerPillar,
  frieze,
  plaster: speckled(['#f7ecd8', '#f2e5cd', '#faf1e0'], [[['#e6d6ba'], 10]]),
  shojiLow: shoji(true),
  shojiHigh: shoji(false),
  moonWindow,
  graniteBase: bricksOf(['#f0e8dc', '#e6ddd0', '#f6f0e6'], '#a89a8c', { height: 8, shine: '#fffcf4' }),
  paperLantern,
};

export const PAGODA_BLOCKS = {
  granite: { all: 'graniteBase', tint: '#d6d3d8' },
  pillar: { side: 'pillar', top: 'roofUnder', tint: '#b52e24' },
  frieze: { side: 'frieze', top: 'roofUnder', tint: '#b52e24' },
  plaster: { side: 'plaster', top: 'plaster', tint: '#f7ecd8' },
  shojiLow: { side: 'shojiLow', top: 'roofUnder', tint: '#fff1cf' },
  shojiHigh: { side: 'shojiHigh', top: 'roofUnder', tint: '#fff1cf' },
  moonWindow: { side: 'moonWindow', top: 'plaster', tint: '#f7ecd8' },
  // The roof's profile: a thin projecting eave, a full course behind it and upturned corner tips.
  eave: { side: 'roofEnd', top: 'roofTile', bottom: 'roofUnder', tint: '#d8402e', size: [1.04, 0.45, 1.04] },
  roofCourse: { side: 'roofTile', top: 'roofTile', bottom: 'roofUnder', tint: '#d8402e' },
  roofTip: { all: 'roofRidge', tint: '#5a2630', size: [0.55, 0.4, 0.55] },
  roofCurl: { all: 'gold', tint: '#ffd447', size: [0.3, 0.3, 0.3] },
  spirePost: { all: 'gold', tint: '#ffd447', size: [0.24, 1, 0.24] },
  spireRing: { all: 'gold', tint: '#ffd447', size: [0.85, 0.28, 0.85] },
  spireOrb: { all: 'gold', tint: '#ffd447', size: [0.5, 0.5, 0.5] },
  paperLantern: { side: 'paperLantern', top: 'roofRidge', tint: '#ff6a34', size: [0.55, 0.65, 0.55] },
};
