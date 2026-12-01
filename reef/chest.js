import * as THREE from 'three';
import { rng, damp, canvasTexture, glowTexture } from './util.js';
import { addCaustics } from './caustics.js';
import { createRayMaterial, rayCone } from './rays.js';
import { CHEST, heightAt } from './layout.js';

const WIDTH = 1.8;
const DEPTH = 1.1;
const HEIGHT = 0.9;
const LID_OPEN = 1.9;
const COINS = 90;
const GOLD = '#ffc93c';
const GLOW_SIZE = 4;

function woodTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#7a4a26';
    ctx.fillRect(0, 0, w, h);
    const random = rng(5);
    const plank = h / 5;
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#86522b' : '#6e4122';
      ctx.fillRect(0, i * plank + 3, w, plank - 6);
      ctx.strokeStyle = 'rgba(40,20,8,0.35)';
      ctx.lineWidth = 1.5;
      for (let g = 0; g < 6; g++) {
        const y = i * plank + 8 + random() * (plank - 16);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.3, y + random() * 6 - 3, w * 0.6, y + random() * 6 - 3, w, y);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(70,140,110,0.35)';
    for (let i = 0; i < 40; i++) ctx.fillRect(random() * w, h - random() * h * 0.35, 3 + random() * 6, 2 + random() * 4);
  });
}

function band(width, height, depth, x, y, z, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  return mesh;
}

function coinPile(material) {
  const random = rng(17);
  const coin = new THREE.CylinderGeometry(0.09, 0.09, 0.025, 10);
  const mesh = new THREE.InstancedMesh(coin, material, COINS);
  const m = new THREE.Matrix4();
  const e = new THREE.Euler();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3();
  for (let i = 0; i < COINS; i++) {
    const x = (random() - 0.5) * (WIDTH - 0.3);
    const z = (random() - 0.5) * (DEPTH - 0.3);
    const mound = 0.2 * (1 - Math.abs(x) / WIDTH) * (1 - Math.abs(z) / DEPTH);
    p.set(x, HEIGHT - 0.12 + mound + random() * 0.08, z);
    q.setFromEuler(e.set(random() * 0.8 - 0.4, random() * 3, random() * 0.8 - 0.4));
    mesh.setMatrixAt(i, m.compose(p, q, one));
  }
  return mesh;
}

/** A half-buried treasure chest. At the end of a round it opens with warm gold light. */
export function createChest(scene) {
  const root = new THREE.Group();
  root.position.set(CHEST.x, heightAt(CHEST.x, CHEST.z) - 0.12, CHEST.z);
  root.rotation.set(0, 0.55, 0.05);

  // Double-sided so the open lid still shows from the front.
  const wood = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.85, flatShading: true, side: THREE.DoubleSide });
  addCaustics(wood, 0.5);
  const metal = new THREE.MeshStandardMaterial({ color: '#d9a42a', metalness: 0.8, roughness: 0.35 });
  const gold = new THREE.MeshStandardMaterial({ color: GOLD, emissive: '#ffb020', emissiveIntensity: 0.3, metalness: 0.9, roughness: 0.3 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(WIDTH, HEIGHT, DEPTH), wood);
  body.position.y = HEIGHT / 2;
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, HEIGHT, -DEPTH / 2);
  const lidShape = new THREE.CylinderGeometry(DEPTH / 2, DEPTH / 2, WIDTH, 14, 1, false, 0, Math.PI);
  lidShape.rotateZ(Math.PI / 2);
  const lid = new THREE.Mesh(lidShape, wood);
  lid.position.z = DEPTH / 2;
  lidPivot.add(lid);
  for (const x of [-0.6, 0.6]) {
    root.add(band(0.12, HEIGHT + 0.02, DEPTH + 0.04, x, HEIGHT / 2, 0, metal));
    const arc = new THREE.Mesh(new THREE.TorusGeometry(DEPTH / 2 + 0.02, 0.04, 6, 14, Math.PI), metal);
    arc.rotation.y = Math.PI / 2;
    arc.position.set(x, 0, DEPTH / 2);
    lidPivot.add(arc);
  }
  lidPivot.add(band(0.26, 0.3, 0.06, 0, -0.05, DEPTH + 0.02, metal));
  const coins = coinPile(gold);
  for (const mesh of [body, lid, coins]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#ffcf5a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  glow.position.y = HEIGHT + 0.5;
  glow.scale.setScalar(GLOW_SIZE);
  const beamMaterial = createRayMaterial('#ffd36b', 0);
  const beam = new THREE.Mesh(rayCone(new THREE.Vector3(0, HEIGHT, 0), new THREE.Vector3(0, HEIGHT + 9, 0), 0.6, 2.6, 0.3), beamMaterial);
  const light = new THREE.PointLight('#ffc24a', 0, 12, 1.6);
  light.position.set(0, HEIGHT + 1, 0.3);
  root.add(body, lidPivot, coins, glow, beam, light);
  scene.add(root);

  let openness = 0;
  let target = 0;
  const top = new THREE.Vector3();

  return {
    // Where the school circles and the camera looks during the celebration.
    get top() {
      return root.localToWorld(top.set(0, HEIGHT + 0.6, 0));
    },
    open() {
      target = 1;
    },
    close() {
      target = 0;
    },
    update(dt, t) {
      openness = damp(openness, target, target ? 2.2 : 4, dt);
      lidPivot.rotation.x = -LID_OPEN * openness;
      const shimmer = 0.85 + 0.15 * Math.sin(t * 5);
      gold.emissiveIntensity = 0.3 + openness * 1.3 * shimmer;
      glow.material.opacity = openness * 0.7 * shimmer;
      beamMaterial.uniforms.uIntensity.value = openness * 0.5;
      light.intensity = openness * 14 * shimmer;
    },
  };
}
