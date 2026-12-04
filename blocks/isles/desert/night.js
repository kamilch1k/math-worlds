// The desert night: a crescent moon and a band of stars low over the dunes, where the result
// screen's camera looks.
import * as THREE from 'three';
import { boxModel, approach, rng } from '../../engine/kit.js';

const STARS = 650;
const FAR = 330;
// Unit direction of the moon from the middle of the island: low, behind and a little left.
const MOON_AT = new THREE.Vector3(-0.66, 0.15, -0.74).normalize();
const MOON_RADIUS = 8;
const PIXEL = 1.5;

// A pixel crescent: the cells of a disc that a second, shifted disc does not cover.
function crescent() {
  const parts = [];
  for (let x = -MOON_RADIUS; x <= MOON_RADIUS; x++) {
    for (let y = -MOON_RADIUS; y <= MOON_RADIUS; y++) {
      if (Math.hypot(x, y) > MOON_RADIUS + 0.3 || Math.hypot(x - 4.2, y - 2.6) < MOON_RADIUS - 0.6) continue;
      parts.push({ s: [PIXEL, PIXEL, PIXEL], p: [x * PIXEL, y * PIXEL, 0], c: (x + y * 3) % 7 ? 0xf6e6c8 : 0xe2ccaa, g: true });
    }
  }
  const moon = boxModel(parts);
  moon.children[0].castShadow = false;
  moon.children[0].material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true });
  moon.position.copy(MOON_AT).multiplyScalar(FAR);
  moon.lookAt(0, 0, 0);
  return moon;
}

// Square stars, thicker along a slanting band like a river of light.
function stars() {
  const random = rng(97);
  const positions = [];
  const colors = [];
  const tints = ['#ffffff', '#d8d0ff', '#fff0c8', '#b8e8ff'].map((hex) => new THREE.Color(hex));
  for (let i = 0; i < STARS; i++) {
    const turn = random() * Math.PI * 2;
    const banded = i % 3 === 0;
    const rise = banded ? 0.2 + Math.sin(turn * 2) * 0.09 + (random() - 0.5) * 0.09 : 0.04 + random() ** 1.5 * 0.7;
    const flat = Math.sqrt(1 - rise * rise);
    positions.push(Math.cos(turn) * flat * FAR, rise * FAR, Math.sin(turn) * flat * FAR);
    const color = tints[i % tints.length];
    const bright = banded ? 0.55 + random() * 0.3 : 0.6 + random() * 0.8;
    colors.push(color.r * bright, color.g * bright, color.b * bright);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, transparent: true, fog: false, depthWrite: false });
  return new THREE.Points(geometry, material);
}

export function createNight(scene) {
  const moon = crescent();
  const field = stars();
  scene.add(moon, field);
  const materials = [moon.children[0].material, field.material];
  let night = false;
  let amount = 0;

  function show() {
    moon.visible = amount > 0.01;
    field.visible = moon.visible;
    for (const material of materials) material.opacity = amount;
  }
  show();

  return {
    set(on) {
      night = on;
      // Daybreak is at once, like the island's own reset between rounds.
      if (!on) {
        amount = 0;
        show();
      }
    },
    update(dt) {
      if (!night || amount === 1) return;
      amount = approach(amount, 1, 1.4, dt);
      if (amount > 0.995) amount = 1;
      show();
    },
  };
}
