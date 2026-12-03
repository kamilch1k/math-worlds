// Spacecraft on the other worlds: the Moon lander, the Venus lander, the Mars rover and its
// little helicopter, and the hovering platform over the giant planets.
import * as THREE from 'three';
import { part, rod, solid, glowing } from './parts.js';

const metal = () => solid('#c9ced8', { roughness: 0.35, metalness: 0.7 });
const white = () => solid('#ecece6');
const black = () => solid('#262830', { roughness: 0.9 });
const gold = () => solid('#d9a13c', { roughness: 0.32, metalness: 0.75, flatShading: true });

/** The Apollo lunar module, about 2.6 wide and tall. */
export function lander() {
  const group = new THREE.Group();
  const foil = gold();
  const legs = metal();
  const hull = solid('#b9bcc4', { roughness: 0.5, metalness: 0.4, flatShading: true });
  const dark = black();
  part(group, new THREE.CylinderGeometry(0.95, 0.95, 0.65, 8), foil, 0, 0.95, 0).rotation.y = Math.PI / 8;
  part(group, new THREE.CylinderGeometry(0.2, 0.34, 0.32, 14), dark, 0, 0.5, 0);
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const foot = [Math.cos(a) * 1.5, 0.08, Math.sin(a) * 1.5];
    rod(group, [Math.cos(a) * 0.8, 1.2, Math.sin(a) * 0.8], foot, 0.05, legs);
    rod(group, [Math.cos(a) * 0.9, 0.68, Math.sin(a) * 0.9], [foot[0] * 0.9, 0.36, foot[2] * 0.9], 0.03, legs);
    part(group, new THREE.CylinderGeometry(0.2, 0.24, 0.08, 14), foil, ...foot);
  }
  part(group, new THREE.IcosahedronGeometry(0.68, 0), hull, 0, 1.78, 0).scale.set(1.05, 0.85, 0.9);
  part(group, new THREE.BoxGeometry(0.6, 0.5, 0.35), hull, 0, 1.72, 0.45);
  for (const side of [-1, 1]) {
    part(group, new THREE.BoxGeometry(0.18, 0.18, 0.04), dark, side * 0.14, 1.84, 0.63).rotation.z = side * 0.4;
    part(group, new THREE.BoxGeometry(0.34, 0.5, 0.5), hull, side * 0.72, 1.75, -0.1);
  }
  part(group, new THREE.BoxGeometry(0.24, 0.3, 0.03), dark, 0, 1.55, 0.64);
  rod(group, [0.3, 2.2, 0], [0.55, 2.75, 0], 0.02, legs);
  part(group, new THREE.SphereGeometry(0.26, 20, 10, 0, Math.PI * 2, 0, Math.PI / 3), white(), 0.55, 2.85, 0)
    .rotation.x = Math.PI * 0.8;
  rod(group, [-0.35, 2.2, 0], [-0.35, 2.85, 0], 0.012, legs);
  for (let i = 0; i < 6; i += 1) rod(group, [-0.12, 0.28 + i * 0.16, 1.28 - i * 0.07], [0.12, 0.28 + i * 0.16, 1.28 - i * 0.07], 0.018, legs);
  for (const x of [-0.12, 0.12]) rod(group, [x, 0.18, 1.33], [x, 1.2, 0.86], 0.022, legs);
  return group;
}

/** A lander like the Venera probes: a crush ring, a ball and a wide hat of an antenna. */
export function venusLander() {
  const group = new THREE.Group();
  const shell = solid('#b8a68a', { roughness: 0.4, metalness: 0.6 });
  const dark = black();
  part(group, new THREE.TorusGeometry(0.75, 0.14, 10, 28).rotateX(Math.PI / 2), shell, 0, 0.16, 0);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    rod(group, [Math.cos(a) * 0.7, 0.2, Math.sin(a) * 0.7], [Math.cos(a) * 0.35, 0.75, Math.sin(a) * 0.35], 0.045, shell);
  }
  part(group, new THREE.SphereGeometry(0.52, 24, 18), shell, 0, 0.95, 0);
  part(group, new THREE.CylinderGeometry(0.72, 0.72, 0.045, 28), shell, 0, 1.46, 0);
  for (const x of [-0.28, 0.28]) rod(group, [x, 1.2, 0], [x * 1.6, 1.46, 0], 0.03, shell);
  rod(group, [0, 1.46, 0], [0, 2.05, 0], 0.035, shell);
  part(group, new THREE.TorusGeometry(0.2, 0.025, 8, 24).rotateX(Math.PI / 2), shell, 0, 1.92, 0);
  part(group, new THREE.SphereGeometry(0.12, 14, 10), dark, 0, 1.02, 0.5);
  rod(group, [0.6, 0.3, 0.45], [1.15, 0.05, 0.75], 0.03, dark);
  return group;
}

/** Perseverance: six wheels, a mast with a two-eyed head, an arm and a power pack. */
export function rover() {
  const group = new THREE.Group();
  const body = white();
  const frame = metal();
  const tyre = black();
  part(group, new THREE.BoxGeometry(1.25, 0.34, 0.78), body, 0, 0.68, 0);
  part(group, new THREE.BoxGeometry(1.15, 0.05, 0.7), solid('#8a8d95', { metalness: 0.5 }), 0, 0.88, 0);
  for (const z of [-0.55, 0.55]) {
    for (const x of [-0.62, 0.04, 0.68]) {
      part(group, new THREE.CylinderGeometry(0.23, 0.23, 0.18, 18).rotateX(Math.PI / 2), tyre, x, 0.23, z);
      part(group, new THREE.CylinderGeometry(0.08, 0.08, 0.2, 10).rotateX(Math.PI / 2), frame, x, 0.23, z);
    }
    rod(group, [-0.62, 0.23, z * 0.86], [-0.15, 0.62, z * 0.86], 0.035, frame);
    rod(group, [-0.15, 0.62, z * 0.86], [0.36, 0.4, z * 0.86], 0.035, frame);
    rod(group, [0.04, 0.23, z * 0.86], [0.36, 0.4, z * 0.86], 0.035, frame);
    rod(group, [0.68, 0.23, z * 0.86], [0.36, 0.4, z * 0.86], 0.035, frame);
  }
  rod(group, [0.42, 0.9, 0.18], [0.42, 1.55, 0.18], 0.04, frame);
  part(group, new THREE.BoxGeometry(0.36, 0.2, 0.2), body, 0.42, 1.65, 0.18);
  for (const x of [0.34, 0.51]) part(group, new THREE.SphereGeometry(0.048, 10, 8), tyre, x, 1.65, 0.29);
  part(group, new THREE.CylinderGeometry(0.14, 0.14, 0.46, 12).rotateZ(-0.9), frame, -0.78, 0.84, 0);
  rod(group, [0.62, 0.7, -0.1], [0.98, 0.9, 0.25], 0.035, frame);
  rod(group, [0.98, 0.9, 0.25], [1.18, 0.42, 0.42], 0.035, frame);
  part(group, new THREE.BoxGeometry(0.14, 0.14, 0.14), tyre, 1.18, 0.4, 0.42);
  part(group, new THREE.SphereGeometry(0.17, 18, 8, 0, Math.PI * 2, 0, Math.PI / 4), frame, -0.2, 0.9, -0.2);
  return group;
}

/** Ingenuity, the first helicopter on another planet. Call update(time). */
export function helicopter() {
  const group = new THREE.Group();
  const frame = metal();
  const dark = black();
  part(group, new THREE.BoxGeometry(0.24, 0.2, 0.2), solid('#d9a13c', { metalness: 0.6, roughness: 0.4 }), 0, 0, 0);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) rod(group, [x * 0.08, -0.08, z * 0.08], [x * 0.28, -0.38, z * 0.28], 0.012, frame);
  rod(group, [0, 0.1, 0], [0, 0.48, 0], 0.02, frame);
  const rotors = [0.22, 0.36].map((y) => part(group, new THREE.BoxGeometry(1.05, 0.012, 0.07), dark, 0, y, 0));
  part(group, new THREE.BoxGeometry(0.34, 0.015, 0.16), solid('#1d2f66', { metalness: 0.5, roughness: 0.3 }), 0, 0.5, 0);
  return {
    group,
    update(time) {
      rotors[0].rotation.y = time * 17;
      rotors[1].rotation.y = -time * 17;
    },
  };
}

/** The round deck on three jets that holds the astronaut above a planet with no ground. */
export function platform() {
  const group = new THREE.Group();
  const frame = metal();
  const rail = glowing('#ff8a4a', 0.35);
  part(group, new THREE.CylinderGeometry(1.5, 1.25, 0.24, 36), solid('#c3cbdc', { metalness: 0.25, roughness: 0.55 }), 0, -0.13, 0);
  part(group, new THREE.RingGeometry(0.62, 0.72, 40).rotateX(-Math.PI / 2), solid('#ff8a4a'), 0, 0.004, 0);
  part(group, new THREE.RingGeometry(1.1, 1.14, 48).rotateX(-Math.PI / 2), solid('#56607a'), 0, 0.004, 0);
  part(group, new THREE.TorusGeometry(1.49, 0.035, 8, 60).rotateX(Math.PI / 2), glowing('#6fe8ff', 1.4), 0, -0.02, 0);
  // The rail is open towards the child, so nothing hides the astronaut's feet.
  part(group, new THREE.TorusGeometry(1.4, 0.04, 8, 50, Math.PI).rotateX(-Math.PI / 2), rail, 0, 0.5, 0);
  for (let i = 0; i <= 6; i += 1) {
    const a = (i / 6) * Math.PI;
    rod(group, [Math.cos(a) * 1.4, 0, -Math.sin(a) * 1.4], [Math.cos(a) * 1.4, 0.5, -Math.sin(a) * 1.4], 0.025, frame);
  }
  const flameLook = new THREE.MeshBasicMaterial({ color: '#7fdcff', transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
  const flames = [0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * 1.05;
    const z = Math.sin(a) * 1.05;
    part(group, new THREE.CylinderGeometry(0.2, 0.3, 0.34, 16), frame, x, -0.38, z);
    const flame = part(group, new THREE.ConeGeometry(0.22, 0.9, 16, 1, true).rotateX(Math.PI).translate(0, -0.45, 0), flameLook, x, -0.55, z);
    flame.castShadow = false;
    return flame;
  });
  rod(group, [-1.2, 0, -0.55], [-1.2, 1.7, -0.55], 0.025, frame);
  const lamp = part(group, new THREE.SphereGeometry(0.07, 12, 10), glowing('#ff5a5a', 2), -1.2, 1.76, -0.55);
  return {
    group,
    update(time) {
      flames.forEach((flame, i) => {
        flame.scale.y = 0.85 + Math.sin(time * 31 + i * 2) * 0.1 + Math.sin(time * 17 + i) * 0.07;
      });
      lamp.visible = Math.sin(time * 4) > -0.3;
    },
  };
}
