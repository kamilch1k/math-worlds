import { Picture, answerText, POP } from './picture.js';
import { sliceStartAngle } from './kit-helpers.js';
import { emptyBounds, growBounds } from './group-layout.js';
import { moveTo, spinTo, popIn, popOut, pulse, after, ease } from './tween.js';

const RADIUS = 1.6;
const ROUND_GAP = 0.9;
const BAR = { length: 4.4, height: 1, gap: 0.9 };
const EXPLODE = 0.45;
// Strip pieces move out only a share of this, by how far they are from the middle.
const BAR_SPREAD = 1.2;
const GLUE_PULSE = 0.12;
const SPLIT_TIME = 0.3;
const CLOSE_TIME = 0.4;
const FLY_TIME = 0.55;
const FLY_SPREAD = 0.3;
const FLY_ARC = 1.2;
const COUNT_STEP = 0.14;
const COUNT_SPREAD = 0.9;
// Where a slice's number goes, as a share of the radius from the centre.
const LABEL_RADIUS = 0.62;
const EPSILON = 1e-3;
// A slice taken away (3/7 − 1/7) lifts off up and towards the camera.
const TAKE_TO = { y: 2.2, z: 1.5 };

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a / gcd(a, b)) * b;

// Slot tints of a whole in order; 'dim' parts are slices shown as taken away.
function slotTints(whole) {
  const tints = [];
  for (const part of whole.parts ?? []) for (let i = 0; i < part.n; i++) tints.push(part.tint ?? 'a');
  return tints;
}

function filledCount(whole) {
  return slotTints(whole).filter((tint) => tint !== 'dim').length;
}

function fillCounts(spec) {
  return spec.wholes.map(filledCount).join(',');
}

// The same picture with every whole cut into `d` slices (1/2 -> 4/8).
function resliced(spec, d) {
  return {
    ...spec,
    wholes: spec.wholes.map((whole) => ({ d, parts: (whole.parts ?? []).map((part) => ({ ...part, n: (part.n * d) / whole.d })) })),
  };
}

// All filled slices poured into as few wholes as they need (2/8 + 3/8 -> 5/8).
function packed(spec) {
  const d = spec.wholes[0].d;
  const tints = spec.wholes.flatMap(slotTints).filter((tint) => tint !== 'dim');
  const count = Math.max(1, Math.ceil(tints.length / d));
  const wholes = [];
  for (let w = 0; w < count; w++) {
    const parts = [];
    for (const tint of tints.slice(w * d, (w + 1) * d)) {
      const last = parts[parts.length - 1];
      if (last?.tint === tint) last.n += 1;
      else parts.push({ n: 1, tint });
    }
    wholes.push({ d, parts });
  }
  return { ...spec, wholes };
}

/** Wholes (pizza, cog, shell, strip) cut into d slices, some filled; morphs re-slice and merge them. */
export class FractionPicture extends Picture {
  get shape() {
    return this.spec.shape ?? 'round';
  }

  build() {
    this.wholes = this.spec.wholes.map((whole, w) => this.makeWhole(whole, w));
    this.setBounds(this.boundsFor(this.wholes.length));
    return this.wholes.flatMap((whole) => whole.slots.map((slot) => slot.obj));
  }

  // Wholes stand side by side; the band is wide and short.
  centre(w) {
    if (this.shape === 'bar') return { x: w * (BAR.length + BAR.gap), y: -BAR.height / 2 };
    return { x: w * (2 * RADIUS + ROUND_GAP), y: -RADIUS };
  }

  boundsFor(count) {
    const bounds = emptyBounds();
    for (let w = 0; w < count; w++) {
      const { x, y } = this.centre(w);
      const half = this.shape === 'bar' ? { x: BAR.length / 2, y: BAR.height / 2 } : { x: RADIUS, y: RADIUS };
      growBounds(bounds, { minX: x - half.x, maxX: x + half.x, minY: y - half.y, maxY: y + half.y });
    }
    return bounds;
  }

  // Slot s of whole w holds { obj, piece, tint }: obj is the kit's slice `piece`, turned or shifted into slot s.
  makeWhole(spec, w) {
    const tints = slotTints(spec);
    const { x, y } = this.centre(w);
    const slots = [];
    for (let s = 0; s < spec.d; s++) slots.push(this.makeSlot(s, spec.d, tints[s] ?? 'dim', x, y));
    return { d: spec.d, filled: filledCount(spec), x, y, slots };
  }

  makeSlot(s, d, tint, x, y) {
    return { obj: this.place(this.kit.slice(s, d, tint, this.shape), x, y), piece: s, tint };
  }

  // Unit vector from the whole's centre through the middle of slot s.
  outward(s, d) {
    if (this.shape === 'bar') return { x: (s + 0.5) / d - 0.5, y: 0 };
    const mid = sliceStartAngle(s, d) - Math.PI / d;
    return { x: Math.cos(mid), y: Math.sin(mid) };
  }

  labelPoint(whole, s) {
    if (this.shape === 'bar') return { x: whole.x + ((s + 0.5) / whole.d - 0.5) * BAR.length, y: whole.y };
    if (whole.d === 1) return { x: whole.x, y: whole.y };
    const dir = this.outward(s, whole.d);
    return { x: whole.x + dir.x * RADIUS * LABEL_RADIUS, y: whole.y + dir.y * RADIUS * LABEL_RADIUS };
  }

  // Replays the explanation's pictures (or works out the sum itself), then counts the filled slices.
  payoff(problem, speed) {
    const specs = this.stepSpecs(problem);
    const { at, last } = specs.length ? this.replay(specs, speed) : this.combine(problem, speed);
    // A common divisor is not a count of slices: it is shown as ': 6' over the reduced picture.
    if (problem?.answer?.divisor) {
      this.total(`: ${answerText(problem)}`, at);
      return at + POP;
    }
    const count = Math.max(1, last.wholes.reduce((sum, whole) => sum + filledCount(whole), 0));
    const step = Math.min(COUNT_STEP, COUNT_SPREAD / count) / speed;
    after(this.tweens, at, () => this.countUp(this.filledEntries(), 0, step));
    const end = at + count * step;
    this.total(answerText(problem), end);
    return end + POP;
  }

  // A sum of fractions: cut every whole to a common d, then pour the slices together.
  combine(problem, speed) {
    const ds = this.spec.wholes.map((whole) => whole.d);
    if (problem?.answer?.kind !== 'fraction' || ds.length < 2) return { at: 0, last: this.spec };
    const common = ds.reduce(lcm);
    const sliced = resliced(this.spec, common);
    const target = packed(sliced);
    const steps = [];
    if (ds.some((d) => d !== common)) steps.push(sliced);
    if (fillCounts(target) !== fillCounts(sliced)) steps.push(target);
    return this.replay(steps, speed);
  }

  filledEntries() {
    const entries = [];
    for (const whole of this.wholes) {
      for (let s = 0; s < whole.filled; s++) entries.push({ obj: whole.slots[s].obj, ...this.labelPoint(whole, s), value: entries.length + 1 });
    }
    return entries;
  }

  fits(spec, from = this.spec) {
    if ((spec.shape ?? 'round') !== (from.shape ?? 'round')) return false;
    if (spec.wholes.length === from.wholes.length) return true;
    const d = spec.wholes[0].d;
    return spec.wholes.length < from.wholes.length && [...from.wholes, ...spec.wholes].every((whole) => whole.d === d);
  }

  apply(spec, speed) {
    if (spec.wholes.length === this.wholes.length) this.reslice(spec, speed);
    else this.merge(spec, speed);
  }

  changeTime(from, spec, speed) {
    if (spec.wholes.length !== from.wholes.length) return (FLY_TIME + FLY_SPREAD + POP) / speed;
    const cut = spec.wholes.some((whole, w) => whole.d !== from.wholes[w].d);
    return (cut ? SPLIT_TIME * 2 + CLOSE_TIME : 2 * POP) / speed;
  }

  /**
   * Same wholes, new cuts or fills: a whole with a new d splits apart, swaps its slices for the
   * new ones and closes up (fewer, bigger pieces join in groups instead); a whole with only new
   * fills swaps the changed slices.
   */
  reslice(spec, speed) {
    spec.wholes.forEach((target, w) => {
      const whole = this.wholes[w];
      const tints = slotTints(target);
      if (target.d === whole.d) {
        whole.slots.forEach((slot, s) => {
          const tint = tints[s] ?? 'dim';
          if (slot.tint === tint) return;
          if (tint === 'dim') {
            const { x, y } = slot.obj.position;
            moveTo(this.tweens, slot.obj, x, y + TAKE_TO.y, TAKE_TO.z, POP / speed, { ease: ease.in });
          }
          popOut(this.tweens, slot.obj, POP / speed);
          whole.slots[s] = this.makeSlot(s, whole.d, tint, whole.x, whole.y);
          popIn(this.tweens, whole.slots[s].obj, POP / speed, POP / speed);
        });
      } else if (target.d < whole.d && whole.d % target.d === 0) {
        this.join(whole, target.d, tints, speed);
      } else {
        this.split(whole, target.d, tints, speed);
      }
      whole.filled = filledCount(target);
    });
    this.spec = spec;
  }

  split(whole, d, tints, speed) {
    const open = SPLIT_TIME / speed;
    const gap = EXPLODE;
    whole.slots.forEach((slot, s) => {
      const dir = this.outward(s, whole.d);
      moveTo(this.tweens, slot.obj, whole.x + dir.x * gap, whole.y + dir.y * gap, 0, open, { ease: ease.out });
      popOut(this.tweens, slot.obj, open, open);
    });
    whole.d = d;
    whole.slots = [];
    for (let s = 0; s < d; s++) {
      const slot = this.makeSlot(s, d, tints[s] ?? 'dim', whole.x, whole.y);
      const dir = this.outward(s, d);
      slot.obj.position.set(whole.x + dir.x * gap, whole.y + dir.y * gap, 0);
      popIn(this.tweens, slot.obj, open, open);
      moveTo(this.tweens, slot.obj, whole.x, whole.y, 0, CLOSE_TIME / speed, { delay: 2 * open, ease: ease.inOut });
      whole.slots.push(slot);
    }
  }

  // Reducing (4/6 -> 2/3): the slices that make one bigger piece move out together,
  // turn into that piece, and the whole closes up again. Takes as long as split().
  join(whole, d, tints, speed) {
    const open = SPLIT_TIME / speed;
    const size = whole.d / d;
    const gap = this.shape === 'bar' ? BAR_SPREAD : EXPLODE;
    const apart = (group) => {
      const dir = this.outward(group, d);
      return [whole.x + dir.x * gap, whole.y + dir.y * gap];
    };
    const old = whole.slots;
    old.forEach((slot, s) => moveTo(this.tweens, slot.obj, ...apart(Math.floor(s / size)), 0, open, { ease: ease.out }));
    const joined = Array.from({ length: d }, (_, group) => {
      const slot = this.makeSlot(group, d, tints[group] ?? 'dim', whole.x, whole.y);
      slot.obj.position.set(...apart(group), 0);
      slot.obj.visible = false;
      pulse(this.tweens, slot.obj, open, 2 * open, GLUE_PULSE);
      moveTo(this.tweens, slot.obj, whole.x, whole.y, 0, CLOSE_TIME / speed, { delay: 2 * open, ease: ease.inOut });
      return slot;
    });
    after(this.tweens, 2 * open, () => {
      for (const slot of old) slot.obj.removeFromParent();
      for (const slot of joined) slot.obj.visible = true;
    });
    whole.d = d;
    whole.slots = joined;
  }

  /** Same d everywhere, no more wholes than before: filled slices fly, in order, into the first wholes. */
  merge(spec, speed) {
    const d = spec.wholes[0].d;
    const incoming = this.wholes.flatMap((whole) => whole.slots.slice(0, whole.filled));
    const gap = FLY_SPREAD / speed / Math.max(1, incoming.length);
    const landed = FLY_TIME / speed;
    const kept = new Set();
    let next = 0;
    const wholes = spec.wholes.map((target, w) => {
      const { x, y } = this.centre(w);
      const filled = filledCount(target);
      const old = this.wholes[w];
      const slots = [];
      for (let s = 0; s < d; s++) {
        let slot = s < filled ? incoming[next++] : null;
        if (slot) this.flyInto(slot, s, d, x, y, next * gap, speed);
        else if (old && s >= old.filled) slot = old.slots[s];
        else {
          slot = this.makeSlot(s, d, 'dim', x, y);
          popIn(this.tweens, slot.obj, POP / speed, landed);
        }
        slots.push(slot);
        kept.add(slot);
      }
      return { d, filled, x, y, slots };
    });
    for (const whole of this.wholes) {
      for (const slot of whole.slots) if (!kept.has(slot)) popOut(this.tweens, slot.obj, POP / speed, landed / 2);
    }
    this.wholes = wholes;
    this.spec = spec;
    after(this.tweens, landed, () => this.setBounds(this.boundsFor(wholes.length), true));
  }

  // Flies a slice into slot s of the whole at (x, y), turning (or sliding, for strips) to fit.
  flyInto(slot, s, d, x, y, delay, speed) {
    const time = FLY_TIME / speed;
    const shift = this.shape === 'bar' ? ((s - slot.piece) * BAR.length) / d : 0;
    const turn = this.shape === 'bar' ? 0 : ((slot.piece - s) * 2 * Math.PI) / d;
    const { position, rotation } = slot.obj;
    if (Math.abs(position.x - x - shift) < EPSILON && Math.abs(position.y - y) < EPSILON && Math.abs(rotation.z - turn) < EPSILON) return;
    moveTo(this.tweens, slot.obj, x + shift, y, 0, time, { delay, arc: FLY_ARC, ease: ease.inOut });
    spinTo(this.tweens, slot.obj, 'z', turn, time, { delay, ease: ease.inOut });
  }
}
