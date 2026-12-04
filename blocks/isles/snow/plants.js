// What pokes out of the snow: dry grass, red winter berries and little ice crystals (16 x 16, y = 15 on the ground).
const STRAW = ['#b99a64', '#a2844f', '#d3b983'];
const TWIG = '#6a4630';

function dryGrass(px, random) {
  for (let i = 0; i < 4; i++) {
    let x = 2 + Math.floor(random() * 11);
    const height = 4 + Math.floor(random() * 6);
    for (let y = 15; y > 15 - height; y--) {
      px(x, y, STRAW[i % STRAW.length]);
      px(x + 1, y, STRAW[(i + 1) % STRAW.length]);
      if (random() < 0.25) x += random() < 0.5 ? -1 : 1;
    }
    px(x, 15 - height, '#ffffff');
  }
}

function berries(px) {
  for (let y = 6; y < 16; y++) {
    px(7, y, TWIG);
    px(8, y, TWIG);
  }
  for (const [x, y] of [[5, 10], [6, 11], [4, 9], [9, 9], [10, 8], [11, 7], [6, 6], [5, 5], [9, 6], [10, 5]]) px(x, y, TWIG);
  for (const [x, y] of [[3, 7], [10, 3], [4, 3], [11, 9], [7, 3]]) {
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) px(x + dx, y + dy, '#e8333f');
    px(x, y, '#ff9a92');
  }
  for (const [x, y] of [[7, 5], [8, 5], [3, 6], [10, 2], [4, 2]]) px(x, y, '#ffffff');
}

function crystals(px) {
  const shard = (x0, top, lean) => {
    for (let y = top; y < 16; y++) {
      const x = x0 + Math.round((15 - y) * lean);
      px(x, y, '#9fe4fb');
      if (y > top + 1) px(x + 1, y, '#58b4e2');
    }
    px(x0 + Math.round((15 - top) * lean), top, '#ffffff');
  };
  shard(7, 5, 0);
  shard(4, 9, -0.3);
  shard(10, 8, 0.3);
}

export const PLANTS = {
  range: 18,
  sprites: [
    { draw: dryGrass, chance: 0.07, size: [0.6, 0.9] },
    { draw: berries, chance: 0.028, size: [0.8, 1.05] },
    { draw: crystals, chance: 0.02, size: [0.6, 0.95] },
  ],
  on: (column) => column.kind === 'snow' || column.kind === 'shelf',
};
