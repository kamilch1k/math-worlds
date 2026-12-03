// An area as a floor of square cells at its exact size: a landing pad or a space garden. Cells are
// marked row by row from the bottom, rect after rect, with running totals on each row's last cell.
import { Thing } from './thing.js';
import { INK } from './tags.js';
import { UNITS, CELL_TINTS, setTint } from './units.js';
import { areaPayoff } from './payoffs.js';

const TINT_KEYS = ['a', 'b'];
const SIDE = { gap: 0.72, size: 1.15 };
const COUNT_SIZE = 0.8;
const CELL_GAP = 0.045;
const PAYOFF = 1.2;

function cellsOf(rects) {
  return rects.flatMap((rect, index) => Array.from({ length: rect.w * rect.h }, (_, i) => ({
    x: rect.x + (i % rect.w) + 0.5,
    y: rect.y + Math.floor(i / rect.w) + 0.5,
    tint: TINT_KEYS[index % 2],
    rowEnd: i % rect.w === rect.w - 1,
  })));
}

export class AreaThing extends Thing {
  build() {
    const { rects } = this.spec;
    const left = Math.min(...rects.map((rect) => rect.x));
    const right = Math.max(...rects.map((rect) => rect.x + rect.w));
    const top = Math.max(...rects.map((rect) => rect.y + rect.h));
    this.middle = { x: (left + right) / 2, y: top / 2 };
    // The answer and the payoff's shuttle share the floor: one left of the middle, one right.
    this.aside = (right - left) * 0.22;
    this.span = Math.min(right - left, top);
    this.setBounds(left - 1.4, right + 1.4, -1.3, top + (rects.length > 1 ? 1.3 : 0.25));
    // Two rects make one L, so they get no edges of their own to cross it.
    for (const rect of rects) this.deck(rect.x - 0.12, rect.x + rect.w + 0.12, rect.y - 0.12, rect.y + rect.h + 0.12, rects.length === 1);
    this.cells = cellsOf(rects);
    this.units = this.cells.map((cell) => {
      const unit = UNITS[this.skin]();
      setTint(unit, CELL_TINTS[this.skin].dim);
      return this.add(unit, cell.x, cell.y);
    });
    this.marked = 0;
    this.run = 0;
    this.sides(false);
    this.enter(this.units);
  }

  // Side lengths beside each rect; the asked one is '?' until the answer is out.
  sides(answered) {
    const { rects, ask } = this.spec;
    const style = (asked) => ({ colour: asked && !answered ? INK.ask : INK.count, size: SIDE.size });
    const text = (asked, value) => (asked && !answered ? '?' : value);
    rects.forEach((rect, i) => {
      const [askW, askH] = [i === 0 && ask === 'w', i === 0 && ask === 'h'];
      // A second rect sits on the first: its width goes above it, its height on its outer side.
      const y = i === 0 ? rect.y - SIDE.gap : rect.y + rect.h + SIDE.gap;
      const outerRight = i > 0 && rect.x > rects[0].x;
      const x = outerRight ? rect.x + rect.w + SIDE.gap : rect.x - SIDE.gap;
      this.tag(`w${i}`, text(askW, rect.w), rect.x + rect.w / 2, y, style(askW));
      this.tag(`h${i}`, text(askH, rect.h), x, rect.y + rect.h / 2, style(askH));
    });
  }

  rowTotal(i, showTotal) {
    const cell = this.cells[i];
    const last = i === this.cells.length - 1;
    const asked = last && !showTotal;
    const colour = asked ? INK.ask : last ? INK.total : INK.count;
    this.tag(`row${i}`, asked ? '?' : i + 1, cell.x, cell.y, { colour, size: COUNT_SIZE });
  }

  mark(i, showTotal) {
    setTint(this.units[i], CELL_TINTS[this.skin][this.cells[i].tint], true);
    if (this.cells[i].rowEnd) this.rowTotal(i, showTotal);
  }

  /** Marks the first `fill` cells; only `showTotal` writes the number that ends the last row. */
  count(fill, showTotal, gap = CELL_GAP) {
    const run = ++this.run;
    this.dropTags((key) => !key.startsWith('row') || Number(key.slice(3)) < fill);
    for (let i = fill; i < this.marked; i++) setTint(this.units[i], CELL_TINTS[this.skin].dim);
    for (let i = 0; i < fill; i++) {
      if (i < this.marked) {
        this.mark(i, showTotal);
        continue;
      }
      this.after((i - this.marked) * gap, () => {
        if (run !== this.run) return;
        this.mark(i, showTotal);
        this.pulse(this.units[i], 0, 0.18);
        if (this.cells[i].rowEnd) this.deps.sounds.row(Math.floor(i / this.spec.rects[0].w));
      });
    }
    const added = Math.max(0, fill - this.marked);
    this.marked = fill;
    return added * gap;
  }

  explain(spec, last) {
    this.sides(last);
    this.count(spec.fill ?? 0, last);
  }

  // The first row, counted: a place to start from.
  hint() {
    this.marked = 0;
    this.count(this.spec.rects[0].w, false, CELL_GAP * 2);
  }

  answer(spread) {
    this.marked = 0;
    const shown = this.count(this.cells.length, true, spread / this.cells.length);
    this.after(shown, () => this.sides(true));
    // A missing side is the answer, and its label says it; otherwise the area appears big.
    if (!this.spec.ask) this.total(this.cells.length, this.middle.x - this.aside, this.middle.y, shown);
    return shown;
  }

  solved() {
    const start = this.answer(0.35) + 0.4;
    this.after(start, () => areaPayoff(this));
    return start + PAYOFF;
  }

  reveal() {
    return this.answer(Math.min(1.2, this.cells.length * CELL_GAP)) + 1.4;
  }
}
