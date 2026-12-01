import { answerText, POP, tick } from './picture.js';
import { ScalePicture, INK, inkOf } from './scale-picture.js';
import { colourMaterial } from './kit-helpers.js';
import { moveTo, popIn, popOut, after, ease } from './tween.js';

// One cell is one world unit; rects are { x, y, w, h } in cells, (x, y) the bottom-left cell, y up.
const EDGE = { thickness: 0.12, z: 0.2 };
const SIDE_LABEL = { size: 1.3, gap: 0.75 };
const COUNT_SIZE = 0.8;
const FILL = { step: 0.07, spread: 1.4 };
const TRACE = { step: 0.13, spread: 2 };
const MARKER = { scale: 0.6, z: 0.35 };
const MARGIN = { labels: 1.4, bare: 0.5 };
// The tray shrinks a long figure to fit, so side labels grow past this many cells to stay readable.
const LABEL_SPAN = 5;

// Each side of a cell: the edge from (x + a, y + b) to (x + c, y + d) going anticlockwise, and the neighbour across it.
const CELL_SIDES = [
  { a: 0, b: 0, c: 1, d: 0, nx: 0, ny: -1 },
  { a: 1, b: 0, c: 1, d: 1, nx: 1, ny: 0 },
  { a: 1, b: 1, c: 0, d: 1, nx: 0, ny: 1 },
  { a: 0, b: 1, c: 0, d: 0, nx: -1, ny: 0 },
];

const cellKey = (cx, cy) => `${cx},${cy}`;

/**
 * Cells in fill order: rect by rect, rows from the bottom, left to right. A cell covered twice
 * belongs to the first rect. The last cell of each row is marked rowEnd (its running total goes there).
 */
function cellsOf(rects) {
  const taken = new Set();
  const order = [];
  for (const rect of rects) {
    for (let cy = rect.y; cy < rect.y + rect.h; cy++) {
      const rowStart = order.length;
      for (let cx = rect.x; cx < rect.x + rect.w; cx++) {
        if (taken.has(cellKey(cx, cy))) continue;
        taken.add(cellKey(cx, cy));
        order.push({ cx, cy, tint: rect.tint ?? 'a', rowEnd: false });
      }
      if (order.length > rowStart) order[order.length - 1].rowEnd = true;
    }
  }
  return { order, has: (cx, cy) => taken.has(cellKey(cx, cy)) };
}

// The outline as unit edges in one anticlockwise loop, starting along the bottom from the lowest-left corner.
function outlineOf({ order, has }) {
  const from = new Map();
  for (const { cx, cy } of order) {
    for (const side of CELL_SIDES) {
      if (has(cx + side.nx, cy + side.ny)) continue;
      const edge = { x1: cx + side.a, y1: cy + side.b, x2: cx + side.c, y2: cy + side.d, nx: side.nx, ny: side.ny };
      from.set(cellKey(edge.x1, edge.y1), edge);
    }
  }
  const edges = [...from.values()];
  if (!edges.length) return [];
  const start = edges.reduce((best, edge) => (edge.y1 < best.y1 || (edge.y1 === best.y1 && edge.x1 < best.x1) ? edge : best));
  const loop = [];
  let edge = start;
  do {
    loop.push(edge);
    edge = from.get(cellKey(edge.x2, edge.y2));
  } while (edge && edge !== start && loop.length < edges.length);
  return loop;
}

// Straight sides of the loop: runs of edges facing the same way.
function sidesOf(loop) {
  const sides = [];
  loop.forEach((edge, i) => {
    const last = sides[sides.length - 1];
    if (last && last.nx === edge.nx && last.ny === edge.ny) {
      Object.assign(last, { x2: edge.x2, y2: edge.y2, end: i });
      return;
    }
    sides.push({ ...edge, start: i, end: i });
  });
  return sides;
}

function boxOf(loop) {
  const xs = loop.map((edge) => edge.x1);
  const ys = loop.map((edge) => edge.y1);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

const gapOf = (count, timing, speed) => Math.min(timing.step, timing.spread / Math.max(1, count)) / speed;

/**
 * Area and perimeter on a grid of kit.tile cells, with side lengths written along the sides.
 * Area: empty (dim) cells fill row by row with a running total on each row's last cell; `fill`
 * cells start filled. Perimeter: a marker walks the outline one unit at a time, lighting it and
 * writing the running total at the end of every side; `trace` (0..1) of the outline starts traced.
 * `ask: 'w' | 'h'` writes '?' for that side of the first rect until the payoff.
 */
export class ShapePicture extends ScalePicture {
  build() {
    const { rects, show } = this.spec;
    this.perimeter = show === 'perimeter';
    this.cells = cellsOf(rects);
    this.loop = outlineOf(this.cells);
    this.sides = sidesOf(this.loop);
    this.box = boxOf(this.loop);
    this.labelScale = Math.max(1, Math.max(this.box.maxX - this.box.minX, this.box.maxY - this.box.minY) / LABEL_SPAN);
    // A perimeter figure stays pale inside, so the border the marker walks is what stands out.
    this.filled = this.perimeter ? 0 : Math.min(this.spec.fill ?? 0, this.cells.order.length);
    this.traced = 0;
    this.tiles = this.cells.order.map((cell, i) => this.place(this.kit.tile(i < this.filled ? cell.tint : 'dim'), cell.cx + 0.5, cell.cy + 0.5));
    for (let i = 0; i < this.filled; i++) {
      const cell = this.cells.order[i];
      if (cell.rowEnd) this.countLabel(cell.cx + 0.5, cell.cy + 0.5, i + 1, 0);
    }
    const ink = colourMaterial(INK);
    this.edges = this.loop.map((edge) => this.bar(ink, edge.x1, edge.y1, edge.x2, edge.y2, EDGE.thickness, EDGE.z));
    this.marker = null;
    if (this.perimeter) this.buildMarker();
    this.sideSet = new Map();
    this.syncSides(this.spec);
    this.setBounds(this.boundsOf());
    return [...this.tiles, ...this.edges, ...(this.marker ? [this.marker] : [])];
  }

  buildMarker() {
    const traced = this.goal(this.spec);
    for (let i = 0; i < traced; i++) this.lightEdge(i, 0, false);
    this.traced = traced;
    const at = traced ? this.loop[traced - 1] : this.loop[0];
    this.marker = this.place(this.kit.marker(), traced ? at.x2 : at.x1, traced ? at.y2 : at.y1, MARKER.z);
    this.marker.scale.setScalar(MARKER.scale);
  }

  boundsOf() {
    const margin = this.spec.labels || this.perimeter ? MARGIN.labels * this.labelScale : MARGIN.bare;
    const { minX, maxX, minY, maxY } = this.box;
    return { minX: minX - margin, maxX: maxX + margin, minY: minY - margin, maxY: maxY + margin };
  }

  syncSides(spec, reveal = false, delay = 0) {
    if (spec.labels) this.syncLabels(this.sideSet, this.sideEntries(spec, reveal), delay);
  }

  /**
   * Perimeter: every side's length outside it. Area (and a figure with a missing side): each rect's
   * width and height on its outer sides; the asked side of the first rect is '?' until `reveal`.
   */
  sideEntries(spec, reveal) {
    const size = SIDE_LABEL.size * this.labelScale;
    const away = SIDE_LABEL.gap * this.labelScale;
    if (this.perimeter && !spec.ask) {
      return this.sides.map((side) => ({
        text: String(side.end - side.start + 1),
        colour: INK,
        x: (side.x1 + side.x2) / 2 + side.nx * away,
        y: (side.y1 + side.y2) / 2 + side.ny * away,
        size,
      }));
    }
    const { has } = this.cells;
    return spec.rects.flatMap((rect, r) => {
      const colour = spec.rects.length > 1 ? inkOf(this.kit.tints[rect.tint ?? 'a']) : INK;
      const ask = r === 0 && !reveal ? spec.ask : null;
      const xs = Array.from({ length: rect.w }, (_, i) => rect.x + i);
      const ys = Array.from({ length: rect.h }, (_, i) => rect.y + i);
      const bottomOuter = xs.every((cx) => !has(cx, rect.y - 1));
      const leftOuter = ys.every((cy) => !has(rect.x - 1, cy));
      return [
        { text: ask === 'w' ? '?' : String(rect.w), colour, x: rect.x + rect.w / 2, y: bottomOuter ? rect.y - away : rect.y + rect.h + away, size },
        { text: ask === 'h' ? '?' : String(rect.h), colour, x: leftOuter ? rect.x - away : rect.x + rect.w + away, y: rect.y + rect.h / 2, size },
      ];
    });
  }

  countLabel(x, y, count, delay) {
    this.label(String(count), 'good', x, y, COUNT_SIZE, delay, 1);
  }

  // Edge i glows; at the end of a side the running total goes in the cell just inside that corner.
  lightEdge(i, delay, animate) {
    const edge = this.loop[i];
    this.edges[i].material = colourMaterial(this.kit.tints.good, true);
    if (animate) popIn(this.tweens, this.edges[i], POP / 2);
    if (!this.sides.some((side) => side.end === i)) return;
    const x = edge.x2 - (edge.x2 - edge.x1) / 2 - edge.nx / 2;
    const y = edge.y2 - (edge.y2 - edge.y1) / 2 - edge.ny / 2;
    this.countLabel(x, y, i + 1, delay);
  }

  // Empty cells turn into their rect's colour one by one; each finished row shows the running total.
  fillTo(count, delay, speed) {
    const gap = gapOf(count - this.filled, FILL, speed);
    for (let i = this.filled; i < count; i++) {
      const cell = this.cells.order[i];
      const at = delay + (i - this.filled) * gap;
      const tile = this.place(this.kit.tile(cell.tint), cell.cx + 0.5, cell.cy + 0.5);
      popIn(this.tweens, tile, POP, at);
      popOut(this.tweens, this.tiles[i], POP / 2, at);
      this.tiles[i] = tile;
      after(this.tweens, at, () => tick(i));
      if (cell.rowEnd) this.countLabel(cell.cx + 0.5, cell.cy + 0.5, i + 1, at);
    }
    const end = delay + (count - this.filled) * gap;
    this.filled = count;
    return end;
  }

  // The marker walks the outline unit by unit, each edge lighting as it is passed.
  traceTo(count, delay, speed) {
    const time = gapOf(count - this.traced, TRACE, speed);
    for (let i = this.traced; i < count; i++) {
      const edge = this.loop[i];
      const at = delay + (i - this.traced) * time;
      moveTo(this.tweens, this.marker, edge.x2, edge.y2, MARKER.z, time, { delay: at, ease: ease.linear });
      after(this.tweens, at + time, () => {
        this.lightEdge(i, 0, true);
        tick(i);
      });
    }
    const end = delay + (count - this.traced) * time;
    this.traced = count;
    return end;
  }

  goal(spec) {
    return this.perimeter ? Math.round(Math.min(1, spec.trace ?? 0) * this.loop.length) : Math.min(spec.fill ?? 0, this.cells.order.length);
  }

  fits(spec, from = this.spec) {
    const same = JSON.stringify(spec.rects) === JSON.stringify(from.rects) && spec.show === from.show && !!spec.labels === !!from.labels;
    return same && this.goal(spec) >= this.goal(from);
  }

  changeTime(from, spec, speed) {
    const count = this.goal(spec) - this.goal(from);
    return count * gapOf(count, this.perimeter ? TRACE : FILL, speed) + POP;
  }

  apply(spec, speed) {
    if (this.perimeter) this.traceTo(this.goal(spec), 0, speed);
    else this.fillTo(this.goal(spec), 0, speed);
    this.syncSides(spec);
    this.spec = spec;
  }

  // Replays the explanation's shapes, then fills (or walks round) whatever is left, then the answer.
  payoff(problem, speed) {
    let { at, last } = this.replay(this.stepSpecs(problem), speed);
    const whole = { ...last, fill: this.cells.order.length, trace: 1 };
    if (this.goal(whole) > this.goal(last)) {
      after(this.tweens, at, () => this.apply(whole, speed));
      at += this.changeTime(last, whole, speed);
    }
    after(this.tweens, at, () => this.syncSides(this.spec, true));
    this.total(answerText(problem), at);
    return at + POP;
  }
}
