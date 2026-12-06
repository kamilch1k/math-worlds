import * as THREE from 'three';
import { beam, box, COLORS, material, mesh } from './art.js';

const COUNT = 10;
const TURN = Math.PI * 2;
const STEP = TURN / COUNT;
const RADIUS = 4.25;
const AXLE = 5.63;
const COLORS_BY_CABIN = [0xe76675, 0x39a194, 0xe69555, 0x8d72b4, 0x4581b9];

function cylinder(parent, surface, x, y, z, radius, length) {
  return mesh(parent, new THREE.CylinderGeometry(radius, radius, length, 24), surface, x, y, z);
}

function makeCabin(parent, color, frame, cream, dark) {
  const pivot = new THREE.Group();
  parent.add(pivot);
  const paint = material(color, { metalness: 0.22, roughness: 0.34 });
  const window = material(0x654663, { emissive: 0xffb75d, emissiveIntensity: 0.025, roughness: 0.48 });
  const base = mesh(pivot, new THREE.CylinderGeometry(0.6, 0.41, 0.32, 8), paint, 0, -0.9);
  base.scale.z = 0.82;
  const rim = cylinder(pivot, cream, 0, -0.73, 0, 0.6, 0.065);
  rim.scale.z = 0.82;
  const interior = cylinder(pivot, window, 0, -0.49, 0, 0.45, 0.48);
  interior.scale.z = 0.78;
  for (const x of [-0.37, 0.37]) {
    for (const z of [-0.26, 0.26]) {
      box(pivot, cream, x, -0.48, z, 0.06, 0.49, 0.055);
    }
  }
  const canopy = mesh(pivot, new THREE.CylinderGeometry(0.27, 0.59, 0.21, 8), paint, 0, -0.19);
  canopy.scale.z = 0.8;
  box(pivot, dark, 0, -0.055, 0, 0.105, 0.24, 0.11);
  const hinge = cylinder(pivot, frame, 0, 0, 0, 0.088, 1.08);
  hinge.rotation.x = Math.PI / 2;
  return { pivot, window };
}

function addBulbs(parent, shades) {
  const bulb = new THREE.SphereGeometry(0.073, 6, 4);
  const matrix = new THREE.Matrix4();
  const count = 30;
  shades.forEach((shade, side) => {
    const marquee = new THREE.InstancedMesh(bulb, shade, count * 2);
    for (let i = 0; i < count; i++) {
      const angle = (i * 2 + side) * TURN / (count * 2);
      const x = Math.sin(angle) * RADIUS;
      const y = Math.cos(angle) * RADIUS;
      marquee.setMatrixAt(i * 2, matrix.makeTranslation(x, y, -0.66));
      marquee.setMatrixAt(i * 2 + 1, matrix.makeTranslation(x, y, 0.66));
    }
    parent.add(marquee);
  });
}

export function createWheel(scene) {
  const wheel = new THREE.Group();
  wheel.position.set(0, 0, -1.6);
  scene.add(wheel);

  const coral = material(COLORS.coral, { metalness: 0.26, roughness: 0.38 });
  const cream = material(COLORS.cream, { metalness: 0.28, roughness: 0.4 });
  const gold = material(COLORS.gold, { metalness: 0.35, roughness: 0.34 });
  const dark = material(COLORS.plum, { metalness: 0.24 });
  const bulbMaterials = [
    material(0xffb46b, { emissive: 0xffa140, emissiveIntensity: 0.9 }),
    material(0xffdfc3, { emissive: 0xffcfaa, emissiveIntensity: 0.5 }),
  ];
  const rotating = new THREE.Group();
  rotating.position.y = AXLE;
  wheel.add(rotating);

  const mainRim = new THREE.TorusGeometry(RADIUS, 0.083, 10, 72);
  const innerRim = new THREE.TorusGeometry(RADIUS - 0.4, 0.038, 8, 64);
  const cabins = [];
  for (const z of [-0.53, 0.53]) {
    mesh(rotating, mainRim, coral, 0, 0, z);
    mesh(rotating, innerRim, cream, 0, 0, z);
    for (let i = 0; i < COUNT; i++) {
      const angle = i * STEP;
      const point = [Math.sin(angle) * RADIUS, Math.cos(angle) * RADIUS, z];
      beam(rotating, cream, [0, 0, z * 0.9], point, 0.05);
      beam(rotating, gold, [Math.sin(angle + STEP * 1.3) * 1.5, Math.cos(angle + STEP * 1.3) * 1.5, z], point, 0.028);
    }
  }
  addBulbs(rotating, bulbMaterials);

  for (let i = 0; i < COUNT; i++) {
    const angle = i * STEP;
    const cabin = makeCabin(wheel, COLORS_BY_CABIN[i % COLORS_BY_CABIN.length], gold, cream, dark);
    cabins.push({ ...cabin, angle });
  }

  for (const side of [-1, 1]) {
    const footX = 2.5 * side;
    box(wheel, dark, footX, 0.13, 0.08, 1.14, 0.26, 2.2);
    box(wheel, gold, footX, 0.29, 0.08, 0.91, 0.11, 1.85);
    for (const z of [-1.13, 0.75]) {
      beam(wheel, dark, [footX, 0.3, z], [0, AXLE, z], 0.19);
      beam(wheel, coral, [footX, 0.38, z + 0.12], [0, AXLE, z + 0.12], 0.07);
    }
  }
  beam(wheel, gold, [-2.15, 1.03, 0.74], [2.15, 1.03, 0.74], 0.1);
  beam(wheel, dark, [0, AXLE, -1.24], [0, AXLE, 1.13], 0.22);

  const dial = cylinder(wheel, dark, 0, AXLE, 1.0, 0.72, 0.21);
  dial.rotation.x = Math.PI / 2;
  mesh(wheel, new THREE.TorusGeometry(0.65, 0.055, 10, 36), gold, 0, AXLE, 1.13);
  for (let i = 0; i < 12; i++) {
    const angle = i * TURN / 12;
    const mark = box(wheel, cream, Math.sin(angle) * 0.49, AXLE + Math.cos(angle) * 0.49, 1.13,
      0.045, i % 3 === 0 ? 0.14 : 0.09, 0.045);
    mark.rotation.z = -angle;
  }
  const hand = new THREE.Group();
  hand.position.set(0, AXLE, 1.18);
  wheel.add(hand);
  box(hand, cream, 0, 0.135, 0, 0.065, 0.4, 0.045);
  box(wheel, gold, -0.12, AXLE - 0.08, 1.17, 0.32, 0.063, 0.045).rotation.z = 0.55;
  mesh(wheel, new THREE.SphereGeometry(0.076, 12, 8), coral, 0, AXLE, 1.21);

  let angle = 0;
  let destination = 0;
  let lit = 0;
  let pulse = 0;
  let mode = 'menu';

  return {
    reset() {
      mode = 'play';
      lit = 0;
      pulse = 0;
      // Start the round from an aligned wheel position without rewinding earlier revolutions.
      destination = Math.round(angle / TURN) * TURN;
    },
    menu() {
      mode = 'menu';
      lit = 3;
    },
    step() {
      lit += 1;
      destination += STEP;
      pulse = 1;
    },
    celebrate() {
      mode = 'finale';
      if (lit) lit = COUNT;
    },
    update(dt, time) {
      if (mode === 'menu' || mode === 'finale') {
        angle += dt * (mode === 'menu' ? 0.12 : 0.28);
      } else {
        angle = THREE.MathUtils.damp(angle, destination, 3.15, dt);
      }
      pulse = THREE.MathUtils.damp(pulse, 0, 2.6, dt);
      rotating.rotation.z = -angle;
      hand.rotation.z = -angle;
      for (let i = 0; i < cabins.length; i++) {
        const { pivot, window, angle: offset } = cabins[i];
        const at = offset + angle;
        pivot.position.set(Math.sin(at) * RADIUS, AXLE + Math.cos(at) * RADIUS, 0);
        pivot.rotation.z = (0.045 + pulse * 0.11) * Math.sin(time * 2.1 + i * 0.85);
        const brightness = i < lit ? 1.29 + 0.13 * Math.sin(time * 3 + i) : 0.035;
        window.emissiveIntensity = THREE.MathUtils.damp(window.emissiveIntensity, brightness, 7, dt);
      }
      bulbMaterials[0].emissiveIntensity = 0.85 + 1.3 * pulse + 0.15 * Math.sin(time * 3.4);
      bulbMaterials[1].emissiveIntensity = 0.58 + 0.48 * pulse + 0.15 * Math.cos(time * 3.4);
    },
  };
}
