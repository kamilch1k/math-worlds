// Glowing fire blooms, ember crystals and burnt twigs, 16 x 16 sprites with y = 15 on the ground.

function bloom(px) {
  for (let y = 9; y < 16; y++) px(7 + (y % 2), y, '#6b2a22');
  for (const [x, y] of [[5, 12], [6, 13], [10, 11], [9, 12]]) px(x, y, '#8a3a26');
  for (const [x, y] of [[7, 3], [8, 4], [5, 5], [6, 5], [7, 5], [8, 5], [9, 6], [5, 6], [6, 6], [10, 5], [6, 8], [7, 8], [8, 8], [9, 8], [4, 7], [11, 7], [10, 7], [5, 7]]) px(x, y, '#ff5a1a');
  for (const [x, y] of [[7, 6], [8, 6], [6, 7], [7, 7], [8, 7], [9, 7]]) px(x, y, '#ffd447');
}

function crystals(px) {
  for (const [left, top] of [[3, 9], [7, 5], [11, 10]]) {
    for (let y = top; y < 16; y++) {
      px(left, y, y === top ? '#ffe9ff' : '#d07aff');
      px(left + 1, y, '#8a3ad0');
    }
  }
}

function twig(px, random) {
  for (let i = 0; i < 4; i++) {
    let x = 4 + Math.floor(random() * 8);
    const height = 5 + Math.floor(random() * 7);
    for (let y = 15; y > 15 - height; y--) {
      px(x, y, '#2a2024');
      if (random() < 0.3) x += random() < 0.5 ? -1 : 1;
    }
    px(x, 15 - height, '#ff7a1a');
  }
}

export const PLANTS = {
  range: 16,
  glow: 0.7,
  sprites: [
    { draw: bloom, chance: 0.05, size: [0.7, 1] },
    { draw: twig, chance: 0.07, size: [0.7, 1.1] },
    { draw: crystals, chance: 0.025, size: [0.6, 0.9] },
  ],
  on: (column) => column.kind === 'rock' || column.kind === 'plaza',
};
