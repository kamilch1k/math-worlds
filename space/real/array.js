// A times fact as rows × cols things: cargo crates, solar panels, station seats or a fleet. Counted rows
// light up with their running totals; the total itself shows only once the answer is out.
import * as THREE from 'three';
import { moveTo } from '../../core/viz/tween.js';
import { Thing, spot } from './thing.js';
import { INK } from './tags.js';
import { UNITS, ROW_TINTS, setTint, paint } from './units.js';
import { cached, painted } from '../viz-kit-shapes.js';
import { arrayPayoff } from './payoffs.js';

// How far uncounted rows stand off ("and one more group").
const APART = 0.7;
const LABEL_X = 1.3;
const ROW_GAP = 0.13;
const MOVE = 0.35;
// Seconds the right answer's payoff takes after the rows have counted.
const PAYOFF = 0.8;

function truss(width) {
  const geometry = cached('real:truss', () => painted(new THREE.BoxGeometry(1, 0.12, 0.08), '#8f88c8'));
  const bar = new THREE.Mesh(geometry, paint);
  bar.scale.x = width;
  return bar;
}

export class ArrayThing extends Thing {
  build() {
    const { rows, cols } = this.spec;
    this.right = spot(cols - 1);
    const bottom = -spot(rows - 1);
    const splits = this.problem.steps?.some((step) => step.viz && step.viz.rows < rows);
    this.setBounds(-0.7, this.right + 2.05, bottom - 0.7 - (splits ? APART : 0), 0.7);
    this.backing(bottom);
    this.lights = [];
    this.rows = Array.from({ length: rows }, (_, r) => this.buildRow(r));
    this.counted = 0;
    this.run = 0;
    this.enter(this.rows.flat());
  }

  backing(bottom) {
    if (this.skin === 'crates' || this.skin === 'seats') {
      this.deck(-0.62, this.right + 0.62, bottom - 0.62, 0.62);
    } else if (this.skin === 'solar') {
      // One bar behind every row and a mast through them: a satellite wing.
      for (let r = 0; r < this.spec.rows; r++) this.add(truss(this.right + 1.4), this.right / 2, -spot(r), 0.02);
      const mast = truss(-bottom + 1.4);
      mast.rotation.z = Math.PI / 2;
      this.add(mast, this.right / 2, bottom / 2, -0.02);
    }
  }

  buildRow(r) {
    const tint = ROW_TINTS[this.skin][r % 2];
    this.lights[r] = this.light(this.right / 2, -spot(r), this.right + 1.04);
    return Array.from({ length: this.spec.cols }, (_, c) => {
      const unit = UNITS[this.skin]();
      setTint(unit, tint);
      return this.add(unit, spot(c), -spot(r));
    });
  }

  rowY(r) {
    return -spot(r) - (r >= this.split ? APART : 0);
  }

  // Rows from `split` on stand apart; their lights, units and tags go with them.
  separate(split) {
    this.split = split;
    this.rows.forEach((units, r) => {
      const y = this.rowY(r);
      for (const unit of units) moveTo(this.tweens, unit, unit.position.x, y, 0, MOVE);
      moveTo(this.tweens, this.lights[r], this.right / 2, y, 0.01, MOVE);
    });
  }

  setRow(r, lit, text, colour = INK.count) {
    this.lights[r].visible = lit;
    const tint = ROW_TINTS[this.skin][r % 2];
    for (const unit of this.rows[r]) setTint(unit, tint, lit);
    this.tag(`row${r}`, text, this.right + LABEL_X, this.rowY(r), { colour });
  }

  runningTotal(r, showTotal) {
    const last = r === this.spec.rows - 1;
    if (last && !showTotal) return ['?', INK.ask];
    return [this.spec.cols * (r + 1), last ? INK.total : INK.count];
  }

  /**
   * The first `counted` rows light up one after another with their running totals; the others
   * stand apart, marked with what each adds. Only `showTotal` writes the last row's total.
   */
  count(counted, showTotal, gap = ROW_GAP) {
    const run = ++this.run;
    const { rows, cols } = this.spec;
    this.separate(counted);
    for (let r = counted; r < rows; r++) this.setRow(r, false, `+${cols}`, INK.ask);
    for (let r = 0; r < counted; r++) {
      const lightUp = () => {
        if (run !== this.run) return;
        this.setRow(r, true, ...this.runningTotal(r, showTotal));
        for (const unit of this.rows[r]) this.pulse(unit, 0, 0.14);
        this.deps.sounds.row(r);
      };
      // Rows already counted just rewrite their tag.
      if (r < this.counted) this.setRow(r, true, ...this.runningTotal(r, showTotal));
      else this.after(r * gap, lightUp);
    }
    this.counted = counted;
  }

  explain(spec, last) {
    this.count(spec.rows, last);
  }

  hint() {
    this.counted = 0;
    this.count(this.spec.rows, false, ROW_GAP * 1.5);
  }

  answer(gap) {
    const { rows, cols } = this.spec;
    this.counted = 0;
    this.count(rows, true, gap);
    const shown = (rows - 1) * gap;
    this.total(rows * cols, this.right / 2, -spot(rows - 1) / 2, shown);
    return shown;
  }

  solved() {
    const gap = Math.min(0.06, 0.3 / this.spec.rows);
    const start = this.answer(gap) + 0.3;
    this.after(start, () => {
      this.run += 1;
      for (const light of this.lights) light.visible = false;
      this.dropTags((key) => key === 'total');
      arrayPayoff(this);
    });
    return start + PAYOFF;
  }

  reveal() {
    return this.answer(ROW_GAP) + 1.3;
  }
}
