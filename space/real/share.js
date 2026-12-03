// Sharing n things into places: crystals into cargo rockets or aliens into saucers. The things wait in
// rows of ten; a pick deals them out one by one, and the places leave with their shares.
import * as THREE from 'three';
import { moveTo, spinTo } from '../../core/viz/tween.js';
import { Thing, spot } from './thing.js';
import { INK } from './tags.js';
import { UNITS, SHARE_TINTS, setTint, cargoRocket, saucer } from './units.js';
import { glowPalette } from '../particles.js';

const ITEM = 0.64;
const PLACE = { width: 2.35, height: 2.9, perRow: 5 };
// Where the shares sit, around the middle of a place.
const BAY = {
  crystals: { make: cargoRocket, y: 0.02, width: 1.7, height: 1.28 },
  aliens: { make: saucer, y: -0.02, width: 1.6, height: 1.08 },
};
const DEAL = { spread: 0.55, move: 0.32 };
const LEAVE = { delay: 0.35, move: 0.75, rise: 16, gap: 0.05 };
const SPARKS = glowPalette(['#7ff6ff', '#ffe27a', '#ffffff']);

export class ShareThing extends Thing {
  build() {
    const { n, groups } = this.spec;
    // A big pile goes twenty to a row, as two blocks of ten.
    this.perRow = n > 40 ? 20 : Math.min(10, n);
    const stockWidth = this.column(this.perRow - 1) + ITEM;
    const stockBottom = -spot(Math.ceil(n / this.perRow) - 1) * ITEM;
    const across = groups <= PLACE.perRow ? groups : Math.ceil(groups / 2);
    const down = Math.ceil(groups / across);
    const placeTop = stockBottom - ITEM / 2 - 0.85;
    const width = Math.max(stockWidth + 0.5, across * PLACE.width);
    this.setBounds(-width / 2, width / 2, placeTop - down * PLACE.height, ITEM / 2 + 0.25);
    this.deck(-stockWidth / 2 - 0.12, stockWidth / 2 + 0.12, stockBottom - ITEM / 2 - 0.12, ITEM / 2 + 0.12);
    this.bay = BAY[this.skin];
    this.places = Array.from({ length: groups }, (_, g) => {
      const row = Math.floor(g / across);
      const inRow = Math.min(across, groups - row * across);
      const x = (g % across - (inRow - 1) / 2) * PLACE.width;
      const y = placeTop - (row + 0.55) * PLACE.height;
      const place = this.add(this.bay.make(), x, y);
      place.userData.home = { x, y };
      return place;
    });
    this.items = Array.from({ length: n }, (_, i) => {
      const unit = UNITS[this.skin]();
      setTint(unit, SHARE_TINTS[this.skin][0]);
      const at = this.stockSpot(i);
      return this.add(unit, at.x, at.y);
    });
    this.itemScale = this.skin === 'aliens' ? 0.8 : 1;
    for (const item of this.items) item.scale.setScalar(this.itemScale);
    this.per = n / groups;
    this.share = this.bayLayout();
    this.rounds = 0;
    this.enter([...this.places, ...this.items]);
  }

  column(c) {
    return (spot(c) + (c >= 10 ? 0.3 : 0)) * ITEM;
  }

  stockSpot(i) {
    const row = Math.floor(i / this.perRow);
    const x = this.column(i % this.perRow) - this.column(this.perRow - 1) / 2;
    return { x, y: -spot(row) * ITEM };
  }

  // The rows and columns that show a share of `per` biggest in a bay.
  bayLayout() {
    let best = { step: 0 };
    for (let cols = 1; cols <= this.per; cols++) {
      const rows = Math.ceil(this.per / cols);
      const step = Math.min(ITEM, this.bay.width / cols, this.bay.height / rows);
      if (step >= best.step) best = { cols, rows, step };
    }
    return best;
  }

  // Where thing number `slot` of a place's share sits, and how big it is there.
  placeSpot(g, slot) {
    const { cols, rows, step } = this.share;
    const { x, y } = this.places[g].userData.home;
    return {
      x: x + ((slot % cols) - (cols - 1) / 2) * step,
      y: y + this.bay.y + ((rows - 1) / 2 - Math.floor(slot / cols)) * step,
      scale: Math.min(1, step / ITEM),
    };
  }

  /** Deals `rounds` things into every place, one by one; the rest go back to the pile. */
  deal(rounds) {
    const { groups } = this.spec;
    const dealt = rounds * groups;
    // Things from `from` up to `to` change places now; they fly one after another.
    const from = Math.min(this.rounds, rounds) * groups;
    const to = Math.max(this.rounds, rounds) * groups;
    const gap = to > from ? DEAL.spread / (to - from) : 0;
    this.items.forEach((item, i) => {
      const goal = i < dealt ? this.placeSpot(i % groups, Math.floor(i / groups)) : { ...this.stockSpot(i), scale: 1 };
      const scale = goal.scale * this.itemScale;
      const delay = THREE.MathUtils.clamp(i - from, 0, to - from) * gap;
      this.tweens.add(item, 'shrink', DEAL.move, (k) => item.scale.setScalar(item.scale.x + (scale - item.scale.x) * k), { delay });
      moveTo(this.tweens, item, goal.x, goal.y, i < dealt ? 0.1 : 0, DEAL.move, { delay, arc: i >= from && i < to ? 0.5 : 0 });
    });
    this.rounds = rounds;
    return to > from ? DEAL.spread + DEAL.move : 0;
  }

  light(picked) {
    const [plain, lit] = SHARE_TINTS[this.skin];
    const { groups } = this.spec;
    this.items.forEach((item, i) => {
      const on = i < this.rounds * groups && i % groups === picked;
      setTint(item, on ? lit : plain, on);
    });
  }

  countTag(g, delay) {
    const { x, y } = this.places[g].userData.home;
    this.tag(`place${g}`, this.per, x, y + 1.25, { colour: INK.total, size: 1.05, delay, z: 1.1 });
  }

  explain(spec, last) {
    this.dropTags();
    const picked = spec.pick;
    const done = this.deal(picked === undefined ? 0 : this.per);
    this.light(picked);
    if (picked === undefined) {
      this.places.forEach((place, g) => this.pulse(place, g * 0.09, 0.1));
      return;
    }
    this.pulse(this.places[picked], done, 0.14);
    if (last) this.countTag(picked, done);
  }

  // Deals the first rounds only, never so far that the share can be read off.
  hint() {
    this.dropTags();
    this.deal(Math.min(2, this.per - 1));
    this.light();
    this.places.forEach((place, g) => this.pulse(place, g * 0.07, 0.08));
    this.deps.sounds.row(0);
  }

  answer() {
    const done = this.deal(this.per);
    this.places.forEach((_, g) => this.countTag(g, done + g * 0.03));
    return done;
  }

  leave(delay) {
    const rise = (object, wait) => this.after(delay + wait, () => {
      const { x, y, z } = object.position;
      moveTo(this.tweens, object, x, y + LEAVE.rise, z, LEAVE.move);
    });
    const { groups } = this.spec;
    this.places.forEach((place, g) => {
      rise(place, g * LEAVE.gap);
      if (this.skin === 'aliens') this.after(delay, () => spinTo(this.tweens, place, 'z', g % 2 ? 0.2 : -0.2, 0.3));
      const { x, y } = place.userData.home;
      this.after(delay + g * LEAVE.gap, () => this.burst('fountain', x, y - 1, SPARKS, 14, 2.5));
    });
    this.items.forEach((item, i) => rise(item, (i % groups) * LEAVE.gap));
    this.after(delay, () => {
      this.dropTags();
      this.deps.sounds.launch();
    });
  }

  solved() {
    const start = this.answer() + LEAVE.delay;
    this.leave(start);
    return start + LEAVE.move + 0.15;
  }

  reveal() {
    return this.answer() + 1.4;
  }
}
