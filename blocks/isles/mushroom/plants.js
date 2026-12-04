// Tiny toadstools, glowing bluebell mushrooms, spore ferns and tufts, 16 x 16 sprites, y = 15 on the ground.

function toadstool(px) {
  for (let y = 9; y < 16; y++) {
    px(7, y, '#fbeed6');
    px(8, y, '#e4cca4');
  }
  for (const [y, x0, x1] of [[4, 6, 9], [5, 4, 11], [6, 3, 12], [7, 3, 12], [8, 4, 11]]) {
    for (let x = x0; x <= x1; x++) px(x, y, y === 8 ? '#f4c8b0' : '#ec4a40');
  }
  for (const [x, y] of [[6, 5], [10, 6], [5, 7], [8, 6]]) px(x, y, '#ffffff');
}

function glowcaps(px) {
  for (const [cx, top] of [[4, 8], [10, 5], [13, 11]]) {
    for (let y = top + 2; y < 16; y++) px(cx, y, '#7ac8d8');
    for (let x = cx - 1; x <= cx + 1; x++) px(x, top, '#d8ffff');
    for (let x = cx - 2; x <= cx + 2; x++) px(x, top + 1, '#4ae8ff');
  }
}

function fern(px, random) {
  for (const lean of [-1, 0, 1]) {
    const height = 6 + Math.floor(random() * 5);
    for (let i = 0; i < height; i++) px(7 + Math.round((lean * i) / 2), 15 - i, i % 3 ? '#b85ac8' : '#e08ae8');
    px(7 + Math.round((lean * height) / 2), 15 - height, '#fff09a');
  }
}

function tuft(px, random) {
  for (let i = 0; i < 6; i++) {
    const x = 3 + Math.floor(random() * 10);
    const height = 3 + Math.floor(random() * 5);
    for (let y = 0; y < height; y++) px(x, 15 - y, y > height - 3 ? '#62e8c4' : '#2c9a8c');
  }
}

export const PLANTS = {
  range: 15,
  glow: 0.45,
  sprites: [
    { draw: toadstool, chance: 0.035, size: [0.6, 1] },
    { draw: glowcaps, chance: 0.045, size: [0.6, 1.1] },
    { draw: fern, chance: 0.04, size: [0.7, 1] },
    { draw: tuft, chance: 0.11, size: [0.5, 0.8] },
  ],
  on: (column) => column.kind === 'myc' || column.kind === 'moss' || column.kind === 'plot',
};
