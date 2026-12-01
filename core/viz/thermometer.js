import { Color, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { answerText, POP, tick } from './picture.js';
import { ScalePicture, INK, FADED_INK, COOL, WARM, inkFor, inkOf, paleOf, signedText, changeText, labelStep } from './scale-picture.js';
import { colourMaterial, numberSprite } from './kit-helpers.js';
import { popIn, pulse, after, ease } from './tween.js';

// The scale from min to max is this tall, whatever the range.
const SCALE_HEIGHT = 7;
const TUBE = { radius: 0.42, top: 0.6 };
const LIQUID_RADIUS = 0.27;
const BULB = { radius: 0.85, liquid: 0.66, y: -1.05 };
// One card behind the scale, the readouts and the change bracket.
const BOARD = { left: -3.3, pad: 0.45, depth: 0.3, z: -0.6, round: 0.3 };
const TICK = { minor: 0.32, major: 0.58, zero: 0.95, thickness: 0.06, zeroThickness: 0.12, z: -0.3 };
// Pale cold / warm bands behind the ticks and numbers.
const ZONE = { left: -3.05, depth: 0.05, z: -0.42 };
const MOST_LABELS = 9;
const NUMBER = { size: 1.1, gap: 0.2 };
const ZERO_GROW = 1.2;
// The faded "was" readout at `from` is `was` times the size of the live one.
const READOUT = { x: 0.72, size: 1.25, was: 0.8, pointer: 0.32, z: 0.4 };
const BRACKET = { x: 3.35, thickness: 0.12, cap: 0.4, size: 1.1, gap: 0.35 };
const RIGHT_EDGE = 5.4;
const DEGREE = '°';
// The liquid turns from blue to red over this many degrees above zero (0° itself is still freezing).
const COLOUR_BLEND = 1;
const LIQUID_COOL = '#3d8bff';
const LIQUID_WARM = '#ff4d4d';
const POUR = { base: 0.45, perDegree: 0.06, max: 1.6 };
// A thermometer with `from` starts pouring once it has popped in.
const SHOW_POUR_DELAY = 0.6;

const boardGeometry = new RoundedBoxGeometry(1, 1, BOARD.depth, 2, BOARD.round);
const tubeGeometry = new CylinderGeometry(TUBE.radius, TUBE.radius, 1, 24);
const liquidGeometry = new CylinderGeometry(LIQUID_RADIUS, LIQUID_RADIUS, 1, 16).translate(0, 0.5, 0);
const bulbGeometry = new SphereGeometry(BULB.radius, 28, 20);
const bulbLiquidGeometry = new SphereGeometry(BULB.liquid, 24, 16);
const cool = new Color(LIQUID_COOL);
const warm = new Color(LIQUID_WARM);

const pourTime = (from, to) => Math.min(POUR.max, POUR.base + POUR.perDegree * Math.abs(to - from));
const degrees = (n) => `${signedText(n)}${DEGREE}`;

/**
 * A big thermometer: a scale with 0° marked (cold zone blue, warm zone red), liquid that is blue
 * below zero and red above, and a readout at the level. With `from`, the liquid pours from there
 * to `value` (on show and on morph) and the change is drawn as a bracket (+5°).
 */
export class ThermoPicture extends ScalePicture {
  build() {
    const { min, max } = this.spec;
    this.perDegree = SCALE_HEIGHT / (max - min);
    this.liquidMaterial = new MeshStandardMaterial({ roughness: 0.35 });
    this.extras = [];
    const top = this.levelY(max) + TUBE.top;
    const bottom = BULB.y - BULB.radius;
    const card = { minX: BOARD.left, maxX: RIGHT_EDGE, minY: bottom - BOARD.pad, maxY: top + BOARD.pad };
    const body = this.buildBody(top, card);
    const bulbLiquid = this.add(new Mesh(bulbLiquidGeometry, this.liquidMaterial));
    bulbLiquid.position.y = BULB.y;
    this.column = this.add(new Mesh(liquidGeometry, this.liquidMaterial));
    this.column.position.y = BULB.y;
    this.readout = this.add(new Group(), READOUT.z);
    this.readout.add(this.pointer(INK));
    this.readoutText = null;
    this.setLevel(this.spec.from ?? this.spec.value);
    this.setBounds(card);
    if (this.spec.from !== undefined) after(this.tweens, SHOW_POUR_DELAY, () => this.apply(this.spec, 1));
    return [...body, bulbLiquid, this.column, this.readout, ...this.buildZones(), ...this.buildScale()];
  }

  // The card, tube and bulb: the world kit's kit.thermometer(size) when it has one, else plain glass on a card.
  buildBody(top, card) {
    if (this.kit.thermometer) {
      const size = { top, bulbY: BULB.y, tubeRadius: TUBE.radius, bulbRadius: BULB.radius, board: card };
      return [this.add(this.kit.thermometer(size), 0)];
    }
    const board = this.add(new Mesh(boardGeometry, this.kit.material('pan')), BOARD.z);
    board.scale.set(card.maxX - card.minX, card.maxY - card.minY, 1);
    board.position.set((card.minX + card.maxX) / 2, (card.minY + card.maxY) / 2, BOARD.z);
    const tube = this.add(new Mesh(tubeGeometry, this.kit.material('glass')));
    tube.scale.y = top - BULB.y;
    tube.position.y = (top + BULB.y) / 2;
    const bulb = this.add(new Mesh(bulbGeometry, this.kit.material('glass')));
    bulb.position.y = BULB.y;
    return [board, tube, bulb];
  }

  levelY(n) {
    return (n - this.spec.min) * this.perDegree;
  }

  // Pale blue behind the scale below 0°, pale red above.
  buildZones() {
    const { min, max } = this.spec;
    const zone = (from, to, colour) => this.panel(colourMaterial(paleOf(colour)), ZONE.left, this.levelY(from), -TUBE.radius, this.levelY(to), ZONE.depth, ZONE.z);
    const zones = [];
    if (min < 0) zones.push(zone(min, Math.min(0, max), COOL));
    if (max > 0) zones.push(zone(Math.max(0, min), max, WARM));
    return zones;
  }

  // Ticks to the left of the tube with numbers right-aligned to them; 0° longest and bold.
  buildScale() {
    const { min, max } = this.spec;
    const step = labelStep(max - min, MOST_LABELS);
    const every = step <= 2 ? 1 : step / 5;
    const ink = colourMaterial(INK);
    const ticks = [];
    for (let n = Math.ceil(min / every) * every; n <= max; n += every) {
      const labelled = n % step === 0;
      const length = n === 0 ? TICK.zero : labelled ? TICK.major : TICK.minor;
      const y = this.levelY(n);
      ticks.push(this.bar(ink, -TUBE.radius - length, y, -TUBE.radius, y, n === 0 ? TICK.zeroThickness : TICK.thickness, TICK.z));
      if (!labelled) continue;
      const size = n === 0 ? NUMBER.size * ZERO_GROW : NUMBER.size;
      this.alignedLabel(n === 0 ? degrees(0) : signedText(n), inkFor(n), -TUBE.radius - length - NUMBER.gap, y, size, -1);
    }
    return ticks;
  }

  pointer(colour) {
    const holder = new Group();
    holder.add(this.arrow(colourMaterial(colour), TUBE.radius, 0, Math.PI, READOUT.pointer));
    return holder;
  }

  // Liquid height, colour and readout for a (fractional) temperature.
  setLevel(value) {
    this.level = value;
    this.column.scale.y = Math.max(0.001, this.levelY(value) - BULB.y);
    this.liquidMaterial.color.lerpColors(cool, warm, Math.min(1, Math.max(0, value / COLOUR_BLEND)));
    this.readout.position.y = this.levelY(value);
    const shown = Math.round(value);
    if (shown === this.readoutValue) return;
    this.readoutValue = shown;
    this.readoutText?.removeFromParent();
    this.readoutText = new Group();
    const sprite = numberSprite(degrees(shown), inkFor(shown));
    this.readoutText.add(sprite);
    this.readoutText.scale.setScalar(READOUT.size);
    this.readoutText.position.x = READOUT.x + (sprite.scale.x / 2) * READOUT.size;
    this.readout.add(this.readoutText);
  }

  // The level the picture starts a change from: where the liquid stands now, or the last step's value.
  startOf(spec) {
    return spec === this.spec ? this.level : spec.value;
  }

  fits(spec, from = this.spec) {
    return spec.min === from.min && spec.max === from.max;
  }

  changeTime(from, spec, speed) {
    return pourTime(this.startOf(from), spec.value) / speed + POP;
  }

  // The liquid pours to the new value, the readout counting every degree; `from` gets a bracket.
  apply(spec, speed) {
    const start = this.level;
    const time = pourTime(start, spec.value) / speed;
    this.drop(this.extras.splice(0));
    if (spec.from !== undefined && spec.from !== spec.value) this.drawChange(spec.from, spec.value, time);
    let ticks = 0;
    this.tweens.add(this, 'level', time, (k) => {
      const before = this.readoutValue;
      this.setLevel(start + (spec.value - start) * k);
      if (this.readoutValue !== before) tick(ticks++);
    }, { ease: ease.inOut });
    this.spec = spec;
  }

  // A faded pointer stays at `from`; a bracket grows beside the liquid, then shows the change.
  drawChange(from, to, time) {
    const was = this.add(this.pointer(FADED_INK), READOUT.z);
    was.position.y = this.levelY(from);
    const wasText = this.alignedLabel(degrees(from), FADED_INK, READOUT.x, this.levelY(from), READOUT.size * READOUT.was, 1);
    const good = colourMaterial(this.kit.tints.good);
    const y0 = this.levelY(from);
    const y1 = this.levelY(to);
    const capFrom = this.bar(good, BRACKET.x - BRACKET.cap, y0, BRACKET.x, y0, BRACKET.thickness);
    const spine = this.bar(good, BRACKET.x, y0, BRACKET.x, y0 + 0.001, BRACKET.thickness);
    const length = Math.abs(y1 - y0);
    this.tweens.add(spine, 'grow', time, (k) => {
      spine.scale.x = length * k + BRACKET.thickness;
      spine.position.y = y0 + ((y1 - y0) * k) / 2;
    }, { ease: ease.inOut });
    const capTo = this.bar(good, BRACKET.x - BRACKET.cap, y1, BRACKET.x, y1, BRACKET.thickness);
    capTo.visible = false;
    const amount = this.alignedLabel(`${changeText(to - from)}${DEGREE}`, inkOf(this.kit.tints.good), BRACKET.x + BRACKET.gap, (y0 + y1) / 2, BRACKET.size, 1, time);
    after(this.tweens, time, () => {
      capTo.visible = true;
      popIn(this.tweens, capTo, POP / 2);
    });
    popIn(this.tweens, was, POP);
    popIn(this.tweens, capFrom, POP);
    this.extras.push(was, wasText, capFrom, spine, capTo, amount);
  }

  // Replays the explanation's thermometers (or finishes its own pour), then shows the answer.
  payoff(problem, speed) {
    const specs = this.stepSpecs(problem);
    let { at } = this.replay(specs, speed);
    if (!specs.length && this.level !== this.spec.value) {
      after(this.tweens, at, () => this.apply(this.spec, speed));
      at += this.changeTime(this.spec, this.spec, speed);
    }
    pulse(this.tweens, this.readout, POP, at);
    this.total(`${answerText(problem)}${DEGREE}`, at);
    return at + POP;
  }
}
