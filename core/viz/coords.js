import { CylinderGeometry, Group, Mesh } from 'three';
import { answerText, POP, tick } from './picture.js';
import { ScalePicture, INK, FADED_INK, inkFor, inkOf, signedText, changeText } from './scale-picture.js';
import { buildAxes } from './coords-axes.js';
import { colourMaterial } from './kit-helpers.js';
import { moveTo, popIn, pulse, after } from './tween.js';

// One grid cell is one world unit; points sit where grid lines cross.
const DEFAULT_RANGE = 5;
const TILE_Z = -0.25;
// Room past the last grid cell on the minus sides.
const EDGE_PAD = 0.2;
// The point is what the question is about (the chest), so it stands out over the grid.
const POINT = { scale: 0.8, z: 0.4 };
const POINT_LABEL = { size: 0.9, dx: 0.35, dy: 0.5 };
const COORDS_LABEL = { size: 0.85, dy: 0.8, most: 3 };
const WALKER = { scale: 0.75, z: 0.5 };
// A kit marker is about this tall at scale 1; a point the walker stands on floats `gap` over its head.
const MARKER_HEIGHT = 1.3;
const LIFT = { gap: 0.1, time: 0.25 };
// On a small tray (a phone) points and the walker grow to at least this many pixels, up to `most` times their size.
const MIN_PX = { point: 20, walker: 30, most: 1.8 };
const DOT = { radius: 0.12, depth: 0.06, z: 0.12 };
const STEP = { time: 0.2, arc: 0.35 };
const LEG_LABEL = { size: 0.9, offset: 0.5 };

const dotGeometry = new CylinderGeometry(DOT.radius, DOT.radius, DOT.depth, 16).rotateX(Math.PI / 2);

const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const cellKey = (cell) => `${cell[0]},${cell[1]}`;
const pointKey = (point) => JSON.stringify(point);

// Lattice points after `a` up to `b`, one cell at a time: along x first, then along y.
function cellsBetween(a, b) {
  const cells = [];
  let [x, y] = a;
  while (x !== b[0]) {
    x += Math.sign(b[0] - x);
    cells.push([x, y]);
  }
  while (y !== b[1]) {
    y += Math.sign(b[1] - y);
    cells.push([x, y]);
  }
  return cells;
}

// Every lattice point the path passes, in order.
function pathCells(path = []) {
  if (!path.length) return [];
  const cells = [path[0]];
  for (let i = 1; i < path.length; i++) cells.push(...cellsBetween(path[i - 1], path[i]));
  return cells;
}

// `path` is the walk so far, so the walker stands at `walker`, or else at the end of the path.
const walkerSpot = (spec) => (spec.walker ? [spec.walker.x, spec.walker.y] : spec.path?.[spec.path.length - 1] ?? null);

// The cells the walker steps through from `pos` to `target`, along the path when both lie on it.
function route(pos, target, path) {
  if (!pos || !target) return [];
  const cells = pathCells(path);
  const start = cells.findIndex((cell) => same(cell, pos));
  const end = cells.findLastIndex((cell) => same(cell, target));
  return start >= 0 && end > start ? cells.slice(start + 1, end + 1) : cellsBetween(pos, target);
}

// Straight runs of a walk, for their "+3" labels: [{ from, to, end }], `end` being the run's last step.
function legsOf(start, steps) {
  const direction = (i) => {
    const prev = steps[i - 1] ?? start;
    return `${steps[i][0] - prev[0]},${steps[i][1] - prev[1]}`;
  };
  const legs = [];
  let from = start;
  steps.forEach((cell, i) => {
    if (i + 1 < steps.length && direction(i + 1) === direction(i)) return;
    legs.push({ from, to: cell, end: i });
    from = cell;
  });
  return legs;
}

/**
 * A coordinate grid (kit.tile floor) with numbered x and y axes (see coords-axes.js); points
 * (kit.unit) at lattice points, and a walker (kit.marker) that walks the path one cell at a time,
 * lighting the path dots and writing each leg (+3, −2). A point the walker stands on floats over it.
 */
export class CoordsPicture extends ScalePicture {
  build() {
    const range = this.spec.range ?? DEFAULT_RANGE;
    this.range = range;
    this.points = new Map();
    this.dots = new Map();
    this.sizes = { point: POINT.scale, walker: WALKER.scale };
    const tiles = [];
    for (let i = -range; i < range; i++) {
      for (let j = -range; j < range; j++) tiles.push(this.place(this.kit.tile('dim'), i + 0.5, j + 0.5, TILE_Z));
    }
    const axes = buildAxes(this, range);
    this.walkerAt = walkerSpot(this.spec);
    this.walker = null;
    if (this.walkerAt) this.makeWalker(this.walkerAt);
    this.syncDots(this.spec.path, this.walkerAt);
    this.syncPoints(this.spec.points ?? [], 0);
    this.setBounds({ minX: -range - EDGE_PAD, maxX: axes.reach, minY: -range - EDGE_PAD, maxY: axes.reach });
    return [...tiles, ...axes.parts, ...(this.walker ? [this.walker] : []), ...this.dots.values()];
  }

  // The tray says how many pixels a grid cell takes; small trays grow the points and the walker.
  resize(pxPerUnit) {
    const grow = (base, wanted) => Math.min(base * MIN_PX.most, Math.max(base, wanted));
    this.sizes.point = grow(POINT.scale, MIN_PX.point / pxPerUnit);
    this.sizes.walker = grow(WALKER.scale, MIN_PX.walker / (MARKER_HEIGHT * pxPerUnit));
  }

  update(dt) {
    super.update(dt);
    this.walkerBody?.scale.setScalar(this.sizes.walker);
    const lift = MARKER_HEIGHT * this.sizes.walker + this.sizes.point / 2 + LIFT.gap;
    for (const item of this.points.values()) {
      item.body.scale.setScalar(this.sizes.point);
      item.body.position.y = item.raised * lift;
    }
  }

  // The walker is a holder that moves and pops, around the kit marker that update() sizes.
  makeWalker(cell) {
    this.walkerBody = this.kit.marker();
    this.walker = this.place(new Group(), cell[0], cell[1], WALKER.z);
    this.walker.add(this.walkerBody);
  }

  // Points under the walker float up over its head; the others settle back onto the grid.
  settle(cell) {
    for (const item of this.points.values()) {
      const up = cell && item.point.x === cell[0] && item.point.y === cell[1] ? 1 : 0;
      if (item.up === up) continue;
      item.up = up;
      const from = item.raised;
      this.tweens.add(item, 'raised', LIFT.time, (k) => {
        item.raised = from + (up - from) * k;
      });
    }
  }

  // Path dots: faint until the walker passes; dots of an earlier path that are not on this one go.
  syncDots(path, walkedTo) {
    const cells = pathCells(path);
    const walkedUpTo = walkedTo ? cells.findIndex((cell) => same(cell, walkedTo)) : -1;
    const wanted = new Set(cells.map(cellKey));
    for (const [key, dot] of this.dots) {
      if (wanted.has(key)) continue;
      this.drop([dot]);
      this.dots.delete(key);
    }
    cells.forEach((cell, i) => {
      const key = cellKey(cell);
      if (this.dots.has(key)) return;
      const dot = this.place(new Mesh(dotGeometry, colourMaterial(FADED_INK)), cell[0], cell[1], DOT.z);
      this.dots.set(key, dot);
      if (i <= walkedUpTo) this.light(cell);
    });
  }

  light(cell) {
    const dot = this.dots.get(cellKey(cell));
    if (dot) dot.material = colourMaterial(this.kit.tints.good, true);
  }

  syncPoints(points, delay) {
    const wanted = new Map(points.map((point) => [pointKey(point), point]));
    for (const [key, item] of this.points) {
      if (wanted.has(key)) continue;
      this.drop([item.obj, item.label], delay);
      this.points.delete(key);
    }
    for (const [key, point] of wanted) {
      if (this.points.has(key)) continue;
      // A holder that pops and pulses, around the kit piece that update() sizes and lifts.
      const body = this.kit.unit(point.tint ?? 'a');
      const obj = this.place(new Group(), point.x, point.y, POINT.z);
      obj.add(body);
      popIn(this.tweens, obj, POP, delay);
      const colour = inkOf(this.kit.tints[point.tint ?? 'a']);
      const label = point.label
        ? this.alignedLabel(point.label, colour, point.x + POINT_LABEL.dx, point.y + POINT_LABEL.dy, POINT_LABEL.size, 1, delay)
        : null;
      const up = this.walker && same(this.walkerAt, [point.x, point.y]) ? 1 : 0;
      this.points.set(key, { point, obj, body, label, up, raised: up });
    }
  }

  // The walker steps cell by cell; each straight leg gets its length (+3, −2) when it ends.
  walk(steps, delay, speed) {
    const time = STEP.time / speed;
    const start = this.walkerAt;
    steps.forEach((cell, i) => {
      const at = delay + i * time;
      moveTo(this.tweens, this.walker, cell[0], cell[1], WALKER.z, time, { delay: at, arc: STEP.arc });
      after(this.tweens, at + time, () => {
        this.light(cell);
        this.settle(cell);
        tick(i);
      });
    });
    for (const leg of legsOf(start, steps)) {
      const dx = leg.to[0] - leg.from[0];
      const dy = leg.to[1] - leg.from[1];
      const moved = dx || dy;
      const x = (leg.from[0] + leg.to[0]) / 2 + (dx ? 0 : LEG_LABEL.offset);
      const y = (leg.from[1] + leg.to[1]) / 2 + (dx ? LEG_LABEL.offset : 0);
      this.alignedLabel(changeText(moved), inkFor(moved), x, y, LEG_LABEL.size, dx ? 0 : 1, delay + (leg.end + 1) * time);
    }
    return delay + steps.length * time;
  }

  startOf(spec) {
    return spec === this.spec ? this.walkerAt : walkerSpot(spec);
  }

  fits(spec, from = this.spec) {
    return (spec.range ?? DEFAULT_RANGE) === (from.range ?? DEFAULT_RANGE);
  }

  changeTime(from, spec, speed) {
    const start = this.startOf(from) ?? spec.path?.[0] ?? null;
    return (route(start, walkerSpot(spec), spec.path).length * STEP.time) / speed + POP;
  }

  apply(spec, speed) {
    this.syncPoints(spec.points ?? [], 0);
    this.syncDots(spec.path, null);
    const target = walkerSpot(spec);
    if (target && !this.walker) {
      // A walker that was not there yet appears at the start of the path and walks it.
      this.walkerAt = spec.path?.[0] ?? target;
      this.makeWalker(this.walkerAt);
      popIn(this.tweens, this.walker, POP);
      this.settle(this.walkerAt);
    }
    if (target) this.walk(route(this.walkerAt, target, spec.path), 0, speed);
    this.walkerAt = target ?? this.walkerAt;
    this.spec = spec;
  }

  // Replays the explanation's grids, then points show (x; y) under them.
  payoff(problem, speed) {
    const specs = this.stepSpecs(problem);
    const { at } = this.replay(specs, speed);
    [...this.points.values()].slice(0, COORDS_LABEL.most).forEach(({ point, obj }) => {
      pulse(this.tweens, obj, POP, at);
      const y = point.y - COORDS_LABEL.dy > -this.range ? point.y - COORDS_LABEL.dy : point.y + COORDS_LABEL.dy;
      this.label(`(${signedText(point.x)}; ${signedText(point.y)})`, INK, point.x, y, COORDS_LABEL.size, at);
    });
    this.total(answerText(problem), at);
    return at + POP;
  }
}
