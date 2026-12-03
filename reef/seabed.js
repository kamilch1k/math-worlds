import * as THREE from 'three';
import { rng, canvasTexture } from './util.js';
import { addCaustics } from './caustics.js';
import { CLUSTERS, heightAt, isFree } from './layout.js';

const FLOOR_SIZE = 170;
const FLOOR_SEGMENTS = 110;
const STARFISH = 18;
const STAR_COLORS = ['#ff7b54', '#ff4f8b', '#b46cff', '#ffc145', '#ff9a3c'];
const ROCK_TOPS = ['#e86aa0', '#7cc46a', '#b07ad8', '#e8925a'];

function sandTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#dcc590';
    ctx.fillRect(0, 0, w, h);
    const random = rng(3);
    for (let i = 0; i < 4200; i++) {
      const light = random() > 0.5;
      ctx.fillStyle = light ? 'rgba(255,250,230,0.5)' : 'rgba(150,120,70,0.28)';
      ctx.fillRect(random() * w, random() * h, 1 + random() * 1.5, 1 + random() * 1.5);
    }
    ctx.strokeStyle = 'rgba(160,130,80,0.18)';
    ctx.lineWidth = 3;
    for (let row = 0; row < 8; row++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y = row * 32 + 12 + Math.sin((x / w) * Math.PI * 4 + row) * 5;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }, 20);
}

function createFloor() {
  const geometry = new THREE.PlaneGeometry(FLOOR_SIZE, FLOOR_SIZE, FLOOR_SEGMENTS, FLOOR_SEGMENTS);
  geometry.rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const warm = new THREE.Color('#fff1d0');
  const cool = new THREE.Color('#c9d8b8');
  const tint = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, heightAt(x, z));
    const patch = 0.5 + 0.5 * Math.sin(x * 0.13 + Math.sin(z * 0.11) * 2.5) * Math.cos(z * 0.09 - x * 0.05);
    tint.copy(warm).lerp(cool, patch * 0.55);
    tint.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ map: sandTexture(), vertexColors: true, roughness: 1 });
  addCaustics(material, 0.85);
  const floor = new THREE.Mesh(geometry, material);
  floor.receiveShadow = true;
  return floor;
}

// Lumpy flat-shaded boulder with pink and green crust on top.
function rockGeometry(seed) {
  const random = rng(seed);
  const geometry = new THREE.IcosahedronGeometry(1, 2);
  const pos = geometry.attributes.position;
  const a = [random() * 6, random() * 6, random() * 6];
  const colors = new Float32Array(pos.count * 3);
  const stone = new THREE.Color('#7d8a96');
  const crust = new THREE.Color(ROCK_TOPS[seed % ROCK_TOPS.length]);
  const c = new THREE.Color();
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const bump = 1 + 0.18 * Math.sin(v.x * 3.1 + a[0]) * Math.cos(v.z * 2.7 + a[1]) + 0.1 * Math.sin(v.y * 4.3 + a[2]);
    v.multiplyScalar(bump);
    v.y = Math.max(v.y, -0.3) * 0.75;
    pos.setXYZ(i, v.x, v.y, v.z);
    const top = THREE.MathUtils.smoothstep(v.y, 0.2, 0.6);
    c.copy(stone).lerp(crust, top * (0.55 + 0.45 * Math.sin(v.x * 9 + v.z * 7)));
    c.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// One big boulder in each coral group plus a few small ones around it; returns where corals may sit on top.
function createRocks(scene, material) {
  const random = rng(11);
  const placements = [];
  const tops = [];
  for (const [cx, cz, r] of CLUSTERS) {
    const big = r * 0.55;
    placements.push([cx, cz, big, big * 0.9]);
    tops.push(new THREE.Vector3(cx, heightAt(cx, cz) + big * 0.62, cz));
    const small = 2 + Math.floor(random() * 3);
    for (let i = 0; i < small; i++) {
      const angle = random() * Math.PI * 2;
      const x = cx + Math.cos(angle) * r * (0.7 + random() * 0.4);
      const z = cz + Math.sin(angle) * r * (0.7 + random() * 0.4);
      if (isFree(x, z, 0.5)) placements.push([x, z, 0.35 + random() * 0.4, 0.3 + random() * 0.4]);
    }
  }
  for (let i = 0; i < 14; i++) {
    const x = (random() - 0.5) * 40;
    const z = -6 - random() * 16;
    placements.push([x, z, 0.4 + random() * 0.9, 0.4 + random() * 0.7]);
  }

  const variants = [rockGeometry(1), rockGeometry(2)].map((geometry) => {
    const mesh = new THREE.InstancedMesh(geometry, material, placements.length);
    mesh.count = 0;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  });
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  placements.forEach(([x, z, width, height], i) => {
    const mesh = variants[i % 2];
    q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, random() * Math.PI * 2);
    s.set(width * (0.9 + random() * 0.3), height, width);
    p.set(x, heightAt(x, z) - 0.1, z);
    mesh.setMatrixAt(mesh.count++, m.compose(p, q, s));
  });
  return tops;
}

export function starGeometry() {
  const shape = new THREE.Shape();
  const arms = 5;
  for (let i = 0; i <= arms * 2; i++) {
    const angle = (i / (arms * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.32 : 0.12;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.05, bevelSegments: 2 });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

function createStarfish(scene) {
  const random = rng(19);
  const material = new THREE.MeshStandardMaterial({ roughness: 0.7, flatShading: true });
  addCaustics(material, 0.6);
  const mesh = new THREE.InstancedMesh(starGeometry(), material, STARFISH);
  mesh.receiveShadow = true;
  const m = new THREE.Matrix4();
  const color = new THREE.Color();
  let placed = 0;
  while (placed < STARFISH) {
    const x = (random() - 0.5) * 22;
    const z = -4 + random() * 13;
    if (!isFree(x, z, 0.3)) continue;
    m.makeRotationY(random() * Math.PI * 2);
    m.scale(new THREE.Vector3().setScalar(0.7 + random() * 0.6));
    m.setPosition(x, heightAt(x, z) + 0.02, z);
    mesh.setMatrixAt(placed, m);
    mesh.setColorAt(placed, color.set(STAR_COLORS[placed % STAR_COLORS.length]));
    placed++;
  }
  scene.add(mesh);
}

/** Sandy floor with caustics, boulders and starfish. Returns rock tops where corals can sit. */
export function createSeabed(scene) {
  scene.add(createFloor());
  const rockMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
  addCaustics(rockMaterial, 0.8);
  const rockTops = createRocks(scene, rockMaterial);
  createStarfish(scene);
  return { rockTops };
}
