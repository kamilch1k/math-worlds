// The rainforest across the river: banks of little crowns that pale with distance and karst peaks
// hung with green, one pouring a far waterfall. One instanced draw; what would stand between
// the camera and the island shrinks away in the shader.
import * as THREE from 'three';
import { patchShader, rng, fbm } from '../../engine/kit.js';

const BANK = { from: 37, to: 90, land: 70, crowns: 3, detail: 56 };
const TOWER_HAZE = 0.52;
const FAR = new THREE.Color('#b4dcc4');
const CROWNS = ['#2f8c40', '#46a43c', '#247446', '#6cb43c', '#388c34'].map((hex) => new THREE.Color(hex));
const LAND = new THREE.Color('#2a6c40');
const ROCKS = ['#6e8a74', '#5e7a68', '#84987c'].map((hex) => new THREE.Color(hex));
const FALL = new THREE.Color('#eefff8');
// [bearing (0 = +z), distance, width, height] of the karst towers; most close off the back.
const TOWERS = [
  [-2.6, 66, 9, 30], [-2.92, 84, 7, 24], [3.02, 72, 6, 19], [2.5, 74, 10, 27],
  [-2.0, 78, 8, 21], [2.0, 88, 7, 22], [-1.35, 70, 6, 17], [1.3, 80, 8, 19],
  [0.45, 92, 7, 23], [-0.55, 86, 9, 18],
];

const at = (bearing, distance) => [Math.sin(bearing) * distance, Math.cos(bearing) * distance];
const bearingOf = (x, z) => Math.atan2(x, z);
const haze = (color, distance, share = 1) => color.clone().lerp(FAR, share * THREE.MathUtils.clamp((distance - BANK.from) / 66, 0.08, 0.82));
const rise = (distance) => (distance - BANK.from) / (BANK.to - BANK.from);
// Hills of forest: heights follow the land more than the single tree.
const ground = (x, z, distance) => 1 + rise(distance) * 3 + fbm(x * 0.06, z * 0.06) * 6;

function canopy(boxes, random) {
  const put = (x, z, distance, y, w, h, color) => boxes.push({ p: [x, y, z], s: [w, h, w], yaw: bearingOf(x, z), c: haze(color, distance) });
  for (let i = 0; i < BANK.land; i++) {
    // The power keeps the near banks dense and the far ones sparse.
    const distance = BANK.from + 4 + random() ** 1.4 * (BANK.to - BANK.from);
    const [x, z] = at((i / BANK.land) * Math.PI * 2 + random() * 0.1, distance);
    const base = ground(x, z, distance) - 1;
    const span = 8 + random() * 5;
    put(x, z, distance, base / 2, span, base + 0.6, LAND);
    // Crowns stand on their own bank, so none floats over the water.
    for (let k = 0; k < BANK.crowns; k++) {
      const cx = x + (random() - 0.5) * span * 0.6;
      const cz = z + (random() - 0.5) * span * 0.6;
      const height = 1.6 + random() * 2.6;
      const width = 2.4 + random() * 2.6;
      const color = CROWNS[(i + k) % CROWNS.length];
      put(cx, cz, distance, base + height / 2, width, height, color);
      // Only the near crowns get a lit cap; far off it would not show.
      if (distance < BANK.detail) put(cx, cz, distance, base + height + 0.5, width * 0.55, 1.2, color.clone().multiplyScalar(1.18));
    }
  }
}

// A karst peak: a broad foot that narrows upward, forest clinging to its sides and a bushy crown.
function tower(boxes, random, [bearing, distance, width, height]) {
  const [x, z] = at(bearing, distance);
  const yaw = bearingOf(x, z);
  const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
  // across: along the tower's face; out: away from the island.
  const add = (across, y, out, w, h, d, color) => boxes.push({
    p: [x + across * cos + out * sin, y, z - across * sin + out * cos], s: [w, h, d], yaw, c: haze(color, distance, TOWER_HAZE),
  });
  const jitter = (spread) => (random() - 0.5) * spread;
  const layers = Math.round(height / 3.6);
  const step = height / layers;
  for (let i = 0; i < layers; i++) {
    const y = (i + 0.5) * step;
    const w = width * (1.35 - (i / layers) * 0.8) + jitter(0.8);
    const offset = jitter(0.6);
    add(offset, y, 0, w, step + 0.2, w * 0.75, ROCKS[i % ROCKS.length]);
    // A ledge of forest on one shoulder, and a hanging curtain of green on the face.
    const side = i % 2 ? 1 : -1;
    add(offset + side * w * 0.42, y + step * 0.45, -w * 0.2, w * 0.45, 1.5, w * 0.55, CROWNS[i % CROWNS.length]);
    add(offset - side * w * jitter(0.5), y + jitter(1), -w * 0.4, 1 + random() * 1.4, step * (0.6 + random()), 0.7, CROWNS[(i + 2) % CROWNS.length]);
  }
  for (let i = 0; i < 4; i++) {
    const w = width * (0.35 + random() * 0.3);
    add(jitter(width * 0.5), height + random() * 1.6, jitter(width * 0.3), w, w * 0.65, w, CROWNS[i % CROWNS.length]);
  }
}

// The tallest tower pours water down its face into a cloud of spray.
function farFall(boxes, [bearing, distance, width, height]) {
  const [x, z] = at(bearing, distance - width * 0.62);
  const yaw = bearingOf(x, z);
  boxes.push({ p: [x, height * 0.32, z], s: [2.2, height * 0.64, 0.5], yaw, c: FALL });
  boxes.push({ p: [x, 1.8, z], s: [5.5, 2.2, 1.4], yaw, c: FALL });
}

// A box without the two faces nobody sees: its underside and the side turned away from the island.
function inwardBox() {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const index = Array.from(geometry.index.array);
  const face = (n) => index.slice(n * 6, n * 6 + 6);
  // BoxGeometry's faces are +x, -x, +y, -y, +z, -z; instances turn -z towards the island.
  geometry.setIndex([0, 1, 2, 5].flatMap(face));
  geometry.clearGroups();
  return geometry;
}

export function createHorizon(scene) {
  const random = rng(53);
  const boxes = [];
  canopy(boxes, random);
  for (const spec of TOWERS) tower(boxes, random, spec);
  farFall(boxes, TOWERS[0]);

  const material = patchShader(new THREE.MeshLambertMaterial({ emissive: '#10301c' }), 'jungle-horizon', {
    vertex: {
      begin_vertex: [
        'float toward = dot(instanceMatrix[3].xz, normalize(cameraPosition.xz));',
        'transformed *= 1.0 - smoothstep(4.0, 16.0, toward);',
      ].join('\n'),
    },
  });
  const mesh = new THREE.InstancedMesh(inwardBox(), material, boxes.length);
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  boxes.forEach((box, i) => {
    turn.setFromAxisAngle(up, box.yaw);
    mesh.setMatrixAt(i, matrix.compose(position.set(...box.p), turn, scale.set(...box.s)));
    mesh.setColorAt(i, box.c);
  });
  mesh.frustumCulled = false;
  scene.add(mesh);
}
