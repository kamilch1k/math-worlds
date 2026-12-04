// The mushroom house: stalk walls, a round door made of four tiles, round windows and glow bulbs.
import { polished } from '../../engine/kit.js';

const WALL = ['#f6e6c8', '#f0deba', '#faeed4'];
const WOOD = ['#2f9a86', '#35a892', '#2a8c7a'];

const wallColor = (p, x) => (x % 5 === 2 ? '#e4cca4' : p.pick(WALL));

function houseWall(p) {
  p.each((x, y) => p.set(x, y, wallColor(p, x)));
  p.speckle(['#e4cca4'], 8);
}

// One quarter of the round door: qx and qy pick it out of a 32 x 32 picture.
const doorQuarter = (qx, qy) => (p) => {
  p.each((x, y) => {
    const X = x + qx * 16;
    const Y = y + qy * 16;
    const d = Math.hypot(X - 15.5, Y - 15.5);
    const peep = Math.hypot(X - 15.5, Y - 8.5);
    if (d > 15.5) p.set(x, y, wallColor(p, x));
    else if (d > 12.5) p.set(x, y, Math.floor(Math.atan2(Y - 15.5, X - 15.5) * 5) % 2 ? '#7a4a5a' : '#8c5a68');
    else if (peep < 2.8) p.lit(x, y, '#ffe48a');
    else if (peep < 4) p.set(x, y, '#6a3a20');
    else if (Math.hypot(X - 21, Y - 17) < 1.8) p.lit(x, y, '#ffd447');
    else p.set(x, y, X % 5 === 0 ? '#1e6a5e' : p.pick(WOOD));
  });
};

// A round window with a cross, warm light inside.
function roundWindow(p) {
  houseWall(p);
  p.each((x, y) => {
    const d = Math.hypot(x - 7.5, y - 7.5);
    if (d > 7.4) return;
    if (d > 5.2 || x === 7 || y === 7) p.set(x, y, d > 6.4 ? '#6a3a2a' : '#8c5238');
    else p.lit(x, y, d < 3 ? '#fff2b0' : '#ffc250');
  });
}

// A round puffball of light on a dark little cage.
const bulb = (core, edge) => (p) => {
  p.each((x, y) => {
    const d = Math.hypot(x - 7.5, y - 8.5);
    if (y < 2 || y > 13) p.set(x, y, '#4a2a54');
    else p.lit(x, y, d < 4 ? core : edge);
  });
};

export const HOUSE_TILES = {
  houseWall,
  doorBottomLeft: doorQuarter(0, 1),
  doorBottomRight: doorQuarter(1, 1),
  doorTopLeft: doorQuarter(0, 0),
  doorTopRight: doorQuarter(1, 0),
  roundWindow,
  pebble: polished(['#c8b4d8', '#bea8d0', '#d2c0e0'], '#ecdff6', '#7c6890'),
  tealBulb: bulb('#eafff8', '#48f0cc'),
  pinkBulb: bulb('#fff0fa', '#ff78d0'),
};

const wallBlock = (side) => ({ side, top: 'stalkEnd', tint: '#f0e0c8' });

export const HOUSE_BLOCKS = {
  houseWall: wallBlock('houseWall'),
  doorBottomLeft: wallBlock('doorBottomLeft'),
  doorBottomRight: wallBlock('doorBottomRight'),
  doorTopLeft: wallBlock('doorTopLeft'),
  doorTopRight: wallBlock('doorTopRight'),
  roundWindow: wallBlock('roundWindow'),
  tealBulb: { all: 'tealBulb', tint: '#48f0cc', size: [0.46, 0.52, 0.46] },
  pinkBulb: { all: 'pinkBulb', tint: '#ff78d0', size: [0.46, 0.52, 0.46] },
  chimney: { side: 'oldLog', top: 'soil', tint: '#6a4466', size: [0.6, 1, 0.6] },
  stalkPost: { side: 'stalkSide', top: 'stalkEnd', tint: '#f0e0c8', size: [0.24, 1, 0.24] },
  lampCap: { side: 'blueRim', top: 'blueCap', bottom: 'blueGills', tint: '#4ab4f0', size: [0.86, 0.42, 0.86] },
  pebble: { all: 'pebble', tint: '#c8b4d8', size: [0.82, 0.14, 0.82] },
};
