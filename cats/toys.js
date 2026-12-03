import * as THREE from 'three';
import { Kit, ball, shaped, toonMaterial, outlineMaterial, outlinedMesh } from './toon.js';
import { POUNCE } from './catActions.js';

const MAX_PER_KIND = 48;
const TOSS_TIME = 0.8;
const HOLD_EASE = 18;
const PILE_RING = 7;
const GOLD = new THREE.Color('#ffd447');
const WHITE = new THREE.Color('#ffffff');
const DIM = new THREE.Color('#c9c2c8');
const INK = new THREE.Color('#2b2030');
const PINK = new THREE.Color('#ff8fa8');
const TINTS = {
  yarn: ['#ff8fab', '#7ec8f0', '#ffd166', '#b39ddb', '#8fd694'],
  fish: ['#6ec6ff', '#ffa94d', '#b197fc', '#63e6be'],
  mouse: ['#c9c3d6', '#f2e6d8', '#ffc4d6'],
};

const arc = (f) => 4 * f * (1 - f);
const smooth = (f) => f * f * (3 - 2 * f);

export function yarnGeometry() {
  const kit = new Kit();
  const axes = [[1, 0.3, 0], [0, 1, 0.4], [0.5, -0.2, 1]].map((a) => new THREE.Vector3(...a).normalize());
  const groove = (p) => (axes.some((a, i) => Math.abs(Math.sin(p.dot(a) * 70 + i)) < 0.22) ? DIM : WHITE);
  kit.add(ball(0.15, 28, 20), { color: groove });
  kit.add(shaped(new THREE.TorusGeometry(0.09, 0.016, 6, 16, Math.PI * 1.2), { r: [0.4, 0.8, 0], p: [0.1, -0.08, 0.08] }), { color: WHITE });
  return kit.build();
}

export function fishGeometry() {
  const kit = new Kit();
  kit.add(shaped(ball(1, 24, 16), { s: [0.07, 0.1, 0.19] }), { color: (p) => (Math.sin(p.z * 45) > 0.55 ? DIM : WHITE) });
  kit.add(shaped(new THREE.ConeGeometry(0.09, 0.14, 12), { s: [0.35, 1, 1], r: [-Math.PI / 2, 0, 0], p: [0, 0, -0.22] }), { color: WHITE });
  for (const side of [-1, 1]) kit.add(ball(0.022, 10, 8).translate(side * 0.055, 0.025, 0.11), { color: INK, outline: 0 });
  return kit.build();
}

function mouseGeometry() {
  const kit = new Kit();
  kit.add(shaped(ball(1, 24, 16), { s: [0.1, 0.085, 0.16] }), { color: WHITE });
  kit.add(ball(0.025, 10, 8).translate(0, 0.01, 0.16), { color: PINK, outline: 0 });
  for (const side of [-1, 1]) {
    kit.add(shaped(ball(1, 14, 10), { s: [0.05, 0.05, 0.015], p: [side * 0.06, 0.08, 0.06] }), { color: PINK });
    kit.add(ball(0.014, 8, 6).translate(side * 0.04, 0.035, 0.13), { color: INK, outline: 0 });
  }
  kit.add(shaped(new THREE.TorusGeometry(0.1, 0.01, 5, 16, Math.PI), { r: [0, Math.PI / 2, 0], p: [0, 0.02, -0.24] }), { color: PINK, outline: 0 });
  return kit.build();
}

function makeBatch(scene, geometry, tints) {
  const mesh = outlinedMesh(geometry, toonMaterial(), outlineMaterial(0.012), THREE.InstancedMesh, MAX_PER_KIND);
  mesh.count = 0;
  mesh.children[0].count = 0;
  mesh.frustumCulled = false;
  mesh.children[0].frustumCulled = false;
  mesh.castShadow = true;
  scene.add(mesh);
  return { mesh, next: 0, tints: tints.map((hex) => new THREE.Color(hex)) };
}

function pileSlot(basket, n) {
  const layer = Math.floor(n / (PILE_RING + 1));
  const ring = n % (PILE_RING + 1);
  const r = ring === 0 ? 0 : Math.max(0.1, 0.36 - layer * 0.06);
  const a = (ring / PILE_RING) * Math.PI * 2 + layer * 0.6;
  return new THREE.Vector3(basket.pos.x + Math.cos(a) * r, 0.32 + layer * 0.15, basket.pos.z + Math.sin(a) * r);
}

const tmpMatrix = new THREE.Matrix4();
const tmpEuler = new THREE.Euler();
const tmpVec = new THREE.Vector3();
const scaleVec = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Toys the cat catches: they fly in, sit in the cat's mouth, then pile up in the basket
 * (butterflies instead join the flock). hooks: onTrail(pos) for golden toys, onLand(pos).
 */
export class Toys {
  constructor(scene, flock, basket, hooks) {
    this.flock = flock;
    this.basket = basket;
    this.hooks = hooks;
    this.batches = {
      yarn: makeBatch(scene, yarnGeometry(), TINTS.yarn),
      fish: makeBatch(scene, fishGeometry(), TINTS.fish),
      mouse: makeBatch(scene, mouseGeometry(), TINTS.mouse),
    };
    this.active = [];
    this.pileCount = 0;
    const stringGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.string = new THREE.Line(stringGeometry, new THREE.LineBasicMaterial({ color: '#6b4a3c' }));
    this.string.frustumCulled = false;
    this.string.visible = false;
    scene.add(this.string);
  }

  /** Starts a toy flying at the cat; returns where the cat must leap and what it watches. */
  launch(kind, cat, side, golden = false) {
    const s = cat.scale;
    const low = kind === 'mouse';
    const reach = low ? new THREE.Vector3(side * 0.25, -0.15, 0.65) : new THREE.Vector3(side * 0.3, 0.7, 0.2);
    reach.multiplyScalar(s);
    const target = cat.home.clone().add(reach).add(tmpVec.set(0, 0.9, 0.58).multiplyScalar(s));
    if (low) target.y = 0.08;
    const toy = { kind, golden, state: 'incoming', t: 0, cat, side, target, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), scale: golden ? 1.3 : 1 };
    if (kind === 'butterfly') {
      toy.bird = this.flock.add();
      toy.pos = toy.bird.pos;
    } else {
      const batch = this.batches[kind];
      toy.batch = batch;
      toy.index = batch.next % MAX_PER_KIND;
      batch.next += 1;
      const count = Math.min(MAX_PER_KIND, Math.max(batch.mesh.count, toy.index + 1));
      batch.mesh.count = count;
      batch.mesh.children[0].count = count;
      batch.mesh.setColorAt(toy.index, golden ? GOLD : batch.tints[toy.index % batch.tints.length]);
      batch.mesh.instanceColor.needsUpdate = true;
    }
    const start = { yarn: [4.2, 1.2, 1.0], fish: [0.9, 3.4, 0], butterfly: [3.2, 0.8, 1.6], mouse: [3.6, 0, 0.8] }[kind];
    toy.start = target.clone().add(tmpVec.set(side * start[0], start[1], start[2]));
    this.active.push(toy);
    this.flyIn(toy, 0);
    return { toy, reach, low, watch: toy.pos };
  }

  catchToy(toy) {
    toy.state = 'held';
    this.string.visible = false;
  }

  release(toy) {
    if (toy.state !== 'held') return;
    if (toy.bird) {
      this.flock.wander(toy.bird);
      this.active.splice(this.active.indexOf(toy), 1);
      return;
    }
    toy.state = 'toss';
    toy.t = 0;
    toy.from = toy.pos.clone();
    toy.to = pileSlot(this.basket, this.pileCount++);
  }

  /** Drops whatever is still flying or held straight into the basket. */
  releaseAll() {
    for (const toy of [...this.active]) {
      if (toy.state !== 'toss') {
        toy.state = 'held';
        this.release(toy);
      }
    }
    this.string.visible = false;
  }

  clear() {
    for (const batch of Object.values(this.batches)) {
      batch.next = 0;
      batch.mesh.count = 0;
      batch.mesh.children[0].count = 0;
    }
    this.active = [];
    this.pileCount = 0;
    this.string.visible = false;
  }

  flyIn(toy, dt) {
    toy.t += dt;
    const f = Math.min(1, toy.t / POUNCE.catch);
    const { pos, start, target, side, t } = toy;
    pos.lerpVectors(start, target, toy.kind === 'fish' ? smooth(f) : f);
    if (toy.kind === 'yarn') {
      pos.y += 1.3 * arc(f);
      toy.quat.setFromEuler(tmpEuler.set(t * 9, t * 4, 0));
    } else if (toy.kind === 'fish') {
      pos.x += 0.3 * Math.sin(t * 7) * (1 - f);
      toy.quat.setFromEuler(tmpEuler.set(1.2, 0, Math.sin(t * 10) * 0.5));
      this.string.visible = true;
      const line = this.string.geometry.attributes.position;
      line.setXYZ(0, pos.x, pos.y + 0.08, pos.z);
      line.setXYZ(1, pos.x - side * 0.4, pos.y + 6, pos.z);
      line.needsUpdate = true;
    } else if (toy.kind === 'butterfly') {
      pos.y += 0.25 * Math.sin(t * 8) * (1 - f);
      pos.z += 0.2 * Math.sin(t * 5) * (1 - f);
    } else {
      pos.y += 0.02 * Math.abs(Math.sin(t * 30));
      toy.quat.setFromAxisAngle(UP, Math.atan2(target.x - start.x, target.z - start.z));
    }
    if (toy.golden) this.hooks.onTrail(pos);
  }

  hold(toy, dt) {
    const cat = toy.cat;
    cat.bones.mouth.getWorldPosition(tmpVec);
    tmpVec.y -= 0.04 * cat.scale;
    tmpVec.z += 0.1 * cat.scale;
    toy.pos.lerp(tmpVec, 1 - Math.exp(-HOLD_EASE * dt));
    const yaw = cat.group.rotation.y;
    toy.quat.setFromEuler(tmpEuler.set(toy.kind === 'mouse' ? 0.5 : 0, yaw + (toy.kind === 'fish' ? Math.PI / 2 : 0), 0));
  }

  toss(toy, dt) {
    toy.t += dt;
    const f = Math.min(1, toy.t / TOSS_TIME);
    toy.pos.lerpVectors(toy.from, toy.to, f);
    toy.pos.y += 1.1 * arc(f);
    toy.quat.setFromEuler(tmpEuler.set(f * 7, f * 3 + toy.index, 0));
    if (f < 1) return;
    toy.state = 'pile';
    this.active.splice(this.active.indexOf(toy), 1);
    this.hooks.onLand(toy.pos);
  }

  update(dt) {
    // Backwards, because landing toys remove themselves from the list.
    for (let i = this.active.length - 1; i >= 0; i--) {
      const toy = this.active[i];
      if (toy.state === 'incoming') this.flyIn(toy, dt);
      else if (toy.state === 'held') this.hold(toy, dt);
      else this.toss(toy, dt);
      if (toy.batch) {
        tmpMatrix.compose(toy.pos, toy.quat, scaleVec.setScalar(toy.scale));
        toy.batch.mesh.setMatrixAt(toy.index, tmpMatrix);
        toy.batch.mesh.instanceMatrix.needsUpdate = true;
      }
    }
  }
}
