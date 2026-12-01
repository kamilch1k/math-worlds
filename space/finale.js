import * as THREE from 'three';
import { LAND, LAND_RADIUS } from './journey.js';
import { glowPalette } from './particles.js';
import { sounds } from './sounds.js';
import { bezier, smooth, easeOutBack, rand, pickOf } from './motion.js';

// Round end: the rocket lands on the planet it was flying to, plants a flag and fireworks go off.
const FLIGHT = 2.4;
const ROCKET_SCALE = 0.8;
const BASE_OFFSET = 1.6;
const UPRIGHT = Math.PI / 2;
const FLAG_AT = 2.8;
const FLAG_RISE = 0.6;
const FLAG_DIR = new THREE.Vector3(0.52, 0.84, 0.18).normalize();
const FLAG_SIZE = [0.95, 0.62];
const FIREWORK_EVERY = 0.8;
const FIREWORKS = [
  glowPalette(['#ff9ad5', '#ffe27a', '#ffffff']),
  glowPalette(['#7ff6ff', '#b69bff', '#ffffff']),
  glowPalette(['#9dffb0', '#ffe27a', '#7ff6ff']),
  glowPalette(['#ffb36b', '#ff4f9a', '#ffe27a']),
];
const DUST = glowPalette(['#ffffff', '#ffd6f5', '#c9b8ff'], 1.1);
const UP = new THREE.Vector3(0, 1, 0);

function drawFlag(canvas, solved) {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const fill = ctx.createLinearGradient(0, 0, w, h);
  fill.addColorStop(0, '#8b5cff');
  fill.addColorStop(1, '#22d3ee');
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? h * 0.15 : h * 0.33;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(w * 0.27 + Math.cos(a) * r, h * 0.52 + Math.sin(a) * r);
  }
  ctx.fill();
  ctx.font = `900 ${Math.round(h * 0.5)}px Nunito, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(solved), w * 0.68, h * 0.55);
}

function makeFlag() {
  const flag = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: '#ffc94d', roughness: 0.25, metalness: 0.8 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 10), gold);
  pole.position.y = 0.7;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), gold);
  knob.position.y = 1.42;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 168;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const [w, h] = FLAG_SIZE;
  const geometry = new THREE.PlaneGeometry(w, h, 14, 6);
  geometry.translate(w / 2, 1.35 - h / 2, 0);
  const cloth = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: 0.6, emissive: '#ffffff', emissiveMap: texture, emissiveIntensity: 0.35 }));
  flag.add(pole, knob, cloth);
  flag.visible = false;
  return { flag, canvas, texture, cloth, rest: geometry.attributes.position.array.slice() };
}

export function createFinale(scene, rocket, particles) {
  const { flag, canvas, texture, cloth, rest } = makeFlag();
  scene.add(flag);
  const from = new THREE.Vector3();
  const ctrl = new THREE.Vector3();
  const landing = new THREE.Vector3(LAND.x, LAND.y + LAND_RADIUS + BASE_OFFSET * ROCKET_SCALE, LAND.z);
  const spot = new THREE.Vector3();
  let t = -1;
  let fromTilt = 0;
  let landed = false;
  let nextFirework = 0;

  function waveCloth(time) {
    const position = cloth.geometry.attributes.position;
    const [w] = FLAG_SIZE;
    for (let i = 0; i < position.count; i++) {
      const u = rest[i * 3] / w;
      position.array[i * 3 + 1] = rest[i * 3 + 1] + Math.sin(u * 4 - time * 5) * 0.03 * u;
      position.array[i * 3 + 2] = Math.sin(u * 5 - time * 6) * 0.08 * u;
    }
    position.needsUpdate = true;
  }

  function touchDown() {
    landed = true;
    rocket.setEngine(0);
    rocket.pose('wave', 60);
    spot.set(landing.x, LAND.y + LAND_RADIUS, landing.z);
    particles.burst('ring', spot, DUST, 40, 3, 0.35, 0.9);
    sounds.land();
  }

  function launchFirework() {
    spot.set(rand(-7, 7), rand(1.5, 5.5), rand(-6, -2));
    particles.burst(Math.random() < 0.5 ? 'confetti' : 'sphere', spot, pickOf(FIREWORKS), 70, 4, 0.32, 1.4);
    sounds.pop();
  }

  return {
    start(stats, planet) {
      if (planet) planet.spin = 0;
      drawFlag(canvas, stats.solved);
      texture.needsUpdate = true;
      rocket.flying = false;
      rocket.setEngine(1.2);
      from.copy(rocket.group.position);
      fromTilt = rocket.group.rotation.z;
      ctrl.set((from.x + landing.x) / 2, landing.y + 3.5, 1);
      flag.position.copy(LAND).addScaledVector(FLAG_DIR, LAND_RADIUS - 0.05);
      flag.quaternion.setFromUnitVectors(UP, FLAG_DIR);
      flag.scale.set(1, 0.001, 1);
      flag.visible = false;
      t = 0;
      landed = false;
      nextFirework = FLAG_AT + FLAG_RISE;
    },
    stop() {
      t = -1;
      flag.visible = false;
      rocket.flying = true;
      rocket.group.scale.setScalar(1);
      rocket.setEngine(1, true);
      rocket.pose('rest', 0);
    },
    update(dt, time) {
      if (t < 0) return;
      t += dt;
      const e = smooth(t / FLIGHT);
      if (!landed) {
        bezier(rocket.group.position, from, ctrl, landing, e);
        rocket.group.rotation.z = fromTilt + (UPRIGHT - fromTilt) * smooth(t / (FLIGHT * 0.6));
        rocket.group.scale.setScalar(1 + (ROCKET_SCALE - 1) * e);
        if (e > 0.75) rocket.setEngine(0.35);
        if (t >= FLIGHT) touchDown();
      }
      if (t > FLAG_AT) {
        flag.visible = true;
        flag.scale.y = Math.max(0.001, easeOutBack((t - FLAG_AT) / FLAG_RISE));
        waveCloth(time);
      }
      if (t > nextFirework) {
        nextFirework = t + FIREWORK_EVERY * rand(0.7, 1.3);
        launchFirework();
      }
    },
  };
}
