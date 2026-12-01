// VizSpec checks for tools/test-math.mjs: every picture type against core/CONTRACTS.md.
// fine(ok, what) records a failure; answer is the problem's answer (the balance needs x).
const MAX_OBJECTS = 100;
const MAX_SLICES = 12;
const MAX_SHAPE_SIDE = 12;
const GRID_RANGE = 5;
const TINTS = new Set(['a', 'b', 'x', 'good', 'dim']);
const SHAPES = new Set(['round', 'bar']);
const SHOWS = new Set(['area', 'perimeter']);
const SIDES = new Set(['w', 'h']);

const within = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const tinted = (list) => list.every((g) => Number.isInteger(g.n) && g.n > 0 && TINTS.has(g.tint));

export const cellCount = (spec) => spec.rects.reduce((sum, r) => sum + r.w * r.h, 0);

const apart = (p, q) => p.x + p.w <= q.x || q.x + q.w <= p.x || p.y + p.h <= q.y || q.y + q.h <= p.y;
const overlapping = (rects) => rects.some((p, i) => rects.slice(i + 1).some((q) => !apart(p, q)));

function checkShape(spec, fine) {
  const cells = cellCount(spec);
  const sized = (r) => within(r.x, 0, MAX_SHAPE_SIDE) && within(r.y, 0, MAX_SHAPE_SIDE)
    && within(r.w, 1, MAX_SHAPE_SIDE) && within(r.h, 1, MAX_SHAPE_SIDE) && TINTS.has(r.tint);
  fine(spec.rects.length > 0 && spec.rects.every(sized), 'rects');
  fine(!overlapping(spec.rects), 'rects overlap');
  fine(SHOWS.has(spec.show) && spec.labels === true, 'show or labels');
  fine(spec.show === 'perimeter' || cells <= MAX_OBJECTS, 'too many cells');
  fine(spec.fill === undefined || within(spec.fill, 0, cells), 'fill');
  fine(spec.trace === undefined || (spec.trace >= 0 && spec.trace <= 1), 'trace');
  fine(spec.ask === undefined || SIDES.has(spec.ask), 'ask');
}

function checkLine(spec, fine) {
  const on = (value) => within(value, spec.min, spec.max);
  const chained = (hop, i) => i === 0 || hop.from === spec.hops[i - 1].to;
  fine(Number.isInteger(spec.min) && Number.isInteger(spec.max) && spec.min < 0 && spec.max > 0 && spec.zero === true, 'range');
  fine(on(spec.marker), 'marker off the line');
  fine(spec.hops.every((hop, i) => on(hop.from) && on(hop.to) && hop.from !== hop.to && TINTS.has(hop.tint) && chained(hop, i)), 'hops');
  fine(!spec.hops.length || spec.hops.at(-1).to === spec.marker, 'marker is not where the hops end');
}

function checkThermo(spec, fine) {
  const on = (value) => within(value, spec.min, spec.max);
  fine(spec.min < 0 && spec.max > 0, 'range');
  fine(on(spec.value) && (spec.from === undefined || on(spec.from)), 'value off the scale');
}

function checkCoords(spec, fine) {
  const cell = (x, y) => within(x, -GRID_RANGE, GRID_RANGE) && within(y, -GRID_RANGE, GRID_RANGE);
  fine(spec.range === GRID_RANGE, 'range');
  fine(spec.points.every((p) => cell(p.x, p.y) && TINTS.has(p.tint)), 'points');
  fine(spec.walker === undefined || cell(spec.walker.x, spec.walker.y), 'walker off the grid');
  if (!spec.path) return;
  const [x, y] = spec.path.at(-1);
  fine(spec.path.every(([px, py]) => cell(px, py)), 'path off the grid');
  fine(spec.path.every(([px, py], i) => i === 0 || px === spec.path[i - 1][0] || py === spec.path[i - 1][1]), 'path goes diagonally');
  fine(spec.walker?.x === x && spec.walker?.y === y, 'walker is not at the end of the path');
}

function checkBalance(spec, answer, fine) {
  const x = answer.value;
  const side = (p) => p.x * x + p.units - (p.minus ?? 0);
  const counts = [spec.left, spec.right].flatMap((p) => [p.x, p.units, p.minus ?? 0]);
  fine(counts.every((n) => within(n, 0, MAX_OBJECTS)), 'pan counts');
  fine(side(spec.left) === side(spec.right), 'scales are not level');
  fine(spec.xValue === undefined || spec.xValue === x, 'xValue is not the answer');
}

export function checkVizSpec(spec, answer, fine) {
  switch (spec.type) {
    case 'count':
      fine(tinted(spec.groups), 'groups');
      fine(spec.groups.reduce((sum, g) => sum + g.n, 0) <= MAX_OBJECTS, 'too many objects');
      break;
    case 'take':
      fine(Number.isInteger(spec.n) && spec.n <= MAX_OBJECTS && spec.remove >= 0 && spec.remove <= spec.n, 'counts');
      break;
    case 'array':
      fine(spec.rows >= 1 && spec.cols >= 1 && spec.rows * spec.cols <= MAX_OBJECTS, 'size');
      break;
    case 'share':
      fine(spec.n <= MAX_OBJECTS && spec.groups >= 1 && spec.n % spec.groups === 0, 'uneven share');
      fine(spec.pick === undefined || (spec.pick >= 0 && spec.pick < spec.groups), 'pick');
      break;
    case 'fraction':
      fine(SHAPES.has(spec.shape) && spec.wholes.length > 0, 'shape');
      for (const w of spec.wholes) {
        fine(Number.isInteger(w.d) && w.d >= 2 && w.d <= MAX_SLICES && tinted(w.parts), 'whole');
        fine(w.parts.reduce((sum, p) => sum + p.n, 0) <= w.d, 'more parts than slices');
      }
      break;
    case 'balance':
      checkBalance(spec, answer, fine);
      break;
    case 'shape':
      checkShape(spec, fine);
      break;
    case 'line':
      checkLine(spec, fine);
      break;
    case 'thermo':
      checkThermo(spec, fine);
      break;
    case 'coords':
      checkCoords(spec, fine);
      break;
    case 'none':
      break;
    default:
      fine(false, 'unknown type');
  }
}
