// Grass tufts and three kinds of flowers, 16 x 16 pixel sprites with y = 15 on the ground.
const BLADES = ['#5fb13c', '#73c84c', '#4f9c31', '#8fdc5e'];
const PETALS = [[7, 1], [8, 1], [5, 3], [6, 3], [9, 3], [10, 3], [5, 4], [10, 4], [6, 2], [9, 2], [6, 5], [9, 5], [7, 6], [8, 6]];
const FLOWER_SIZE = [0.75, 0.95];

// Blades two pixels wide, so they still read on a small screen.
function grass(px, random) {
  for (let i = 0; i < 6; i++) {
    let x = 1 + Math.floor(random() * 12);
    const height = 6 + Math.floor(random() * 8);
    for (let y = 15; y > 15 - height; y--) {
      px(x, y, BLADES[i % BLADES.length]);
      px(x + 1, y, BLADES[(i + 2) % BLADES.length]);
      if (random() < 0.2) x += random() < 0.5 ? -1 : 1;
    }
  }
}

const flower = (petal, heart) => (px) => {
  for (let y = 6; y < 16; y++) {
    px(7, y, '#3f8f2c');
    px(8, y, '#4f9c31');
  }
  for (const [x, y] of [[4, 11], [5, 11], [5, 12], [6, 12], [9, 10], [10, 10], [10, 9], [11, 9]]) px(x, y, '#55a535');
  for (const [x, y] of [...PETALS, [7, 2], [8, 2], [6, 4], [9, 4], [7, 5], [8, 5]]) px(x, y, petal);
  for (const [x, y] of [[7, 3], [8, 3], [7, 4], [8, 4]]) px(x, y, heart);
};

export const PLANTS = {
  range: 20,
  sprites: [
    { draw: grass, chance: 0.3, size: [0.7, 1.2] },
    { draw: flower('#ff5d5d', '#ffd447'), chance: 0.034, size: FLOWER_SIZE },
    { draw: flower('#ffe14d', '#e0861f'), chance: 0.033, size: FLOWER_SIZE },
    { draw: flower('#b98cff', '#fff3c4'), chance: 0.033, size: FLOWER_SIZE },
  ],
  on: (column) => column.kind !== 'sand',
};
