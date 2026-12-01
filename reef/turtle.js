import * as THREE from 'three';
import { canvasTexture, smooth } from './util.js';
import { addCaustics } from './caustics.js';

const DURATION = 11;
const START = new THREE.Vector3(-20, 3.4, 2.5);
const END = new THREE.Vector3(20, 4.6, -3);
const SIZE = 1.3;

// Shell plates: a hex grid in warm greens and browns with light seams.
function shellTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#e8d9a0';
    ctx.fillRect(0, 0, w, h);
    const colors = ['#5f7d3a', '#7a6a32', '#4f6e3c', '#8a7438'];
    const r = 34;
    let n = 0;
    for (let row = -1; row < 6; row++) {
      for (let col = -1; col < 6; col++) {
        const cx = col * r * 1.75 + (row % 2 ? r * 0.87 : 0);
        const cy = row * r * 1.5;
        ctx.fillStyle = colors[n++ % colors.length];
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
          ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
        }
        ctx.fill();
      }
    }
  });
}

function shell() {
  const geometry = new THREE.SphereGeometry(1, 20, 9, 0, Math.PI * 2, 0, Math.PI / 2);
  geometry.scale(0.9, 0.42, 1.15);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) * 0.5 + 0.5, pos.getZ(i) * 0.4 + 0.5);
  const material = new THREE.MeshStandardMaterial({ map: shellTexture(), roughness: 0.6, flatShading: true });
  addCaustics(material, 0.5);
  return new THREE.Mesh(geometry, material);
}

function limb(material, length, width, x, z, sweep) {
  const pivot = new THREE.Group();
  pivot.position.set(x, -0.02, z);
  const geometry = new THREE.SphereGeometry(1, 10, 6);
  geometry.scale(length, 0.06, width);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.x = Math.sign(x) * length * 0.9;
  mesh.rotation.y = -Math.sign(x) * sweep;
  pivot.add(mesh);
  return pivot;
}

/** A sea turtle that glides across the reef when the streak reaches 3. */
export function createTurtle(scene) {
  const root = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: '#9cc77a', emissive: '#22401c', roughness: 0.7, flatShading: true });
  const belly = new THREE.Mesh(new THREE.CircleGeometry(1, 18).rotateX(Math.PI / 2).scale(0.86, 1, 1.1), new THREE.MeshStandardMaterial({ color: '#efe3b0' }));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10).scale(0.9, 0.8, 1.25), skin);
  head.position.set(0, 0.06, 1.3);
  const eyeMaterial = new THREE.MeshStandardMaterial({ color: '#141822', roughness: 0.2 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), eyeMaterial);
    eye.position.set(side * 0.17, 0.1, 0.12);
    head.add(eye);
  }
  const front = [limb(skin, 0.85, 0.26, -0.7, 0.55, 0.5), limb(skin, 0.85, 0.26, 0.7, 0.55, 0.5)];
  const back = [limb(skin, 0.35, 0.18, -0.55, -0.85, -0.5), limb(skin, 0.35, 0.18, 0.55, -0.85, -0.5)];
  const body = new THREE.Group();
  body.add(shell(), belly, head, ...front, ...back);
  body.traverse((o) => {
    o.castShadow = true;
  });
  body.scale.setScalar(SIZE);
  root.add(body);
  root.visible = false;
  scene.add(root);

  let clock = DURATION;
  const ahead = new THREE.Vector3();

  function pathAt(k, out) {
    out.lerpVectors(START, END, k);
    out.y += Math.sin(k * Math.PI) * 0.8;
    return out;
  }

  return {
    swim() {
      if (clock >= DURATION) clock = 0;
    },
    update(dt, t) {
      clock += dt;
      root.visible = clock < DURATION;
      if (!root.visible) return;
      const k = smooth(clock / DURATION) * 0.7 + (clock / DURATION) * 0.3;
      pathAt(k, root.position);
      root.lookAt(pathAt(Math.min(1, k + 0.02), ahead));
      const stroke = Math.sin(t * 2.2);
      front[0].rotation.z = stroke * 0.4;
      front[1].rotation.z = -stroke * 0.4;
      back[0].rotation.y = stroke * 0.3;
      back[1].rotation.y = -stroke * 0.3;
      body.position.y = -stroke * 0.08;
      body.rotation.z = Math.sin(t * 0.7) * 0.06;
      head.rotation.y = Math.sin(t * 0.9) * 0.25;
    },
  };
}
