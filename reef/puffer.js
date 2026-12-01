import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture, easeOutBack, smooth } from './util.js';
import { addCaustics } from './caustics.js';
import { PUFFER_HOME } from './layout.js';

const RADIUS = 0.5;
const SPINES = 46;
const PUFF_IN = 0.35;
const HOLD = 1.0;
const PUFF_OUT = 0.7;
const BODY_PUFF = 0.6;
const SPINES_REST = 0.6;
const SPINES_PUFF = 1.55;

function skinTexture() {
  return canvasTexture(256, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.3, '#e7b54c');
    g.addColorStop(0.55, '#f6dc8c');
    g.addColorStop(0.62, '#fffaf0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#7a4a1e';
    for (let i = 0; i < 40; i++) {
      ctx.beginPath();
      ctx.arc(((i * 41) % 100) / 100 * w, (((i * 29) % 50) / 100 + 0.05) * h, 3 + (i % 3) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

// Cones spread evenly over a sphere (golden spiral), pointing outwards.
function spineGeometry() {
  const parts = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < SPINES; i++) {
    const y = 1 - (2 * (i + 0.5)) / SPINES;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    const n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    const cone = new THREE.ConeGeometry(0.04, 0.3, 4);
    cone.translate(0, RADIUS * 0.8 + 0.15, 0);
    cone.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, n));
    parts.push(cone);
  }
  return mergeGeometries(parts);
}

function eye(side) {
  const white = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 }));
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshStandardMaterial({ color: '#111522', roughness: 0.2 }));
  white.position.set(side * 0.24, 0.16, 0.36);
  pupil.position.set(side * 0.02, 0.01, 0.1);
  white.add(pupil);
  return { white, pupil };
}

function fin(material, x, y, z, size) {
  const geometry = new THREE.ConeGeometry(size * 0.6, size, 4);
  geometry.rotateX(Math.PI / 2);
  geometry.scale(0.25, 1, 1);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  return mesh;
}

/** A round puffer that lives near the clam. A wrong answer makes it puff up, then pfff, deflate. */
export function createPuffer(scene, bursts) {
  const root = new THREE.Group();
  root.position.copy(PUFFER_HOME);
  const body = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ map: skinTexture(), roughness: 0.6, flatShading: true });
  addCaustics(skin, 0.4);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 14, 10), skin);
  ball.castShadow = true;
  const spines = new THREE.Mesh(spineGeometry(), new THREE.MeshStandardMaterial({ color: '#e9c98a', roughness: 0.5, flatShading: true }));
  const eyes = [eye(-1), eye(1)];
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.025, 6, 12), new THREE.MeshStandardMaterial({ color: '#e0607e' }));
  mouth.position.set(0, -0.06, RADIUS - 0.02);
  const finMaterial = new THREE.MeshStandardMaterial({ color: '#ffe29a', roughness: 0.5, transparent: true, opacity: 0.9 });
  const tail = fin(finMaterial, 0, 0, -RADIUS - 0.12, 0.35);
  const sideFins = [fin(finMaterial, -RADIUS, -0.05, 0, 0.22), fin(finMaterial, RADIUS, -0.05, 0, 0.22)];
  body.add(ball, spines, mouth, tail, ...sideFins, ...eyes.map((e) => e.white));
  root.add(body);
  scene.add(root);

  let clock = Infinity;
  let spin = 0;
  const mouthWorld = new THREE.Vector3();

  function puffAmount() {
    if (clock < PUFF_IN) return easeOutBack(clock / PUFF_IN);
    if (clock < PUFF_IN + HOLD) return 1 + Math.sin((clock - PUFF_IN) * 14) * 0.03;
    return 1 - smooth((clock - PUFF_IN - HOLD) / PUFF_OUT);
  }

  return {
    puff() {
      clock = 0;
    },
    update(dt, t) {
      const before = clock;
      clock += dt;
      const deflateAt = PUFF_IN + HOLD;
      if (before < deflateAt && clock >= deflateAt) {
        body.localToWorld(mouthWorld.set(0, 0, RADIUS * 1.6));
        bursts.burst(mouthWorld, 26, { speed: 2.2, size: 0.16 });
        spin = Math.PI * 2;
      }
      const puff = clock < deflateAt + PUFF_OUT ? puffAmount() : 0;
      body.scale.setScalar(1 + puff * BODY_PUFF);
      spines.scale.setScalar(SPINES_REST + puff * (SPINES_PUFF - SPINES_REST));
      eyes.forEach((e) => e.white.scale.setScalar(1 + puff * 0.35));
      mouth.scale.setScalar(1 - puff * 0.6);
      spin = Math.max(0, spin - dt * 9);
      root.position.set(PUFFER_HOME.x + Math.sin(t * 0.5) * 0.5, PUFFER_HOME.y + Math.sin(t * 1.3) * 0.15, PUFFER_HOME.z);
      root.rotation.y = 0.5 + Math.sin(t * 0.4) * 0.5 + spin;
      root.rotation.z = Math.sin(t * 1.1) * 0.08;
      tail.rotation.y = Math.sin(t * 8) * 0.5;
      sideFins[0].rotation.y = Math.sin(t * 10) * 0.6;
      sideFins[1].rotation.y = -Math.sin(t * 10) * 0.6;
      for (const e of eyes) e.pupil.position.y = 0.01 + puff * 0.03 * Math.sin(t * 20);
    },
  };
}
