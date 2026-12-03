// Multiplication as a thing of rows x cols standing in the world (themes in flat.js, upright.js, raft.js).
import { RealObject, USE_TIME } from './object.js';
import { arrayStory } from './words.js';

const COUNT = { step: 0.2, spread: 1.1 };
const REVEAL = { step: 0.45, spread: 2.6 };
const TOTAL_GROW = 1.25;

export class ArrayObject extends RealObject {
  constructor(rig, problem, theme) {
    super(rig, problem);
    const { rows, cols } = problem.viz;
    Object.assign(this, { rows, cols, theme });
    this.story = arrayStory(theme.id, rows, cols);
    this.hint = 0;
  }

  build() {
    return this.theme.build(this.rig, this.rows, this.cols);
  }

  rowSign(r, text, { style, delay = 0 } = {}) {
    const size = this.layout.signSize * (style === 'total' ? TOTAL_GROW : 1);
    this.sign(`row${r}`, this.layout.rowSign(r), text, { style, size, group: this.layout.rows[r], delay });
  }

  // Lights the first `upTo` rows one after another, each with the running total beside it.
  countRows(upTo, gap) {
    for (let r = 0; r < upTo; r++) {
      const group = this.layout.rows[r];
      const total = (r + 1) * this.cols;
      this.light(group, r * gap);
      this.hop(group, r * gap);
      if (this.canWrite(total)) this.rowSign(r, total, { style: total === this.answer ? 'total' : 'row', delay: r * gap });
      this.tick(r, r * gap);
    }
    return upTo * gap;
  }

  // "One row has `cols`": every row shows its own count.
  showEachRow(gap) {
    this.layout.rows.forEach((group, r) => {
      this.light(group, r * gap);
      this.hop(group, r * gap);
      // With a single row its count is the answer, so no number then.
      if (this.rows > 1 && this.canWrite(this.cols)) this.rowSign(r, this.cols, { delay: r * gap });
      this.tick(r, r * gap);
    });
  }

  wrong() {
    const r = this.hint % this.rows;
    this.hint += 1;
    const group = this.layout.rows[r];
    this.light(group);
    this.hop(group);
    this.hop(group, 0.55);
    if (this.rows > 1 && this.canWrite(this.cols)) this.rowSign(r, this.cols);
  }

  step(spec, step, index) {
    this.restart();
    const last = index === this.steps - 1;
    this.open = last;
    const counted = spec.rows;
    if (counted < this.rows) {
      // "...and one more row": the rows still to add stand apart.
      for (let r = counted; r < this.rows; r++) {
        const group = this.layout.rows[r];
        this.move(group, ...this.layout.apart);
        this.light(group, 0, 0, 0.7);
      }
      this.countRows(counted, Math.min(COUNT.step, COUNT.spread / counted));
    } else if (last) {
      this.countRows(this.rows, Math.min(COUNT.step, COUNT.spread / this.rows));
    } else {
      this.showEachRow(Math.min(COUNT.step, COUNT.spread / this.rows));
    }
  }

  solved() {
    this.restart();
    this.open = true;
    const done = this.countRows(this.rows, Math.min(COUNT.step, COUNT.spread / this.rows)) + 0.45;
    this.at(done, () => this.use());
    this.rig.delayHouse(done + USE_TIME * 0.6);
    return done + USE_TIME + 0.2;
  }

  reveal() {
    this.restart();
    this.open = true;
    return this.countRows(this.rows, Math.min(REVEAL.step, REVEAL.spread / this.rows)) + 1.4;
  }
}
