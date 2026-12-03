// Sharing: `n` things lie in a tray in rows of ten, with `groups` places in front of it. They are
// dealt out one to each place, round after round.
import * as THREE from 'three';
import { Model, COLOURS, place, arc, clamp01, outBack } from './model.js';
import { built, soft, slab, box, fish, yarn, sitterGeometry, WHITE, GROOVE } from './units.js';

const col = (hex) => new THREE.Color(hex);
const WOOD = col('#c98a58');
const WOOD_DARK = col('#8f5a3a');
const LIT = col('#ffcf33');
const COATS = ['#f7a85c', '#c6cbdc', '#ffe2bd', '#c59070', '#ffffff'].map(col);

const KINDS = {
  fish: {
    cell: [0.36, 0.23],
    colours: ['#4fb4f5', '#ff944d', '#a98af5', '#3fd0a6'].map(col),
    geometry: fish,
    scale: 0.68,
    shift: 0.022,
    y: 0.1,
    quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, Math.PI / 2, 'YXZ')),
    place: col('#d6f4e6'),
    kitten: 0.4,
  },
  yarn: {
    cell: [0.27, 0.27],
    colours: ['#ff7f9f', '#4fb2ea', '#ffb52e', '#a98af5'].map(col),
    geometry: yarn,
    scale: 0.8,
    shift: 0,
    y: 0.15,
    quat: new THREE.Quaternion(),
    place: col('#e2a862'),
    kitten: 0,
  },
};

const ROW = 10;
const GAP = 0.16;
// Between lines of places, and after the last: room for each place's number, clear of its things.
const LINE_GAP = 0.34;
const COUNT_SIZE = 0.55;
const PAD = 0.1;
// The shape (width over depth) the places and the tray are arranged towards.
const ASPECT = 1.5;
const FLY = { time: 0.5, height: 0.7 };
const DEAL_TIME = { solved: 0.7, reveal: 1.8, step: 1.2 };

const at = new THREE.Vector3();

// A plate with a raised rim or a wicker basket; white parts take the instance colour.
function container(kind, width, depth) {
  return built(`${kind}:${width.toFixed(2)}:${depth.toFixed(2)}`, (kit) => {
    if (kind === 'fish') {
      kit.add(slab(width, depth, 0.04, 0.16).translate(0, -0.015, 0), { color: GROOVE });
      kit.add(slab(width - 0.09, depth - 0.09, 0.008, 0.12).translate(0, 0.026, 0), { color: WHITE, outline: 0 });
      return;
    }
    // The woven floor: strips, every other one darker.
    const strips = Math.max(3, Math.round(depth / 0.1));
    for (let i = 0; i < strips; i++) {
      const strip = box(width - 0.04, 0.04, depth / strips).translate(0, 0, ((i + 0.5) / strips - 0.5) * depth);
      kit.add(strip, { color: i % 2 ? GROOVE : WHITE, outline: 0 });
    }
    for (const side of [-1, 1]) {
      const long = soft(width, 0.12, 0.07, 0.03).translate(0, 0.04, side * (depth / 2 - 0.02));
      const short = soft(0.07, 0.12, depth, 0.03).translate(side * (width / 2 - 0.02), 0.04, 0);
      kit.add(long, { color: WOOD });
      kit.add(short, { color: WOOD });
    }
  });
}

function sourceTray(width, depth) {
  return built(`source:${width.toFixed(2)}:${depth.toFixed(2)}`, (kit) => {
    kit.add(soft(width, 0.045, depth, 0.02).translate(0, 0.008, 0), { color: WOOD });
    for (const side of [-1, 1]) kit.add(box(width, 0.07, 0.035).translate(0, 0.035, side * depth / 2), { color: WOOD_DARK });
  });
}

// How many columns each place has and how many places a line holds, for the squarest fit.
function layout(kind, n, groups) {
  const [w, d] = kind.cell;
  const per = n / groups;
  const trayWidth = Math.min(n, ROW) * w + PAD;
  const trayDepth = Math.ceil(n / ROW) * d + PAD;
  let best = null;
  // At least two columns, so a place never becomes one long line.
  const columns = per > 20 ? [5, ROW] : [2, 3, 4, 5].filter((cols) => cols <= per);
  for (const cols of columns.length ? columns : [1]) {
    for (let across = 1; across <= groups; across++) {
      const placeWidth = Math.max(cols * w, 0.34) + PAD;
      const placeDepth = Math.ceil(per / cols) * d + PAD + kind.kitten;
      const width = Math.max(trayWidth, across * (placeWidth + GAP) - GAP);
      const depth = trayDepth + GAP + Math.ceil(groups / across) * (placeDepth + LINE_GAP);
      const cost = Math.max(width / ASPECT, depth);
      if (!best || cost < best.cost - 0.001) best = { cost, cols, across, placeWidth, placeDepth, width, depth, trayWidth, trayDepth, per };
    }
  }
  return best;
}

export class ShareModel extends Model {
  constructor(kindId, spec, deps) {
    super(false, deps);
    this.skinId = kindId;
    this.spec = spec;
    const kind = KINDS[kindId];
    this.kind = kind;
    const { n, groups } = spec;
    const plan = layout(kind, n, groups);
    const [w, d] = kind.cell;

    this.solid(sourceTray(plan.trayWidth, plan.trayDepth)).position.set(plan.width / 2, 0, plan.trayDepth / 2);
    const perRow = Math.min(n, ROW);
    this.home = Array.from({ length: n }, (_, i) => [
      plan.width / 2 + ((i % ROW) - (perRow - 1) / 2) * w,
      PAD / 2 + (Math.floor(i / ROW) + 0.5) * d,
    ]);

    // A big spread is seen from further off, so its numbers grow with it.
    this.numberSize = Math.min(0.75, Math.max(0.42, plan.depth * 0.14));
    this.places = this.addPlaces(plan, groups);
    this.items = this.batch(kind.geometry(), n);
    // Dealt from the end of the tray, so what is left stays in neat rows.
    this.things = this.home.map((home, i) => {
      const turn = n - 1 - i;
      const target = this.places[turn % groups];
      const slot = Math.floor(turn / groups);
      const col = slot % plan.cols;
      const used = Math.min(plan.cols, plan.per);
      const to = [target.u + (col - (used - 1) / 2) * w, target.top + kind.kitten + PAD / 2 + (Math.floor(slot / plan.cols) + 0.5) * d];
      return { home, to, turn, at: Infinity };
    });
    this.things.forEach((thing, i) => this.items.setColorAt(i, kind.colours[Math.floor(i / ROW) % kind.colours.length]));
    this.dealt = 0;
    this.joy = -Infinity;
    this.totalSign = this.label(plan.width / 2, -0.36, this.numberSize * 1.5, COLOURS.answer, 0.35);
    // The running total of what has been dealt, beside the tray.
    const aside = (plan.width + plan.trayWidth) / 2 + 0.32;
    this.running = this.label(aside, plan.trayDepth / 2, this.numberSize);
    const right = Math.max(0.1, aside + 0.32 - plan.width);
    this.stand(plan.width, plan.depth, { right, left: right, top: 0.58, rise: 0.35 });
    this.frame();
  }

  // The plates (each with its kitten) or baskets, and the count written in front of each.
  addPlaces(plan, groups) {
    const { kitten } = this.kind;
    this.bases = this.batch(container(this.skinId, plan.placeWidth, plan.placeDepth - kitten), groups);
    this.kittens = kitten ? this.batch(sitterGeometry(), groups) : null;
    return Array.from({ length: groups }, (_, g) => {
      const line = Math.floor(g / plan.across);
      const inLine = Math.min(plan.across, groups - line * plan.across);
      const u = plan.width / 2 + ((g % plan.across) - (inLine - 1) / 2) * (plan.placeWidth + GAP);
      const top = plan.trayDepth + GAP + line * (plan.placeDepth + LINE_GAP);
      place(this.bases, g, at.set(u, 0, top + kitten + (plan.placeDepth - kitten) / 2));
      this.bases.setColorAt(g, this.kind.place);
      this.kittens?.setColorAt(g, COATS[g % COATS.length]);
      const count = this.label(u, top + plan.placeDepth + LINE_GAP / 2, Math.min(COUNT_SIZE, this.numberSize), COLOURS.count);
      return { g, u, top, label: count };
    });
  }

  frame() {
    const { kind } = this;
    let landed = 0;
    this.things.forEach((thing, i) => {
      const k = clamp01((this.time - thing.at) / FLY.time);
      if (k >= 1) landed++;
      const [u0, v0] = thing.home;
      const [u1, v1] = thing.to;
      const drop = (1 - outBack(clamp01((this.time - Math.floor(i / ROW) * 0.03) / 0.4))) * 0.5;
      const bounce = k >= 1 ? arc(clamp01((this.time - this.joy - thing.turn * 0.012) / 0.45)) * 0.22 : 0;
      at.set(u0 + (u1 - u0) * k + kind.shift, kind.y + arc(k) * FLY.height + drop + bounce, v0 + (v1 - v0) * k);
      place(this.items, i, at, kind.scale, kind.quat);
    });
    if (!this.kittens) return;
    for (const target of this.places) {
      const hop = arc(clamp01((this.time - this.joy - target.g * 0.08) / 0.45)) * 0.25;
      const breathe = 1 + 0.025 * Math.sin(this.time * 2.2 + target.g * 1.7);
      place(this.kittens, target.g, at.set(target.u, 0.02 + hop, target.top + this.kind.kitten * 0.55), 1.35 * breathe);
    }
  }

  /** Deals so that the first `count` turns are on their places, spread over `seconds`. */
  deal(count, seconds) {
    const fresh = this.things.filter((thing) => thing.turn < count && thing.at === Infinity).sort((a, b) => a.turn - b.turn);
    for (const thing of this.things) if (thing.turn >= count) thing.at = Infinity;
    const gap = fresh.length > 1 ? seconds / (fresh.length - 1) : 0;
    fresh.forEach((thing, i) => {
      thing.at = this.time + i * Math.min(gap, 0.18);
    });
    this.dealt = count;
    return fresh.length ? (fresh.length - 1) * Math.min(gap, 0.18) + FLY.time : 0;
  }

  reset() {
    this.cancel();
    this.totalSign.hide();
    this.running.hide();
    for (const target of this.places) {
      target.label.hide();
      this.bases.setColorAt(target.g, this.kind.place);
    }
  }

  light(g) {
    this.bases.setColorAt(g, LIT);
  }

  // One more round, one to each; the last round is left for the kid to work out.
  hint() {
    const { n, groups } = this.spec;
    this.cancel();
    const next = Math.min(this.dealt + groups, n - groups);
    if (next <= this.dealt) return;
    const dealing = this.deal(next, 0.18 * groups);
    this.running.show(String(next), dealing);
    this.sounds.pop();
  }

  explain(spec, isLast) {
    this.reset();
    if (spec.pick === undefined) {
      this.deal(0, 0);
      return;
    }
    const dealing = this.deal(this.spec.n, DEAL_TIME.step);
    this.after(dealing, () => {
      this.light(spec.pick);
      this.places[spec.pick].label.show(isLast ? String(this.spec.n / this.spec.groups) : '?', 0, isLast ? COLOURS.answer : COLOURS.count);
    });
  }

  finish(slow) {
    this.reset();
    const dealing = this.deal(this.spec.n, slow ? DEAL_TIME.reveal : DEAL_TIME.solved);
    const per = this.spec.n / this.spec.groups;
    this.after(dealing, () => {
      this.joy = this.time;
      this.totalSign.show(String(per));
      for (const target of this.places) {
        this.light(target.g);
        target.label.show(String(per), target.g * 0.06, COLOURS.answer);
        this.fx.heartsAt(this.point(target.u, 0.45, target.top + this.kind.kitten), 2, 0.6, 0.7);
      }
      if (slow) return;
      this.sounds.chime();
      this.after(0.3, () => this.sounds.mew());
    });
    return dealing + (slow ? 1.5 : 1.6);
  }
}
