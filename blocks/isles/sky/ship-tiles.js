// The airship's own tiles and blocks: mahogany hull, striped silk, brass and thin rigging.
import { speckled, planksOf, polished, patterned, windowOf, bark } from '../../engine/kit.js';

const BRASS = ['#e8b04a', '#dca33e', '#f2bd58'];
const HULL = planksOf(['#a85a3c', '#9c5036', '#b46444'], '#5c2a1e', '#8c442e');

// Cloth with a soft fold down the middle and stitches along the hems.
const silk = (tones, fold, stitch) => (p) => {
  p.fill(tones);
  p.each((x, y) => {
    if (x === 7 || x === 8) p.set(x, y, fold);
    if ((y === 0 || y === 15) && x % 3 === 1) p.set(x, y, stitch);
  });
};

// A round brass porthole in the hull planks.
function porthole(p) {
  HULL(p);
  p.each((x, y) => {
    const d = Math.hypot(x - 7.5, y - 7.5);
    if (d < 3.6) {
      p.set(x, y, x + y < 14 ? '#cdf0ff' : '#86c8ee');
      p.glow(x, y, '#ffcf6a');
    } else if (d < 5.6) {
      p.set(x, y, x + y < 15 ? '#ffd47a' : '#c4862c');
    }
  });
}

export const SHIP_TILES = {
  hull: HULL,
  hullDark: planksOf(['#74382a', '#6a3226', '#7e4030'], '#3c1a14', '#5c2a20'),
  hullTrim: patterned(polished(['#fff0d0', '#f8e6c0', '#fff6de'], '#ffffff', '#c4862c'), (x, y) => y > 5 && y < 10, '#e8b04a'),
  porthole,
  deck: planksOf(['#e8c48a', '#dcb67c', '#f0d09a'], '#a87c4c', '#caa068'),
  cabinWindow: windowOf('#fff0d0', '#ffffff', ['#ffe7a8', '#ffbf5a']),
  cabinRoof: patterned(polished(['#2f8fae', '#2a84a2', '#379aba'], '#8fd8ea', '#175468'), (x) => x % 5 === 0, '#1f6e88'),
  brass: polished(BRASS, '#ffe3a0', '#9a661c', '#fff6d8'),
  silkRed: silk(['#f2565a', '#ea4a50', '#f86266'], '#d63a46', '#ffd0c0'),
  silkCream: silk(['#fff2d8', '#fbecca', '#fff7e4'], '#f0dcb0', '#d99a5a'),
  silkBlue: silk(['#4a86e8', '#417cde', '#5692f2'], '#3568c4', '#cfe0ff'),
  rope: bark(['#d9b27a', '#a87c4c', '#ecca94']),
  skyPath: speckled(['#d8d2ec', '#cbc4e4', '#e4dff4', '#beb6da'], [[['#ffe9a0'], 5]]),
};

export const SHIP_BLOCKS = {
  hull: { all: 'hull', tint: '#a85a3c' },
  hullDark: { all: 'hullDark', tint: '#74382a' },
  hullTrim: { side: 'hullTrim', top: 'deck', tint: '#fff0d0' },
  porthole: { side: 'porthole', top: 'hull', tint: '#a85a3c' },
  deck: { all: 'deck', tint: '#e8c48a' },
  cabinWindow: { side: 'cabinWindow', top: 'deck', tint: '#fff0d0' },
  cabinRoof: { all: 'cabinRoof', tint: '#2f8fae' },
  brass: { all: 'brass', tint: '#e8b04a' },
  silkRed: { all: 'silkRed', tint: '#f2565a' },
  silkCream: { all: 'silkCream', tint: '#fff2d8' },
  silkBlue: { all: 'silkBlue', tint: '#4a86e8' },
  rail: { all: 'rope', tint: '#d9b27a', size: [0.22, 0.6, 0.22] },
  rope: { all: 'rope', tint: '#d9b27a', size: [0.14, 1, 0.14] },
  skyPath: { all: 'skyPath', tint: '#d8d2ec', size: [0.96, 0.1, 0.96] },
};
