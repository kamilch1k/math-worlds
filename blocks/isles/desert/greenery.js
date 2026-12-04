// Palms with arching fronds, reeds and lily pads round the oasis, and saguaro cacti,
// all merged into one mesh whose palm tops sway in the wind.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boxModel, patchShader, uTime, rng } from '../../engine/kit.js';
import { PALMS, CACTI, POND, POND_Y } from './layout.js';
import { pondDistance } from './dunes.js';
import { heightAt } from './horizon.js';

const TRUNK = [0x9a6434, 0x82511f, 0xab7440];
const FROND = [0x3fa045, 0x57bb4a, 0x2f8540];
const FRONDS = 7;
// Each frond in three pieces: [length, width, pitch], rising from the crown and then drooping.
const BLADE = [[1.1, 0.74, 0.42], [1, 0.58, -0.18], [0.85, 0.34, -0.78]];

function frond(parts, [cx, cy, cz], yaw, droop, color) {
  let reach = 0.15;
  let height = 0;
  for (const [length, width, pitch] of BLADE) {
    const tilt = pitch - droop;
    const dx = Math.cos(tilt) * length;
    const dy = Math.sin(tilt) * length;
    const along = reach + dx / 2;
    parts.push({ s: [length + 0.08, 0.07, width], p: [cx + Math.cos(yaw) * along, cy + height + dy / 2, cz - Math.sin(yaw) * along], c: color, r: [0, yaw, tilt] });
    // A light rib down the middle of every piece.
    parts.push({ s: [length, 0.06, 0.09], p: [cx + Math.cos(yaw) * along, cy + height + dy / 2 + 0.06, cz - Math.sin(yaw) * along], c: 0x9ccc48, r: [0, yaw, tilt] });
    reach += dx;
    height += dy;
  }
}

function palm(random, [x, z, height, leanX, leanZ], ground) {
  const parts = [];
  const pieces = Math.ceil(height / 0.5);
  // The trunk bends more the higher it gets.
  const at = (q) => [x + leanX * height * 0.22 * q * q, ground + q * height, z + leanZ * height * 0.22 * q * q];
  for (let i = 0; i < pieces; i++) {
    const [px, py, pz] = at((i + 0.5) / pieces);
    const width = 0.52 - (0.2 * i) / pieces + (i % 2) * 0.06;
    parts.push({ s: [width, height / pieces + 0.04, width], p: [px, py, pz], c: TRUNK[i % TRUNK.length], r: [0, i * 0.5, 0] });
  }
  const [cx, cy, cz] = at(1);
  const crown = [cx, cy + 0.1, cz];
  parts.push({ s: [0.46, 0.36, 0.46], p: crown, c: 0x6fae3c });
  for (const [dx, dz] of [[0.28, 0.05], [-0.22, 0.2], [-0.05, -0.28]]) {
    parts.push({ s: [0.28, 0.3, 0.28], p: [cx + dx, cy - 0.12, cz + dz], c: 0x8a4a1c });
  }
  const turn = random() * Math.PI;
  for (let i = 0; i < FRONDS; i++) {
    const yaw = turn + (i / FRONDS) * Math.PI * 2 + random() * 0.3;
    frond(parts, crown, yaw, (i % 2) * 0.28, FROND[i % FROND.length]);
  }
  return { parts, ground, height };
}

function reeds(random) {
  const parts = [];
  let ground = 2;
  for (const rect of POND) {
    for (let x = rect.x0 - 1; x <= rect.x1 + 1; x++) {
      for (let z = rect.z0 - 1; z <= rect.z1 + 1; z++) {
        // Reeds crowd the far and left banks, leaving the near water open to see.
        const bank = pondDistance(x, z);
        if (bank === 0 || bank > 1 || z > rect.z1 || random() > 0.4) continue;
        for (let i = 0; i < 3; i++) {
          const px = x + 0.15 + random() * 0.7;
          const pz = z + 0.15 + random() * 0.7;
          const tall = 0.6 + random() * 0.8;
          parts.push({ s: [0.08, tall, 0.08], p: [px, ground + tall / 2, pz], c: i % 2 ? 0x7fb83c : 0x5f9a36 });
          if (i === 0) parts.push({ s: [0.17, 0.34, 0.17], p: [px, ground + tall, pz], c: 0x8a4a22 });
        }
      }
    }
  }
  for (const [x, z, flower] of [[-11.3, 1.6, true], [-10.2, 2.6, false], [-12.4, 0.4, false], [-9.9, 0.1, true]]) {
    parts.push({ s: [0.62, 0.05, 0.54], p: [x, POND_Y + 0.04, z], c: 0x4faa4a });
    if (flower) parts.push({ s: [0.24, 0.16, 0.24], p: [x + 0.05, POND_Y + 0.14, z], c: 0xff7fb6 });
  }
  return { parts, ground, height: 1.4 };
}

// A saguaro: a ribbed trunk, arms that reach out and turn up, and a flower on top.
function cactus([x, z, tall, arms], ground, i) {
  const green = 0x43a04c;
  const rib = 0x2f7d3c;
  const parts = [
    { s: [0.62, tall, 0.62], p: [x, ground + tall / 2, z], c: green },
    { s: [0.12, tall, 0.66], p: [x, ground + tall / 2, z], c: rib },
    { s: [0.66, tall, 0.12], p: [x, ground + tall / 2, z], c: rib },
    { s: [0.44, 0.18, 0.44], p: [x, ground + tall + 0.08, z], c: green },
    { s: [0.26, 0.18, 0.26], p: [x, ground + tall + 0.25, z], c: [0xff5fa2, 0xffd447, 0xff8a3c][i % 3] },
  ];
  arms.forEach((side, k) => {
    const elbow = ground + tall * (0.42 + k * 0.16);
    const up = tall * 0.38;
    parts.push(
      { s: [0.5, 0.38, 0.4], p: [x + side * 0.5, elbow, z], c: rib },
      { s: [0.4, up, 0.4], p: [x + side * 0.86, elbow - 0.19 + up / 2, z], c: green },
      { s: [0.28, 0.14, 0.28], p: [x + side * 0.86, elbow - 0.13 + up, z], c: green },
    );
  });
  // Cacti are stiff: no sway.
  return { parts, ground, height: Infinity };
}

// One plant's boxes as geometry, with how far each vertex may swing (0 at the foot, 1 at the top).
function swaying({ parts, ground, height }) {
  const geometry = boxModel(parts).children[0].geometry;
  const position = geometry.attributes.position;
  const sway = new Float32Array(position.count);
  for (let i = 0; i < position.count; i++) sway[i] = Math.max(0, (position.getY(i) - ground) / height) ** 2;
  geometry.setAttribute('sway', new THREE.BufferAttribute(sway, 1));
  return geometry;
}

export function createGreenery(scene, terrain) {
  const random = rng(41);
  const groundAt = (x, z) => (terrain.column(Math.floor(x), Math.floor(z)) ? terrain.surface(x, z) : heightAt(x, z));
  const plants = [
    ...PALMS.map((spec) => palm(random, spec, groundAt(spec[0], spec[1]))),
    reeds(random),
    ...CACTI.map((spec, i) => cactus(spec, groundAt(spec[0], spec[1]), i)),
  ];
  const material = patchShader(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), 'desert-palms', {
    vertexHead: 'attribute float sway;\nuniform float uTime;',
    vertex: {
      begin_vertex: [
        'transformed.x += sway * (sin(uTime * 1.3 + position.z * 0.4) * 0.16 + sin(uTime * 3.1 + position.x) * 0.04);',
        'transformed.y += sway * sin(uTime * 2.2 + position.x * 1.3 + position.z) * 0.05;',
      ].join('\n'),
    },
    uniforms: { uTime },
  });
  const mesh = new THREE.Mesh(mergeGeometries(plants.map(swaying)), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
}
