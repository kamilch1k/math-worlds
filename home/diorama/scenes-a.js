// Dioramas for Cube Isle, Cat Café, Deep Reef and Star Hop. Each builder fills a group standing on a
// plinth and returns an update(time) for its small animation.
import * as THREE from 'three';
import { TOP, add, box, sphere, cylinder, cone, mat, plinth, seeded } from './kit.js';

const CUBE = 0.24;

// A voxel island: grass over dirt, water at the edge, a cabin and a tree.
export function cubeIsle(group) {
  plinth(group, 0x8be06a, 0x3f9fd8);
  const random = seeded(7);
  for (let x = -4; x <= 4; x += 1) {
    for (let z = -4; z <= 4; z += 1) {
      const r = Math.hypot(x, z);
      if (r > 4.6) continue;
      const height = r < 3.2 ? 2 + (random() < 0.25 ? 1 : 0) : 1;
      for (let y = 0; y < height; y += 1) {
        const top = y === height - 1;
        const color = r >= 3.2 ? (top ? 0xf1d38c : 0xc9a46a) : top ? 0x5fb13c : 0x8b5a34;
        box(group, color, x * CUBE, TOP + y * CUBE, z * CUBE, CUBE, CUBE, CUBE);
      }
    }
  }
  const floor = TOP + 2 * CUBE;
  // Cabin: plank walls and a stepped roof.
  box(group, 0xb07a45, 0.3, floor, -0.15, 0.62, 0.42, 0.52);
  box(group, 0x3d6fb5, 0.3, floor + 0.42, -0.15, 0.72, 0.1, 0.62);
  box(group, 0x3d6fb5, 0.3, floor + 0.52, -0.15, 0.5, 0.1, 0.4);
  box(group, 0x5a3a1e, 0.3, floor, 0.12, 0.16, 0.26, 0.02);
  // Tree: trunk and three leaf cubes.
  box(group, 0x6b4426, -0.55, floor, 0.2, 0.14, 0.55, 0.14);
  box(group, 0x3f8f2c, -0.55, floor + 0.5, 0.2, 0.5, 0.36, 0.5);
  box(group, 0x4fa83a, -0.55, floor + 0.86, 0.2, 0.3, 0.22, 0.3);
  const block = box(group, 0xffd447, 0.75, floor + 0.8, 0.35, 0.16, 0.16, 0.16, { glow: 0.5 });
  return (t) => {
    block.position.y = floor + 0.8 + Math.sin(t * 2) * 0.06;
    block.rotation.y = t;
  };
}

function cat(group, color, x, z, scale, turn) {
  const body = new THREE.Group();
  body.position.set(x, TOP, z);
  body.scale.setScalar(scale);
  body.rotation.y = turn;
  group.add(body);
  sphere(body, color, 0.2, 0, 0.2, 0).scale.set(1, 0.85, 1.2);
  const head = sphere(body, color, 0.15, 0, 0.42, 0.16);
  for (const side of [-1, 1]) {
    cone(body, color, 0.05, 0.1, side * 0.08, 0.5, 0.16);
    sphere(body, 0x2a2230, 0.022, side * 0.055, 0.45, 0.3);
  }
  const tail = cylinder(body, color, 0.03, 0.04, 0.35, 0, 0.1, -0.24);
  tail.rotation.x = -0.6;
  return { head, tail };
}

// A café corner: wooden floor, a pink wall with a window, a table and three cats.
export function catCafe(group) {
  plinth(group, 0xffb48a, 0xd9a274);
  const wall = add(group, new THREE.CylinderGeometry(1.42, 1.42, 1.3, 32, 1, true, Math.PI * 0.6, Math.PI * 0.8),
    mat(0xf7b7c4, { rough: 0.9 }), 0, TOP + 0.65, 0);
  wall.material.side = THREE.DoubleSide;
  box(group, 0xbfe6ff, 0, TOP + 0.55, -1.36, 0.6, 0.45, 0.04, { glow: 0.25 });
  cylinder(group, 0xf5efe6, 0.34, 0.34, 0.05, 0.35, TOP + 0.42, -0.1);
  cylinder(group, 0x8a5a3a, 0.05, 0.08, 0.42, 0.35, TOP, -0.1);
  cylinder(group, 0xffffff, 0.08, 0.06, 0.1, 0.35, TOP + 0.47, -0.1);
  for (const [x, z] of [[-0.55, 0.35], [0.7, 0.55], [-0.2, -0.75]]) cylinder(group, 0xf28fb0, 0.26, 0.28, 0.08, x, TOP, z);
  cone(group, 0x3f8f2c, 0.18, 0.5, -0.95, TOP + 0.25, -0.6);
  cylinder(group, 0xd47d4a, 0.14, 0.11, 0.25, -0.95, TOP, -0.6);
  const cats = [
    cat(group, 0xf2a04b, -0.55, 0.35, 1.25, 0.4),
    cat(group, 0x3a3340, 0.7, 0.55, 1, -0.5),
    cat(group, 0xf3eee6, -0.2, -0.75, 0.9, 0.2),
  ];
  return (t) => cats.forEach(({ head, tail }, i) => {
    head.rotation.y = Math.sin(t * 0.9 + i * 2) * 0.35;
    tail.rotation.z = Math.sin(t * 2.4 + i) * 0.5;
  });
}

// A reef in a glass dome: sand, corals, kelp and fish swimming round.
export function deepReef(group) {
  plinth(group, 0x5ee7ff, 0xe8d3a1);
  const random = seeded(21);
  const corals = [0xff6f91, 0xffa94d, 0xb48cff, 0x5ce0c6];
  for (let i = 0; i < 9; i += 1) {
    const a = random() * Math.PI * 2;
    const r = 0.3 + random() * 0.9;
    const color = corals[i % corals.length];
    if (i % 3 === 0) sphere(group, color, 0.16 + random() * 0.1, Math.cos(a) * r, TOP + 0.08, Math.sin(a) * r);
    else cone(group, color, 0.07 + random() * 0.06, 0.35 + random() * 0.4, Math.cos(a) * r, TOP, Math.sin(a) * r);
  }
  const kelp = [];
  for (let i = 0; i < 5; i += 1) {
    const stalk = cylinder(group, 0x3fae6a, 0.025, 0.04, 0.9 + random() * 0.5, -1 + i * 0.5, TOP, -0.9 + random() * 0.3);
    kelp.push(stalk);
  }
  add(group, new THREE.SphereGeometry(1.45, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    mat(0x7fd8ff, { opacity: 0.16, rough: 0.1 }), 0, TOP, 0).castShadow = false;
  const fish = [0xffd447, 0xff7a59, 0x7af2d7].map((color, i) => {
    const one = new THREE.Group();
    sphere(one, color, 0.1, 0, 0, 0).scale.set(1.6, 1, 0.6);
    const tail = cone(one, color, 0.07, 0.12, -0.2, -0.06, 0);
    tail.rotation.z = Math.PI / 2;
    group.add(one);
    return { one, r: 0.6 + i * 0.25, y: 0.55 + i * 0.22, speed: 0.6 + i * 0.2 };
  });
  return (t) => {
    kelp.forEach((stalk, i) => { stalk.rotation.z = Math.sin(t * 1.3 + i) * 0.12; });
    for (const { one, r, y, speed } of fish) {
      const a = t * speed;
      one.position.set(Math.cos(a) * r, TOP + y + Math.sin(t * 2 + r) * 0.05, -Math.sin(a) * r);
      one.rotation.y = a;
    }
  };
}

// Star Hop: a rocket on its pad under a ringed planet and a moon.
export function starHop(group) {
  plinth(group, 0xcbb2ff, 0x2b1d63);
  const random = seeded(3);
  for (let i = 0; i < 26; i += 1) {
    sphere(group, 0xffffff, 0.015 + random() * 0.02, (random() - 0.5) * 2.6, TOP + 0.3 + random() * 1.9, (random() - 0.5) * 2.6, { glow: 2 });
  }
  cylinder(group, 0x55507a, 0.42, 0.48, 0.1, 0.45, TOP, 0.3);
  const rocket = new THREE.Group();
  rocket.position.set(0.45, TOP + 0.1, 0.3);
  group.add(rocket);
  cylinder(rocket, 0xf4f1ff, 0.17, 0.17, 0.7, 0, 0.12, 0);
  cone(rocket, 0xff6f91, 0.17, 0.3, 0, 0.82, 0);
  sphere(rocket, 0x7fd8ff, 0.07, 0, 0.6, 0.15, { glow: 0.6 });
  for (let i = 0; i < 3; i += 1) {
    const fin = box(rocket, 0xff6f91, Math.cos(i * 2.1) * 0.18, 0.1, Math.sin(i * 2.1) * 0.18, 0.04, 0.25, 0.2);
    fin.rotation.y = -i * 2.1;
  }
  const flame = cone(rocket, 0xffb347, 0.11, 0.3, 0, -0.18, 0, { glow: 2 });
  flame.rotation.x = Math.PI;
  const planet = new THREE.Group();
  planet.position.set(-0.45, TOP + 1.25, -0.35);
  group.add(planet);
  sphere(planet, 0xf2b8ff, 0.42, 0, 0, 0, { rough: 0.6 });
  const ring = add(planet, new THREE.TorusGeometry(0.66, 0.05, 8, 48), mat(0xffd9a0, { rough: 0.5 }));
  ring.rotation.x = 1.25;
  const moon = sphere(group, 0xdedbe8, 0.12, 0, 0, 0);
  return (t) => {
    flame.scale.y = 0.8 + Math.sin(t * 20) * 0.2;
    rocket.position.y = TOP + 0.12 + Math.sin(t * 1.5) * 0.04;
    planet.rotation.y = t * 0.3;
    moon.position.set(-0.45 + Math.cos(t * 0.8) * 0.85, TOP + 1.25 + Math.sin(t * 0.8) * 0.2, -0.35 + Math.sin(t * 0.8) * 0.85);
  };
}
