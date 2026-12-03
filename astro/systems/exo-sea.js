// Two wild surfaces: the lava ocean of 55 Cancri e and the endless water that K2-18b may have.
import * as THREE from 'three';
import { lavaSea, openSea } from '../surface/liquid.js';
import { skyDome, cloudPuffs } from '../surface/sky.js';
import { TEXT } from '../text.js';
import { seeded } from '../random.js';
import { RED, YELLOW, blankScene, addStar } from './common.js';
import { sunLight } from './exo-land.js';

const SKY_DISTANCE = 130;

// Black rock rising out of the lava: [x, z, radius, height].
const CRAGS = [
  [-3.6, -1.5, 1.5, 0.9], [3.1, 0.4, 0.9, 0.5], [-8, -13, 2.4, 4.6], [-12, -18, 3, 6.5], [9, -16, 2, 3.4],
  [14, -27, 4, 7], [2, -34, 3, 2.4], [-22, -36, 5, 5], [5.5, -7, 1.1, 0.8], [-1.5, -10, 0.8, 0.5],
];

function crags(group) {
  const random = seeded(55);
  const rock = new THREE.MeshStandardMaterial({ color: '#241512', roughness: 0.75, metalness: 0.2, flatShading: true });
  for (const [x, z, radius, height] of CRAGS) {
    const geometry = new THREE.CylinderGeometry(radius * 0.35, radius, height, 9, 4);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i += 1) {
      // The same push for every corner at one place, so no gaps open.
      const push = 1 + Math.sin(position.getX(i) * 7.3 + position.getY(i) * 5.1 + position.getZ(i) * 6.7) * 0.22;
      position.setXYZ(i, position.getX(i) * push, position.getY(i), position.getZ(i) * push);
    }
    geometry.computeVertexNormals();
    const crag = new THREE.Mesh(geometry, rock);
    crag.position.set(x, height / 2 - 0.65, z);
    crag.rotation.y = random() * 6;
    group.add(crag);
  }
}

// Sparks of molten rock rising and starting again.
function embers(scene, count = 260) {
  const random = seeded(56);
  const positions = new Float32Array(count * 3);
  const speeds = Array.from({ length: count }, (_, i) => {
    positions.set([(random() - 0.5) * 24, random() * 6 - 0.5, -random() * 22 + 3], i * 3);
    return 0.3 + random() * 0.9;
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: new THREE.Color('#ffb040').multiplyScalar(2), size: 0.055, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  points.frustumCulled = false;
  scene.group.add(points);
  scene.updates.push((dt, time) => {
    for (let i = 0; i < count; i += 1) {
      positions[i * 3 + 1] += speeds[i] * dt;
      positions[i * 3] += Math.sin(time * 1.3 + i) * dt * 0.2;
      if (positions[i * 3 + 1] > 5.5) positions[i * 3 + 1] = -0.5;
    }
    geometry.attributes.position.needsUpdate = true;
  });
}

export function cancri() {
  const scene = blankScene({ halfW: 3.4, halfH: 2.3, y: 1.5, pitch: 0.12, horizon: true });
  const { group } = scene;
  const lava = lavaSea({ y: -0.45, scale: 0.34, haze: '#a82c08', fade: [24, 90] });
  const dome = skyDome({
    top: '#100203', horizon: '#a83410', glow: '#703004', rise: 2.4, bandColour: '#2a0904', bands: 0.85,
  });
  group.add(lava.mesh, dome);
  crags(group);
  embers(scene);
  // The planet hugs its star, so the star is enormous in the sky.
  const star = addStar(scene, { ...YELLOW, reach: 1.7, power: 0.95 }, 1);
  const way = new THREE.Vector3();
  scene.hangs.push((hanger) => {
    hanger.place(star.group, 0.68, 0.17, SKY_DISTANCE, 0.25);
    dome.userData.setSun(hanger.direction(0.68, 0.17, way));
  });
  scene.updates.push((dt, time) => lava.update(time));
  sunLight(group, '#ffd890', 1.6, [5, 6, -2], false);
  group.add(new THREE.HemisphereLight('#7a2a18', '#ff5a10', 1.4));
  scene.note = TEXT.lavaDrawing;
  scene.fog = ['#7a220a', 22, 90];
  scene.bloom = 0.45;
  return scene;
}

export function k218() {
  const scene = blankScene({ halfW: 3.4, halfH: 2.3, y: 1.6, pitch: 0.12, horizon: true });
  const { group } = scene;
  const sky = { top: '#123c72', horizon: '#eab09a' };
  const sea = openSea({ y: -0.5, deep: '#046070', ...sky, sunColour: '#ff8a50', fade: [24, 110] });
  const dome = skyDome({ ...sky, glow: '#a0401c', rise: 2.2, bandColour: '#f6d6c0', bands: 0.35 });
  const clouds = cloudPuffs({ colour: '#f2c8bc', count: 20, low: 6, high: 16, size: 16, near: 40, seed: 218, opacity: 0.85, speed: 0.5 });
  group.add(sea.mesh, dome, clouds.group);
  const star = addStar(scene, { ...RED, reach: 2.4, power: 1.35 }, 1);
  const way = new THREE.Vector3();
  scene.hangs.push((hanger) => {
    hanger.place(star.group, 0.68, 0.26, SKY_DISTANCE, 0.085);
    hanger.direction(0.68, 0.3, way);
    dome.userData.setSun(way);
    sea.setSun(way);
  });
  scene.updates.push((dt, time) => {
    sea.update(time);
    clouds.update(dt);
  });
  scene.note = TEXT.seaDrawing;
  scene.bloom = 0.35;
  return scene;
}
