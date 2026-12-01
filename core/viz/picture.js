import { Group } from 'three';
import { createTweens, ease, popIn, pulse, after, moveTo } from './tween.js';
import { numberSprite } from './kit-helpers.js';
import { play } from '../sound.js';

// Lean the picture back a little so the tops of the counters show.
const TILT = 0.28;
// Space above the objects for the answer label.
const LABEL_ROOM = 1.7;
const TOTAL_SIZE = 1.35;
const COUNT_SIZE = 0.7;
// Running totals at the end of array rows are a bit bigger than counts on single counters.
const ROW_TOTAL_SIZE = 0.9;
const POP = 0.38;
// Objects pop in this far apart, the whole pop-in taking at most ENTER_SPREAD however many there are.
const ENTER_GAP = 0.05;
const ENTER_SPREAD = 0.45;
const WIGGLE = { time: 0.5, angle: 0.07, turns: 3 };
const RECENTRE = 0.45;
// How long the finished picture stays still before it whooshes off.
const SETTLE = 0.3;
// A payoff replays the explanation's pictures this much faster than the explanation.
const REPLAY_SPEED = 1.6;
const TICK = { base: 520, step: 28, top: 16, length: 0.06, gain: 0.05 };

export function answerText(problem) {
  const answer = problem?.answer;
  if (answer?.kind === 'fraction') return answer.d === 1 ? String(answer.n) : `${answer.n}/${answer.d}`;
  return String(answer?.value ?? '');
}

/**
 * One problem picture. Groups: root (placed and scaled by the tray) > content (tilt, wiggle) >
 * inner (centres the layout). Each type subclasses this and fills build(), and optionally
 * payoff(problem, speed) for solved/reveal, and fits(spec, from), apply(spec, speed) and
 * changeTime(from, spec, speed) for morphs.
 */
export class Picture {
  constructor(kit, spec, problem) {
    this.kit = kit;
    this.spec = spec;
    this.problem = problem;
    this.tweens = createTweens();
    this.root = new Group();
    this.content = new Group();
    this.inner = new Group();
    this.content.rotation.x = TILT;
    this.root.add(this.content);
    this.content.add(this.inner);
    this.time = 0;
    this.busyUntil = 0;
    this.finished = false;
    this.bounds = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
  }

  get type() {
    return this.spec.type;
  }

  get width() {
    return this.bounds.maxX - this.bounds.minX;
  }

  get height() {
    return this.bounds.maxY - this.bounds.minY + LABEL_ROOM;
  }

  get busy() {
    return this.time < this.busyUntil;
  }

  hold(seconds) {
    this.busyUntil = Math.max(this.busyUntil, this.time + seconds);
  }

  update(dt) {
    this.time += dt;
    this.tweens.update(dt);
  }

  // Keeps the layout centred; animated when the picture changes shape during a morph.
  setBounds(bounds, animate = false) {
    this.bounds = bounds;
    const x = -(bounds.minX + bounds.maxX) / 2;
    const y = -(bounds.minY + bounds.maxY + LABEL_ROOM) / 2;
    if (animate) moveTo(this.tweens, this.inner, x, y, 0, RECENTRE, { ease: ease.inOut });
    else this.inner.position.set(x, y, 0);
  }

  place(obj, x, y, z = 0) {
    obj.position.set(x, y, z);
    this.inner.add(obj);
    return obj;
  }

  // Pops objects in one after another, all within ENTER_SPREAD seconds.
  popAll(objects) {
    const gap = Math.min(ENTER_GAP, ENTER_SPREAD / objects.length);
    objects.forEach((obj, i) => popIn(this.tweens, obj, POP, i * gap));
  }

  // A number label (sprite inside a group, so it can scale without losing its shape).
  label(text, tint, x, y, size, delay = 0, z = 0.8) {
    const holder = new Group();
    holder.add(numberSprite(text, this.kit.tints[tint] ?? tint));
    holder.scale.setScalar(size);
    this.place(holder, x, y, z);
    popIn(this.tweens, holder, POP, delay);
    return holder;
  }

  // The answer, big and green above the picture.
  total(text, delay, bounds = this.bounds) {
    const x = (bounds.minX + bounds.maxX) / 2;
    return this.label(text, 'good', x, bounds.maxY + LABEL_ROOM / 2, TOTAL_SIZE, delay, 1.2);
  }

  /**
   * Counts entries one by one: each { obj, value, x, y } pulses and gets its number written on it.
   * Returns when the last count lands.
   */
  countUp(entries, delay, step) {
    entries.forEach((entry, i) => {
      const at = delay + i * step;
      pulse(this.tweens, entry.obj, POP, at);
      this.label(entry.value, 'good', entry.x, entry.y, COUNT_SIZE, at);
      after(this.tweens, at, () => tick(i));
    });
    return delay + entries.length * step;
  }

  wiggle() {
    const { content } = this;
    this.tweens.add(content, 'wiggle', WIGGLE.time, (k) => {
      content.rotation.z = Math.sin(k * Math.PI * 2 * WIGGLE.turns) * WIGGLE.angle * (1 - k);
    }, { ease: ease.linear });
  }

  // Right answer (speed 1) or answer shown after misses (slower); returns how long it runs.
  payoff(problem, speed) {
    this.total(answerText(problem), 0);
    return POP / speed;
  }

  // Plays the payoff, then the picture is done and the controller lets it whoosh off.
  finish(problem, speed = 1) {
    this.hold(this.payoff(problem, speed) + SETTLE / speed);
    this.finished = true;
  }

  // An explanation step. Returns false when the new spec needs a fresh picture instead.
  morph(spec) {
    if (!this.fits(spec)) return false;
    this.apply(spec, 1);
    return true;
  }

  // The number the picture counts to, for types that have one (count, take, array).
  value() {
    return null;
  }

  // Subclasses that can animate into `spec` say so here and do it in apply(spec, speed).
  fits() {
    return false;
  }

  // The problem's own explanation pictures that this one can play through, in order.
  stepSpecs(problem) {
    const specs = [];
    let last = JSON.stringify(this.spec);
    for (const step of problem?.steps ?? []) {
      const text = step.viz ? JSON.stringify(step.viz) : last;
      if (text !== last && step.viz.type === this.type) specs.push(step.viz);
      last = text;
    }
    return specs;
  }

  // Plays the explanation pictures quickly, one after another: { at: when the last ends, last: its spec }.
  replay(specs, speed) {
    let at = 0;
    let last = this.spec;
    for (const spec of specs) {
      if (!this.fits(spec, last)) break;
      after(this.tweens, at, () => this.apply(spec, speed * REPLAY_SPEED));
      at += this.changeTime(last, spec, speed * REPLAY_SPEED);
      last = spec;
    }
    return { at, last };
  }
}

function tick(i) {
  play([{ f: TICK.base + TICK.step * Math.min(i, TICK.top), d: TICK.length, type: 'triangle', gain: TICK.gain }]);
}

export { POP, ROW_TOTAL_SIZE, tick };
