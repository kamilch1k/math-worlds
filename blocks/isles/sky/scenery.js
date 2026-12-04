// Fixed sky scenery: sagging rope bridges between the isles and a mist bow by the castle's fall.
import * as THREE from 'three';
import { boxModel } from '../../engine/kit.js';
import { BRIDGES } from './layout.js';

const STEP = 0.62;
const SAG = 0.6;
const HALF_WIDTH = 0.72;
const RAIL = 0.85;
const PLANKS = [0xd9a066, 0xc48a52];
const POST = 0x7a4a2c;
const ROPE = 0xf0d49a;

const BOW = { at: [-18.6, -2.5, -5.8], inner: 4, band: 0.34, turn: 0.38, steps: 26 };
const BOW_COLORS = ['#c77dff', '#4dc3ff', '#6ee06e', '#ffe14d', '#ff9f43', '#ff5a5a'];

// Planks with gaps along a hanging curve, a post at every third and a rope along both sides.
function bridgeParts({ from, to }) {
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const yaw = Math.atan2(dx, dz);
  const count = Math.ceil(Math.hypot(dx, dz) / STEP);
  const point = (t, side, lift) => [
    from[0] + dx * t + Math.cos(yaw) * side,
    from[1] + (to[1] - from[1]) * t - Math.sin(Math.PI * t) * SAG + lift,
    from[2] + dz * t - Math.sin(yaw) * side,
  ];
  const parts = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    parts.push({ s: [HALF_WIDTH * 2, 0.14, STEP * 0.78], p: point(t, 0, -0.05), c: PLANKS[i % 2], r: [0, yaw, 0] });
    for (const side of [-HALF_WIDTH, HALF_WIDTH]) {
      if (i % 3 === 0 || i === count) parts.push({ s: [0.16, RAIL + 0.1, 0.16], p: point(t, side, RAIL / 2), c: POST, r: [0, yaw, 0] });
      parts.push({ s: [0.08, 0.09, STEP * 1.15], p: point(t, side, RAIL), c: ROPE, r: [0, yaw, 0] });
    }
  }
  return parts;
}

// A little pixel arch of colour standing in the spray, turned toward the play camera.
function mistBow() {
  const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, BOW_COLORS.length * (BOW.steps + 1));
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion();
  const axis = new THREE.Vector3(0, 0, 1);
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const color = new THREE.Color();
  let slot = 0;
  BOW_COLORS.forEach((hex, band) => {
    const radius = BOW.inner + band * BOW.band;
    for (let i = 0; i <= BOW.steps; i++) {
      const angle = (i / BOW.steps) * Math.PI;
      rotation.setFromAxisAngle(axis, angle - Math.PI / 2);
      scale.set((radius * Math.PI) / BOW.steps, BOW.band, 0.2);
      mesh.setMatrixAt(slot, matrix.compose(position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0), rotation, scale));
      mesh.setColorAt(slot++, color.set(hex));
    }
  });
  mesh.position.set(...BOW.at);
  mesh.rotation.y = BOW.turn;
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return mesh;
}

export function addScenery(scene) {
  const bridges = boxModel(BRIDGES.flatMap(bridgeParts));
  // The bridges hang over open sky, so their shadows would fall on nothing.
  bridges.children[0].castShadow = false;
  scene.add(bridges, mistBow());
}
