// Tiles for the maths things. Each fills a face as exactly one unit, so a child can count them.
import { speckled, polished, patterned } from '../../engine/kit.js';

// A wicker basket face: one strong rim around a soft weave.
function basket(p) {
  p.each((x, y) => {
    const rim = x < 2 || y < 2 || x > 13 || y > 13;
    const over = ((x >> 1) + (y >> 1)) % 2;
    p.set(x, y, rim ? (y < 2 || x < 2 ? '#a86a2c' : '#6e4018') : over ? '#eab566' : '#d79a4c');
  });
}

const sunDisc = (x, y) => Math.hypot(x - 7.5, y - 7.5) < 3;

export const MATHS_TILES = {
  // The cloud the things stand on, and its shaded flanks.
  cloudTop: speckled(['#eef5ff', '#e8f1ff', '#f4f9ff'], [[['#ffffff'], 14], [['#d6e6ff'], 8]]),
  cloudSide: speckled(['#c8dcff', '#bfd5fc', '#d2e3ff'], [[['#e6f0ff'], 12]]),
  dawnBrick: patterned(polished(['#ff8a6c', '#f67f62', '#ff9578'], '#ffc4ae', '#b4442e'), (x, y) => y === 4 && x < 8, '#ffb094'),
  skyTile: patterned(polished(['#58a8f0', '#4d9ce6', '#64b2f8'], '#b8e0ff', '#2563a8'), (x, y) => Math.abs(x - 7.5) + Math.abs(y - 7.5) < 4, '#9fd4ff'),
  sunTile: patterned(polished(['#ffc83e', '#f6bd32', '#ffd250'], '#fff0a8', '#b47a10'), sunDisc, '#fff09a'),
  peat: speckled(['#6a4a6e', '#5e4062', '#74547a'], [[['#8a6a90'], 10], [['#4a3050'], 8]]),
  cloudSand: speckled(['#ffe6b0', '#f8dca2', '#ffedc2'], [[['#e8c478'], 14]]),
  skyPlank: patterned(polished(['#e6a564', '#dc9a5a', '#eeb070'], '#ffd6a0', '#8a4e20'), (x, y) => y === 7 && x > 2 && x < 13, '#b8743a'),
  skyGlass: patterned(polished(['#7fe0e8', '#72d6e0', '#8ee8ee'], '#e4ffff', '#2f94a8'), (x, y) => x + y === 9 && x > 2, '#e4ffff'),
  basket,
};
