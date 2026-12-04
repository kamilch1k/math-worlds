// A raft of rows x cols planks floating in front of the island, with passengers aboard.
import { flatGrid } from './grid.js';
import { shade, tintOf } from './parts.js';

const DECK = 0.14;
// Boards lie along the raft, so each square is one board.
const PLANK = { w: 0.86, h: 0.24, d: 1.06 };
const PITCH = { x: 0.98, z: 1.26 };
const PASSENGER_SCALE = 0.65;
// Toward the back of their plank, so most of it stays in sight.
const PASSENGER_BACK = 0.3;

/** The floats under a deck and the dark boards that make the joints between its planks read. */
export function floats(add, palette, { x = 0, z = 0, width, depth, group = null, deck = palette.mortar }) {
  add.box(x, 0.04, z, width - 0.06, 0.12, depth - 0.06, 'plain', { group, tint: tintOf(deck) });
  const logs = Math.max(2, Math.round(width / 2.4) + 1);
  for (let i = 0; i < logs; i++) {
    const at = x - width / 2 + 0.3 + (i * (width - 0.6)) / (logs - 1);
    add.box(at, -0.28, z, 0.46, 0.34, depth + 0.4, palette.pontoon, { group });
  }
}

// A mast with a little sail at the back corner, behind every plank so it hides none.
function mast(add, palette, x, z) {
  add.box(x, DECK, z, 0.14, 1.5, 0.14, palette.frame, { born: 0.4 });
  add.box(x + 0.54, 0.82, z, 0.94, 0.74, 0.08, 'plain', { born: 0.5, tint: tintOf(palette.sail) });
  add.box(x + 0.54, 1.09, z + 0.05, 0.94, 0.2, 0.02, 'plain', { born: 0.5, tint: tintOf(palette.flowers[0]) });
}

// Passengers stand on the far row: at its ends, and in the middle of a long one for a third kind.
function passengers(layout, palette, rows, cols) {
  // An island with no cube pet may name no friends: its rafts sail empty.
  if (!palette.animals.length) return [];
  const columns = cols > 2 ? [0, cols - 1] : [cols - 1];
  if (cols > 4 && palette.animals.length > 2) columns.push(Math.floor((cols - 1) / 2));
  return columns.map((c, i) => ({
    parts: palette.animals[i % palette.animals.length],
    at: [(c - (cols - 1) / 2) * PITCH.x, DECK + PLANK.h, -((rows - 1) / 2) * PITCH.z - PASSENGER_BACK],
    scale: PASSENGER_SCALE,
    group: layout.rows[rows - 1],
  }));
}

function build(rig, rows, cols) {
  const { palette } = rig;
  const layout = flatGrid(rig, rows, cols, { pitchX: PITCH.x, pitchZ: PITCH.z }, ({ pieces, group, r, x, z, born, tone }) => {
    pieces.box(x, DECK, z, PLANK.w, PLANK.h, PLANK.d, palette.plank[r % palette.plank.length], { group, born, tint: shade(tone), part: 'unit' });
  });
  floats(layout.add, palette, { width: layout.width, depth: layout.depth });
  mast(layout.add, palette, -layout.width / 2 - 0.1, -layout.depth / 2 - 0.15);
  return {
    ...layout,
    view: 'water',
    ground: null,
    box: { ...layout.box, x0: layout.box.x0 - 0.2, y0: -0.2, y1: 1.7, z0: layout.box.z0 - 0.2 },
    animals: passengers(layout, palette, rows, cols),
    use: 'sail',
  };
}

export const RAFT = { id: 'raft', build };
