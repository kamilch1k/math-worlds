// The jungle floor: ferns, tall blades, heliconias and orchids, 16 x 16 sprites with y = 15 on the ground.
import { inRect } from '../../engine/kit.js';

const CLEARING = { x0: -7, x1: 7, z0: -8, z1: 10 };

const GREENS = ['#2f8a2c', '#46a834', '#68c43c', '#8edc4a'];

// Arching fronds from one foot, each with leaflets along it.
function fern(px, random) {
  for (const [side, reach, rise] of [[-1, 7, 7], [1, 7, 8], [-1, 4, 12], [1, 4, 11], [1, 1, 13]]) {
    const color = GREENS[Math.floor(random() * GREENS.length)];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const x = Math.round(7.5 + side * reach * t);
      const y = Math.round(15 - rise * Math.sin(t * 2.2) / Math.sin(1.57));
      px(x, y, color);
      px(x, y + 1, GREENS[0]);
      if (i % 2) px(x, y - 1, GREENS[3]);
    }
  }
}

function blades(px, random) {
  for (let i = 0; i < 7; i++) {
    let x = 2 + Math.floor(random() * 11);
    const height = 5 + Math.floor(random() * 10);
    for (let y = 15; y > 15 - height; y--) {
      px(x, y, GREENS[i % 3]);
      px(x + 1, y, GREENS[(i + 1) % 3]);
      if (random() < 0.2) x += random() < 0.5 ? -1 : 1;
    }
  }
}

// A stem of red and gold claws between two paddle leaves.
function heliconia(px) {
  for (let y = 2; y < 16; y++) px(8, y, '#2f8a2c');
  [3, 6, 9].forEach((y, i) => {
    const side = i % 2 ? -1 : 1;
    for (let k = 1; k <= 4; k++) {
      px(8 + side * k, y - (k > 2 ? k - 2 : 0), '#ff3a30');
      px(8 + side * k, y + 1 - (k > 2 ? k - 2 : 0), '#ff7a1a');
    }
    px(8 + side * 4, y - 3, '#ffe14d');
  });
  for (const side of [-1, 1]) {
    for (let k = 1; k <= 5; k++) {
      for (let y = 0; y < 3; y++) px(8 + side * k, 12 - k + y, GREENS[1 + (y % 2)]);
    }
  }
}

const orchid = (petal, lip) => (px) => {
  for (let y = 7; y < 16; y++) px(7, y, '#2f8a2c');
  for (const [x, y] of [[4, 14], [5, 14], [5, 13], [9, 13], [10, 13], [10, 12], [11, 12]]) px(x, y, '#46a834');
  for (const [x, y] of [[6, 2], [7, 2], [8, 2], [6, 3], [7, 3], [8, 3], [3, 5], [4, 5], [4, 6], [10, 5], [11, 5], [10, 6], [5, 4], [9, 4], [5, 8], [4, 8], [9, 8], [10, 8]]) px(x, y, petal);
  for (const [x, y] of [[6, 4], [7, 4], [8, 4], [6, 5], [8, 5], [7, 6]]) px(x, y, lip);
  px(7, 5, '#ffe14d');
};

export const PLANTS = {
  range: 19,
  sprites: [
    { draw: fern, chance: 0.17, size: [0.8, 1.4] },
    { draw: blades, chance: 0.16, size: [0.7, 1.2] },
    { draw: heliconia, chance: 0.022, size: [1.2, 1.6] },
    { draw: orchid('#ff5fb4', '#a8207a'), chance: 0.022, size: [0.7, 1] },
    { draw: orchid('#b47aff', '#5a2ab4'), chance: 0.018, size: [0.7, 1] },
    { draw: orchid('#ffffff', '#ffb02e'), chance: 0.015, size: [0.7, 0.9] },
  ],
  // The clearing stays calm: only a few plants where the child builds and looks.
  on: (column, x, z) => column.kind === 'moss' && (!inRect(CLEARING, x, z) || (x * 7 + z * 13) % 4 === 0),
};
