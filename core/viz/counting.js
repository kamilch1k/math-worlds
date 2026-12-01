import { Picture, answerText, POP } from './picture.js';
import { groupSlots, rodUnitX, ROD_HALF, TEN, growBounds, emptyBounds, shiftBounds } from './group-layout.js';
import { moveTo, popIn, popOut, ease } from './tween.js';

const GROUP_GAP = 1.7;
const MERGE_TIME = 0.4;
const MERGE_ARC = 0.9;
const MERGE_SPREAD = 0.15;
const LEAVE_TIME = 0.45;
const LEAVE_SPREAD = 0.3;
const LEAVE_TO = { x: 4, y: 3, z: 2 };
// Fast counting: one step at most this long, the whole count at most COUNT_SPREAD.
const COUNT_STEP = 0.1;
const COUNT_SPREAD = 0.55;

// Rods count by tens at their right end, then the ones carry on.
function countEntries(rods, units) {
  const rodEntries = rods.map((rod, i) => ({ obj: rod.obj, x: rod.x + ROD_HALF, y: rod.y, value: (i + 1) * TEN }));
  const base = rods.length * TEN;
  return [...rodEntries, ...units.map((unit, i) => ({ obj: unit.obj, x: unit.x, y: unit.y, value: base + i + 1 }))];
}

export function countStep(entries, speed) {
  return Math.min(COUNT_STEP, COUNT_SPREAD / Math.max(1, entries.length)) / speed;
}

// Slots for groups side by side, each slot tagged with its group's tint.
function layoutGroups(groups) {
  const tens = [];
  const ones = [];
  const bounds = emptyBounds();
  let cursor = 0;
  for (const group of groups) {
    const layout = groupSlots(group.n);
    const ox = cursor - layout.bounds.minX;
    const tint = group.tint ?? 'a';
    for (const slot of layout.tens) tens.push({ x: ox + slot.x, y: slot.y, tint });
    for (const slot of layout.ones) ones.push({ x: ox + slot.x, y: slot.y, tint });
    growBounds(bounds, shiftBounds(layout.bounds, ox, 0));
    cursor = ox + layout.bounds.maxX + GROUP_GAP;
  }
  return { tens, ones, bounds };
}

const totalOf = (spec) => spec.groups.reduce((sum, group) => sum + group.n, 0);
const rodsOf = (spec) => layoutGroups(spec.groups).tens.length;

/** Groups side by side (5 + 3); solved: they merge (ten ones snap into a rod) and count up. */
export class CountPicture extends Picture {
  build() {
    const layout = layoutGroups(this.spec.groups);
    const make = (slot, obj) => ({ obj: this.place(obj, slot.x, slot.y), x: slot.x, y: slot.y, tint: slot.tint });
    this.rods = layout.tens.map((slot) => make(slot, this.kit.ten(slot.tint)));
    this.units = layout.ones.map((slot) => make(slot, this.kit.unit(slot.tint)));
    this.setBounds(layout.bounds);
    return [...this.rods, ...this.units].map((counter) => counter.obj);
  }

  payoff(problem, speed) {
    const total = totalOf(this.spec);
    const merged = this.spec.groups.length > 1 ? this.regroup([{ n: total, tint: 'good' }], speed, true) : 0;
    const entries = countEntries(this.rods, this.units);
    const end = this.countUp(entries, merged, countStep(entries, speed));
    this.total(answerText(problem), end);
    return end + POP;
  }

  value() {
    return totalOf(this.spec);
  }

  // Any regrouping of the same total (8 + 5 -> 8 + 2 + 3 -> 10 + 3), as long as no rod has to break.
  fits(spec, from = this.spec) {
    return totalOf(spec) === totalOf(from) && rodsOf(spec) >= rodsOf(from);
  }

  apply(spec, speed) {
    this.regroup(spec.groups, speed, false);
    this.spec = spec;
  }

  changeTime(from, spec, speed) {
    return (MERGE_TIME + MERGE_SPREAD + POP) / speed;
  }

  /**
   * Counters fly to the slots of the new groups, rods first; each ten loose ones that land in a
   * rod's place snap into a rod. Counters take their new group's tint unless keepTints.
   * Returns when everything has landed.
   */
  regroup(groups, speed, keepTints) {
    const target = layoutGroups(groups);
    const ox = (this.bounds.minX + this.bounds.maxX) / 2 - (target.bounds.minX + target.bounds.maxX) / 2;
    const time = MERGE_TIME / speed;
    const gap = MERGE_SPREAD / speed / Math.max(1, this.units.length);
    const landed = time + MERGE_SPREAD / speed;
    const fly = (counter, x, y, i) => {
      counter.x = x;
      counter.y = y;
      moveTo(this.tweens, counter.obj, x, y, 0, time, { arc: MERGE_ARC, delay: i * gap, ease: ease.inOut });
    };
    const retint = (counter, tint, factory) => (keepTints || counter.tint === tint ? counter : this.swap(counter, factory(tint), tint, landed));
    const rods = this.rods.map((rod, i) => {
      const slot = target.tens[i];
      fly(rod, ox + slot.x, slot.y, 0);
      return retint(rod, slot.tint, (tint) => this.kit.ten(tint));
    });
    const made = (target.tens.length - rods.length) * TEN;
    this.units.slice(0, made).forEach((unit, j) => {
      const slot = target.tens[rods.length + Math.floor(j / TEN)];
      fly(unit, rodUnitX(ox + slot.x, j % TEN), slot.y, j);
      popOut(this.tweens, unit.obj, POP / 2, landed);
    });
    for (let k = rods.length; k < target.tens.length; k++) {
      const slot = target.tens[k];
      const rod = { obj: this.kit.ten(keepTints ? 'good' : slot.tint), x: ox + slot.x, y: slot.y, tint: slot.tint };
      this.place(rod.obj, rod.x, rod.y);
      popIn(this.tweens, rod.obj, POP, landed);
      rods.push(rod);
    }
    this.units = this.units.slice(made).map((unit, i) => {
      const slot = target.ones[i];
      fly(unit, ox + slot.x, slot.y, made + i);
      return retint(unit, slot.tint, (tint) => this.kit.unit(tint));
    });
    this.rods = rods;
    this.setBounds(shiftBounds(target.bounds, ox, 0), true);
    return landed;
  }

  // Once a counter lands, a new one in the new tint takes its place.
  swap(counter, obj, tint, at) {
    popOut(this.tweens, counter.obj, POP / 2, at);
    this.place(obj, counter.x, counter.y);
    popIn(this.tweens, obj, POP, at);
    return { obj, x: counter.x, y: counter.y, tint };
  }
}

/** n counters, the last `remove` of them marked; solved: those leave and the rest count up. */
export class TakePicture extends Picture {
  build() {
    const { n, remove } = this.spec;
    let tens = n > TEN ? Math.floor(n / TEN) : 0;
    const removeTens = Math.floor(remove / TEN);
    const removeOnes = remove % TEN;
    // Not enough loose ones to take: one rod is already broken into ten ones.
    if (tens > removeTens && removeOnes > n - tens * TEN) tens -= 1;
    const layout = groupSlots(n, { tens });
    const keepTens = layout.tens.length - removeTens;
    const keepOnes = layout.ones.length - removeOnes;
    const make = (slots, keep, factory) => slots.map((slot, i) => {
      const obj = this.place(factory(i < keep ? 'a' : 'b'), slot.x, slot.y);
      return { obj, x: slot.x, y: slot.y };
    });
    const rods = make(layout.tens, keepTens, (tint) => this.kit.ten(tint));
    const units = make(layout.ones, keepOnes, (tint) => this.kit.unit(tint));
    this.keep = { rods: rods.slice(0, keepTens), units: units.slice(0, keepOnes) };
    this.gone = [...rods.slice(keepTens), ...units.slice(keepOnes)];
    this.setBounds(layout.bounds);
    return [...rods, ...units].map((c) => c.obj);
  }

  value() {
    return this.spec.n - this.spec.remove;
  }

  payoff(problem, speed) {
    const time = LEAVE_TIME / speed;
    const gap = LEAVE_SPREAD / speed / Math.max(1, this.gone.length);
    this.gone.forEach(({ obj, x, y }, i) => {
      moveTo(this.tweens, obj, x + LEAVE_TO.x, y + LEAVE_TO.y, LEAVE_TO.z, time, { delay: i * gap, ease: ease.in });
      popOut(this.tweens, obj, time, i * gap);
    });
    const start = this.gone.length ? time + this.gone.length * gap : 0;
    const entries = countEntries(this.keep.rods, this.keep.units);
    const end = this.countUp(entries, start, countStep(entries, speed));
    this.total(answerText(problem), end);
    return end + POP;
  }
}
