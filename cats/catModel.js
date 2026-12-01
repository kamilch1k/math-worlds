import * as THREE from 'three';
import { Kit, ball, shaped, toonMaterial, outlineMaterial } from './toon.js';
import { coatPainter, eyePainter } from './coats.js';

// Bind pose of a sitting cat facing +Z, feet on y = 0. Positions are absolute.
const TAIL_SEGMENTS = 8;
const TAIL_STEP = 0.085;
const TAIL_BASE = new THREE.Vector3(0, 0.12, -0.3);
const EYE_X = 0.135;
const EYE = { y: 1.03, z: 0.4 };
// The head is modelled at natural size, then blown up around the neck: big heads read as cute.
const HEAD_PIVOT = new THREE.Vector3(0, 0.74, 0.06);
const HEAD_SCALE = 1.2;
const headPoint = (x, y, z) => new THREE.Vector3(x, y, z).sub(HEAD_PIVOT).multiplyScalar(HEAD_SCALE).add(HEAD_PIVOT).toArray();

const BONES = [
  ['root', null, [0, 0, 0]],
  ['body', 'root', [0, 0.2, -0.05]],
  ['belly', 'body', [0, 0.2, -0.05]],
  ['head', 'body', HEAD_PIVOT.toArray()],
  ['earL', 'head', headPoint(-0.2, 1.2, 0.07)],
  ['earR', 'head', headPoint(0.2, 1.2, 0.07)],
  ['eyes', 'head', headPoint(0, EYE.y, EYE.z)],
  ['mouth', 'head', headPoint(0, 0.87, 0.41)],
  ['legL', 'body', [-0.13, 0.56, 0.15]],
  ['legR', 'body', [0.13, 0.56, 0.15]],
];
for (let i = 0; i < TAIL_SEGMENTS; i++) {
  BONES.push([`tail${i}`, i ? `tail${i - 1}` : 'body', [0, TAIL_BASE.y, TAIL_BASE.z - i * TAIL_STEP]]);
}
const BONE_INDEX = Object.fromEntries(BONES.map(([name], i) => [name, i]));
const FIRST_TAIL = BONE_INDEX.tail0;

function tailSkin(p) {
  const s = Math.max(0, (TAIL_BASE.z - p.z) / TAIL_STEP - 0.5);
  const a = Math.min(Math.floor(s), TAIL_SEGMENTS - 1);
  const b = Math.min(a + 1, TAIL_SEGMENTS - 1);
  const f = s - Math.floor(s);
  return [FIRST_TAIL + a, FIRST_TAIL + b, 1 - f, f];
}

function addBody(kit, paint) {
  const belly = BONE_INDEX.belly;
  kit.add(shaped(ball(1, 28, 20), { p: [0, 0.4, -0.02], s: [0.34, 0.37, 0.32] }), { color: paint('body'), bone: belly });
  kit.add(shaped(ball(1, 18, 12), { p: [0, 0.52, 0.17], s: [0.22, 0.25, 0.15] }), { color: paint('chest'), bone: belly });
  for (const side of [-1, 1]) {
    kit.add(shaped(ball(1, 18, 12), { p: [side * 0.19, 0.2, -0.04], s: [0.17, 0.2, 0.24] }), { color: paint('haunch'), bone: belly });
    kit.add(shaped(ball(1, 12, 8), { p: [side * 0.21, 0.05, 0.14], s: [0.08, 0.055, 0.14] }), { color: paint('foot'), bone: belly });
    const leg = side < 0 ? BONE_INDEX.legL : BONE_INDEX.legR;
    kit.add(shaped(new THREE.CapsuleGeometry(0.068, 0.34, 4, 12), { p: [side * 0.13, 0.32, 0.2] }), { color: paint('leg'), bone: leg });
    kit.add(shaped(ball(1, 12, 8), { p: [side * 0.13, 0.055, 0.25], s: [0.085, 0.06, 0.1] }), { color: paint('paw'), bone: leg });
  }
}

function addHead(kit, paint, coatId) {
  const head = BONE_INDEX.head;
  kit.add(shaped(ball(1, 32, 24), { p: [0, 1.0, 0.08], s: [0.4, 0.34, 0.36] }), { color: paint('head'), bone: head });
  kit.add(shaped(ball(1, 12, 8), { p: [0, 0.85, 0.37], s: [0.06, 0.045, 0.05] }), { color: paint('chin'), bone: head });
  kit.add(shaped(ball(1, 10, 6), { p: [0, 0.965, 0.448], s: [0.036, 0.026, 0.026] }), { color: paint('nose'), bone: head, outline: 0 });
  for (const side of [-1, 1]) {
    kit.add(shaped(ball(1, 16, 10), { p: [side * 0.2, 0.9, 0.2], s: [0.17, 0.13, 0.14] }), { color: paint('head'), bone: head });
    kit.add(shaped(ball(1, 14, 10), { p: [side * 0.056, 0.905, 0.39], s: [0.085, 0.068, 0.07] }), { color: paint('muzzle'), bone: head });
    addEar(kit, paint, side);
    addEye(kit, coatId, side);
    for (let i = -1; i <= 1; i++) {
      const whisker = shaped(new THREE.BoxGeometry(0.3, 0.007, 0.007), { r: [0, -side * 0.3, side * i * 0.16] });
      kit.add(shaped(whisker, { p: [side * 0.25, 0.905 + i * 0.022, 0.37] }), { color: paint('whisker'), bone: head, outline: 0, glow: 0.3 });
    }
  }
  kit.add(shaped(ball(1, 12, 8), { p: [0, 0.86, 0.405], s: [0.055, 0.05, 0.03] }), { color: paint('mouth'), bone: BONE_INDEX.mouth, outline: 0 });
}

function addEar(kit, paint, side) {
  const bone = side < 0 ? BONE_INDEX.earL : BONE_INDEX.earR;
  const tilt = { r: [0, 0, -side * 0.38], p: [side * 0.2, 1.17, 0.07] };
  const outer = shaped(new THREE.ConeGeometry(0.14, 0.29, 18), { p: [0, 0.145, 0], s: [1, 1, 0.55] });
  kit.add(shaped(outer, tilt), { color: paint('ear'), bone });
  const inner = shaped(new THREE.ConeGeometry(0.08, 0.18, 14), { p: [0, 0.11, 0.035], s: [1, 1, 0.35] });
  kit.add(shaped(inner, tilt), { color: paint('earInner'), bone, outline: 0 });
}

function addEye(kit, coatId, side) {
  const center = new THREE.Vector3(side * EYE_X, EYE.y, EYE.z);
  kit.add(shaped(ball(1, 22, 16), { p: center.toArray(), s: [0.075, 0.088, 0.05] }), {
    color: eyePainter(coatId, center),
    bone: BONE_INDEX.eyes,
    outline: 0.5,
    glow: 0.15,
  });
  const white = new THREE.Color('#ffffff');
  kit.add(shaped(ball(0.024, 12, 8), { p: [side * EYE_X - 0.024, EYE.y + 0.03, EYE.z + 0.042] }), { color: white, bone: BONE_INDEX.eyes, outline: 0, glow: 1.2 });
  kit.add(shaped(ball(0.012, 10, 6), { p: [side * EYE_X + 0.022, EYE.y - 0.025, EYE.z + 0.044] }), { color: white, bone: BONE_INDEX.eyes, outline: 0, glow: 1.2 });
}

function addTail(kit, paint) {
  const length = TAIL_SEGMENTS * TAIL_STEP;
  const tube = shaped(new THREE.CylinderGeometry(0.052, 0.075, length, 10, 20), { r: [-Math.PI / 2, 0, 0] });
  shaped(tube, { p: [0, TAIL_BASE.y, TAIL_BASE.z + 0.04 - length / 2] });
  kit.add(tube, { color: paint('tail'), skin: tailSkin });
  const tip = shaped(ball(0.052, 10, 6), { p: [0, TAIL_BASE.y, TAIL_BASE.z + 0.04 - length] });
  kit.add(tip, { color: paint('tail'), skin: tailSkin });
}

// Scaled after painting, so coat patterns keep using natural-size coordinates.
function toHead(geometry) {
  const { x, y, z } = HEAD_PIVOT;
  return geometry.translate(-x, -y, -z).scale(HEAD_SCALE, HEAD_SCALE, HEAD_SCALE).translate(x, y, z);
}

const geometryCache = new Map();

function catGeometry(coatId) {
  if (!geometryCache.has(coatId)) {
    const kit = new Kit(true);
    const paint = (part) => coatPainter(coatId, part);
    addBody(kit, paint);
    const headKit = { add: (geometry, options) => toHead(kit.add(geometry, options)) };
    addHead(headKit, paint, coatId);
    addTail(kit, paint);
    geometryCache.set(coatId, kit.build());
  }
  return geometryCache.get(coatId);
}

const skinMaterial = toonMaterial();
const hullMaterial = outlineMaterial(0.014);

/** Builds one skinned cat: a group holding the toon mesh, its outline hull and named bones. */
export function buildCat(coatId) {
  const bones = {};
  const list = BONES.map(([name, parent, at]) => {
    const bone = new THREE.Bone();
    bone.name = name;
    bones[name] = bone;
    bone.userData.abs = new THREE.Vector3(...at);
    if (parent) {
      bones[parent].add(bone);
      bone.position.copy(bone.userData.abs).sub(bones[parent].userData.abs);
    }
    bone.userData.rest = bone.position.clone();
    return bone;
  });
  bones.tail = list.slice(FIRST_TAIL);
  bones.root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(list);

  const geometry = catGeometry(coatId);
  const mesh = new THREE.SkinnedMesh(geometry, skinMaterial);
  mesh.add(bones.root);
  mesh.bind(skeleton);
  const hull = new THREE.SkinnedMesh(geometry, hullMaterial);
  hull.bind(skeleton, mesh.bindMatrix);
  for (const part of [mesh, hull]) part.frustumCulled = false;
  mesh.castShadow = true;

  const group = new THREE.Group();
  group.add(mesh, hull);
  return { group, bones };
}
