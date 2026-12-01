// Distance between neighbouring unit centres (units are about 1 x 1 x 1).
export const STEP = 1.15;
export const ROW = 5;
export const TEN = 10;
// Extra space between the tens rods and the loose ones.
const ONES_GAP = 0.45;
// From a rod's centre to the centre of its end unit.
export const ROD_HALF = ((TEN - 1) * STEP) / 2;

/**
 * Where n counters go. Up to 10: a ten-frame, rows of 5. Over 10: tens rods lying one above
 * the other, with the ones in rows of 5 to their right. Rows run down from y = 0, or up from it
 * when `stack` is set (things piled on a pan). `tens` overrides how many rods to use (a broken
 * rod for taking away), `row` how many ones go in a row. Returns { tens: [{x, y}], ones: [{x, y}], bounds }, where a ten's
 * position is the centre of its rod and bounds include the counters' own size.
 */
export function groupSlots(n, { stack = false, tens: rods = null, row = ROW } = {}) {
  const dir = stack ? 1 : -1;
  const tens = [];
  const ones = [];
  const tenCount = rods ?? (n > TEN ? Math.floor(n / TEN) : 0);
  const oneCount = n - tenCount * TEN;
  for (let i = 0; i < tenCount; i++) tens.push({ x: ROD_HALF, y: dir * i * STEP });
  const onesX = tenCount ? TEN * STEP + ONES_GAP : 0;
  for (let i = 0; i < oneCount; i++) ones.push({ x: onesX + (i % row) * STEP, y: dir * Math.floor(i / row) * STEP });
  return { tens, ones, bounds: boundsOf([...tens.map(rodBox), ...ones.map(unitBox)]) };
}

// Where unit j of a rod sits, left to right.
export function rodUnitX(rodX, j) {
  return rodX - ROD_HALF + j * STEP;
}

/** Rows of `cols`, running down from y = 0; for grids and for piles that are dealt out. */
export function gridSlots(n, cols) {
  const slots = [];
  for (let i = 0; i < n; i++) slots.push({ x: (i % cols) * STEP, y: -Math.floor(i / cols) * STEP });
  return { slots, bounds: boundsOf(slots.map(unitBox)) };
}

function unitBox({ x, y }) {
  return { minX: x - STEP / 2, maxX: x + STEP / 2, minY: y - STEP / 2, maxY: y + STEP / 2 };
}

function rodBox({ x, y }) {
  const half = ROD_HALF + STEP / 2;
  return { minX: x - half, maxX: x + half, minY: y - STEP / 2, maxY: y + STEP / 2 };
}

export function emptyBounds() {
  return { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
}

function boundsOf(boxes) {
  const bounds = emptyBounds();
  for (const box of boxes) growBounds(bounds, box);
  if (!boxes.length) Object.assign(bounds, { minX: 0, maxX: 0, minY: 0, maxY: 0 });
  return bounds;
}

export function growBounds(bounds, box) {
  bounds.minX = Math.min(bounds.minX, box.minX);
  bounds.maxX = Math.max(bounds.maxX, box.maxX);
  bounds.minY = Math.min(bounds.minY, box.minY);
  bounds.maxY = Math.max(bounds.maxY, box.maxY);
  return bounds;
}

export function shiftBounds(bounds, dx, dy) {
  return { minX: bounds.minX + dx, maxX: bounds.maxX + dx, minY: bounds.minY + dy, maxY: bounds.maxY + dy };
}
