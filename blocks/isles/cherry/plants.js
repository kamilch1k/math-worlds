// Spring grass, plum-white blooms, azalea clumps, irises and fallen petals: 16 x 16 sprites with
// y = 15 on the ground.
const BLADES = ['#6cab45', '#84c457', '#589a38', '#a0d66c'];

function grass(px, random) {
  for (let i = 0; i < 5; i++) {
    let x = 2 + Math.floor(random() * 11);
    const height = 5 + Math.floor(random() * 6);
    for (let y = 15; y > 15 - height; y--) {
      px(x, y, BLADES[i % BLADES.length]);
      px(x + 1, y, BLADES[(i + 2) % BLADES.length]);
      if (random() < 0.2) x += random() < 0.5 ? -1 : 1;
    }
  }
}

// A rounded bush smothered in flowers.
const azalea = (bloom, light) => (px, random) => {
  for (let y = 5; y < 16; y++) {
    const half = Math.round(Math.sqrt(1 - ((y - 14) / 9.5) ** 2) * 7);
    for (let x = 8 - half; x < 8 + half; x++) {
      const roll = random();
      px(x, y, roll < 0.42 ? bloom : roll < 0.55 ? light : roll < 0.8 ? '#3f7f3a' : '#4f9244');
    }
  }
};

const iris = (px) => {
  for (const [x, top] of [[4, 8], [8, 4], [12, 9]]) {
    for (let y = top + 3; y < 16; y++) px(x, y, '#4f9244');
    for (const [dx, dy] of [[0, 0], [-1, 1], [0, 1], [1, 1], [-2, 2], [2, 2]]) px(x + dx, top + dy, '#8a6cf0');
    px(x, top + 2, '#ffe27a');
    for (let y = 12; y < 16; y++) px(x - 2 + (y % 2), y, '#6cab45');
  }
};

// Petals lying where they fell.
function fallen(px, random) {
  for (let i = 0; i < 9; i++) {
    const x = Math.floor(random() * 15);
    const y = 13 + Math.floor(random() * 3);
    px(x, y, random() < 0.5 ? '#ffc4dc' : '#ff9ec6');
    px(x + 1, y, '#ffe4ef');
  }
}

export const PLANTS = {
  range: 20,
  sprites: [
    { draw: grass, chance: 0.2, size: [0.55, 0.9] },
    { draw: fallen, chance: 0.12, size: [0.9, 1.1] },
    { draw: azalea('#ff5c9a', '#ff9ec6'), chance: 0.03, size: [0.9, 1.25] },
    { draw: azalea('#fff4f8', '#ffd2e5'), chance: 0.025, size: [0.8, 1.15] },
    { draw: iris, chance: 0.035, size: [0.8, 1.05] },
  ],
  on: (column) => column.kind === 'moss',
};
