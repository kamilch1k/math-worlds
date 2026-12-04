// Desert plants as 16 x 16 sprites, y = 15 on the ground: dry grass, little round cacti in flower,
// sand lilies and dry bushes; reeds' young shoots by the water.

function tuft(px, random) {
  for (let i = 0; i < 9; i++) {
    let x = 4 + Math.floor(random() * 8);
    const height = 4 + Math.floor(random() * 6);
    for (let y = 15; y > 15 - height; y--) {
      px(x, y, y < 18 - height ? '#ffe69a' : '#c99a3c');
      if (random() < 0.25) x += x < 8 ? -1 : 1;
    }
  }
}

function barrel(px) {
  for (let y = 9; y < 16; y++) {
    const half = y === 9 || y === 15 ? 3 : 4;
    for (let x = 8 - half; x < 8 + half; x++) px(x, y, x % 3 === 0 ? '#6cc45a' : x % 3 === 1 ? '#3f9a46' : '#2f7c3a');
  }
  for (const [x, y] of [[6, 11], [9, 12], [5, 13], [10, 10]]) px(x, y, '#fff2c8');
  for (const [x, y] of [[6, 7], [7, 7], [8, 7], [9, 7], [7, 6], [8, 6], [7, 8], [8, 8]]) px(x, y, '#ff5fa2');
  px(7, 7, '#ffe066');
  px(8, 7, '#ffe066');
}

function lily(px) {
  for (let y = 10; y < 16; y++) px(8, y, '#7a9a3c');
  for (const [x, y] of [[6, 14], [5, 13], [10, 13], [11, 12]]) px(x, y, '#8aae46');
  for (const [x, y] of [[8, 6], [8, 7], [6, 8], [7, 8], [9, 8], [10, 8], [8, 9], [8, 10], [7, 7], [9, 7]]) px(x, y, '#fffaf0');
  px(8, 8, '#ffc23a');
}

function dryBush(px, random) {
  for (let i = 0; i < 6; i++) {
    let x = 8;
    const side = i % 2 ? 1 : -1;
    const height = 4 + Math.floor(random() * 6);
    for (let y = 15; y > 15 - height; y--) {
      px(x, y, y < 18 - height ? '#e8b46a' : '#a8743a');
      if (random() < 0.5) x += side;
    }
  }
}

export const PLANTS = {
  range: 17,
  sprites: [
    { draw: tuft, chance: 0.05, size: [0.6, 1] },
    { draw: barrel, chance: 0.018, size: [0.8, 1] },
    { draw: lily, chance: 0.012, size: [0.6, 0.8] },
    { draw: dryBush, chance: 0.008, size: [0.7, 0.9] },
  ],
  on: (column) => column.kind === 'dune' || column.kind === 'oasis',
};
