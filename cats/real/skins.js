// What each grid object looks like. A skin gives the size of one cell, the base and the thing on it,
// their colours (by row or rectangle, plain and counted), the woodwork of one row and the payoff move.
import * as THREE from 'three';
import {
  WHITE, built, box, soft, sleeperGeometry, sitterGeometry, yarn, fish, cushionGeometry, cubbyGeometry,
  dishGeometry, paneGeometry, glintGeometry, tileGeometry, pawGeometry, patchGeometry, buttonGeometry,
} from './units.js';

const col = (hex) => new THREE.Color(hex);
const pair = (a, b) => [col(a), col(b)];
const LIT = col('#ffcf33');
const WOOD = col('#c98a58');
const WOOD_DARK = col('#8f5a3a');
const CREAM = col('#fff4e2');

/** Colours alternate between two, by row (arrays) or by rectangle (areas). */
const alternate = (plain, lit = plain) => (index, marked) => {
  const colour = marked ? lit : plain;
  return Array.isArray(colour) ? colour[index % 2] : colour;
};

// Unfilled patches of a quilt are checkered; filled ones take one colour per rectangle.
const patchwork = (plain, lit) => (part, marked, checker) => (marked ? lit[part % 2] : plain[part % 2][checker % 2]);

// A row's woodwork spans its columns: xs are the cell centres, w and d one cell.
const span = (xs, w) => ({ width: xs[xs.length - 1] - xs[0] + w, middle: (xs[0] + xs[xs.length - 1]) / 2 });

const rowGeometry = (name, add) => (xs, w, d) => built(`${name}:${xs.join()}`, (kit) => add(kit, xs, w, d, span(xs, w)));

const matRow = (name, color) => rowGeometry(name, (kit, xs, w, d, { width, middle }) => {
  kit.add(soft(width + 0.05, 0.02, d + 0.002, 0.008).translate(middle, -0.005, 0), { color, outline: 0 });
});

const shelfRow = rowGeometry('shelf', (kit, xs, w, d, { width, middle }) => {
  kit.add(box(width + 0.06, 0.3, 0.045).translate(middle, -0.03, d / 2 - 0.022), { color: WOOD });
  const edges = [...xs.map((x) => x - w / 2), xs[xs.length - 1] + w / 2];
  for (const x of edges) kit.add(box(0.022, 0.18, d).translate(x, -0.09, 0), { color: WOOD_DARK, outline: 0.4 });
});

const trayRow = rowGeometry('tray', (kit, xs, w, d, { width, middle }) => {
  kit.add(soft(width + 0.14, 0.045, d - 0.03, 0.018).translate(middle, 0.012, 0), { color: WOOD });
});

const windowRow = rowGeometry('mullion', (kit, xs, w, d, { width, middle }) => {
  for (const side of [-1, 1]) kit.add(box(width + 0.03, 0.06, 0.03).translate(middle, 0.015, side * d / 2), { color: CREAM, outline: 0.5 });
  for (const x of xs) {
    for (const side of [-1, 1]) kit.add(box(0.03, 0.06, d).translate(x + side * w / 2, 0.015, 0), { color: CREAM, outline: 0.5 });
  }
});

const rest = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));

export const SKINS = {
  cushions: {
    wall: false,
    cell: [0.36, 0.36],
    base: { geometry: cushionGeometry, color: alternate(pair('#ff9d8b', '#86c6ee'), LIT) },
    item: { geometry: sleeperGeometry, y: 0.055, color: alternate(pair('#a8adc8', '#f2933f')) },
    awake: sitterGeometry,
    row: matRow('mat', col('#a8765a')),
    payoff: { hop: 0.17, flip: 0 },
  },
  shelves: {
    wall: true,
    cell: [0.36, 0.38],
    base: { geometry: cubbyGeometry, color: alternate(pair('#f3dcc4', '#ead0b6'), LIT) },
    item: { geometry: yarn, y: 0, scale: 0.86, color: alternate(pair('#ff7f9f', '#4fb2ea')) },
    row: shelfRow,
    payoff: { hop: 0.12, flip: 2 },
  },
  trays: {
    wall: false,
    cell: [0.46, 0.31],
    base: { geometry: dishGeometry, color: alternate(pair('#fff3e0', '#fff3e0'), LIT) },
    item: { geometry: fish, y: 0.11, scale: 0.72, shift: 0.025, quat: rest(0, Math.PI / 2, Math.PI / 2), color: alternate(pair('#4fb4f5', '#ff944d')) },
    row: trayRow,
    payoff: { hop: 0.22, flip: 1 },
  },
  window: {
    wall: true,
    cell: [0.35, 0.35],
    base: { geometry: paneGeometry, color: alternate(pair('#8fa6ea', '#b39be6'), col('#ffd84d')) },
    item: { geometry: glintGeometry, y: 0, color: () => WHITE },
    row: windowRow,
    payoff: { hop: 0.05, flip: 0 },
  },
  tiles: {
    wall: false,
    cell: [0.36, 0.36],
    base: { geometry: tileGeometry, color: alternate(pair('#ffd3b0', '#bcdcf6'), pair('#ff7f6b', '#3f9fe0')) },
    item: { geometry: pawGeometry, y: 0, whenMarked: true, color: () => WHITE },
    row: matRow('grout', col('#5a3d30')),
    payoff: { hop: 0.2, flip: 1 },
  },
  quilt: {
    wall: false,
    cell: [0.36, 0.36],
    base: { geometry: patchGeometry, color: patchwork([pair('#f4a9d2', '#ffd49a'), pair('#b4e29a', '#9fd8ef')], pair('#9a5ce0', '#2fa862')) },
    item: { geometry: buttonGeometry, y: 0, whenMarked: true, color: () => col('#ffd84d') },
    row: matRow('lining', col('#c9809a')),
    payoff: { hop: 0.24, flip: 0 },
  },
};
