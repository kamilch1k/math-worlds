import * as THREE from 'three';
import { damp } from './motion.js';

// Hand positions and head tilt per pose, in window space (x right, y up, window radius ~0.36).
const POSES = {
  rest: { left: [-0.19, -0.23], right: [0.19, -0.23], tilt: 0, lift: 0 },
  cheer: { left: [-0.22, 0.17], right: [0.22, 0.17], tilt: 0, lift: 0.035 },
  shrug: { left: [-0.27, -0.05], right: [0.27, -0.05], tilt: 0.3, lift: -0.02 },
  wave: { left: [-0.19, -0.23], right: [0.23, 0.13], tilt: -0.12, lift: 0.015 },
};
const BLINK_GAP = 3.2;
const BLINK_TIME = 0.12;
const HAND_Z = 0.15;

function sphere(radius, material, x, y, z, scale = [1, 1, 1]) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 16), material);
  mesh.position.set(x, y, z);
  mesh.scale.set(...scale);
  return mesh;
}

/** Little round astronaut who sits in the rocket window and reacts with poses. */
export function createAstronaut() {
  const suit = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 });
  const skin = new THREE.MeshStandardMaterial({ color: '#ffd0b0', roughness: 0.6 });
  const ink = new THREE.MeshStandardMaterial({ color: '#1b1430', roughness: 0.3 });
  const shine = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const blush = new THREE.MeshStandardMaterial({ color: '#ff8fb1', roughness: 0.7 });
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color('#5ef3ff').multiplyScalar(2) });
  const badge = new THREE.MeshStandardMaterial({ color: '#8b5cff', emissive: '#5a2fd6', emissiveIntensity: 0.6 });

  const group = new THREE.Group();
  const torso = sphere(0.19, suit, 0, -0.21, 0, [1.12, 0.8, 0.8]);
  torso.add(sphere(0.045, badge, -0.07, 0.06, 0.17, [1, 1, 0.4]));

  const head = new THREE.Group();
  head.position.set(0, 0.04, 0.04);
  head.add(sphere(0.2, suit, 0, 0, 0));
  head.add(sphere(0.155, skin, 0, -0.01, 0.085));
  const eyes = [-1, 1].map((side) => {
    const eye = sphere(0.03, ink, side * 0.056, 0.02, 0.225, [1, 1.2, 0.5]);
    eye.add(sphere(0.011, shine, 0.012, 0.013, 0.025));
    head.add(eye);
    return eye;
  });
  head.add(sphere(0.026, blush, -0.1, -0.035, 0.205, [1, 0.7, 0.3]));
  head.add(sphere(0.026, blush, 0.1, -0.035, 0.205, [1, 0.7, 0.3]));
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 6, 16, Math.PI), ink);
  mouth.position.set(0, -0.045, 0.228);
  mouth.rotation.z = Math.PI;
  head.add(mouth);
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08), suit);
  stalk.position.set(0.06, 0.22, 0);
  stalk.rotation.z = -0.3;
  const bulb = sphere(0.028, glow, 0.075, 0.265, 0);
  head.add(stalk, bulb);

  const hands = [sphere(0.055, suit, 0, 0, HAND_Z), sphere(0.055, suit, 0, 0, HAND_Z)];
  group.add(torso, head, ...hands);

  let pose = POSES.rest;
  let poseName = 'rest';
  let poseLeft = 0;
  let blinkIn = BLINK_GAP;

  function setPose(name, seconds) {
    pose = POSES[name];
    poseName = name;
    poseLeft = seconds;
  }

  function update(dt, time) {
    poseLeft -= dt;
    if (poseLeft <= 0 && poseName !== 'rest') setPose('rest', 0);
    const k = damp(dt, 12);
    const wave = poseName === 'wave' ? Math.sin(time * 14) * 0.05 : 0;
    const bounce = poseName === 'cheer' ? Math.abs(Math.sin(time * 12)) * 0.03 : 0;
    hands[0].position.x += (pose.left[0] - hands[0].position.x) * k;
    hands[0].position.y += (pose.left[1] + bounce - hands[0].position.y) * k;
    hands[1].position.x += (pose.right[0] + wave - hands[1].position.x) * k;
    hands[1].position.y += (pose.right[1] + bounce - hands[1].position.y) * k;
    head.rotation.z += (pose.tilt - head.rotation.z) * k;
    head.position.y += (0.04 + pose.lift + bounce * 0.5 - head.position.y) * k;
    torso.position.y = -0.21 + Math.sin(time * 1.6) * 0.006;

    blinkIn -= dt;
    if (blinkIn < 0) blinkIn = BLINK_GAP + Math.random() * 2;
    const closed = blinkIn < BLINK_TIME || poseName === 'cheer';
    for (const eye of eyes) eye.scale.y = closed ? 0.25 : 1.2;
    bulb.scale.setScalar(0.8 + 0.35 * Math.max(0, Math.sin(time * 4)));
  }

  return { group, setPose, update };
}
