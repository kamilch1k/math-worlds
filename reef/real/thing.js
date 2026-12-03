// What every real object shares: its place on the sand, the bed it lies on, its clock, delayed cues,
// the wrong-answer wiggle, number buoys and clean-up.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng, canvasTexture } from '../util.js';
import { addCaustics } from '../caustics.js';
import { heightAt } from '../layout.js';
import { createSign } from './signs.js';

// Open sand in front of the clam.
const SITE = { x: 0, z: 10 };
const SLAB = 0.7;
const STONE = 0.15;
const STONE_STEP = 0.34;
const WIGGLE = { time: 0.5, size: 0.14, speed: 34 };
// A short object still gets a frame this big, so one shell does not fill the screen.
const MIN_SPAN = { x: 3.8, z: 2.5 };

const BEDS = {
  sand: { color: '#f6dfa6', stones: ['#fff3e0', '#ffc2b0', '#d9c3f0'] },
  soil: { color: '#7a5240', stones: ['#9aa9b4', '#7f8f9c', '#b5c0c6'] },
  stone: { color: '#5f8790', stones: ['#c8d2cc', '#a9bbb4', '#dfe3d8'] },
  lagoon: { color: '#d9ecd8', stones: ['#ffd9c9', '#ffffff', '#bfe8e0'] },
};

const grain = canvasTexture(128, 128, (ctx, w, h) => {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  const random = rng(23);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = random() > 0.5 ? 'rgba(255,255,255,0.8)' : 'rgba(90,60,30,0.14)';
    ctx.fillRect(random() * w, random() * h, 1.5, 1.5);
  }
}, 3);

const bedMaterials = new Map();

function bedMaterial(kind) {
  if (!bedMaterials.has(kind)) {
    const material = new THREE.MeshStandardMaterial({ color: BEDS[kind].color, map: grain, roughness: 0.95 });
    addCaustics(material, 0.25);
    bedMaterials.set(kind, material);
  }
  return bedMaterials.get(kind);
}

const stoneGeometry = new THREE.IcosahedronGeometry(STONE, 0);
const stoneMaterial = new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true });

// Points round the rim of a w x d rectangle, about STONE_STEP apart.
function rim(w, d) {
  const points = [];
  const side = (length, at) => {
    const count = Math.max(1, Math.round(length / STONE_STEP));
    for (let i = 0; i < count; i++) points.push(at((i * length) / count));
  };
  side(w, (u) => [u - w / 2, -d / 2]);
  side(d, (u) => [w / 2, u - d / 2]);
  side(w, (u) => [w / 2 - u, d / 2]);
  side(d, (u) => [-w / 2, d / 2 - u]);
  return points;
}

// The highest sand under the footprint, so nothing pokes through the bed.
function ground(minX, maxX, minZ, maxZ) {
  let top = -Infinity;
  for (let i = 0; i <= 6; i++) {
    for (let j = 0; j <= 6; j++) {
      top = Math.max(top, heightAt(SITE.x + minX + ((maxX - minX) * i) / 6, SITE.z + minZ + ((maxZ - minZ) * j) / 6));
    }
  }
  return top;
}

export class Thing {
  /** deps: { particles, sounds }. The subclass calls place() with its footprint before building. */
  constructor(deps) {
    this.deps = deps;
    this.root = new THREE.Group();
    this.time = 0;
    this.joyAt = Infinity;
    this.wiggleAt = -Infinity;
    this.cues = [];
    this.signs = [];
    this.meshes = [];
    // The world box the camera has to show.
    this.box = new THREE.Box3();
  }

  /**
   * bounds: { minX, maxX, minZ, maxZ } of everything that must be seen, around the object's own origin.
   * Lays a bed of that kind there and puts the origin on its top.
   */
  place(bounds, kind, height = 0.5) {
    const growX = Math.max(0, MIN_SPAN.x - (bounds.maxX - bounds.minX)) / 2;
    const growZ = Math.max(0, MIN_SPAN.z - (bounds.maxZ - bounds.minZ)) / 2;
    const minX = bounds.minX - growX;
    const maxX = bounds.maxX + growX;
    const minZ = bounds.minZ - growZ;
    const maxZ = bounds.maxZ + growZ;
    const top = ground(minX, maxX, minZ, maxZ) + 0.12;
    this.root.position.set(SITE.x, top, SITE.z);
    this.box.set(new THREE.Vector3(SITE.x + minX, top, SITE.z + minZ), new THREE.Vector3(SITE.x + maxX, top + height, SITE.z + maxZ));

    const w = maxX - minX + 0.15;
    const d = maxZ - minZ + 0.15;
    const slab = new THREE.Mesh(new RoundedBoxGeometry(w, SLAB, d, 2, 0.12), bedMaterial(kind));
    slab.position.set((minX + maxX) / 2, -SLAB / 2, (minZ + maxZ) / 2);
    slab.receiveShadow = true;
    this.slab = slab;
    this.root.add(slab);

    const points = rim(w, d);
    const stones = this.instances(stoneGeometry, stoneMaterial, points.length);
    const random = rng(points.length);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    points.forEach(([x, z], i) => {
      dummy.position.set(slab.position.x + x, -0.04, slab.position.z + z);
      dummy.rotation.set(random() * 3, random() * 3, 0);
      dummy.scale.set(0.8 + random() * 0.5, 0.55 + random() * 0.3, 0.8 + random() * 0.5);
      dummy.updateMatrix();
      stones.setMatrixAt(i, dummy.matrix);
      stones.setColorAt(i, color.set(BEDS[kind].stones[i % 3]));
    });
  }

  instances(geometry, material, count) {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    // Instances move around; a stale bounding sphere must not cull them.
    mesh.frustumCulled = false;
    this.meshes.push(mesh);
    this.root.add(mesh);
    return mesh;
  }

  sign(height, anchor) {
    const sign = createSign(this.root, height, anchor);
    this.signs.push(sign);
    return sign;
  }

  after(seconds, run) {
    this.cues.push({ at: this.time + seconds, run });
  }

  cancel() {
    this.cues.length = 0;
  }

  wiggle() {
    this.wiggleAt = this.time;
  }

  /** Seconds into the celebration, or -1 before it. */
  get joy() {
    return this.time >= this.joyAt ? this.time - this.joyAt : -1;
  }

  // Bubbles and sparkles at points given in the object's own space.
  burst(points, count, options) {
    for (const point of points) this.deps.particles.burst(this.root.localToWorld(point.clone()), count, options);
  }

  update(dt) {
    this.time += dt;
    const due = this.cues.filter((cue) => cue.at <= this.time);
    this.cues = this.cues.filter((cue) => cue.at > this.time);
    for (const cue of due) cue.run();
    const w = (this.time - this.wiggleAt) / WIGGLE.time;
    this.root.position.x = SITE.x + (w >= 0 && w < 1 ? Math.sin(w * WIGGLE.speed * WIGGLE.time) * WIGGLE.size * (1 - w) : 0);
    this.pose(dt);
    for (const sign of this.signs) sign.update(dt);
  }

  dispose() {
    this.root.removeFromParent();
    this.slab.geometry.dispose();
    for (const mesh of this.meshes) {
      mesh.dispose();
      if (mesh.userData.ownGeometry) mesh.geometry.dispose();
    }
  }
}
