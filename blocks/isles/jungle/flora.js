// Plants too big to be voxels: giant elephant-ear leaves, banana palms, huge flowers, lily pads and
// the mushrooms that glow at dusk. Every one is baked into a single mesh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boxModel } from '../../engine/kit.js';
import { WATER } from './layout.js';
import { TOUCAN, TREE_FROG } from './animals.js';

const STEM = 0x3f8a2a;
const turn = (i, n) => (i / n) * Math.PI * 2;

// A box `along` the way from the middle toward `angle`, tipped up (+) or drooping (-).
function petal(angle, along, y, [width, thick, length], tilt, c) {
  const x = Math.sin(angle) * along;
  const z = Math.cos(angle) * along;
  return { s: [width, thick, length], p: [x, y, z], c, r: [-Math.atan(Math.tan(tilt) * Math.cos(angle)), 0, Math.atan(Math.tan(tilt) * Math.sin(angle))] };
}

// A heart-shaped leaf as big as a child, held up on a stalk and leaning towards +z.
function elephantEar(c, light) {
  return [
    { s: [0.14, 1.5, 0.14], p: [0, 0.75, 0], c: STEM },
    { s: [1.15, 0.09, 0.75], p: [0, 1.58, 0.28], c, r: [0.45, 0, 0] },
    { s: [0.8, 0.09, 0.55], p: [0, 1.3, 0.85], c, r: [0.55, 0, 0] },
    { s: [0.36, 0.09, 0.3], p: [0, 1.04, 1.22], c, r: [0.65, 0, 0] },
    { s: [0.42, 0.09, 0.4], p: [-0.36, 1.75, -0.2], c, r: [0.45, 0, 0] },
    { s: [0.42, 0.09, 0.4], p: [0.36, 1.75, -0.2], c, r: [0.45, 0, 0] },
    { s: [0.09, 0.03, 1.5], p: [0, 1.42, 0.62], c: light, r: [0.5, 0, 0] },
    ...[-1, 1].flatMap((side) => [0.1, 0.55].map((z) => ({ s: [0.5, 0.03, 0.07], p: [side * 0.24, 1.64 - z * 0.5, z + 0.12], c: light, r: [0.48, side * -0.6, 0] }))),
  ];
}

function bananaPalm() {
  const trunk = [0, 1, 2, 3].map((i) => ({ s: [0.34 - i * 0.04, 0.62, 0.34 - i * 0.04], p: [i * 0.03, 0.3 + i * 0.58, 0], c: i % 2 ? 0x8aa84a : 0x769038 }));
  const leaves = Array.from({ length: 7 }, (_, i) => {
    const angle = turn(i, 7) + 0.3;
    const color = i % 2 ? 0x54b436 : 0x3f9a2c;
    return [
      petal(angle, 0.55, 2.7 + (i % 2) * 0.12, [0.62, 0.07, 1], 0.5, color),
      petal(angle, 1.3, 2.7 + (i % 2) * 0.12, [0.5, 0.07, 0.75], -0.35, color),
      petal(angle, 1.78, 2.4 + (i % 2) * 0.12, [0.3, 0.07, 0.4], -0.85, 0x72c840),
    ];
  }).flat();
  const bunch = [[0, 2.24], [0.14, 2.06], [-0.12, 2.04], [0.02, 1.86]].map(([x, y]) => ({ s: [0.16, 0.22, 0.16], p: [x + 0.1, y, 0.28], c: 0xffd42e }));
  return [...trunk, ...leaves, ...bunch];
}

// A spotted red flower lying wide open on the forest floor.
function rafflesia() {
  const petals = Array.from({ length: 5 }, (_, i) => {
    const angle = turn(i, 5);
    const spot = (along, side) => ({ s: [0.13, 0.05, 0.13], p: [Math.sin(angle + side) * along, 0.36, Math.cos(angle + side) * along], c: 0xffe0b0 });
    return [petal(angle, 0.7, 0.2, [0.8, 0.18, 0.86], 0.16, 0xe8362a), spot(0.62, 0.17), spot(0.92, -0.14)];
  }).flat();
  const rim = Array.from({ length: 8 }, (_, i) => petal(turn(i, 8), 0.34, 0.42, [0.28, 0.24, 0.14], 0, 0xb41e30));
  return [...petals, ...rim, { s: [0.5, 0.2, 0.5], p: [0, 0.3, 0], c: 0xffb42c }];
}

// A flower on a tall stem, taller than the child: five petals round a golden tongue.
function giantBloom(color, light) {
  const petals = Array.from({ length: 5 }, (_, i) => {
    const angle = turn(i, 5);
    return [petal(angle, 0.42, 1.78, [0.5, 0.09, 0.56], 0.38, color), petal(angle, 0.24, 1.73, [0.2, 0.1, 0.3], 0.38, light)];
  }).flat();
  return [
    { s: [0.14, 1.65, 0.14], p: [0, 0.82, 0], c: STEM },
    petal(0.8, 0.42, 0.7, [0.34, 0.07, 0.7], 0.3, 0x54b436),
    petal(4.1, 0.4, 0.45, [0.34, 0.07, 0.65], 0.3, 0x3f9a2c),
    ...petals,
    { s: [0.12, 0.55, 0.12], p: [0, 2.02, 0], c: 0xffd42e },
    { s: [0.24, 0.14, 0.24], p: [0, 2.32, 0], c: 0xff8a1a, g: true },
  ];
}

function mushrooms() {
  return [[0, 0, 0.5, 0x2ee6c0], [0.38, 0.18, 0.32, 0x8affde], [-0.26, 0.3, 0.24, 0x2ee6c0]].flatMap(([x, z, h, c]) => [
    { s: [h * 0.25, h, h * 0.25], p: [x, h / 2, z], c: 0xf0ead0 },
    { s: [h * 0.85, h * 0.28, h * 0.85], p: [x, h + h * 0.1, z], c, g: true },
  ]);
}

function lilyPad(flower) {
  const pad = [
    { s: [0.78, 0.06, 0.6], p: [0, 0, 0], c: 0x3fae3a },
    { s: [0.56, 0.061, 0.8], p: [0, 0, 0], c: 0x4cc040 },
  ];
  if (!flower) return pad;
  return [
    ...pad,
    ...Array.from({ length: 6 }, (_, i) => petal(turn(i, 6), 0.17, 0.13, [0.16, 0.06, 0.26], 0.6, 0xff7ac0)),
    { s: [0.14, 0.14, 0.14], p: [0, 0.14, 0], c: 0xffe14d },
  ];
}

// The macaw's own perch beside the clearing; extras.js lands the bird on its bar.
export const PERCH = { x: -7.7, z: 1.4, height: 2 };

function perchPost() {
  return [
    { s: [0.18, PERCH.height, 0.18], p: [0, PERCH.height / 2, 0], c: 0x8a5a32 },
    { s: [1, 0.13, 0.14], p: [0, PERCH.height - 0.06, 0], c: 0xb47c44 },
    { s: [0.3, 0.08, 0.2], p: [0.14, 0.9, 0], c: 0x54b436, r: [0, 0, 0.5] },
  ];
}

// A toucan on a mossy stump.
function toucanStump() {
  return [
    { s: [0.56, 0.9, 0.56], p: [0, 0.45, 0], c: 0x7a5a3c },
    { s: [0.62, 0.1, 0.62], p: [0, 0.92, 0], c: 0x68b43c },
    ...TOUCAN.map((part) => ({ ...part, p: [part.p[0], part.p[1] + 0.97, part.p[2]] })),
  ];
}

const EAR = () => elephantEar(0x2f9a34, 0x9ade50);
const EAR_LIME = () => elephantEar(0x5cb82c, 0xd4f070);
const PINK = () => giantBloom(0xff3d8a, 0xffd0e4);
const ORANGE = () => giantBloom(0xff8a1a, 0xffe08a);
const VIOLET = () => giantBloom(0x9a5cff, 0xe0ccff);

// [model, x, z, yaw, size]; each stands on whatever ground is under it.
const GARDEN = [
  [EAR, -7.6, -3.4, 1.1, 1.15], [EAR_LIME, -7.7, -6.4, 0.6, 1.4], [EAR, 8, -4.5, -0.9, 1.35],
  [EAR_LIME, 8.8, -1.2, -1.3, 1], [EAR, -7.8, 9.4, 1.9, 0.75], [EAR_LIME, -13.4, 6.4, 0.8, 1.3],
  [EAR, -15.2, 0.8, 1.4, 1.2], [EAR, 11.6, 6.8, -2, 1], [EAR_LIME, 6.4, -9.6, 0.1, 1.3],
  [bananaPalm, -14.8, 4.4, 0.4, 1.35], [bananaPalm, 10.4, -3.6, 2.1, 1.2],
  [bananaPalm, 14.2, 3.8, 0.9, 1], [bananaPalm, -13, 9, 2.6, 0.9],
  [rafflesia, -7.4, 6.6, 0.3, 1], [rafflesia, 8.9, 2.8, 1.1, 1.2],
  [PINK, -8, 1, 0.5, 1], [ORANGE, 8.4, -6.8, 0, 1.25], [VIOLET, -14.4, 2.4, 0.9, 1.1],
  [PINK, 11.2, 1.2, -0.7, 1.2], [VIOLET, 9.6, 8.8, 0, 0.7], [ORANGE, -13.2, 8, 0.6, 0.9],
  [mushrooms, -8.3, -1.6, 0, 1.2], [mushrooms, 7.6, -2.8, 2, 1], [mushrooms, -8.4, 7.9, 1, 1],
  [mushrooms, 9.8, 5.4, 4, 1.3],
  [toucanStump, -13.6, 5.2, 0.8, 1.2], [toucanStump, 9.2, -0.2, -0.7, 1.1],
  // A tree frog sunning on the old log, and the macaw's perch.
  [() => TREE_FROG, -9.2, 2.5, 0.4, 0.8], [perchPost, PERCH.x, PERCH.z, 0.2, 1],
];

// Lily pads rest on the pools: [pool, across, along, flowering].
const LILIES = [
  [WATER.river, 0.2, 0.28, true], [WATER.river, 0.75, 0.36, false], [WATER.river, 0.3, 0.5, false],
  [WATER.river, 0.7, 0.9, true], [WATER.mouth, 0.35, 0.3, false], [WATER.mouth, 0.65, 0.62, true], [WATER.mouth, 0.3, 0.85, false],
];

// Turns each placed model's geometry into world space and merges them: one solid mesh and one glowing.
function bake(placed) {
  const byMaterial = new Map();
  for (const group of placed) {
    group.updateMatrixWorld(true);
    for (const mesh of group.children) {
      if (!byMaterial.has(mesh.material)) byMaterial.set(mesh.material, []);
      byMaterial.get(mesh.material).push(mesh.geometry.applyMatrix4(mesh.matrixWorld));
    }
  }
  return [...byMaterial].map(([material, pieces]) => {
    const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
    for (const piece of pieces) piece.dispose();
    // Casting would draw all these boxes twice, past the island's triangle budget.
    mesh.receiveShadow = true;
    return mesh;
  });
}

function place(parts, x, y, z, yaw, size) {
  const group = boxModel(parts);
  group.position.set(x, y, z);
  group.rotation.y = yaw;
  group.scale.setScalar(size);
  return group;
}

export function createFlora(scene, terrain) {
  const garden = GARDEN.map(([model, x, z, yaw, size]) => place(model(), x, terrain.surface(x, z), z, yaw, size));
  const lilies = LILIES.map(([pool, across, along, flower], i) => {
    const x = pool.x0 + (pool.x1 + 1 - pool.x0) * across;
    const z = pool.z0 + (pool.z1 + 1 - pool.z0) * along;
    return place(lilyPad(flower), x, pool.y + 0.03, z, i * 1.9, 1);
  });
  scene.add(...bake([...garden, ...lilies]));
  // Where the big flowers are, for the butterflies that burst from them on a streak.
  return GARDEN.filter(([model]) => model === PINK || model === ORANGE || model === VIOLET)
    .map(([, x, z, , size]) => new THREE.Vector3(x, terrain.surface(x, z) + 2.2 * size, z));
}
