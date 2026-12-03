// The handle of a division problem: things dealt from the stock into the places (share-layout.js).
import { RealObject, USE_TIME } from './object.js';
import { shareStory } from './words.js';
import { shareLayout } from './share-layout.js';

const DEAL = { gap: 0.07, spread: 1.1, flight: 0.45, arc: 1.4 };
const REVEAL = { gap: 0.14, spread: 2.8 };
const SIGN_STEP = 0.1;

export class ShareObject extends RealObject {
  constructor(rig, problem, theme) {
    super(rig, problem);
    const { n, groups } = problem.viz;
    Object.assign(this, { n, count: groups, theme });
    this.story = shareStory(theme, n, groups);
    this.dealt = 0;
  }

  build() {
    return shareLayout(this.rig, this.theme, this.n, this.count);
  }

  reset() {
    this.dealt = 0;
  }

  // Deals `rounds` rounds (one thing to every place) and returns when the last one lands.
  deal(rounds, { gap, spread }, delay = 0) {
    const waiting = this.layout.items.filter((item) => item.slot >= this.dealt && item.slot < rounds);
    if (!waiting.length) return delay;
    const step = Math.min(gap, spread / waiting.length);
    waiting.forEach((item, i) => {
      this.move(item.group, ...item.delta, delay + i * step, { arc: DEAL.arc, time: DEAL.flight });
      if (i % this.count === 0) this.tick(item.slot, delay + i * step + DEAL.flight);
    });
    this.dealt = rounds;
    return delay + (waiting.length - 1) * step + DEAL.flight;
  }

  // The groups of a place and of everything dealt into it.
  inPlot(plot) {
    const dealt = this.layout.items.filter((item) => item.plot === plot && item.slot < this.dealt);
    return [this.layout.plots[plot], ...dealt.map((item) => item.group)];
  }

  // Lights a place with its things, or darkens it.
  lightPlot(plot, delay, lit = 1, dim = 0) {
    for (const group of this.inPlot(plot)) this.light(group, delay, lit, dim);
  }

  plotSign(plot, delay) {
    const { per, plotSign } = this.layout;
    if (this.canWrite(per)) this.sign(`plot${plot}`, plotSign(plot), per, { style: 'total', group: this.layout.plots[plot], delay });
  }

  // "Into how many": the places show themselves one by one.
  showPlaces() {
    this.layout.plots.forEach((group, p) => {
      this.light(group, p * 0.14);
      this.hop(group, p * 0.14);
    });
    for (const item of this.layout.items) this.hop(item.group, 0.2);
  }

  wrong() {
    // A first round of dealing is the hint, unless it would already be the whole answer.
    if (!this.dealt && this.layout.per > 1) {
      const done = this.deal(1, REVEAL);
      this.layout.plots.forEach((_, p) => this.lightPlot(p, done));
    } else {
      this.showPlaces();
    }
  }

  step(spec, step, index) {
    this.restart();
    this.open = index === this.steps - 1;
    if (spec.pick === undefined) {
      this.showPlaces();
      return;
    }
    const done = this.deal(this.layout.per, DEAL);
    this.layout.plots.forEach((_, p) => this.lightPlot(p, done, p === spec.pick ? 1 : 0, p === spec.pick ? 0 : 0.75));
    this.plotSign(spec.pick, done);
  }

  // Deals everything and puts its number at every place; returns when the last board is up.
  tally(pace) {
    this.restart();
    this.open = true;
    const done = this.deal(this.layout.per, pace);
    this.layout.plots.forEach((_, p) => {
      const at = done + p * SIGN_STEP;
      this.at(at, () => this.inPlot(p).forEach((group) => this.hop(group)));
      this.plotSign(p, at);
    });
    return done + this.count * SIGN_STEP;
  }

  solved() {
    const done = this.tally(DEAL) + 0.5;
    this.at(done, () => this.use());
    this.rig.delayHouse(done + USE_TIME * 0.6);
    return done + USE_TIME + 0.2;
  }

  reveal() {
    return this.tally(REVEAL) + 1.4;
  }
}
