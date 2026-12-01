import { Curve, Vector3, Mesh, TubeGeometry } from 'three';
import { answerText, POP, tick } from './picture.js';
import { ScalePicture, INK, inkOf, changeText } from './scale-picture.js';
import { numberLayout, numberEntries } from './line-numbers.js';
import { colourMaterial } from './kit-helpers.js';
import { moveTo, popIn, pulse, after, ease } from './tween.js';

// One whole number is one world unit along the line.
const OVERHANG = 0.6;
const LINE_TOP = 0.07;
const TICK = { minor: 0.32, major: 0.5, zero: 0.95, thickness: 0.07, zeroThickness: 0.13 };
const NUMBER_GAP = 0.35;
const ARC = { perUnit: 0.38, min: 0.9, max: 2.6, radius: 0.07, segments: 48, radial: 8, head: 0.32 };
// A line is wide and short, so it shrinks most on a phone; hop sizes, the marker and the answer
// grow with the numbers to stay readable.
const HOP_LABEL = { grow: 1.1, gap: 0.6 };
const TOTAL_GROW = 1.6;
const HOP_TIME = { base: 0.35, perUnit: 0.05, max: 0.9 };
const SLIDE = { time: 0.3, arc: 0.6 };
const MARKER_SCALE = 1.15;
const MARKER_GROW = 0.95;
// A kit marker is about this tall at scale 1; arcs clear it so a hop's size never hides behind it.
const MARKER_HEIGHT = 1.3;
const MARKER_Z = 0.2;

const arcHeight = (hop, low) => Math.min(Math.max(ARC.max, low), Math.max(low, Math.abs(hop.to - hop.from) * ARC.perUnit));
const hopTime = (hop) => Math.min(HOP_TIME.max, HOP_TIME.base + HOP_TIME.perUnit * Math.abs(hop.to - hop.from));
const sameHop = (a, b) => a.from === b.from && a.to === b.to && a.tint === b.tint;

// The jump of one hop: a half sine wave from `from` to `to`, standing on the line.
class HopCurve extends Curve {
  constructor(hop, low) {
    super();
    this.hop = hop;
    this.height = arcHeight(hop, low);
  }

  getPoint(t, target = new Vector3()) {
    const { from, to } = this.hop;
    return target.set(from + (to - from) * t, LINE_TOP + this.height * Math.sin(Math.PI * t), 0);
  }
}

function commonHops(a, b) {
  let n = 0;
  while (n < a.length && n < b.length && sameHop(a[n], b[n])) n++;
  return n;
}

/**
 * The moves from one line picture to the next: hops that are new are jumped in order (with a
 * slide to a hop's start if the marker is not there), then a slide to the new marker.
 */
function movesBetween(marker, fromHops, spec) {
  const keep = commonHops(fromHops, spec.hops ?? []);
  const moves = [];
  let at = marker;
  for (const hop of (spec.hops ?? []).slice(keep)) {
    if (hop.from !== at) moves.push({ slide: hop.from });
    moves.push({ hop });
    at = hop.to;
  }
  if (spec.marker !== at) moves.push({ slide: spec.marker });
  return { keep, moves };
}

const moveTime = (move) => (move.hop ? hopTime(move.hop) : SLIDE.time);

/**
 * A number line: negative side cool, positive warm, zero marked; a marker (kit.marker) stands on
 * `marker` and every hop is an arc with its size on top. Morphs jump the new hops; a payoff with
 * no explanation pictures jumps from the marker to the answer.
 */
export class LinePicture extends ScalePicture {
  build() {
    const { min, max } = this.spec;
    this.layout = numberLayout(min, max);
    this.step = this.layout.step;
    this.numberSize = this.layout.size;
    this.hopSize = this.numberSize * HOP_LABEL.grow;
    this.totalSize = this.numberSize * TOTAL_GROW;
    this.numbers = new Map();
    const parts = [...this.signedAxis(min, max, (n) => ({ x: n, y: 0 }), OVERHANG), ...this.buildTicks()];
    this.marker = this.add(this.kit.marker(), MARKER_Z);
    const markerScale = Math.max(MARKER_SCALE, this.numberSize * MARKER_GROW);
    this.marker.scale.setScalar(markerScale);
    this.arcLow = Math.max(ARC.min, MARKER_HEIGHT * markerScale);
    this.marker.position.set(this.spec.marker, LINE_TOP, MARKER_Z);
    this.markerAt = this.spec.marker;
    this.hops = (this.spec.hops ?? []).map((hop) => this.makeHop(hop, true));
    this.syncNumbers(this.spec);
    const top = LINE_TOP + Math.max(ARC.max, this.arcLow) + HOP_LABEL.gap + this.hopSize / 2 + this.totalSize;
    const bottom = -(TICK.zero / 2 + NUMBER_GAP + this.numberSize * (this.layout.rows - 1 + this.layout.zeroGrow));
    this.setBounds({ minX: min - OVERHANG - this.numberSize, maxX: max + OVERHANG * 2 + this.numberSize / 2, minY: bottom, maxY: top });
    return [...parts, this.marker, ...this.hops.flatMap((item) => [item.tube, item.head])];
  }

  // Every whole number gets a tick (every step / 5 on long lines); labelled ones are longer, zero longest.
  buildTicks() {
    const { min, max, zero = true } = this.spec;
    const every = this.step <= 2 ? 1 : this.step / 5;
    const ink = colourMaterial(INK);
    const ticks = [];
    for (let n = Math.ceil(min / every) * every; n <= max; n += every) {
      const isZero = zero && n === 0;
      const length = isZero ? TICK.zero : n % this.step === 0 ? TICK.major : TICK.minor;
      ticks.push(this.bar(ink, n, -length / 2, n, length / 2, isZero ? TICK.zeroThickness : TICK.thickness));
    }
    return ticks;
  }

  // Numbers under the line (see line-numbers.js); they change as hops add new ends.
  syncNumbers(spec, delay = 0) {
    this.syncLabels(this.numbers, numberEntries(spec, this.layout, -(TICK.zero / 2 + NUMBER_GAP)), delay);
  }

  // A hop's arc, its arrowhead and its size label; drawn at once or left to grow (drawn = false).
  makeHop(hop, drawn) {
    const curve = new HopCurve(hop, this.arcLow);
    const colour = this.kit.tints[hop.tint] ?? hop.tint ?? INK;
    const geometry = new TubeGeometry(curve, ARC.segments, ARC.radius, ARC.radial, false);
    const tube = this.add(new Mesh(geometry, colourMaterial(colour)));
    const end = curve.getPoint(1);
    const tangent = curve.getTangent(1);
    const head = this.arrow(colourMaterial(colour), end.x, end.y, Math.atan2(tangent.y, tangent.x), ARC.head);
    const item = { hop, tube, head, label: null };
    const showLabel = () => {
      item.label = this.label(changeText(hop.to - hop.from), inkOf(colour), (hop.from + hop.to) / 2, LINE_TOP + curve.height + HOP_LABEL.gap, this.hopSize);
    };
    if (drawn) showLabel();
    else {
      geometry.setDrawRange(0, 0);
      head.visible = false;
      item.reveal = showLabel;
    }
    return item;
  }

  // The marker rides the arc while it draws; returns when it lands.
  jump(hop, delay, speed) {
    const item = this.makeHop(hop, false);
    const curve = new HopCurve(hop, this.arcLow);
    const perSegment = ARC.radial * 6;
    const point = new Vector3();
    this.tweens.add(this.marker, 'position', hopTime(hop) / speed, (k) => {
      item.tube.geometry.setDrawRange(0, Math.round(k * ARC.segments) * perSegment);
      curve.getPoint(k, point);
      this.marker.position.set(point.x, point.y, MARKER_Z);
    }, { delay, ease: ease.inOut });
    const end = delay + hopTime(hop) / speed;
    after(this.tweens, end, () => {
      item.head.visible = true;
      popIn(this.tweens, item.head, POP / 2);
      item.reveal();
      tick(Math.abs(hop.to - hop.from));
    });
    this.hops.push(item);
    return end;
  }

  // The answer, big, in the room kept for it at the top of the bounds.
  total(text, delay) {
    const x = (this.bounds.minX + this.bounds.maxX) / 2;
    return this.label(text, 'good', x, this.bounds.maxY - this.totalSize / 2, this.totalSize, delay, 1.2);
  }

  slide(to, delay, speed) {
    moveTo(this.tweens, this.marker, to, LINE_TOP, MARKER_Z, SLIDE.time / speed, { delay, arc: SLIDE.arc });
    return delay + SLIDE.time / speed;
  }

  fits(spec, from = this.spec) {
    return spec.min === from.min && spec.max === from.max;
  }

  changeTime(from, spec, speed) {
    const { moves } = movesBetween(from.marker, from.hops ?? [], spec);
    return moves.reduce((sum, move) => sum + moveTime(move), 0) / speed + POP;
  }

  apply(spec, speed) {
    const { keep, moves } = movesBetween(this.markerAt, this.hops.map((item) => item.hop), spec);
    this.drop(this.hops.splice(keep).flatMap((item) => [item.tube, item.head, item.label]));
    let at = 0;
    for (const move of moves) at = move.hop ? this.jump(move.hop, at, speed) : this.slide(move.slide, at, speed);
    this.markerAt = spec.marker;
    this.spec = spec;
    this.syncNumbers(spec);
  }

  // Replays the explanation's lines; with none, the marker jumps to the answer when it is on the line.
  payoff(problem, speed) {
    const specs = this.stepSpecs(problem);
    let { at, last } = this.replay(specs, speed);
    const answer = problem?.answer?.kind === 'number' ? problem.answer.value : null;
    const onLine = answer !== null && answer >= last.min && answer <= last.max && answer !== last.marker;
    if (!specs.length && onLine) {
      const final = { ...last, marker: answer, hops: [...(last.hops ?? []), { from: last.marker, to: answer, tint: 'good' }] };
      after(this.tweens, at, () => this.apply(final, speed));
      at += this.changeTime(last, final, speed);
    }
    pulse(this.tweens, this.marker, POP, at);
    this.total(answerText(problem), at);
    return at + POP;
  }
}
