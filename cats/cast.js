import * as THREE from 'three';
import { Cat } from './cat.js';
import { KITTEN_COATS } from './coats.js';
import { trotTo, hop } from './catActions.js';
import { catSounds } from './sounds.js';

const DOOR_X = 8.5;
const DOOR_Z = 1.2;
const KITTEN_SCALE = [0.6, 0.72];
// Sleeping spots around the main cat at the end, in degrees from "facing the camera".
const NAP_RINGS = [
  { radius: 1.5, angles: [-65, 65, -110, 110, -155, 155] },
  { radius: 2.45, angles: [-75, 75, -30, 30, -120, 120, -165, 165] },
];

function shuffled(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** The kittens who move into the café during a round. */
export class Cast {
  constructor(scene, layout, fx) {
    this.scene = scene;
    this.layout = layout;
    this.fx = fx;
    this.kittens = [];
    this.leaving = [];
    this.coats = [];
  }

  get count() {
    return this.kittens.length;
  }

  get all() {
    return this.kittens;
  }

  nextCoat() {
    if (!this.coats.length) this.coats = shuffled(KITTEN_COATS);
    return this.coats.pop();
  }

  addKitten() {
    const slot = this.layout.slots[this.kittens.length];
    if (!slot) return null;
    const [min, max] = KITTEN_SCALE;
    const kitten = new Cat(this.nextCoat(), min + Math.random() * (max - min));
    const side = slot.pos.x < 0 ? -1 : 1;
    kitten.placeAt(new THREE.Vector3(side * DOOR_X, 0, DOOR_Z), -side * Math.PI / 2);
    this.scene.add(kitten.group);
    this.kittens.push(kitten);
    kitten.play(trotTo({
      to: slot.pos,
      yaw: slot.yaw,
      onArrive: () => {
        catSounds.mew();
        this.fx.hearts(kitten, 3);
        kitten.play(hop({ count: 1, height: 0.25 }));
      },
    }));
    return kitten;
  }

  hopAll({ spin = false, onHop } = {}) {
    this.kittens.forEach((kitten, i) => {
      if (kitten.busy) return;
      kitten.play(hop({ count: 2, delay: 0.08 * i, spin, onHop: (n) => onHop?.(kitten, n) }));
    });
  }

  napSpot(i, center) {
    let index = i;
    for (const ring of NAP_RINGS) {
      if (index < ring.angles.length) {
        const a = THREE.MathUtils.degToRad(ring.angles[index]);
        return { pos: new THREE.Vector3(center.x + Math.sin(a) * ring.radius, 0.03, center.z + Math.cos(a) * ring.radius * 0.8), yaw: -a * 0.35 };
      }
      index -= ring.angles.length;
    }
    return { pos: new THREE.Vector3(center.x + (i % 2 ? 2.4 : -2.4), 0.03, center.z - 0.6), yaw: 0 };
  }

  gather(center) {
    this.kittens.forEach((kitten, i) => {
      const spot = this.napSpot(i, center);
      kitten.play(trotTo({
        to: spot.pos,
        yaw: spot.yaw,
        speed: 2.8,
        onArrive: () => {
          kitten.target.sleep = 1;
        },
      }));
    });
  }

  leaveAll() {
    for (const kitten of this.kittens) {
      kitten.target.sleep = 0;
      const side = kitten.home.x < 0 ? -1 : 1;
      kitten.play(trotTo({ to: new THREE.Vector3(side * DOOR_X, 0, DOOR_Z), speed: 4.5, onArrive: () => this.remove(kitten) }));
      this.leaving.push(kitten);
    }
    this.kittens = [];
  }

  remove(kitten) {
    this.scene.remove(kitten.group);
    this.leaving.splice(this.leaving.indexOf(kitten), 1);
  }

  update(dt, time) {
    for (const kitten of this.kittens) kitten.update(dt, time);
    for (let i = this.leaving.length - 1; i >= 0; i--) this.leaving[i].update(dt, time);
  }
}
