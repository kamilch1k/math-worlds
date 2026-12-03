// What every real object shares: its board in the room, its clock and delayed events, number labels,
// instanced pieces, the wiggle and the box the camera frames.
import * as THREE from 'three';
import { numberSprite } from '../../core/viz/kit-helpers.js';
import { toonMaterial, outlineMaterial, outlinedMesh } from '../toon.js';

// Floor objects start just past the rug; standing ones are in front of the main cat.
const FLOOR_BACK = 2.3;
// A tall screen keeps the main cat in the picture above a floor object no deeper than this.
const MAIN_CAT_HEAD = new THREE.Vector3(0, 1.6, 0.35);
const CAT_IN_VIEW_DEPTH = 2;
const WALL_Z = 2.6;
const WALL_FOOT = 0.45;
// A shallow floor object is seen lower, with the café behind it; a deep one from higher up.
const FLOOR_ELEVATION = { low: 0.7, high: 1.05, shallow: 0.8, deep: 2.8 };
const WALL_ELEVATION = 0.12;
// The smallest box the camera frames, so a 1 × 1 object does not fill the screen.
const MIN_VIEW = { width: 2.1, height: 1.5 };
const POP = 0.25;
const WIGGLE = { time: 0.55, size: 0.07, speed: 34 };

export const COLOURS = { count: '#6b34c9', answer: '#16884c', side: '#4a2d2a' };

const material = toonMaterial();
const hull = outlineMaterial(0.009);
const matrix = new THREE.Matrix4();
const scaled = new THREE.Vector3();
const still = new THREE.Quaternion();

export const mix = (a, b, k) => a + (b - a) * k;
export const clamp01 = (k) => Math.min(1, Math.max(0, k));
export const arc = (k) => (k > 0 && k < 1 ? Math.sin(Math.PI * k) : 0);
export const outBack = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;

export function place(mesh, i, position, scale = 1, quat = still) {
  matrix.compose(position, quat, scaled.setScalar(Math.max(0.0001, scale)));
  mesh.setMatrixAt(i, matrix);
}

export class Model {
  constructor(wall, { fx, sounds }) {
    this.wall = wall;
    this.fx = fx;
    this.sounds = sounds;
    this.root = new THREE.Group();
    this.board = new THREE.Group();
    if (wall) this.board.rotation.x = Math.PI / 2;
    this.root.add(this.board);
    this.time = 0;
    this.tasks = [];
    this.labels = [];
    this.batches = [];
    this.wiggleAt = -Infinity;
  }

  /** An instanced piece with its outline, `count` of them, inside `parent`. */
  batch(geometry, count, parent = this.board) {
    const mesh = outlinedMesh(geometry, material, hull, THREE.InstancedMesh, count);
    for (const part of [mesh, mesh.children[0]]) part.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.batches.push(mesh);
    parent.add(mesh);
    return mesh;
  }

  solid(geometry, parent = this.board) {
    const mesh = outlinedMesh(geometry, material, hull);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  /** A number standing at board point (u, h, v), hidden until label.show(). */
  label(u, v, size, colour = COLOURS.count, h = 0.2) {
    const holder = new THREE.Group();
    holder.position.set(u, h, v);
    this.board.add(holder);
    const label = {
      holder,
      text: null,
      at: Infinity,
      colour,
      size,
      show: (text, delay = 0, tint = colour) => {
        if (label.text !== text || label.tint !== tint || label.at === Infinity) label.at = this.time + delay;
        if (label.text !== text || label.tint !== tint) {
          const sprite = numberSprite(text, tint);
          sprite.scale.multiplyScalar(size);
          holder.clear();
          holder.add(sprite);
        }
        label.text = text;
        label.tint = tint;
      },
      hide: () => {
        label.at = Infinity;
      },
    };
    holder.visible = false;
    this.labels.push(label);
    return label;
  }

  after(delay, fn) {
    this.tasks.push({ at: this.time + delay, fn });
  }

  /** Forgets everything still waiting, so a new state takes over cleanly. */
  cancel() {
    this.tasks = [];
  }

  wiggle() {
    this.wiggleAt = this.time;
  }

  /** The world position of board point (u, h, v). */
  point(u, h, v) {
    return this.board.localToWorld(new THREE.Vector3(u, h, v));
  }

  /**
   * Stands the board in the room, centred, `width` by `depth`, and sets what the camera frames:
   * the margins are room around it for labels, `rise` how far things stick out of the board.
   */
  stand(width, depth, { left = 0.1, right = 0.1, top = 0.1, bottom = 0.1, rise = 0.25 } = {}) {
    const middle = (right - left) / 2;
    if (this.wall) this.board.position.set(-width / 2 - middle, WALL_FOOT + depth, WALL_Z);
    else this.board.position.set(-width / 2 - middle, 0.03, FLOOR_BACK);
    this.board.updateMatrixWorld(true);
    const box = new THREE.Box3();
    for (const u of [-left, width + right]) {
      for (const h of [0, rise]) {
        for (const v of [-top, depth + bottom]) box.expandByPoint(this.point(u, h, v));
      }
    }
    const size = box.getSize(new THREE.Vector3());
    const tall = this.wall ? size.y : size.z;
    const grow = new THREE.Vector3(Math.max(0, MIN_VIEW.width - size.x) / 2, 0, 0);
    grow[this.wall ? 'y' : 'z'] = Math.max(0, MIN_VIEW.height - tall) / 2;
    box.expandByVector(grow);
    const { low, high, shallow, deep } = FLOOR_ELEVATION;
    const floor = mix(low, high, clamp01((depth - shallow) / (deep - shallow)));
    this.view = { box, elevation: this.wall ? WALL_ELEVATION : floor };
    if (!this.wall && depth < CAT_IN_VIEW_DEPTH) this.view.roomy = box.clone().expandByPoint(MAIN_CAT_HEAD);
  }

  update(dt) {
    this.time += dt;
    const due = this.tasks.filter((task) => task.at <= this.time);
    if (due.length) this.tasks = this.tasks.filter((task) => task.at > this.time);
    for (const task of due) task.fn();
    const since = this.time - this.wiggleAt;
    this.root.position.x = since < WIGGLE.time ? Math.sin(since * WIGGLE.speed) * WIGGLE.size * (1 - since / WIGGLE.time) : 0;
    for (const label of this.labels) {
      const k = clamp01((this.time - label.at) / POP);
      label.holder.visible = this.time >= label.at;
      label.holder.scale.setScalar(Math.max(0.001, outBack(k)));
    }
    this.frame(dt);
    for (const mesh of this.batches) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  dispose() {
    for (const mesh of this.batches) {
      mesh.dispose();
      mesh.children[0].dispose();
    }
    this.root.removeFromParent();
  }
}
