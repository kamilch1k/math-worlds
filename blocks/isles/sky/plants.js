// Wind grass, dandelion clocks and bluebells, 16 x 16 pixel sprites with y = 15 on the ground.
const BLADES = ['#6fd069', '#8fe582', '#52b65c', '#a9ee93'];
const STEM = '#3f9a4a';

// Tall thin blades all bent the same way by the wind.
function windGrass(px, random) {
  for (let i = 0; i < 5; i++) {
    const x = 1 + Math.floor(random() * 9);
    const height = 6 + Math.floor(random() * 7);
    for (let step = 0; step < height; step++) {
      const lean = Math.floor((step * step) / 30);
      px(x + lean, 15 - step, BLADES[i % BLADES.length]);
      px(x + lean + 1, 15 - step, BLADES[(i + 1) % BLADES.length]);
    }
  }
}

function dandelion(px, random) {
  for (let y = 7; y < 16; y++) px(7, y, STEM);
  for (let x = 3; x <= 12; x++) {
    for (let y = 1; y <= 10; y++) {
      const d = Math.hypot(x - 7.5, y - 5.5);
      if (d < 2 || (d < 4.6 && random() < 0.5)) px(x, y, d < 1.5 ? '#ffe9a0' : '#ffffff');
    }
  }
}

function bluebell(px) {
  for (let y = 4; y < 16; y++) px(7, y, STEM);
  for (const [x, y] of [[8, 4], [9, 5], [6, 7], [5, 8], [8, 9], [9, 10]]) px(x, y, STEM);
  for (const [x, y] of [[9, 6], [3, 9], [9, 11]]) {
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [2, 1], [-1, 2], [2, 2]]) px(x + dx, y + dy, dy ? '#6f8cff' : '#9db4ff');
  }
}

export const PLANTS = {
  range: 24,
  sprites: [
    { draw: windGrass, chance: 0.24, size: [0.6, 1.05] },
    { draw: dandelion, chance: 0.045, size: [0.7, 0.95] },
    { draw: bluebell, chance: 0.045, size: [0.7, 0.9] },
  ],
  on: (column) => column.kind === 'grass',
};
