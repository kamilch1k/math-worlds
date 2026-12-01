import { Vector3 } from 'three';
import { INK } from './scale-picture.js';
import { colourMaterial } from './kit-helpers.js';

// The number line's own body (axis and ticks, or a world kit's cells) and its direction.
export const LINE_TOP = 0.07;
export const OVERHANG = 0.6;
const TICK = { minor: 0.32, major: 0.5, zero: 0.95, thickness: 0.07, zeroThickness: 0.13 };
// A kit's line cell is about this big; it sits just under the line (left of a vertical one).
const CELL = 0.92;

/**
 * Maps a place `along` the line and `across` it (+ is the side the hops jump on) to picture
 * coordinates. Horizontal: along is x, hops above, numbers below. Vertical (a depth gauge):
 * along is y with the negatives down, hops to the right, numbers to the left.
 */
export function lineFrame(layout) {
  const vertical = layout === 'vertical';
  return {
    vertical,
    at: vertical
      ? (along, across, out = new Vector3()) => out.set(across, along, 0)
      : (along, across, out = new Vector3()) => out.set(along, across, 0),
    // Hop sizes start at their arc in a vertical line; else they are centred over it.
    hopAlign: vertical ? 1 : 0,
  };
}

// Every whole number gets a tick (every step / 5 on long lines); labelled ones are longer, zero longest.
function ticks(picture, frame, step) {
  const { min, max, zero = true } = picture.spec;
  const every = step <= 2 ? 1 : step / 5;
  const ink = colourMaterial(INK);
  const list = [];
  for (let n = Math.ceil(min / every) * every; n <= max; n += every) {
    const isZero = zero && n === 0;
    const length = isZero ? TICK.zero : n % step === 0 ? TICK.major : TICK.minor;
    const a = frame.at(n, -length / 2);
    const b = frame.at(n, length / 2);
    list.push(picture.bar(ink, a.x, a.y, b.x, b.y, isZero ? TICK.zeroThickness : TICK.thickness));
  }
  return list;
}

/**
 * The line: one kit.lineCell(n, sign) per whole number when the world kit has them, else a cool /
 * warm axis with ticks. Returns { parts, depth }: the meshes and how far under the line they reach.
 */
export function buildLineBody(picture, frame, step) {
  const { min, max } = picture.spec;
  const { kit } = picture;
  if (!kit.lineCell) {
    const axis = picture.signedAxis(min, max, (n) => frame.at(n, 0), OVERHANG);
    return { parts: [...axis, ...ticks(picture, frame, step)], depth: TICK.zero / 2 };
  }
  const parts = [];
  for (let n = min; n <= max; n++) {
    const spot = frame.at(n, LINE_TOP - CELL / 2);
    parts.push(picture.place(kit.lineCell(n, Math.sign(n)), spot.x, spot.y));
  }
  return { parts, depth: CELL - LINE_TOP };
}
