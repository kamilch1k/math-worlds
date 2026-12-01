import { Group, Mesh } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Picture, POP } from './picture.js';
import { groupSlots, STEP, ROW } from './group-layout.js';
import { moveTo, popIn, popOut, pulse, spinTo, after, ease } from './tween.js';

// Loose counters on a pan up to this many; more are shown as tens rods plus ones.
const LOOSE_MAX = 50;
// Piles that would stand more than 6 rows of 5 tall use rows of 10 on both pans instead;
// rows of 5 keep the scales narrow enough for a phone.
const TALL_PILE = 30;
const WIDE_ROW = 10;
const BOX_STEP = 1.35;
const BOX_ROW = 1.4;
const PILE_GAP = 0.6;
const PAN = { minWidth: 5.2, pad: 0.8, height: 0.28, depth: 2.2, lift: 0.6, gap: 1.4 };
const BEAM = { height: 0.32, depth: 0.5 };
const POST = { width: 0.42, height: 1.5 };
const BASE = { width: 3, height: 0.35, depth: 1.6 };
const HANGER_WIDTH = 0.2;
const MAX_TILT = 0.2;
const TILT_PER_UNIT = 0.04;
// How fast the beam settles on its new angle (per second).
const TILT_RATE = 4;
const LEAVE = { time: 0.5, spread: 0.3, up: 4, out: 2.5 };
const SLIDE_TIME = 0.4;
const OPEN = { squash: 0.3, spin: 0.35 };
const CHANGE_TIME = LEAVE.time + LEAVE.spread + SLIDE_TIME;
const VALUE_SIZE = 1.4;

const block = new RoundedBoxGeometry(1, 1, 1, 2, 0.12);

function slab(material, w, h, d) {
  const mesh = new Mesh(block, material);
  mesh.scale.set(w, h, d);
  return mesh;
}

// `minus` (from the topics: x − 3) is weight missing from the pan, drawn as pale ghost counters.
function weight(side, xValue) {
  return side.units - (side.minus ?? 0) + (xValue ?? 0) * side.x;
}

function unitOptions(n, row) {
  return n > LOOSE_MAX ? { stack: true, row } : { stack: true, tens: 0, row };
}

function rowFor({ left, right }) {
  const biggest = Math.max(left.units, right.units, left.minus ?? 0, right.minus ?? 0);
  return biggest > TALL_PILE ? WIDE_ROW : ROW;
}

// The mystery boxes as a block standing on the pan, centred on x = 0.
function boxPile(count) {
  const across = Math.min(count, ROW);
  const ones = Array.from({ length: count }, (_, i) => ({
    x: ((i % ROW) - (across - 1) / 2) * BOX_STEP,
    y: BOX_ROW / 2 + Math.floor(i / ROW) * BOX_ROW,
  }));
  return { tens: [], ones, top: Math.ceil(count / ROW) * BOX_ROW, width: across * BOX_STEP };
}

// A pile of n counters standing on the pan, centred on x = 0.
function pile(n, options) {
  const layout = groupSlots(n, options);
  const ox = -(layout.bounds.minX + layout.bounds.maxX) / 2;
  const at = (slot) => ({ x: ox + slot.x, y: STEP / 2 + slot.y });
  return { tens: layout.tens.map(at), ones: layout.ones.map(at), top: STEP / 2 + layout.bounds.maxY, width: layout.bounds.maxX - layout.bounds.minX };
}

/**
 * Where everything on one pan goes: boxes, counters and ghosts side by side on the pan floor,
 * so nothing seems to float on top of a box.
 */
function panSlots(spec, row) {
  const boxes = boxPile(spec.x);
  const units = pile(spec.units, unitOptions(spec.units, row));
  const holes = pile(spec.minus ?? 0, { stack: true, tens: 0, row });
  const piles = [boxes, units, holes].filter((group) => group.width > 0);
  const width = piles.reduce((sum, group) => sum + group.width, PILE_GAP * Math.max(0, piles.length - 1));
  let left = -width / 2;
  for (const group of piles) {
    const dx = left + group.width / 2;
    for (const slot of [...group.tens, ...group.ones]) slot.x += dx;
    left += group.width + PILE_GAP;
  }
  const top = Math.max(0, ...piles.map((group) => group.top));
  return { boxes: boxes.ones, rods: units.tens, units: units.ones, holes: holes.ones, top, width };
}

/** Pan scales for equations: mystery boxes and counters on two pans; units leave both pans together. */
export class BalancePicture extends Picture {
  build() {
    this.xValue = this.spec.xValue ?? (this.problem?.answer?.kind === 'number' ? this.problem.answer.value : null);
    this.opened = false;
    const { left, right } = this.spec;
    this.row = rowFor(this.spec);
    this.tilt = this.targetTilt(this.spec);
    const stand = this.kit.material('stand');
    const base = this.place(slab(stand, BASE.width, BASE.height, BASE.depth), 0, -POST.height - BASE.height / 2);
    const post = this.place(slab(stand, POST.width, POST.height, POST.width), 0, -POST.height / 2);
    this.beam = this.place(new Group(), 0, 0);
    this.bar = slab(this.kit.material('beam'), 1, BEAM.height, BEAM.depth);
    this.beam.add(this.bar);
    this.sides = [this.makeSide(-1, left), this.makeSide(1, right)];
    this.setPanWidth(this.panWidthFor(this.spec));
    this.placePans();
    this.fitBounds(false);
    return [base, post, this.beam, ...this.sides.flatMap((side) => [side.pan, ...side.boxes, ...side.rods, ...side.units, ...side.holes])];
  }

  makeSide(dir, spec) {
    const pan = this.place(new Group(), 0, 0);
    const plate = slab(this.kit.material('pan'), 1, PAN.height, PAN.depth);
    plate.position.y = -PAN.height / 2;
    const hanger = slab(this.kit.material('stand'), HANGER_WIDTH, PAN.lift, HANGER_WIDTH);
    hanger.position.y = -PAN.height - PAN.lift / 2;
    pan.add(plate, hanger);
    const slots = panSlots(spec, this.row);
    const side = { dir, pan, plate, spec, top: slots.top };
    side.boxes = slots.boxes.map((slot) => this.put(side, this.kit.mystery(), slot));
    side.rods = slots.rods.map((slot) => this.put(side, this.kit.ten('a'), slot));
    side.units = slots.units.map((slot) => this.put(side, this.kit.unit('a'), slot));
    side.holes = slots.holes.map((slot) => this.put(side, this.kit.unit('dim'), slot));
    return side;
  }

  put(side, obj, slot) {
    obj.position.set(slot.x, slot.y, 0);
    side.pan.add(obj);
    return obj;
  }

  panWidthFor({ left, right }) {
    return Math.max(PAN.minWidth, panSlots(left, this.row).width + PAN.pad, panSlots(right, this.row).width + PAN.pad);
  }

  // Pans grow or shrink with what is on them, so the last step (x = 7) is not lost on huge pans.
  setPanWidth(width) {
    this.panWidth = width;
    this.arm = (width + PAN.gap) / 2;
    this.bar.scale.x = 2 * this.arm;
    for (const side of this.sides) side.plate.scale.x = width;
  }

  targetTilt(spec) {
    if (this.xValue === null && (spec.left.x || spec.right.x)) return 0;
    const diff = weight(spec.left, this.xValue) - weight(spec.right, this.xValue);
    return Math.max(-MAX_TILT, Math.min(MAX_TILT, diff * TILT_PER_UNIT));
  }

  placePans() {
    const sin = Math.sin(this.beam.rotation.z);
    const cos = Math.cos(this.beam.rotation.z);
    for (let i = 0; i < this.sides.length; i++) {
      const side = this.sides[i];
      side.pan.position.set(side.dir * this.arm * cos, side.dir * this.arm * sin + PAN.lift + PAN.height, 0);
    }
  }

  fitBounds(animate) {
    const top = Math.max(this.sides[0].top, this.sides[1].top);
    const halfWidth = this.arm + this.panWidth / 2;
    const swing = this.arm * Math.sin(MAX_TILT);
    this.setBounds({ minX: -halfWidth, maxX: halfWidth, minY: -POST.height - BASE.height, maxY: PAN.lift + PAN.height + top + swing }, animate);
  }

  update(dt) {
    super.update(dt);
    this.beam.rotation.z += (this.tilt - this.beam.rotation.z) * Math.min(1, dt * TILT_RATE);
    this.placePans();
  }

  fits() {
    return !this.opened;
  }

  changeTime(from, spec, speed) {
    return (CHANGE_TIME + (spec.xValue === undefined ? 0 : OPEN.squash + OPEN.spin)) / speed;
  }

  // Both pans change at the same moment; a spec with xValue then opens the boxes.
  apply(spec, speed) {
    const time = LEAVE.time / speed;
    const slide = time + LEAVE.spread / speed;
    [spec.left, spec.right].forEach((next, s) => this.changeSide(this.sides[s], next, time, slide, speed));
    this.spec = spec;
    this.xValue = spec.xValue ?? this.xValue;
    this.tilt = this.targetTilt(spec);
    const settled = CHANGE_TIME / speed;
    const from = this.panWidth;
    const to = this.panWidthFor(spec);
    this.tweens.add(this, 'panWidth', SLIDE_TIME / speed, (k) => this.setPanWidth(from + (to - from) * k), { delay: time });
    after(this.tweens, settled, () => this.fitBounds(true));
    if (spec.xValue !== undefined) after(this.tweens, settled, () => this.openBoxes(speed));
  }

  changeSide(side, next, time, slide, speed) {
    const slots = panSlots(next, this.row);
    const rebuild = (side.spec.units > LOOSE_MAX || next.units > LOOSE_MAX) && next.units !== side.spec.units;
    const gone = [
      ...side.boxes.splice(next.x),
      ...(rebuild ? [...side.rods.splice(0), ...side.units.splice(0)] : side.units.splice(next.units)),
      ...side.holes.splice(next.minus ?? 0),
    ];
    const gap = LEAVE.spread / speed / Math.max(1, gone.length);
    gone.forEach((obj, i) => {
      moveTo(this.tweens, obj, obj.position.x + side.dir * LEAVE.out, obj.position.y + LEAVE.up, 0, time, { delay: i * gap, ease: ease.in });
      popOut(this.tweens, obj, time, i * gap);
    });
    const fresh = [];
    const fill = (list, wanted, factory) => {
      for (let i = list.length; i < wanted.length; i++) {
        const obj = this.put(side, factory(), wanted[i]);
        list.push(obj);
        fresh.push(obj);
      }
      list.forEach((obj, i) => moveTo(this.tweens, obj, wanted[i].x, wanted[i].y, 0, SLIDE_TIME / speed, { delay: slide }));
    };
    fill(side.boxes, slots.boxes, () => this.kit.mystery());
    fill(side.rods, slots.rods, () => this.kit.ten('a'));
    fill(side.units, slots.units, () => this.kit.unit('a'));
    fill(side.holes, slots.holes, () => this.kit.unit('dim'));
    fresh.forEach((obj) => popIn(this.tweens, obj, POP / speed, slide));
    side.spec = next;
    side.top = slots.top;
  }

  // Replays the explanation (or takes the same away from both pans itself), then x shows its value.
  payoff(problem, speed) {
    const specs = this.stepSpecs(problem);
    let { at } = this.replay(specs.length ? specs : [this.simplified()], speed);
    if (!specs.some((spec) => spec.xValue !== undefined)) {
      after(this.tweens, at, () => this.openBoxes(speed));
      at += (OPEN.squash + OPEN.spin) / speed;
    }
    if (this.xValue !== null) this.total(`x = ${this.xValue}`, at);
    return at + POP;
  }

  // The same boxes and counters taken from both pans.
  simplified() {
    const { left, right } = this.spec;
    const units = Math.min(left.units, right.units);
    const boxes = Math.min(left.x, right.x);
    const less = (side) => ({ ...side, x: side.x - boxes, units: side.units - units });
    return { ...this.spec, left: less(left), right: less(right) };
  }

  openBoxes(speed) {
    this.opened = true;
    const open = OPEN.squash / speed;
    for (const side of this.sides) {
      for (const box of side.boxes) {
        pulse(this.tweens, box, open, 0, 0.25);
        spinTo(this.tweens, box, 'y', Math.PI * 2, OPEN.spin / speed, { delay: open });
        popOut(this.tweens, box, OPEN.spin / speed, open);
        if (this.xValue === null) continue;
        const value = this.label(this.xValue, 'good', 0, 0, VALUE_SIZE, open);
        side.pan.add(value);
        value.position.set(box.position.x, box.position.y, 0.8);
      }
    }
  }
}
