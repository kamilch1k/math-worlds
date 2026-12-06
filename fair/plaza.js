import * as THREE from 'three';
import { beam, box, COLORS, material, mesh, randomSource } from './art.js';

const TURN = Math.PI * 2;
const ball = new THREE.SphereGeometry(1, 12, 8);
const cone = new THREE.CylinderGeometry(0.2, 1, 1, 8);
const brass = material(COLORS.gold, { metalness: 0.32 });
const cream = material(COLORS.cream);
const plum = material(COLORS.plum);
const wood = material(0x773e52);
const stone = material(0xb57174);
const warmGlow = material(0xffdb9d, { emissive: 0xffa54c, emissiveIntensity: 1.4 });

function disk(parent, surface, radius, x, y, z) {
  const object = mesh(parent, new THREE.CircleGeometry(radius, 72), surface, x, y, z);
  object.rotation.x = -Math.PI / 2;
  return object;
}

function ring(parent, surface, inner, outer, height) {
  const object = mesh(parent, new THREE.RingGeometry(inner, outer, 100), surface, 0, height, 0);
  object.rotation.x = -Math.PI / 2;
  return object;
}

function tiledRing(parent, inner, outer, count, dark, light, level, offset = 0) {
  const position = [];
  const colors = [];
  const palettes = [new THREE.Color(dark), new THREE.Color(light)];
  for (let i = 0; i < count; i++) {
    const a = (i + 0.025) * TURN / count + offset;
    const b = (i + 0.975) * TURN / count + offset;
    const points = [
      [Math.sin(a) * inner, level, Math.cos(a) * inner],
      [Math.sin(b) * inner, level, Math.cos(b) * inner],
      [Math.sin(b) * outer, level, Math.cos(b) * outer],
      [Math.sin(a) * outer, level, Math.cos(a) * outer],
    ];
    for (const j of [0, 3, 2, 0, 2, 1]) {
      position.push(...points[j]);
      colors.push(...palettes[i % 2]);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  mesh(parent, geometry, material(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
}

function makeCompass(scene) {
  const centerZ = 3.3;
  disk(scene, stone, 1.08, 0, -0.034, centerZ);
  disk(scene, cream, 1.01, 0, -0.032, centerZ);
  disk(scene, material(0xd79996), 0.96, 0, -0.03, centerZ);
  const rose = new THREE.Shape();
  for (let point = 0; point <= 16; point++) {
    const angle = point * TURN / 16;
    const radius = point % 2 ? 0.27 : point % 4 ? 0.62 : 0.85;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (point === 0) rose.moveTo(x, y);
    else rose.lineTo(x, y);
  }
  const mosaic = mesh(scene, new THREE.ShapeGeometry(rose), cream, 0, -0.025, centerZ);
  mosaic.rotation.x = -Math.PI / 2;
  disk(scene, stone, 0.17, 0, -0.022, centerZ);
}

function makePaving(scene) {
  disk(scene, material(0x635174), 62, 0, -0.17, 0);
  disk(scene, stone, 11.3, 0, -0.075, 0);
  disk(scene, material(0xd39487), 10.95, 0, -0.052, 0);
  disk(scene, material(0xd9a793), 5.65, 0, -0.042, 0);
  ring(scene, cream, 5.54, 5.63, -0.036);
  ring(scene, stone, 6.1, 6.16, -0.038);
  tiledRing(scene, 6.3, 6.72, 56, 0xbb7e8b, 0xebbc9c, -0.034);
  tiledRing(scene, 6.75, 7.2, 56, 0xc38589, 0xedba9d, -0.036, Math.PI / 56);
  ring(scene, cream, 7.25, 7.31, -0.035);
  ring(scene, stone, 9.28, 9.35, -0.034);
  tiledRing(scene, 9.4, 9.65, 80, 0xa3607a, 0xdca387, -0.028);
  ring(scene, cream, 10.77, 10.82, -0.025);
  ring(scene, stone, 10.92, 10.98, -0.023);

  const contact = new THREE.MeshBasicMaterial({ color: 0x5c344d, transparent: true, opacity: 0.2, depthWrite: false });
  const baseShadow = disk(scene, contact, 1, 0, -0.015, -1.2);
  baseShadow.scale.set(3.8, 1.43, 1);
  makeCompass(scene);
}

function makeTent(scene, x, z, size, color) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.scale.setScalar(size);
  group.rotation.y = (x > 0 ? 1 : -1) * 0.22;
  scene.add(group);
  const fabric = material(color, { side: THREE.DoubleSide });
  const paleFabric = material(0xffd7b0, { side: THREE.DoubleSide });
  const plinth = mesh(group, new THREE.CylinderGeometry(1.57, 1.6, 0.16, 20), plum, 0, 0.08, 0);
  plinth.scale.z = 0.94;
  mesh(group, new THREE.CylinderGeometry(1.23, 1.23, 1.64, 20, 1, true, Math.PI * 0.32, Math.PI * 1.36),
    fabric, 0, 0.94, 0);
  const counter = box(group, wood, 0, 0.67, 1.08, 1.72, 0.97, 0.35);
  counter.rotation.x = -0.04;
  box(group, brass, 0, 1.19, 1.08, 1.91, 0.11, 0.52);
  box(group, warmGlow, 0, 1.43, 0.57, 0.87, 0.19, 0.05);
  for (const dx of [-0.94, 0.94]) {
    beam(group, brass, [dx, 0.11, 1.01], [dx, 1.91, 1.01], 0.046);
  }
  const profile = [
    new THREE.Vector2(0.04, 3.08), new THREE.Vector2(0.31, 2.72),
    new THREE.Vector2(0.69, 2.41), new THREE.Vector2(1.14, 2.1),
    new THREE.Vector2(1.52, 1.91), new THREE.Vector2(1.52, 1.74),
  ];
  for (let i = 0; i < 16; i++) {
    const canopy = new THREE.LatheGeometry(profile, 3, i * TURN / 16, TURN / 16);
    mesh(group, canopy, i % 2 ? fabric : paleFabric);
  }
  const trim = mesh(group, new THREE.TorusGeometry(1.52, 0.046, 8, 40), brass, 0, 1.78, 0);
  trim.rotation.x = Math.PI / 2;
  beam(group, brass, [0, 3.04, 0], [0, 3.64, 0], 0.04);
  const pennant = new THREE.BufferGeometry();
  pennant.setAttribute('position', new THREE.Float32BufferAttribute([0, 3.59, 0, 0.54, 3.43, 0, 0, 3.27, 0], 3));
  pennant.computeVertexNormals();
  mesh(group, pennant, fabric);
}

function makeLanterns(scene) {
  for (const [x, z] of [[-7.5, 3.8], [7.8, 3.9], [-8.2, -3.4], [8.3, -4.6], [1.9, -6.8], [-3.8, -6.6]]) {
    beam(scene, plum, [x, 0, z], [x, 1.99, z], 0.064);
    mesh(scene, new THREE.CylinderGeometry(0.13, 0.24, 0.29, 8), plum, x, 0.15, z);
    mesh(scene, new THREE.CylinderGeometry(0.22, 0.13, 0.15, 8), brass, x, 2.08, z);
    mesh(scene, ball, warmGlow, x, 2.26, z).scale.setScalar(0.165);
    mesh(scene, cone, plum, x, 2.46, z).scale.set(0.25, 0.17, 0.25);
  }
}

function makeGarlands(scene) {
  const pennants = [0xffcd9a, 0xd85878, 0x6ec7af, 0xcea0d8, 0xf19a68].map((color) => new THREE.Color(color));
  const positions = [];
  const colors = [];
  const bulb = new THREE.SphereGeometry(0.059, 8, 6);
  let flag = 0;
  for (const [x0, x1, y0, y1, z0, z1] of [[-10, 0, 4.25, 4.7, -6.6, -7.6], [0, 10, 4.7, 4.1, -7.6, -7.1]]) {
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x0, y0, z0),
      new THREE.Vector3((x0 + x1) / 2, 2.75, (z0 + z1) / 2), new THREE.Vector3(x1, y1, z1));
    mesh(scene, new THREE.TubeGeometry(curve, 32, 0.021, 6), wood);
    for (let i = 1; i < 14; i++) {
      const start = curve.getPoint(i / 14);
      if (i % 2 === 0) {
        mesh(scene, bulb, warmGlow, start.x, start.y - 0.055, start.z);
        continue;
      }
      const end = curve.getPoint(i / 14 + 0.034);
      const color = pennants[flag++ % pennants.length];
      positions.push(...start, ...end, (start.x + end.x) / 2, (start.y + end.y) / 2 - 0.32, start.z + 0.065);
      colors.push(...color, ...color, ...color);
    }
  }
  for (const [x, z, y] of [[-10, -6.6, 4.25], [0, -7.6, 4.7], [10, -7.1, 4.1]]) {
    beam(scene, brass, [x, 0, z], [x, y + 0.15, z], 0.056);
    mesh(scene, ball, warmGlow, x, y + 0.18, z).scale.setScalar(0.095);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  mesh(scene, geometry, material(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
}

function makeGardens(scene) {
  const leaf = [material(0x335b68), material(0x397b76), material(0x568b7d)];
  const petals = [material(0xec7584), material(0xf3aa86), material(0xeaadbc)];
  for (const [x, z, height] of [[-10, -1.1, 2.2], [8.8, -6.6, 3.4], [-6.2, -8.9, 3.6], [5.7, -10, 3.4], [-11.5, 3.2, 2.1], [8, 7.2, 1.5]]) {
    const pot = mesh(scene, cone, plum, x, 0.21, z);
    pot.rotation.x = Math.PI;
    pot.scale.set(0.55, 0.45, 0.55);
    mesh(scene, ball, leaf[0], x, 0.42 + height * 0.3, z).scale.set(height * 0.28, height * 0.55, height * 0.27);
    mesh(scene, ball, leaf[1], x - height * 0.2, 0.44 + height * 0.19, z + 0.22).scale.set(height * 0.21, height * 0.39, height * 0.18);
    mesh(scene, ball, leaf[2], x + height * 0.22, 0.49 + height * 0.17, z + 0.16).scale.set(height * 0.21, height * 0.31, height * 0.17);
  }
  const random = randomSource(616);
  for (const [x, z] of [[-2.7, 4], [3.8, 4.8], [-6.4, 0.8], [6.3, 0.7]]) {
    const bed = mesh(scene, new THREE.CylinderGeometry(0.8, 0.83, 0.18, 16), plum, x, 0.06, z);
    bed.scale.x = 1.26;
    for (let i = 0; i < 9; i++) {
      const angle = i * TURN / 9;
      const px = x + Math.sin(angle) * (0.4 + random() * 0.26);
      const pz = z + Math.cos(angle) * (0.29 + random() * 0.18);
      const height = 0.26 + random() * 0.15;
      mesh(scene, ball, leaf[i % 3], px, height - 0.07, pz).scale.set(0.18, 0.14, 0.17);
      mesh(scene, ball, petals[i % 3], px, height + 0.05, pz).scale.set(0.11, 0.075, 0.1);
    }
  }
}

function makeHorizon(scene) {
  const geometry = new THREE.IcosahedronGeometry(1, 2);
  const farther = material(0x68547e);
  const nearer = material(0x59446f);
  for (const [x, z, y, rx, ry] of [[-41, -29, -3, 16, 9], [-28, -39, -4.1, 20, 13], [-9, -46, -3.5, 17, 8], [12, -37, -2, 21, 8], [33, -30, -2.9, 22, 8], [-33, -16, -2.7, 14, 6], [39, -14, -2, 17, 7]]) {
    mesh(scene, geometry, z < -30 ? farther : nearer, x, y, z).scale.set(rx, ry, 9);
  }
  const random = randomSource(402);
  const canopy = new THREE.CylinderGeometry(0, 1, 1, 7);
  for (let i = 0; i < 30; i++) {
    const x = i * 2.25 - 32 + random();
    const z = -16.5 - random() * 11;
    const height = 1.5 + random() * 4;
    const tree = mesh(scene, canopy, i % 2 ? farther : nearer, x, height * 0.44, z);
    tree.scale.set(height * 0.27, height, height * 0.27);
  }
}

export function createPlaza(scene) {
  makePaving(scene);
  makeTent(scene, -6.4, -4.75, 1.13, 0xe17380);
  makeTent(scene, 6.15, -5.2, 1.08, 0x469997);
  makeTent(scene, 9.2, -1.65, 0.81, 0xa976b3);
  makeGarlands(scene);
  makeLanterns(scene);
  makeGardens(scene);
  makeHorizon(scene);
}
