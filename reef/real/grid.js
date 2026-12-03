// Rows of units lying on the sand: a multiplication (rows x cols) or the squares of an area figure.
// Hints are on the object: whole rows light up in turn and a buoy at the row's end writes the running total.
import * as THREE from 'three';
import { damp } from '../util.js';
import { Thing } from './thing.js';
import { unit, isLit, createUnits } from './units.js';

const ARRAY_PITCH = { x: 0.8, z: 0.72 };
const AREA_PITCH = { x: 0.72, z: 0.72 };
const SIGN_HEIGHT = 0.54;
const LABEL_HEIGHT = 0.6;
const SIGN_ROOM = 1.25;
const LABEL_ROOM = 0.8;
const SIGN_LIFT = 0.4;
// Rows that do not count yet ("and one more row") stand this far apart.
const APART = 0.42;
const APPEAR_STEP = 0.05;
const JOY_TIME = 1.2;
const STAGGER = { hint: 0.45, step: 0.2, solved: 0.07, reveal: 0.28 };
// A long object lights its rows faster, so the payoff stays short.
const MAX_SPREAD = { hint: 4, step: 1.6, solved: 0.6, reveal: 2 };

const bandGeometry = new THREE.BoxGeometry(1, 0.04, 1);
const bandMaterial = new THREE.MeshStandardMaterial({ roughness: 0.9, fog: false });
const LIT_BAND = new THREE.Color('#fff06a');
const dummy = new THREE.Object3D();
const color = new THREE.Color();

// Grid cells (y up, from the bottom row) in counting order: arrays from the far row, areas from the near one.
function rowSpans(spec) {
  if (spec.type === 'array') {
    return Array.from({ length: spec.rows }, (_, i) => ({ x: 0, y: spec.rows - 1 - i, w: spec.cols }));
  }
  return spec.rects.flatMap((rect) => Array.from({ length: rect.h }, (_, i) => ({ x: rect.x, y: rect.y + i, w: rect.w })));
}

export class GridThing extends Thing {
  constructor(deps, skin, spec) {
    super(deps);
    this.spec = spec;
    this.skin = skin;
    const area = spec.type === 'shape';
    const pitch = area ? AREA_PITCH : ARRAY_PITCH;
    const spans = rowSpans(spec);
    const wide = Math.max(...spans.map((s) => s.x + s.w));
    const high = Math.max(...spans.map((s) => s.y + 1));
    // World x of a grid line and world z of the middle of a grid row.
    this.atX = (x) => (x - wide / 2) * pitch.x;
    this.atZ = (y) => (high / 2 - y - 0.5) * pitch.z;
    this.pitch = pitch;
    this.answerShown = false;

    const half = { x: (wide * pitch.x) / 2, z: (high * pitch.z) / 2 };
    this.place({
      minX: -half.x - (area ? LABEL_ROOM : 0.2),
      maxX: half.x + SIGN_ROOM,
      minZ: -half.z - (area && spec.rects.length > 1 ? LABEL_ROOM : 0.1),
      maxZ: half.z + (area ? LABEL_ROOM : APART + 0.1),
    }, skin.bed, skin.lift + 0.4);

    this.rows = spans.map((span, r) => ({
      span,
      shift: 0,
      apart: false,
      z: this.atZ(span.y),
      right: this.atX(span.x + span.w),
      cells: Array.from({ length: span.w }, (_, i) => (
        unit(this.atX(span.x + i + 0.5), this.atZ(span.y), (r + i * 0.4) * APPEAR_STEP, (r + i) * 0.03)
      )),
      sign: this.sign(SIGN_HEIGHT, 0),
    }));
    this.cells = this.rows.flatMap((row) => row.cells);
    this.units = createUnits(this, skin, this.cells);
    this.bands = skin.band ? this.instances(bandGeometry, bandMaterial, this.rows.length) : null;
    if (this.bands) this.bands.receiveShadow = true;
    this.more = this.sign(SIGN_HEIGHT, 0);
    this.labels = area ? this.sideLabels(spec) : [];
    this.writeLabels();
  }

  // The length of each side, written on the bed beside it.
  sideLabels(spec) {
    return spec.rects.flatMap((rect, r) => {
      const middle = (this.atZ(rect.y) + this.atZ(rect.y + rect.h - 1)) / 2;
      const edge = r === 0
        ? this.atZ(rect.y) + this.pitch.z / 2 + 0.38
        : this.atZ(rect.y + rect.h - 1) - this.pitch.z / 2 - 0.38;
      return ['w', 'h'].map((side) => {
        const sign = this.sign(LABEL_HEIGHT);
        if (side === 'w') sign.position.set(this.atX(rect.x + rect.w / 2), SIGN_LIFT, edge);
        else sign.position.set(this.atX(rect.x) - 0.42, SIGN_LIFT, middle);
        return { sign, value: rect[side], asked: r === 0 && spec.ask === side };
      });
    });
  }

  writeLabels() {
    for (const { sign, value, asked } of this.labels) {
      if (!asked) sign.show(value, 'side');
      else if (this.answerShown) sign.show(value, 'answer');
      else sign.show('?', 'ask');
    }
  }

  /** Marks the first `count` units in counting order; rows come on one after another. */
  light(count, kind) {
    let seen = 0;
    let wait = 0;
    const gap = Math.min(STAGGER[kind], MAX_SPREAD[kind] / this.rows.length);
    for (const [r, row] of this.rows.entries()) {
      const fresh = seen < count && row.cells.some((cell) => cell.litAt === Infinity);
      for (const cell of row.cells) {
        if (seen++ >= count) cell.litAt = Infinity;
        else if (cell.litAt === Infinity) cell.litAt = this.time + wait;
      }
      if (!fresh) continue;
      this.after(wait, () => this.deps.sounds.count(r));
      wait += gap;
    }
    return wait;
  }

  standApart(counted) {
    this.rows.forEach((row, r) => {
      row.apart = r >= counted;
      for (const cell of row.cells) cell.dim = row.apart;
    });
  }

  hint() {
    this.cancel();
    this.standApart(this.rows.length);
    this.light(this.cells.length, 'hint');
  }

  explain(spec, last) {
    this.cancel();
    this.answerShown = last;
    this.writeLabels();
    const array = spec.type === 'array';
    this.standApart(array ? spec.rows : this.rows.length);
    this.light(array ? spec.rows * spec.cols : spec.fill, 'step');
  }

  /** Counts everything up, writes the answer and celebrates. Returns the seconds that takes. */
  finish(slow) {
    this.cancel();
    this.standApart(this.rows.length);
    const counting = this.light(this.cells.length, slow ? 'reveal' : 'solved');
    this.answerShown = true;
    this.writeLabels();
    const lead = counting + (slow ? 0.6 : 0.2);
    this.joyAt = this.time + lead;
    this.after(lead, () => {
      this.deps.sounds.joy();
      const ends = this.rows.map((row) => new THREE.Vector3((row.cells[0].x + row.right) / 2, 0.5, row.z));
      this.burst(ends, 7, { sparkle: true, color: '#ffe58a', speed: 1.4, size: 0.16 });
      this.burst(ends, 4, { speed: 1, size: 0.11 });
    });
    return lead + JOY_TIME;
  }

  pose(dt) {
    let total = 0;
    let moreRow = null;
    this.rows.forEach((row, r) => {
      row.shift = damp(row.shift, row.apart ? APART : 0, 8, dt);
      for (const cell of row.cells) cell.z = row.z + row.shift;
      total += row.cells.length;
      row.sign.position.set(row.right + 0.1, SIGN_LIFT, row.z + row.shift);
      const counted = !row.apart && row.cells.every((cell) => isLit(cell, this.time));
      if (row.apart) moreRow ??= row;
      if (!counted) row.sign.hide();
      else if (r < this.rows.length - 1 || this.spec.ask) row.sign.show(total);
      else if (this.answerShown) row.sign.show(total, 'answer');
      else row.sign.show('?', 'ask');
      if (this.bands) this.poseBand(row, r);
    });
    if (moreRow) {
      this.more.position.set(moreRow.right + 0.1, SIGN_LIFT, moreRow.z + moreRow.shift);
      this.more.show(`+${moreRow.cells.length}`, 'more');
    } else this.more.hide();
    this.units.update(this.time, this.joy);
  }

  poseBand(row, r) {
    const width = row.right - this.atX(row.span.x);
    dummy.position.set(row.right - width / 2, 0.02, row.z + row.shift);
    dummy.scale.set(width, 1, this.pitch.z * 0.68);
    dummy.updateMatrix();
    this.bands.setMatrixAt(r, dummy.matrix);
    const on = !row.apart && row.cells.every((cell) => isLit(cell, this.time));
    this.bands.setColorAt(r, on ? LIT_BAND : color.set(this.skin.band));
    this.bands.instanceMatrix.needsUpdate = true;
    this.bands.instanceColor.needsUpdate = true;
  }
}
