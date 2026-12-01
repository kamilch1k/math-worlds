import * as THREE from 'three';
import { time, rng, shade, TIME_PARS } from './util.js';
import { heightAt, isFree } from './layout.js';

const KELP_HEIGHT = 8;
const SEGMENTS = 16;
const STALK_WIDTH = 0.09;
const BLADE_STEP = 0.55;
const BASE_COLOR = new THREE.Color('#3f6b1f');
const TOP_COLOR = new THREE.Color('#c9d84a');
const STALKS = 70;
// Tints per stalk so the forest mixes greens, olives and a few reddish fronds.
const TINTS = ['#ffffff', '#d6ff9e', '#ffc89a', '#9effd2', '#ffffff', '#e8ffb0'];

// A thin stalk with leaf blades on alternate sides, all as flat triangles.
function kelpGeometry() {
  const positions = [];
  const colors = [];
  const c = new THREE.Color();
  const push = (x, y, z) => {
    positions.push(x, y, z);
    c.copy(BASE_COLOR).lerp(TOP_COLOR, y / KELP_HEIGHT);
    colors.push(c.r, c.g, c.b);
  };
  const quad = (a, b, cc, d) => {
    push(...a);
    push(...b);
    push(...cc);
    push(...a);
    push(...cc);
    push(...d);
  };
  const step = KELP_HEIGHT / SEGMENTS;
  for (let i = 0; i < SEGMENTS; i++) {
    const y0 = i * step;
    const y1 = y0 + step;
    const w0 = STALK_WIDTH * (1 - (0.5 * i) / SEGMENTS);
    const w1 = STALK_WIDTH * (1 - (0.5 * (i + 1)) / SEGMENTS);
    quad([-w0, y0, 0], [w0, y0, 0], [w1, y1, 0], [-w1, y1, 0]);
  }
  let side = 1;
  for (let y = 0.6; y < KELP_HEIGHT - 0.3; y += BLADE_STEP) {
    const length = 0.55 + 0.35 * Math.sin((y / KELP_HEIGHT) * Math.PI);
    const tipX = side * length;
    const lift = length * 0.9;
    quad([0, y, 0], [tipX * 0.5, y + lift * 0.3, 0.12 * side], [tipX, y + lift, 0], [tipX * 0.35, y + lift * 0.75, -0.08 * side]);
    side = -side;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// Sways with height: the base stays put, the tip drifts with two slow currents.
function swayingMaterial() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75, flatShading: true });
  return shade(material, {
    key: 'kelp-sway',
    uniforms: { uTime: time },
    vertexPars: TIME_PARS,
    vertex: `
      vec3 kelpRoot = vec3(0.0);
      #ifdef USE_INSTANCING
        kelpRoot = instanceMatrix[3].xyz;
      #endif
      float kelpPhase = kelpRoot.x * 0.37 + kelpRoot.z * 0.23;
      float kelpBend = pow(max(position.y, 0.0) / ${KELP_HEIGHT.toFixed(1)}, 1.5);
      transformed.x += (sin(uTime * 0.9 + kelpPhase + position.y * 0.35) * 0.8 + sin(uTime * 0.41 + kelpPhase * 1.7) * 0.5) * kelpBend;
      transformed.z += cos(uTime * 0.7 + kelpPhase * 1.3 + position.y * 0.3) * 0.6 * kelpBend;`,
  });
}

function kelpSpot(random) {
  const band = random();
  if (band < 0.6) return [(random() - 0.5) * 48, -8 - random() * 14];
  const side = random() < 0.5 ? -1 : 1;
  return [side * (11 + random() * 9), -6 + random() * 12];
}

/** A kelp forest behind and beside the reef. */
export function createKelp(scene) {
  const random = rng(23);
  const mesh = new THREE.InstancedMesh(kelpGeometry(), swayingMaterial(), STALKS);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const tint = new THREE.Color();
  for (let i = 0; i < STALKS; i++) {
    let [x, z] = kelpSpot(random);
    while (!isFree(x, z, 1)) [x, z] = kelpSpot(random);
    const height = 0.55 + random() * 0.75;
    q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, random() * Math.PI * 2);
    s.set(1.2, height, 1.2);
    p.set(x, heightAt(x, z) - 0.1, z);
    mesh.setMatrixAt(i, m.compose(p, q, s));
    mesh.setColorAt(i, tint.set(TINTS[i % TINTS.length]));
  }
  scene.add(mesh);
}
