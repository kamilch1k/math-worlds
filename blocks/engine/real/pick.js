// Which thing a problem becomes: shapes that look natural at that size, never the same twice running.
import { WALL, WINDOW, CRATES } from './upright.js';
import { FIELD, GARDEN, FLOWER_BED, FLOOR, PATH } from './flat.js';
import { RAFT } from './raft.js';

// How well each thing suits `rows` rows of `cols`; 0 rules it out.
const SUITS = [
  [WALL, (rows, cols) => (rows >= cols ? 4 : 2.5)],
  [WINDOW, (rows, cols) => (rows <= 5 && cols <= 6 ? 2 : 0)],
  [CRATES, (rows, cols) => (rows <= 5 && cols <= 6 ? 2 : 0)],
  [FIELD, (rows, cols) => (rows * cols >= 12 ? 4 : 1.5)],
  [GARDEN, () => 2],
  [FLOWER_BED, (rows) => (rows <= 4 ? 1.5 : 0.5)],
  [FLOOR, (rows, cols) => (rows >= 2 && cols >= 2 ? 1.5 : 0)],
  // Long thin shapes make paths and rafts.
  [PATH, (rows, cols) => (rows <= 3 && cols >= 2 * rows + 1 ? 4 : 0)],
  [RAFT, (rows, cols) => {
    if (rows > 4 || cols < 2) return rows <= 6 && cols <= 6 ? 1 : 0;
    return cols >= 3 * rows ? 6 : 3;
  }],
];
const SHARES = ['seeds', 'flowers', 'planks'];

export function pickArray(rows, cols, lastId, asked) {
  const forced = SUITS.find(([theme]) => theme.id === asked);
  if (forced) return forced[0];
  const weighted = SUITS.map(([theme, suits]) => [theme, theme.id === lastId ? 0 : suits(rows, cols)]);
  let roll = Math.random() * weighted.reduce((sum, [, weight]) => sum + weight, 0);
  return weighted.find(([, weight]) => (roll -= weight) < 0)?.[0] ?? WALL;
}

export function pickShare(last, asked) {
  if (SHARES.includes(asked)) return asked;
  const others = SHARES.filter((id) => id !== last);
  return others[Math.floor(Math.random() * others.length)];
}
