import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, tagGeometry } from './util.js';

// Every coral vertex carries a grey shade (colour), and aFx = (glow, bend):
// glow lights the tips, bend lets tentacles sway. Instance colour tints the whole coral.
const UP = new THREE.Vector3(0, 1, 0);

// Parts are merged later, so all of them become non-indexed here.
function finish(indexed, shade, glow, bend) {
  const geometry = indexed.index ? indexed.toNonIndexed() : indexed;
  const count = geometry.attributes.position.count;
  const colors = new Float32Array(count * 3).fill(shade);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return tagGeometry(geometry, 'aFx', [glow, bend]);
}

// Shade darkens towards the base so corals look rooted.
const baseShade = (y) => Math.min(1, 0.55 + y * 0.45);

// A cylinder stretched from point a to point b.
function limb(a, b, radiusA, radiusB, sides, bend = 0) {
  const length = a.distanceTo(b);
  const geometry = new THREE.CylinderGeometry(radiusB, radiusA, length, sides, 1, true);
  const dir = new THREE.Vector3().subVectors(b, a).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  geometry.applyMatrix4(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)));
  return finish(geometry, baseShade(mid.y), 0, bend);
}

function bulb(at, radius, glow, bend = 0) {
  const geometry = new THREE.IcosahedronGeometry(radius, 0);
  geometry.translate(at.x, at.y, at.z);
  return finish(geometry, 1, glow, bend);
}

// Recursive branches; flat keeps them in one plane for sea fans.
function branches(random, parts, base, dir, length, radius, depth, { spread, flat, tipSize }) {
  const end = base.clone().addScaledVector(dir, length);
  parts.push(limb(base, end, radius, radius * 0.72, flat ? 4 : 5));
  if (depth === 0) {
    parts.push(bulb(end, radius * tipSize, 1));
    return;
  }
  const kids = 2 + (random() < 0.35 ? 1 : 0);
  for (let k = 0; k < kids; k++) {
    const next = dir.clone();
    next.x += (random() - 0.5) * spread;
    next.z += flat ? 0 : (random() - 0.5) * spread;
    next.y += 0.3;
    next.normalize();
    branches(random, parts, end, next, length * 0.78, radius * 0.72, depth - 1, { spread, flat, tipSize });
  }
}

export function branchCoral(seed) {
  const random = rng(seed);
  const parts = [];
  branches(random, parts, new THREE.Vector3(), UP.clone(), 0.5, 0.12, 3, { spread: 1.3, flat: false, tipSize: 1.6 });
  return mergeGeometries(parts);
}

export function fanCoral(seed) {
  const random = rng(seed);
  const parts = [];
  for (const lean of [-0.35, 0, 0.35]) {
    const dir = new THREE.Vector3(lean, 1, 0).normalize();
    branches(random, parts, new THREE.Vector3(), dir, 0.5, 0.06, 3, { spread: 1.5, flat: true, tipSize: 1.7 });
  }
  return mergeGeometries(parts);
}

// Open tubes with glowing rims.
export function tubeSponge(seed) {
  const random = rng(seed);
  const parts = [];
  const tubes = 4;
  for (let i = 0; i < tubes; i++) {
    const angle = (i / tubes) * Math.PI * 2 + random();
    const r = 0.12 + random() * 0.06;
    const h = 0.6 + random() * 0.7;
    const x = Math.cos(angle) * 0.18;
    const z = Math.sin(angle) * 0.18;
    const tube = new THREE.CylinderGeometry(r, r * 0.75, h, 9, 1, true);
    tube.translate(x, h / 2, z);
    parts.push(finish(tube, 0.85, 0, 0));
    const rim = new THREE.TorusGeometry(r, 0.03, 4, 12);
    rim.rotateX(Math.PI / 2);
    rim.translate(x, h, z);
    parts.push(finish(rim, 1, 1, 0));
  }
  return mergeGeometries(parts);
}

// A short column topped with a crown of swaying tentacles with glowing tips.
export function anemone(seed) {
  const random = rng(seed);
  const parts = [];
  const column = new THREE.CylinderGeometry(0.22, 0.28, 0.3, 10, 1);
  column.translate(0, 0.15, 0);
  parts.push(finish(column, 0.7, 0, 0));
  const tentacles = 26;
  for (let i = 0; i < tentacles; i++) {
    const angle = (i / tentacles) * Math.PI * 2;
    const ring = i % 2 === 0 ? 0.18 : 0.1;
    const base = new THREE.Vector3(Math.cos(angle) * ring, 0.3, Math.sin(angle) * ring);
    const out = 0.25 + random() * 0.15;
    const tip = new THREE.Vector3(Math.cos(angle) * (ring + out), 0.75 + random() * 0.25, Math.sin(angle) * (ring + out));
    parts.push(limb(base, tip, 0.035, 0.018, 4, 1));
    parts.push(bulb(tip, 0.04, 1, 1));
  }
  return mergeGeometries(parts);
}

// A dome with winding ridges.
export function brainCoral() {
  const geometry = new THREE.IcosahedronGeometry(0.6, 3);
  const pos = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const ridge = 1 + 0.05 * Math.sin(v.x * 14 + Math.sin(v.z * 9) * 2.2 + v.y * 6);
    v.multiplyScalar(ridge);
    v.y = Math.max(v.y, 0) * 0.7;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return finish(geometry, 1, 0, 0);
}
