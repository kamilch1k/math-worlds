import * as THREE from 'three';
import { play } from '../../../core/sound.js';
import { createGroup, resetGroup, moveGroup, updateGroup } from './parts.js';

const APPEAR_TIME = 0.32;
const HOP_TIME = 0.5;
const FLY_TIME = 0.65;
const FLY_ARC = 3;
const SAIL_TIME = 1.1;
const SAIL_WAY = 16;
export const USE_TIME = 1.05;
// Boards are at least this tall on screen, so their numbers read on a phone.
const SIGN_PIXELS = 19;
const SIGN_POP = 0.25;
const TICK = { base: 520, step: 34, top: 16, length: 0.06, gain: 0.05 };

const matrix = new THREE.Matrix4();
const position = new THREE.Vector3();
const scale = new THREE.Vector3();
const rotation = new THREE.Quaternion();
const target = new THREE.Vector3();

const outBack = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const clamp01 = (k) => Math.min(1, Math.max(0, k));

/**
 * A countable object standing in the world: the handle core asks world.real for (core/CONTRACTS.md).
 * A subclass makes the layout (build) and says what wrong, step, solved and reveal show.
 *
 * Layout: { pieces, groups, box: { x0, x1, y0, y1, z0, z1 }, view: 'flat' | 'field' | 'upright' | 'water',
 *   ground: footprint of its terrace or null, signSize, hop: [x, y, z], animals?, use? }
 */
export class RealObject {
  constructor(rig, problem) {
    this.rig = rig;
    this.problem = problem;
    this.answer = problem.answer?.value;
    this.steps = problem.steps?.length ?? 0;
    this.layout = null;
    this.origin = null;
    this.time = 0;
    this.events = [];
    this.signs = new Map();
    // The answer may be written: solved, revealed, or on the last explanation step.
    this.open = false;
    this.sailAt = Infinity;
  }

  show() {
    this.time = 0;
    this.layout = this.build();
    this.origin = this.rig.place(this.layout);
    this.restart();
    this.rig.mount(this);
  }

  clear() {
    this.rig.unmount(this);
  }

  /** Back to the untouched object: no hints, no signs. Explanation steps start from here. */
  restart() {
    this.events.length = 0;
    this.signs.clear();
    this.open = false;
    this.sailAt = Infinity;
    for (const group of this.layout.groups) resetGroup(group);
    for (const piece of this.layout.pieces) {
      piece.flyAt = Infinity;
      if (piece.part === 'bloom') piece.born = Infinity;
    }
    this.reset();
    this.rig.frame(this);
  }

  // Subclasses with their own state or signs put them back here.
  reset() {}

  at(delay, fn) {
    this.events.push({ at: this.time + delay, fn });
  }

  group() {
    return createGroup();
  }

  light(group, delay = 0, lit = 1, dim = 0) {
    this.at(delay, () => {
      group.litGoal = lit;
      group.dimGoal = dim;
    });
  }

  hop(group, delay = 0) {
    group.hopAt = this.time + delay;
  }

  move(group, x, y, z, delay = 0, options) {
    moveGroup(group, x, y, z, this.time + delay, options);
  }

  canWrite(value) {
    return this.open || value !== this.answer;
  }

  /** A number board at a point of the object; `key` replaces the board of the same name. */
  sign(key, at, text, { style = 'row', size = this.layout.signSize, group = null, delay = 0 } = {}) {
    this.signs.set(key, { at: new THREE.Vector3(...at), text: String(text), style, size, group, born: this.time + delay });
  }

  tick(index, delay = 0) {
    const f = TICK.base + TICK.step * Math.min(index, TICK.top);
    play([{ f, at: delay, d: TICK.length, type: 'triangle', gain: TICK.gain }]);
  }

  /** The island uses the object: its parts fly to the house, bloom, or it sails away. */
  use() {
    const { use, pieces } = this.layout;
    // Only the total stays up while the things are put to use.
    for (const [key, sign] of this.signs) if (sign.style !== 'total' && sign.style !== 'side') this.signs.delete(key);
    if (use === 'sail') {
      this.sailAt = this.time;
      this.at(SAIL_TIME * 0.85, () => this.rig.release());
      return;
    }
    if (use === 'bloom') {
      const blooms = pieces.filter((piece) => piece.part === 'bloom');
      blooms.forEach((piece, i) => {
        piece.born = this.time + (0.5 * i) / blooms.length;
      });
      for (const group of this.layout.groups) this.hop(group, 0.45);
      this.at(0.95, () => this.rig.release());
      return;
    }
    // 'fly' takes the counted things, 'harvest' only the crop standing on them.
    const part = use === 'harvest' ? 'crop' : 'unit';
    const flying = pieces.filter((piece) => piece.part === part);
    flying.forEach((piece, i) => {
      piece.flyAt = this.time + (0.4 * (flying.length - 1 - i)) / flying.length;
    });
    this.rig.puff(this, flying);
    this.at(0.3, () => {
      this.signs.clear();
      this.rig.release();
    });
  }

  // World position of a point of the object, with the drift of a sailing raft.
  place(x, y, z, out) {
    out.set(this.origin.x + x, this.origin.y + y, this.origin.z + z);
    if (this.layout.view === 'water') out.y += Math.sin(this.time * 1.8) * 0.05;
    const sailed = clamp01((this.time - this.sailAt) / SAIL_TIME);
    out.x += SAIL_WAY * sailed * sailed;
    out.z -= SAIL_WAY * 0.35 * sailed * sailed;
    return out;
  }

  hopOffset(group, out) {
    const k = (this.time - group.hopAt) / HOP_TIME;
    if (k <= 0 || k >= 1) return out;
    const lift = Math.sin(Math.PI * k);
    const [x, y, z] = this.layout.hop;
    return out.set(out.x + x * lift, out.y + y * lift, out.z + z * lift);
  }

  drawPiece(piece) {
    const { group } = piece;
    const age = (this.time - piece.born) / APPEAR_TIME;
    let size = age >= 1 ? 1 : age <= 0 ? 0 : outBack(age);
    this.place(piece.x, piece.y, piece.z, position);
    // The ground stays put when the raft or anything on it moves.
    if (group) {
      position.add(group.offset);
      this.hopOffset(group, position);
    }
    const flown = clamp01((this.time - piece.flyAt) / FLY_TIME);
    if (flown > 0) {
      position.lerp(this.rig.houseTop(target), flown);
      position.y += FLY_ARC * Math.sin(Math.PI * flown);
      size *= flown >= 1 ? 0 : 1 - flown * flown * 0.6;
    }
    matrix.compose(position, rotation, scale.set(piece.w * size, piece.h * size, piece.d * size));
    const lit = group?.lit ?? 0;
    const bright = (1 + lit * 0.2) * (1 - (group?.dim ?? 0) * 0.5);
    this.rig.pieces.write(piece.shape, matrix, piece.ids, piece.tint, bright, piece.glow + lit * 0.22);
  }

  drawSigns(camera, pixelsAt) {
    for (const sign of this.signs.values()) {
      const age = (this.time - sign.born) / SIGN_POP;
      if (age <= 0 || this.sailAt <= this.time) continue;
      this.place(sign.at.x, sign.at.y, sign.at.z, position);
      if (sign.group) position.add(sign.group.offset);
      const readable = SIGN_PIXELS / pixelsAt(position);
      const height = Math.min(Math.max(sign.size, readable), sign.size * 1.4);
      this.rig.signs.put(position, camera.quaternion, height * (age >= 1 ? 1 : outBack(age)), sign.text, sign.style);
    }
  }

  update(dt) {
    this.time += dt;
    for (let i = 0; i < this.events.length; i++) {
      if (this.events[i].at > this.time) continue;
      const [event] = this.events.splice(i--, 1);
      event.fn();
    }
    for (const group of this.layout.groups) updateGroup(group, this.time, dt);
  }
}
