// One-square tiles for the maths objects: stalk and cap bricks, mushroom floor slabs, bark boards,
// spore baskets, dew-glass panes and dark compost. Each reads as exactly one thing.
import { polished, speckled } from '../../engine/kit.js';

// A single round fleck in the middle, so a dotted brick still counts as one.
const dotted = (base, color) => (p) => {
  base(p);
  p.each((x, y) => {
    if (Math.hypot(x - 7.5, y - 7.5) < 3.6) p.set(x, y, color);
  });
};

function barkPlank(p) {
  polished(['#c88a5a', '#bd7f50', '#d29664'], '#f0bc88', '#6e3a2a')(p);
  for (const x of [4, 8, 11]) {
    for (let y = 2 + (x % 3); y < 14 - (x % 2); y++) p.set(x, y, '#a8683e');
  }
}

// A woven basket with a little mushroom on it.
function sporeCrate(p) {
  p.each((x, y) => {
    const rim = x < 2 || y < 2 || x > 13 || y > 13;
    p.set(x, y, rim ? '#6a3a78' : (x + y) % 4 < 2 ? '#e0a860' : '#cc9250');
  });
  for (const [y, x0, x1] of [[4, 6, 9], [5, 5, 10], [6, 4, 11], [7, 4, 11]]) {
    for (let x = x0; x <= x1; x++) p.set(x, y, '#d8383c');
  }
  for (const [x, y] of [[6, 5], [9, 6]]) p.set(x, y, '#ffffff');
  for (let y = 8; y <= 11; y++) {
    p.set(7, y, '#fff2d8');
    p.set(8, y, '#fff2d8');
  }
}

export const MATHS_TILES = {
  stalkUnit: polished(['#f6e6c8', '#eedcb8', '#faeed6'], '#fffaf0', '#a8845c'),
  capUnit: dotted(polished(['#e2463c', '#d83c36', '#ea5044'], '#ff8a78', '#7a1a24'), '#fff6ee'),
  redSlab: dotted(polished(['#e8685a', '#e05e52', '#f07264'], '#ffa898', '#8a2a30'), '#ffe0d4'),
  tanSlab: dotted(polished(['#e8bc7c', '#e0b270', '#f0c688'], '#ffe4b4', '#8a5a30'), '#fff2d0'),
  barkPlank,
  sporeCrate,
  dewPane: polished(['#7ae0e8', '#6cd6e0', '#8ae8ee'], '#d8ffff', '#2a8a9c'),
  plainWood: speckled(['#7a4a6a', '#82506f', '#724464']),
  compost: speckled(['#3c2430', '#341e2a', '#462a38'], [[['#6a4450'], 14], [['#24141c'], 10]]),
  paleSpore: speckled(['#f4c4d8', '#ecb8ce', '#f8d0e2'], [[['#d08cac', '#fff0f6'], 22]]),
};
