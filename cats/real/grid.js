// Rows of countable cells: an array (rows × cols) or an area figure of one or two rectangles.
// Cells are counted row by row; each finished row writes its running total beside it.
import * as THREE from 'three';
import { Model, COLOURS, place, arc, clamp01, mix, outBack } from './model.js';
import { SKINS } from './skins.js';
import { built, box } from './units.js';

// Arrays get a breath after every fifth row and column, as on a ten-frame.
const FIVE_GAP = 0.09;
// Rows set apart for "and one more group".
const APART_GAP = 0.24;
// A number's sprite is about twice as tall as its digits.
const LABEL = 0.4;
const TOTAL_LABEL = 0.7;
const ROW_STAGGER = { hint: 0.45, step: 0.16, solved: 0.05, reveal: 0.22 };
const CELL_STAGGER = 0.025;
const HOP_TIME = 0.5;
const DROP = { time: 0.4, height: 0.5, stagger: 0.035 };
const COUNTED_LIFT = 0.018;
const SPARKS = 7;

const at = new THREE.Vector3();
const spin = new THREE.Quaternion();
const turned = new THREE.Quaternion();
const RIGHT = new THREE.Vector3(1, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);

const centres = (count, size, fives) => Array.from({ length: count }, (_, i) => (i + 0.5) * size + (fives ? Math.floor(i / 5) * FIVE_GAP : 0));

// One segment per row of every rectangle, in counting order; `line` is the row on the board, 0 at the back.
function segmentsOf(spec) {
  if (spec.type === 'array') {
    return Array.from({ length: spec.rows }, (_, i) => ({ x: 0, line: i, cols: spec.cols, part: i }));
  }
  const height = Math.max(...spec.rects.map((r) => r.y + r.h));
  return spec.rects.flatMap((rect, part) => Array.from({ length: rect.h }, (_, j) => (
    { x: rect.x, line: height - 1 - rect.y - j, cols: rect.w, part }
  )));
}

export class GridModel extends Model {
  constructor(skinId, spec, deps) {
    const skin = SKINS[skinId];
    super(skin.wall, deps);
    this.skinId = skinId;
    this.skin = skin;
    this.spec = spec;
    const array = spec.type === 'array';
    const [w, d] = skin.cell;
    const segments = segmentsOf(spec);
    const across = Math.max(...segments.map((s) => s.x + s.cols));
    const down = Math.max(...segments.map((s) => s.line)) + 1;
    this.us = centres(across, w, array);
    this.vs = centres(down, d, array);
    this.width = this.us[across - 1] + w / 2;
    this.depth = this.vs[down - 1] + d / 2;
    this.counted = array ? spec.rows : segments.length;

    let total = 0;
    this.segments = segments.map((segment, index) => {
      const xs = this.us.slice(segment.x, segment.x + segment.cols);
      const group = new THREE.Group();
      this.board.add(group);
      const row = skin.row(xs.map((x) => Math.round((x - xs[0]) * 1000) / 1000), w, d);
      this.solid(row, group).position.x = xs[0];
      total += segment.cols;
      return {
        ...segment,
        index,
        xs,
        group,
        v: this.vs[segment.line],
        total,
        base: this.batch(skin.base.geometry(), segment.cols, group),
        item: this.batch(skin.item.geometry(), segment.cols, group),
        cells: xs.map(() => ({ onAt: Infinity, hopAt: -Infinity, marked: null })),
        label: this.label(this.width + 0.3, this.vs[segment.line], LABEL),
      };
    });
    this.total = total;
    this.height = skin.payoff.hop;
    this.totalSign = this.label(this.width / 2, -0.36, TOTAL_LABEL, COLOURS.answer, 0.35);
    if (!array) this.addSides(spec);
    if (skin.wall) this.addPosts();
    const sides = array ? 0.1 : 0.45;
    this.stand(this.width, this.depth, { left: sides, right: 0.62, top: 0.65, bottom: array ? APART_GAP : sides });
    this.frame();
  }

  // The length of every side, written under (or over) each rectangle and beside it.
  addSides(spec) {
    const [w, d] = this.skin.cell;
    this.sides = spec.rects.flatMap((rect, part) => {
      const rows = this.segments.filter((s) => s.part === part);
      const middleU = (rows[0].xs[0] + rows[0].xs[rect.w - 1]) / 2;
      const lines = rows.map((s) => s.v);
      const [first, last] = [Math.min(...lines), Math.max(...lines)];
      const width = this.label(middleU, part ? first - d / 2 - 0.19 : last + d / 2 + 0.2, LABEL, COLOURS.side);
      const height = this.label(rows[0].xs[0] - w / 2 - 0.23, (first + last) / 2, LABEL, COLOURS.side);
      return [{ label: width, value: rect.w, side: 'w', part }, { label: height, value: rect.h, side: 'h', part }];
    });
    this.writeSides(false);
  }

  writeSides(answered) {
    for (const { label, value, side, part } of this.sides ?? []) {
      const asked = this.spec.ask === side && part === 0;
      label.show(asked && !answered ? '?' : String(value), 0, asked ? COLOURS.count : COLOURS.side);
    }
  }

  // Standing objects get a wooden post at each end.
  addPosts() {
    const height = this.depth + 0.5;
    const post = built(`post:${height}`, (kit) => kit.add(box(0.07, 0.07, height), { color: new THREE.Color('#8f5a3a') }));
    for (const u of [-0.07, this.width + 0.07]) this.solid(post).position.set(u, -0.13, this.depth - height / 2 + 0.48);
  }

  /**
   * Counts the first `count` cells. `pace` staggers the rows; `last` is what the row that reaches
   * the full total writes (the number or '?'); `again` counts from the first cell once more.
   */
  mark(count, { pace = ROW_STAGGER.step, last = '?', again = false } = {}) {
    let delay = 0;
    let before = 0;
    for (const segment of this.segments) {
      let fresh = false;
      segment.cells.forEach((cell, i) => {
        if (before + i >= count) {
          cell.onAt = Infinity;
          return;
        }
        if (!again && cell.onAt !== Infinity) return;
        cell.onAt = this.time + delay + i * CELL_STAGGER;
        cell.hopAt = cell.onAt;
        fresh = true;
      });
      before = segment.total;
      const done = segment.total <= count;
      const full = segment.total === this.total;
      const lastCell = segment.cells[segment.cols - 1];
      if (done) segment.label.show(full ? String(last) : String(segment.total), Math.max(0, lastCell.onAt - this.time), full && last !== '?' ? COLOURS.answer : COLOURS.count);
      else segment.label.hide();
      if (fresh) delay += pace;
    }
    return delay;
  }

  setApart(rows) {
    this.counted = rows;
  }

  reset() {
    this.cancel();
    this.totalSign.hide();
    this.skinAwake(false);
  }

  // With an asked side the total is given by the problem, so it may be written.
  get unknownTotal() {
    return this.spec.ask ? this.total : '?';
  }

  hint() {
    this.reset();
    this.setApart(this.spec.type === 'array' ? this.spec.rows : this.segments.length);
    this.writeSides(false);
    this.segments.forEach((segment) => segment.label.hide());
    this.mark(this.total, { pace: ROW_STAGGER.hint, last: this.unknownTotal, again: true });
    this.segments.forEach((segment) => this.after(segment.index * ROW_STAGGER.hint, () => this.sounds.pop()));
  }

  explain(spec, isLast) {
    this.reset();
    const array = spec.type === 'array';
    this.setApart(array ? spec.rows : this.segments.length);
    const count = array ? spec.rows * spec.cols : spec.fill;
    this.writeSides(isLast);
    this.mark(count, { last: isLast ? this.total : this.unknownTotal });
  }

  skinAwake(awake) {
    if (!this.skin.awake) return;
    const geometry = (awake ? this.skin.awake : this.skin.item.geometry)();
    for (const { item } of this.segments) {
      item.geometry = geometry;
      item.children[0].geometry = geometry;
    }
  }

  /** Counts up to the total, shows it big and lets the object celebrate; returns the seconds needed. */
  finish(slow) {
    this.reset();
    this.setApart(this.spec.type === 'array' ? this.spec.rows : this.segments.length);
    const counting = this.mark(this.total, { pace: slow ? ROW_STAGGER.reveal : ROW_STAGGER.solved, last: this.total });
    this.writeSides(true);
    const answer = this.spec.ask ? this.sides.find((s) => s.side === this.spec.ask && s.part === 0).value : this.total;
    this.after(counting, () => {
      this.totalSign.show(String(answer));
      this.celebrate(slow);
    });
    return counting + (slow ? 1.6 : 1.7);
  }

  celebrate(quiet) {
    this.skinAwake(true);
    for (const segment of this.segments) {
      segment.cells.forEach((cell, i) => {
        cell.hopAt = this.time + (segment.index + i) * 0.045;
      });
    }
    for (let n = 0; n < SPARKS; n++) {
      const segment = this.segments[(n * 7) % this.segments.length];
      const u = segment.xs[(n * 3) % segment.cols];
      this.after(n * 0.1, () => this.fx.sparkles(this.point(u, 0.3, segment.v), 2, 0.9));
    }
    if (quiet) return;
    this.sounds.chime();
    if (!this.skin.awake) return;
    this.after(0.25, () => this.sounds.mew());
    for (const u of [this.width * 0.15, this.width * 0.5, this.width * 0.85]) {
      this.fx.heartsAt(this.point(u, 0.35, this.depth / 2), 3, 0.7, 0.8);
    }
  }

  // How high (and how far through a flip) a cell is in its hop.
  moveCell(cell, u, h) {
    const k = clamp01((this.time - cell.hopAt) / HOP_TIME);
    const lift = arc(k) * this.height + (cell.marked ? COUNTED_LIFT : 0);
    // Standing things hop out towards the room and a little up.
    at.set(u, h + lift, this.wall ? -arc(k) * this.height * 0.4 : 0);
    const flips = this.skin.payoff.flip;
    spin.identity();
    if (flips && k > 0 && k < 1) spin.setFromAxisAngle(flips === 2 ? UP : RIGHT, k * Math.PI * 2);
    return k;
  }

  frame(dt = 0) {
    const { base, item } = this.skin;
    const slide = 1 - Math.exp(-8 * dt);
    for (const segment of this.segments) {
      const apart = segment.index >= this.counted && this.spec.type === 'array';
      const drop = outBack(clamp01((this.time - segment.line * DROP.stagger) / DROP.time));
      const { position } = segment.group;
      const goal = segment.v + (apart ? APART_GAP : 0);
      position.set(0, mix(DROP.height, 0, drop), dt ? mix(position.z, goal, slide) : goal);
      segment.label.holder.position.z = position.z;
      segment.cells.forEach((cell, i) => {
        const marked = this.time >= cell.onAt;
        if (marked !== cell.marked) {
          cell.marked = marked;
          segment.base.setColorAt(i, base.color(segment.part, marked, segment.x + i + segment.line));
          segment.item.setColorAt(i, item.color(segment.part, marked));
        }
        const k = this.moveCell(cell, segment.xs[i], 0);
        // Flat things flip whole; cushions and shelves stay put while what is on them jumps.
        const together = item.whenMarked || this.skin.payoff.flip === 0;
        if (together && !this.skin.awake) place(segment.base, i, at, 1, spin);
        else place(segment.base, i, at.set(segment.xs[i], 0, 0));
        this.moveCell(cell, segment.xs[i] + (item.shift ?? 0), item.y);
        const grown = item.whenMarked ? (marked ? outBack(clamp01((this.time - cell.onAt) / 0.2)) : 0) : 1;
        const breathe = this.skin.awake && k >= 1 ? 1 + 0.03 * Math.sin(this.time * 2.4 + i + segment.line) : 1;
        turned.copy(spin);
        if (item.quat) turned.multiply(item.quat);
        place(segment.item, i, at, (item.scale ?? 1) * grown * breathe, turned);
      });
    }
  }
}
