// Things laid out on the ground: wheat field, garden, flower bed, floor and path, one per square.
import { flatGrid } from './grid.js';
import { shade, tintOf } from './parts.js';

// A tilled square lying just over the terrace.
const SOIL = { w: 0.96, h: 0.04, d: 1.0 };

function soil({ pieces, group, x, z, born, tone }, palette) {
  pieces.box(x, SOIL.h, z, SOIL.w, 1, SOIL.d, palette.soil, { group, born, tint: shade(tone), part: 'base', shape: 'quad' });
}

function stem(spot, palette, height) {
  const { pieces, group, x, z, born } = spot;
  const tint = tintOf(palette.sprout);
  pieces.box(x, SOIL.h, z, 0.11, height, 0.11, 'plain', { group, born, tint, part: 'unit' });
  for (const side of [-1, 1]) pieces.box(x + side * 0.16, SOIL.h + height * 0.45, z, 0.26, 0.08, 0.18, 'plain', { group, born, tint, part: 'unit' });
}

// One clump of wheat to a square, so the clumps count like the squares.
function wheat(spot, palette) {
  const { pieces, group, x, z, born } = spot;
  soil(spot, palette);
  pieces.box(x, SOIL.h, z, 1, 1, 1, 'plain', { shape: 'sheaf', group, born, glow: palette.cropGlow, part: 'crop' });
}

function sprout(spot, palette) {
  const { pieces, group, r, x, z, born } = spot;
  soil(spot, palette);
  pieces.box(x, SOIL.h, z, 0.52, 0.07, 0.52, palette.soil, { group, born, tint: shade(0.55), part: 'base' });
  stem(spot, palette, 0.34);
  const tint = tintOf(palette.flowers[r % palette.flowers.length]);
  pieces.box(x, SOIL.h + 0.34, z, 0.48, 0.24, 0.48, 'plain', { group, tint, glow: palette.cropGlow, part: 'bloom' });
}

function flower(spot, palette) {
  const { pieces, group, r, x, z, born } = spot;
  soil(spot, palette);
  stem(spot, palette, 0.38);
  const tint = tintOf(palette.flowers[r % palette.flowers.length]);
  pieces.box(x, SOIL.h + 0.38, z, 0.56, 0.2, 0.56, 'plain', { group, born, tint, glow: palette.cropGlow, part: 'unit' });
  pieces.box(x, SOIL.h + 0.56, z, 0.2, 0.1, 0.2, 'plain', { group, born, tint: tintOf(palette.heart), part: 'unit' });
}

function paving({ pieces, group, r, x, z, born, tone }, palette) {
  pieces.box(x, 0, z, 0.98, 0.24, 1.02, palette.floor[r % palette.floor.length], { group, born, tint: shade(tone), part: 'unit' });
}

const flat = (id, cell, use, options = {}) => ({
  id,
  // extra: more flatGrid options (the fill-in sheet's fixed frame).
  build: (rig, rows, cols, extra) => ({ ...flatGrid(rig, rows, cols, { ...options, ...extra }, (spot) => cell(spot, rig.palette)), use }),
});

export const FIELD = flat('field', wheat, 'harvest');
export const GARDEN = flat('garden', sprout, 'bloom');
export const FLOWER_BED = flat('flowers', flower, 'fly');
export const FLOOR = flat('floor', paving, 'fly', { pitchX: 1.08, pitchZ: 1.22 });
export const PATH = flat('path', paving, 'fly', { pitchX: 1.08, pitchZ: 1.22 });
