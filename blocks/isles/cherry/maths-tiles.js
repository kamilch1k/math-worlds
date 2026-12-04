// One-square tiles for the maths objects: lacquer and plaster wall blocks, tatami mats, bamboo
// boards, tea chests, paper panes and dark garden earth. Each reads as exactly one thing.
import { polished, speckled } from '../../engine/kit.js';

const MAT = ['#c6c46e', '#bdbb65', '#cecc78'];

// A tatami mat: woven straw with a cloth border down both long sides.
function tatami(p) {
  p.each((x, y) => {
    if (x < 2 || x > 13) p.set(x, y, x === 0 || x === 15 ? '#241c40' : y % 4 === 0 ? '#e8c45a' : '#4a3c7c');
    else p.set(x, y, y % 2 ? p.pick(MAT) : '#d8d684');
    if (y === 0 || y === 15) p.set(x, y, '#3a2f60');
  });
}

// One broad split-bamboo board with a node band across its middle.
function bambooBoard(p) {
  polished(['#dcc45a', '#d4bb50', '#e4cd66'], '#f6e69a', '#8a6a22')(p);
  for (let x = 1; x < 15; x++) {
    p.set(x, 7, '#a8842c');
    p.set(x, 8, '#f6e69a');
  }
  for (const x of [4, 11]) {
    for (let y = 2; y < 6; y++) p.set(x, y, '#c4a63e');
    for (let y = 10; y < 14; y++) p.set(x, y, '#c4a63e');
  }
}

// Side of a round bamboo float: green, with pale nodes.
function bambooPole(p) {
  p.each((x, y) => {
    const node = y % 8 === 0;
    p.set(x, y, node ? '#cfe08a' : x % 8 < 2 ? '#9cc254' : x % 8 > 5 ? '#5e8a30' : '#7ca83c');
  });
}

// A wooden tea chest with a blossom stamped on it.
function teaChest(p) {
  polished(['#c2713e', '#b76836', '#cc7b46'], '#eca468', '#6e3418')(p);
  p.each((x, y) => {
    const rim = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    if (rim === 5.5) p.set(x, y, '#8c4522');
  });
  const petals = [[7, 4], [8, 4], [4, 7], [4, 8], [11, 7], [11, 8], [7, 11], [8, 11]];
  const inner = [[7, 5], [8, 5], [5, 7], [5, 8], [10, 7], [10, 8], [7, 10], [8, 10], [6, 6], [9, 6], [6, 9], [9, 9]];
  for (const [x, y] of [...petals, ...inner]) p.set(x, y, '#ffe4ee');
  for (const [x, y] of [[7, 7], [8, 7], [7, 8], [8, 8]]) p.set(x, y, '#ffb82e');
}

export const MATHS_TILES = {
  lacquerUnit: polished(['#c4372a', '#ba3125', '#ce4030'], '#f0786a', '#6e140f', '#ffd0c4'),
  plasterUnit: polished(['#f2e2c4', '#ecdab8', '#f6e8ce'], '#fff8e8', '#b08a62'),
  tatami,
  // Even all over: a stripe on an empty tray would read as one more thing.
  plainLacquer: speckled(['#a8281f', '#b02b21', '#a0251d']),
  bambooBoard,
  bambooPole,
  teaChest,
  washi: polished(['#fff4d6', '#fdefcb', '#fff8e0'], '#ffffff', '#dcb878'),
  gardenSoil: speckled(['#5c3a2c', '#533327', '#664232'], [[['#7a5240'], 14], [['#43281e'], 10]]),
  whiteGravel: speckled(['#e8e0cf', '#ddd4c0', '#f0e9da'], [[['#c4b89e', '#fbf7ee'], 24]]),
};
