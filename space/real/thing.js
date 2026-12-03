// The base of every real object. Groups: root (placed by the dock) > tilt (leans the deck so tops
// show) > body (centres the layout; units, tags and lights are its children).
import * as THREE from 'three';
import { createTweens, popIn, popOut, pulse, after } from '../../core/viz/tween.js';
import { sign, INK } from './tags.js';

export const TILT = 0.5;
// A wider gap after every fifth row and column, so the eye counts in fives.
const FIVE_GAP = 0.3;
export const spot = (i) => i + Math.floor(i / 5) * FIVE_GAP;

const TAG_SIZE = 0.86;
const TOTAL_SIZE = 2.1;
const TAG_Z = 0.85;
const ENTER = { time: 0.28, spread: 0.3 };
const WIGGLE = { time: 0.5, angle: 0.06, turns: 3 };

const DECK_SURFACE = new THREE.MeshStandardMaterial({ color: '#241c58', emissive: '#140f3a', roughness: 0.7, metalness: 0.25 });
const TRIM_SURFACE = new THREE.MeshBasicMaterial({ color: new THREE.Color('#37d9ff').multiplyScalar(1.1) });
const LAMP_SURFACE = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd76a').multiplyScalar(1.5) });
const GLOW_SURFACE = new THREE.MeshBasicMaterial({ color: '#ffd54a', transparent: true, opacity: 0.36, depthWrite: false });
const SLAB = new THREE.BoxGeometry(1, 1, 1);
const LAMP = new THREE.SphereGeometry(0.11, 12, 8);

const world = new THREE.Vector3();

export class Thing {
  constructor(skin, spec, problem, deps) {
    this.skin = skin;
    this.spec = spec;
    this.problem = problem;
    this.deps = deps;
    this.tweens = createTweens();
    this.root = new THREE.Group();
    this.tilt = new THREE.Group();
    this.tilt.rotation.x = -TILT;
    this.body = new THREE.Group();
    this.tilt.add(this.body);
    this.root.add(this.tilt);
    this.tags = new Map();
    this.size = { width: 1, height: 1 };
  }

  setBounds(minX, maxX, minY, maxY) {
    this.size = { width: maxX - minX, height: maxY - minY };
    this.body.position.set(-(minX + maxX) / 2, -(minY + maxY) / 2, 0);
  }

  add(object, x, y, z = 0) {
    object.position.set(x, y, z);
    this.body.add(object);
    return object;
  }

  slab(x, y, z, width, height, depth, surface) {
    const mesh = new THREE.Mesh(SLAB, surface);
    mesh.scale.set(width, height, depth);
    return this.add(mesh, x, y, z);
  }

  /** A dark deck under the cells from (x0, y0) to (x1, y1), with a glowing edge and corner lamps if `edged`. */
  deck(x0, x1, y0, y1, edged = true) {
    const [cx, cy, w, h] = [(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0];
    this.slab(cx, cy, -0.12, w, h, 0.2, DECK_SURFACE);
    if (!edged) return;
    for (const y of [y0, y1]) this.slab(cx, y, -0.02, w, 0.07, 0.07, TRIM_SURFACE);
    for (const x of [x0, x1]) this.slab(x, cy, -0.02, 0.07, h, 0.07, TRIM_SURFACE);
    for (const x of [x0, x1]) for (const y of [y0, y1]) this.add(new THREE.Mesh(LAMP, LAMP_SURFACE), x, y, 0.08);
  }

  /** A warm light under a counted row. */
  light(x, y, width) {
    const strip = this.slab(x, y, 0.01, width, 0.96, 0.02, GLOW_SURFACE);
    strip.visible = false;
    return strip;
  }

  /** Writes `text` at (x, y); the same key moves or rewrites it, and an empty text removes it. */
  tag(key, text, x, y, { colour = INK.count, size = TAG_SIZE, delay = 0, z = TAG_Z } = {}) {
    const old = this.tags.get(key);
    if (old?.userData.text === String(text) && old.userData.size === size) {
      old.position.set(x, y, z);
      return;
    }
    old?.removeFromParent();
    this.tags.delete(key);
    if (text === '' || text == null) return;
    const sprite = sign(text, colour, size);
    sprite.userData = { text: String(text), size };
    this.tags.set(key, sprite);
    this.add(sprite, x, y, z);
    popIn(this.tweens, sprite, ENTER.time, delay);
  }

  dropTags(keep = () => false) {
    for (const [key, sprite] of this.tags) {
      if (keep(key)) continue;
      popOut(this.tweens, sprite, ENTER.time / 2);
      this.tags.delete(key);
    }
  }

  /** The answer, big, over the middle of the object. */
  total(value, x, y, delay = 0) {
    this.tag('total', value, x, y, { colour: INK.total, size: TOTAL_SIZE, delay, z: 1.6 });
    const sprite = this.tags.get('total');
    this.after(delay + ENTER.time, () => pulse(this.tweens, sprite, 0.45));
  }

  enter(units) {
    const gap = ENTER.spread / Math.max(1, units.length);
    units.forEach((unit, i) => popIn(this.tweens, unit, ENTER.time, i * gap));
  }

  pulse(object, delay = 0, amount = 0.25) {
    pulse(this.tweens, object, 0.35, delay, amount);
  }

  after(delay, fn) {
    after(this.tweens, delay, fn);
  }

  wiggle() {
    this.tweens.add(this.tilt, 'wiggle', WIGGLE.time, (k) => {
      this.tilt.rotation.z = WIGGLE.angle * (1 - k) * Math.sin(k * Math.PI * 2 * WIGGLE.turns);
    });
  }

  /** Sparks at a point of the object, sized to match it. */
  burst(kind, x, y, palette, count, speed = 3, size = 0.45, seconds = 0.9) {
    this.root.updateMatrixWorld(true);
    this.body.localToWorld(world.set(x, y, 0.6));
    const scale = this.root.scale.x;
    this.deps.particles.burst(kind, world, palette, count, speed * scale, size * scale, seconds);
  }

  /** A world point in the object's own coordinates. */
  localPoint(point) {
    this.root.updateMatrixWorld(true);
    return this.body.worldToLocal(point.clone());
  }

  update(dt) {
    this.tweens.update(dt);
  }

  dispose() {
    this.root.removeFromParent();
  }
}
