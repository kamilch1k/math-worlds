// Things that stand up: a section of wall, a wall of glass windows and a stack of crates.
import { uprightGrid } from './grid.js';
import { shade, tintOf } from './parts.js';

const FOOTING = 0.14;

// A strip of stones under the thing, on its terrace.
function footing(layout, palette, depth) {
  layout.add.box(0, -0.02, 0, layout.width + 0.3, FOOTING, depth, palette.edge, { born: 0.05 });
}

function buildWall(rig, rows, cols) {
  const { palette } = rig;
  const layout = uprightGrid(rig, rows, cols, {}, ({ pieces, group, r, x, y, born, tone }) => {
    pieces.box(x, y + FOOTING, 0, 0.98, 0.98, 0.8, palette.wall[r % palette.wall.length], { group, born, tint: shade(tone), part: 'unit' });
  });
  footing(layout, palette, 1.15);
  // Dark mortar behind each row, so every joint reads as a line; it moves with its row.
  layout.rows.forEach((group, r) => {
    layout.add.box(0, r * 1.1 + FOOTING, -0.36, layout.width - 0.12, 1.1, 0.1, 'plain', { group, born: 0.1, tint: tintOf(palette.mortar), part: 'unit' });
  });
  return { ...layout, use: 'fly' };
}

function buildWindow(rig, rows, cols) {
  const { palette } = rig;
  const layout = uprightGrid(rig, rows, cols, { pitchX: 1.1, pitchY: 1.12 }, ({ pieces, group, x, y, born, tone }) => {
    const at = y + FOOTING;
    pieces.box(x, at, -0.1, 1.04, 1.06, 0.3, palette.frame, { group, born, tint: shade(tone), part: 'unit' });
    pieces.box(x, at + 0.14, 0.08, 0.76, 0.78, 0.12, palette.pane, { group, born, tint: shade(1.12), glow: 0.05, part: 'unit' });
    pieces.box(x - 0.14, at + 0.58, 0.15, 0.2, 0.2, 0.02, 'plain', { group, born, glow: 0.1, part: 'unit' });
  });
  footing(layout, palette, 0.8);
  return { ...layout, use: 'fly' };
}

function buildCrates(rig, rows, cols) {
  const { palette } = rig;
  const layout = uprightGrid(rig, rows, cols, { pitchX: 1.1, pitchY: 1.14 }, ({ pieces, group, x, y, born, tone }) => {
    pieces.box(x, y + FOOTING + 0.1, 0, 0.98, 0.96, 0.9, palette.crate, { group, born, tint: shade(tone), part: 'unit' });
  });
  // Each row of crates rests on its own pallet board.
  layout.rows.forEach((group, r) => {
    layout.add.box(0, r * 1.14 + FOOTING - 0.02, 0, layout.width + 0.1, 0.12, 1.05, 'plain', { group, born: 0.1, tint: tintOf(palette.pallet) });
  });
  footing(layout, palette, 1.2);
  return { ...layout, use: 'fly' };
}

export const WALL = { id: 'wall', build: buildWall };
export const WINDOW = { id: 'window', build: buildWindow };
export const CRATES = { id: 'crates', build: buildCrates };
