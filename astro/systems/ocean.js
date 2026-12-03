// An imagined sea on a far planet, with glowing life and a submarine. The creatures swim about for
// fun: their number is not the number in any question.
import * as THREE from 'three';
import { createGround, scatterRocks } from '../surface/terrain.js';
import { skyDome } from '../surface/sky.js';
import { part, rod, glowing, canvasTexture } from '../surface/parts.js';
import { TEXT } from '../text.js';
import { seeded } from '../random.js';
import { blankScene } from './common.js';
import { fish, jellyfish, crab, submarine } from './creatures.js';

function weeds(scene, ground, random) {
  const looks = [glowing('#1fbf6a', 0.22), glowing('#b048d0', 0.3)];
  const plants = Array.from({ length: 40 }, () => {
    const x = (random() - 0.5) * 20;
    const z = -2.5 - random() * 12;
    const tall = 0.8 + random() * 2.2;
    const curve = new THREE.CatmullRomCurve3([0, 0.33, 0.66, 1].map((k, i) => new THREE.Vector3(Math.sin(i * 1.7) * 0.2, k * tall, 0)));
    return part(scene.group, new THREE.TubeGeometry(curve, 12, 0.07, 6), looks[random() < 0.6 ? 0 : 1], x, ground.height(x, z) - 0.05, z);
  });
  scene.updates.push((dt, time) => {
    plants.forEach((plant, i) => {
      plant.rotation.z = Math.sin(time * 0.9 + i) * 0.13;
    });
  });
}

// A branching coral: every twig splits in two.
function coral(group, from, way, length, thickness, look, depth, random) {
  const to = from.clone().addScaledVector(way, length);
  rod(group, from.toArray(), to.toArray(), thickness, look);
  if (!depth) {
    part(group, new THREE.SphereGeometry(thickness * 2, 8, 8), look, ...to.toArray());
    return;
  }
  for (const side of [-1, 1]) {
    const next = way.clone().add(new THREE.Vector3(side * (0.4 + random() * 0.4), 0.1, (random() - 0.5) * 0.7)).normalize();
    coral(group, to, next, length * 0.8, thickness * 0.75, look, depth - 1, random);
  }
}

// [x, z, colour, size]
const CORALS = [[-3.5, -0.6, '#ff4f8a', 1], [3.7, -1.4, '#ff9a2e', 1.15], [-1.9, -3.4, '#46e8ff', 0.8], [2, -4.5, '#c06aff', 1], [-5.5, -4, '#ffd23f', 1.3]];

function anemone(group, ground, x, z, colour) {
  const look = glowing(colour, 0.9);
  const y = ground.height(x, z);
  for (let i = 0; i < 16; i += 1) {
    const a = i * 2.4;
    const r = 0.04 + (i / 16) * 0.2;
    const tip = [x + Math.cos(a) * r * 2, y + 0.42 - r * 0.7, z + Math.sin(a) * r * 2];
    rod(group, [x + Math.cos(a) * r * 0.5, y, z + Math.sin(a) * r * 0.5], tip, 0.025, look);
    part(group, new THREE.SphereGeometry(0.042, 8, 6), look, ...tip);
  }
}

// Soft columns of light falling from the surface.
function shafts(scene, random) {
  const fade = canvasTexture(4, 128, (g, w, h) => {
    const paint = g.createLinearGradient(0, 0, 0, h);
    paint.addColorStop(0, 'rgba(255,255,255,1)');
    paint.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = paint;
    g.fillRect(0, 0, w, h);
  });
  const look = new THREE.MeshBasicMaterial({
    map: fade, color: '#7ff0ff', transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  });
  const beams = Array.from({ length: 7 }, (_, i) => {
    const beam = part(scene.group, new THREE.CylinderGeometry(0.2, 0.7 + random(), 11, 16, 1, true), look, -9 + i * 3 + random(), 4.5, -6 - random() * 6);
    beam.rotation.z = 0.28;
    return beam;
  });
  scene.updates.push((dt, time) => {
    beams.forEach((beam, i) => {
      beam.rotation.z = 0.28 + Math.sin(time * 0.3 + i) * 0.05;
    });
  });
}

function bubbles(scene, random, count = 160) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) positions.set([(random() - 0.5) * 16, random() * 6, -random() * 10 + 1], i * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const ring = canvasTexture(64, 64, (g) => {
    g.strokeStyle = 'rgba(220,250,255,0.95)';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(32, 32, 26, 0, Math.PI * 2);
    g.stroke();
  });
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ map: ring, size: 0.11, transparent: true, depthWrite: false }));
  points.frustumCulled = false;
  scene.group.add(points);
  scene.updates.push((dt) => {
    for (let i = 0; i < count; i += 1) {
      positions[i * 3 + 1] += dt * (0.4 + (i % 5) * 0.12);
      if (positions[i * 3 + 1] > 6) positions[i * 3 + 1] = -0.2;
    }
    geometry.attributes.position.needsUpdate = true;
  });
}

const SCHOOLS = [['#ffa22e', '#fff6a0'], ['#ff4f88', '#9ff6ff'], ['#38e8e0', '#ffffff'], ['#a8f53c', '#ff7ad0'], ['#9a7aff', '#7fffd0']];

export function alienOcean() {
  const scene = blankScene({ halfW: 4, halfH: 2.6, y: 1.65, pitch: 0.1, horizon: true });
  const { group } = scene;
  const random = seeded(91);
  const ground = createGround({
    colours: ['#3c3a62', '#8a7aa8'], hills: 0.8, seed: 44, grain: { seed: 31, speckle: 40, ripples: 22 },
  });
  const sea = skyDome({ top: '#1a9ab8', horizon: '#042a4c', glow: '#80ffe0', sun: [0.1, 1, -0.4], rise: 1.6 });
  const sun = new THREE.DirectionalLight('#bff4ff', 1.5);
  sun.position.set(2, 9, 4);
  group.add(ground.mesh, sea, sun, new THREE.HemisphereLight('#6fdcff', '#1a1040', 1.1));
  group.add(scatterRocks(ground, { colour: '#4a3a6a', count: 110, size: 0.55, seed: 46 }));
  weeds(scene, ground, random);
  for (const [x, z, colour, size] of CORALS) {
    coral(group, new THREE.Vector3(x, ground.height(x, z) - 0.05, z), new THREE.Vector3(0, 1, 0), 0.42 * size, 0.07 * size, glowing(colour, 0.75), 3, random);
  }
  for (const [x, z, colour] of [[0.2, 1.1, '#ff6ad0'], [-2.8, 1.4, '#5affc0'], [3, 0.9, '#6ac8ff']]) anemone(group, ground, x, z, colour);
  shafts(scene, random);
  bubbles(scene, random);

  const swimmers = SCHOOLS.flatMap(([colour, stripe], school) => Array.from({ length: 4 }, (_, i) => {
    const node = fish(colour, stripe);
    node.scale.setScalar(0.6 + random() * 0.45);
    group.add(node);
    return { node, radius: 2 + school * 0.55 + i * 0.22, height: 0.7 + school * 0.32 + random() * 0.4, phase: school * 1.7 + i * 0.27, speed: school % 2 ? 0.24 : -0.28 };
  }));
  const jellies = [[-2.7, 2.7, -0.8, '#ff7ae0'], [2.9, 3.0, -2, '#6ac8ff'], [-0.9, 3.5, -4, '#b088ff'], [4.8, 1.8, -4.5, '#5affc0']].map(([x, y, z, colour]) => {
    const jelly = jellyfish(colour);
    jelly.group.position.set(x, y, z);
    group.add(jelly.group);
    return { jelly, y };
  });
  const crabs = [[-1.7, 1.0, '#ff5436'], [1.7, 0.5, '#ff8c2e'], [-0.3, -1.8, '#ff4a7a']].map(([x, z, colour]) => {
    const node = crab(colour);
    node.position.set(x, ground.height(x, z), z);
    group.add(node);
    return { node, x };
  });
  const sub = submarine();
  group.add(sub.group);

  scene.updates.push((dt, time) => {
    for (const { node, radius, height, phase, speed } of swimmers) {
      const a = phase + time * speed;
      node.position.set(Math.sin(a) * radius, height + Math.sin(time * 1.3 + phase) * 0.15, Math.cos(a) * radius * 0.6 - 1.4);
      node.rotation.y = a + (speed < 0 ? Math.PI : 0) + Math.sin(time * 9 + phase) * 0.12;
    }
    jellies.forEach(({ jelly, y }, i) => {
      jelly.group.position.y = y + Math.sin(time * 0.8 + i * 2) * 0.3;
      jelly.update(time, i);
    });
    crabs.forEach(({ node, x }, i) => {
      node.position.x = x + Math.sin(time * 0.7 + i * 3) * 0.45;
      node.rotation.z = Math.sin(time * 7 + i) * 0.04;
    });
    sub.group.position.set(0.7 + Math.sin(time * 0.25) * 0.4, 2.6 + Math.sin(time * 0.6) * 0.14, -0.3);
    sub.group.rotation.set(0, -0.2, Math.sin(time * 0.6) * 0.04);
    sub.update(dt);
  });
  scene.note = TEXT.imagined;
  scene.fog = ['#073a62', 8, 34];
  scene.bloom = 0.55;
  return scene;
}
