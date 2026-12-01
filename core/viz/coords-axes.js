import { INK, inkFor, signedText, textWidth } from './scale-picture.js';
import { colourMaterial } from './kit-helpers.js';

// The x and y axes of the coordinate grid: their body, numbers, 0 and letters.
const OVERHANG = 0.4;
const ARROW = 0.5;
const TICK = { length: 0.3, thickness: 0.06 };
// Axis numbers: the widest (−5) takes `fill` of a cell, up to `max`; y numbers end `gap` left of the axis.
const NUMBER = { fill: 0.85, max: 1.05, offset: 0.5, gap: 0.2 };
// The origin's 0 sits closer in and smaller, clear of both axes' −1.
const ORIGIN = { x: -0.3, y: -0.42, size: 0.8 };
// Axis letters sit beside the arrow tips (x under its arrow, y right of its arrow), saving height.
const LETTER = { size: 1.05, gap: 0.45 };
// A kit's axis cell is a tile (0.92 wide) laid one tile thickness over the floor.
const CELL = { half: 0.46, z: -0.05 };

function bars(picture, range) {
  const ink = colourMaterial(INK);
  const half = TICK.length / 2;
  const list = [
    ...picture.signedAxis(-range, range, (n) => ({ x: n, y: 0 }), OVERHANG),
    ...picture.signedAxis(-range, range, (n) => ({ x: 0, y: n }), OVERHANG),
  ];
  for (let n = -range; n <= range; n++) {
    if (n !== 0) list.push(picture.bar(ink, n, -half, n, half, TICK.thickness), picture.bar(ink, -half, n, half, n, TICK.thickness));
  }
  return list;
}

function cells(picture, range) {
  const { kit } = picture;
  const list = [picture.place(kit.origin?.() ?? kit.axisCell('x', 0), 0, 0, CELL.z)];
  for (let n = -range; n <= range; n++) {
    if (n !== 0) list.push(picture.place(kit.axisCell('x', Math.sign(n)), n, 0, CELL.z), picture.place(kit.axisCell('y', Math.sign(n)), 0, n, CELL.z));
  }
  return list;
}

/**
 * Axes for −range..range: rows of kit.axisCell (kit.origin at 0) when the kit has them, else cool /
 * warm bars with arrows and ticks. Numbers sit beside them, the 0 by the origin (on a kit's
 * origin cell) and the letters at the plus ends. Returns { parts, reach }: the meshes, and how far
 * the axes reach on the plus sides.
 */
export function buildAxes(picture, range) {
  const kitCells = Boolean(picture.kit.axisCell);
  const shift = kitCells ? CELL.half : 0;
  const size = Math.min(NUMBER.max, NUMBER.fill / textWidth(signedText(-range)));
  for (let n = -range; n <= range; n++) {
    if (n === 0) continue;
    picture.label(signedText(n), inkFor(n), n, -NUMBER.offset - shift, size);
    picture.alignedLabel(signedText(n), inkFor(n), -NUMBER.gap - shift, n, size, -1);
  }
  if (kitCells) {
    const end = range + CELL.half + LETTER.size / 2;
    picture.label('0', INK, 0, 0, ORIGIN.size);
    picture.label('x', INK, end, 0, LETTER.size);
    picture.label('y', INK, 0, end, LETTER.size);
    return { parts: cells(picture, range), reach: end + LETTER.size / 2 };
  }
  const tip = range + OVERHANG + ARROW;
  picture.label('0', INK, ORIGIN.x, ORIGIN.y, ORIGIN.size);
  picture.label('x', INK, tip - LETTER.size / 2, -LETTER.gap - LETTER.size / 3, LETTER.size);
  picture.alignedLabel('y', INK, LETTER.gap, tip - LETTER.size / 2, LETTER.size, 1);
  return { parts: bars(picture, range), reach: tip };
}
