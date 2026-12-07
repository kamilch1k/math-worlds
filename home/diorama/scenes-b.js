// Dioramas for the Observatory, Neon Circuit and Clockwork Fair.
import * as THREE from 'three';
import { TOP, add, box, sphere, cylinder, cone, mat, plinth } from './kit.js';

// An observatory dome with its telescope out, and a tiny solar system turning above it.
export function observatory(group) {
  plinth(group, 0xffc881, 0x3a3550);
  cylinder(group, 0xe9e4f2, 0.62, 0.66, 0.5, -0.25, TOP, 0.1, { rough: 0.6 });
  const dome = add(group, new THREE.SphereGeometry(0.6, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    mat(0xc9c6d6, { metal: 0.5, rough: 0.35 }), -0.25, TOP + 0.5, 0.1);
  dome.rotation.y = 0.4;
  const scope = cylinder(group, 0x3a3f58, 0.08, 0.1, 0.75, 0, 0, 0, { metal: 0.6, rough: 0.3 });
  scope.position.set(-0.05, TOP + 0.85, 0.25);
  scope.rotation.set(0.5, 0, -0.7);
  const sun = sphere(group, 0xffc44d, 0.18, 0.55, TOP + 1.35, -0.3, { glow: 1.6 });
  const planets = [[0x8fb7ff, 0.38, 0.05, 1.4], [0xff8a5c, 0.58, 0.07, 0.9], [0xf2d39b, 0.8, 0.1, 0.55]].map(([color, r, size, speed]) => {
    const orbit = add(group, new THREE.TorusGeometry(r, 0.005, 4, 48), mat(0xffffff, { opacity: 0.35 }), 0.55, TOP + 1.35, -0.3);
    orbit.rotation.x = Math.PI / 2;
    orbit.castShadow = false;
    return { body: sphere(group, color, size, 0, 0, 0), r, speed };
  });
  return (t) => {
    dome.rotation.y = 0.4 + Math.sin(t * 0.3) * 0.2;
    for (const { body, r, speed } of planets) {
      body.position.set(sun.position.x + Math.cos(t * speed) * r, sun.position.y, sun.position.z + Math.sin(t * speed) * r);
    }
  };
}

function miniCar(group, color) {
  const car = new THREE.Group();
  box(car, color, 0, 0, 0, 0.22, 0.08, 0.4, { rough: 0.35, metal: 0.3 });
  box(car, 0x1d2330, 0, 0.08, -0.02, 0.16, 0.06, 0.18, { rough: 0.2 });
  box(car, color, 0, 0.1, 0.17, 0.24, 0.02, 0.06);
  box(car, 0xff5a3c, 0, 0.03, 0.2, 0.18, 0.03, 0.02, { glow: 1.5 });
  group.add(car);
  return car;
}

// A neon oval with two cars racing round it between desert rocks.
export function neonCircuit(group) {
  plinth(group, 0x74eaff, 0xc9876a);
  const curve = new THREE.EllipseCurve(0, 0, 1.08, 0.78);
  const track = add(group, new THREE.RingGeometry(0.62, 0.98, 64), mat(0x2f3140, { rough: 0.6 }), 0, TOP + 0.01, 0);
  track.rotation.x = -Math.PI / 2;
  track.scale.set(1.1, 1, 1);
  for (const [r, color] of [[0.98, 0x74eaff], [0.62, 0xff7ad9]]) {
    const edge = add(group, new THREE.TorusGeometry(r, 0.018, 6, 80), mat(color, { glow: 2 }), 0, TOP + 0.03, 0);
    edge.rotation.x = Math.PI / 2;
    edge.scale.set(1.1, 1, 1);
    edge.castShadow = false;
  }
  for (const [x, z, s] of [[0, 0, 0.32], [-1.25, -0.6, 0.22], [1.2, -0.75, 0.26]]) {
    const rock = add(group, new THREE.DodecahedronGeometry(s, 0), mat(0xb4644c, { rough: 0.95 }), x, TOP + s * 0.6, z);
    rock.scale.y = 1.4;
  }
  box(group, 0x2b2b38, -0.05, TOP, 0.8, 0.06, 0.45, 0.06);
  box(group, 0x2b2b38, 0.55, TOP, 0.8, 0.06, 0.45, 0.06);
  box(group, 0x74eaff, 0.25, TOP + 0.45, 0.8, 0.66, 0.08, 0.06, { glow: 1.2 });
  const cars = [miniCar(group, 0x85e5c8), miniCar(group, 0xf07851), miniCar(group, 0xffd25a)];
  const point = new THREE.Vector2();
  return (t) => cars.forEach((car, i) => {
    const u = (t * (0.11 - i * 0.012) + i / cars.length) % 1;
    curve.getPoint(u, point);
    car.position.set(point.x * 1.1 * (0.92 - i * 0.03), TOP + 0.02, point.y * (0.92 - i * 0.03));
    curve.getPoint((u + 0.01) % 1, point);
    car.lookAt(point.x * 1.1, TOP + 0.02, point.y);
    car.rotateY(Math.PI);
  });
}

// A fair: a turning Ferris wheel with lit cabins, a striped tent and lights on a string.
export function clockworkFair(group) {
  plinth(group, 0xffd091, 0x6d9b5a);
  const wheel = new THREE.Group();
  wheel.position.set(-0.25, TOP + 1.1, -0.2);
  group.add(wheel);
  for (const side of [-1, 1]) {
    const leg = box(group, 0x8a6f9e, -0.25 + side * 0.35, TOP, -0.2, 0.06, 1.15, 0.06);
    leg.rotation.z = side * 0.3;
  }
  const rim = add(wheel, new THREE.TorusGeometry(0.75, 0.03, 8, 48), mat(0xffd091, { glow: 0.8, metal: 0.4 }));
  rim.castShadow = false;
  const cabins = [];
  const colors = [0xff6f91, 0x5ec2ff, 0xffd447, 0x7af2a0];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    // Each spoke crosses the hub, so four of them make the eight arms.
    if (i < 4) box(wheel, 0xe8dff2, 0, -0.75, 0, 0.02, 1.5, 0.02).rotation.z = a;
    const cabin = box(group, colors[i % colors.length], 0, 0, 0, 0.16, 0.14, 0.14, { glow: 0.35 });
    cabins.push({ cabin, a });
  }
  cylinder(group, 0xf6f0ff, 0.42, 0.42, 0.35, 0.75, TOP, 0.5);
  cone(group, 0xff6f91, 0.5, 0.45, 0.75, TOP + 0.35, 0.5);
  cone(group, 0xffd447, 0.08, 0.18, 0.75, TOP + 0.8, 0.5, { glow: 0.6 });
  const bulbs = [];
  for (let i = 0; i < 9; i += 1) {
    const x = -1.1 + i * 0.27;
    bulbs.push(sphere(group, colors[i % colors.length], 0.04, x, TOP + 0.75 - Math.sin((i / 8) * Math.PI) * 0.2, 0.95, { glow: 2 }));
  }
  return (t) => {
    wheel.rotation.z = t * 0.35;
    for (const { cabin, a } of cabins) {
      const angle = a + t * 0.35;
      cabin.position.set(wheel.position.x - Math.sin(angle) * 0.75, wheel.position.y + Math.cos(angle) * 0.75 - 0.07, wheel.position.z);
    }
    bulbs.forEach((bulb, i) => { bulb.material = mat(colors[(i + Math.floor(t * 2)) % colors.length], { glow: 2 }); });
  };
}
