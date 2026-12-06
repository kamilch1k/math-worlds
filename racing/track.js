import * as T from 'three';
import { createAsphalt } from './canyon.js';

const SAMPLE = 2.6;
const SECTIONS = 80;
const ROAD_EDGE = 5.3;
const BOX = new T.BoxGeometry(1, 1, 1);
const dark = new T.MeshStandardMaterial({ color: 0x31313c, roughness: 0.56, metalness: 0.27 });
const guard = new T.MeshStandardMaterial({ color: 0x6a5056, roughness: 0.62, metalness: 0.27 });
const curb = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.87 });
const paint = new T.MeshStandardMaterial({ color: 0xf2d9ba, roughness: 0.93 });
const shoulder = new T.MeshStandardMaterial({ color: 0x856165, roughness: 0.95 });
const chevron = new T.MeshStandardMaterial({
  color: 0xffb77c, emissive: 0xff5127, emissiveIntensity: 0.9,
});
const cyan = new T.MeshStandardMaterial({
  color: 0x94f9e5, emissive: 0x51ffdd, emissiveIntensity: 1.06,
});
const white = new T.MeshStandardMaterial({ color: 0xf2e1bf, roughness: 0.5 });
const orange = new T.MeshStandardMaterial({ color: 0xf47559, roughness: 0.51, metalness: 0.15 });
const curbColors = [new T.Color(0xead5bb), new T.Color(0xba514b)];

export function path(distance) {
  return 9.4 * Math.sin(distance / 37) + 8.2 * Math.sin(distance / 83 + 0.17)
    + 6 * Math.sin(distance / 21 - 0.5);
}

export function heading(distance) {
  return -Math.atan2(path(distance + 0.5) - path(distance - 0.5), 1);
}

function ribbon(scene, left, right, y, material, style = 'solid') {
  const positions = new T.BufferAttribute(new Float32Array(SECTIONS * 12), 3).setUsage(T.DynamicDrawUsage);
  const uv = new T.BufferAttribute(new Float32Array(SECTIONS * 8), 2).setUsage(T.DynamicDrawUsage);
  const colors = new T.BufferAttribute(new Float32Array(SECTIONS * 12), 3).setUsage(T.DynamicDrawUsage);
  const indices = [];
  for (let i = 0; i < SECTIONS; i += 1) {
    const offset = i * 4;
    indices.push(offset, offset + 1, offset + 2, offset + 2, offset + 1, offset + 3);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', positions);
  if (material.map) geometry.setAttribute('uv', uv);
  if (style === 'curb') geometry.setAttribute('color', colors);
  geometry.setIndex(indices);
  const normals = new Float32Array(SECTIONS * 12);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
  geometry.setAttribute('normal', new T.BufferAttribute(normals, 3));
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  let lastFirst = null;
  return {
    update(distance, first, points) {
      const shifted = first !== lastFirst;
      for (let i = 0; i < SECTIONS; i += 1) {
        const at = (first + i) * SAMPLE;
        const front = distance - at;
        const back = front - SAMPLE;
        const height = style === 'dashed' && (first + i) % 3 !== 0 ? -0.12 : y;
        const headX = points[i];
        const tailX = points[i + 1];
        const vertex = i * 4;
        positions.setXYZ(vertex, headX + left, height, front);
        positions.setXYZ(vertex + 1, headX + right, height, front);
        positions.setXYZ(vertex + 2, tailX + left, height, back);
        positions.setXYZ(vertex + 3, tailX + right, height, back);
        if (shifted && material.map) {
          uv.setXY(vertex, 0, at / 8);
          uv.setXY(vertex + 1, 2, at / 8);
          uv.setXY(vertex + 2, 0, (at + SAMPLE) / 8);
          uv.setXY(vertex + 3, 2, (at + SAMPLE) / 8);
        }
        if (shifted && style === 'curb') {
          const color = curbColors[Math.abs(first + i) % 2];
          for (let j = 0; j < 4; j += 1) colors.setXYZ(vertex + j, color.r, color.g, color.b);
        }
      }
      positions.needsUpdate = true;
      if (shifted && material.map) uv.needsUpdate = true;
      if (shifted && style === 'curb') colors.needsUpdate = true;
      lastFirst = first;
    },
  };
}

function block(parent, material, x, y, z, sx, sy, sz) {
  const mesh = new T.Mesh(BOX, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  parent.add(mesh);
  return mesh;
}

const GUARD_SPAN = 5.5;
const GUARD_SEGMENTS = 28;
function barriers(scene) {
  const rails = new T.InstancedMesh(BOX, guard, GUARD_SEGMENTS * 2);
  const posts = new T.InstancedMesh(BOX, dark, GUARD_SEGMENTS * 2);
  const markers = new T.InstancedMesh(BOX, chevron, GUARD_SEGMENTS * 2);
  for (const mesh of [rails, posts, markers]) {
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
  }
  const dummy = new T.Object3D();

  function write(mesh, index, x, y, z, angle, sx, sy, sz) {
    dummy.position.set(x, y, z);
    dummy.rotation.y = angle;
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  }

  return (distance, center) => {
    const first = Math.floor(distance / GUARD_SPAN) - 3;
    for (let i = 0; i < GUARD_SEGMENTS; i += 1) {
      const absolute = (first + i) * GUARD_SPAN;
      const angle = heading(absolute);
      const x = path(absolute) - center;
      const z = distance - absolute;
      for (const side of [-1, 1]) {
        const index = i * 2 + Number(side > 0);
        const edge = x + side * (ROAD_EDGE + 0.75);
        const railY = Math.abs(first + i + side * 2) % 7 < 4 ? 0.37 : -1;
        write(posts, index, edge, railY - 0.14, z, angle, 0.13, 0.48, 0.13);
        write(rails, index, edge, railY, z - 2.1, angle, 0.15, 0.13, 4.35);
        write(markers, index, edge, railY + 0.15, z, angle, 0.14, 0.063, 0.16);
      }
    }
    for (const mesh of [rails, posts, markers]) mesh.instanceMatrix.needsUpdate = true;
  };
}

function signMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#242733';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#f7946b';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.fillStyle = '#ffe4be';
  ctx.font = 'italic 900 54px system-ui';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText('NEON CIRCUIT', 247, 62);
  for (const x of [45, 470]) {
    ctx.fillStyle = '#8dfbe0';
    ctx.beginPath();
    ctx.moveTo(x - 5, 48);
    ctx.lineTo(x + 10, 65);
    ctx.lineTo(x - 5, 82);
    ctx.lineTo(x - 17, 82);
    ctx.lineTo(x - 2, 65);
    ctx.lineTo(x - 17, 48);
    ctx.fill();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map });
}

export function createGate(scene) {
  const group = new T.Group();
  group.visible = false;
  scene.add(group);
  const sign = new T.Mesh(new T.PlaneGeometry(5.24, 1.12), signMaterial());
  sign.position.set(0, 3.9, 0.24);
  group.add(sign);
  block(group, dark, 0, 3.91, 0, 11.35, 1.16, 0.35);
  block(group, orange, 0, 4.54, 0, 11.75, 0.16, 0.47);
  block(group, orange, 0, 3.29, 0, 11.25, 0.17, 0.44);
  block(group, cyan, 0, 3.33, 0.23, 11.21, 0.038, 0.032);
  block(group, dark, 0, 3.18, 0, 7.87, 0.15, 0.39);
  for (const side of [-1, 1]) {
    const x = side * 5.54;
    block(group, dark, x, 1.67, 0, 0.49, 3.46, 0.54);
    block(group, orange, x, 1.62, 0.31, 0.18, 3.17, 0.12);
    block(group, chevron, x, 2.75, 0.38, 0.077, 0.89, 0.05);
    block(group, guard, x, 0.27, 0, 0.91, 0.52, 0.75);
    for (let i = 0; i < 3; i += 1) {
      const brace = block(group, guard, side * (3.12 + i * 0.78), 3.91, 0.23, 0.117, 0.86, 0.12);
      brace.rotation.z = side * (i % 2 ? 0.74 : -0.74);
    }
  }
  const checker = new T.InstancedMesh(BOX, white, 26);
  const instance = new T.Object3D();
  const tile = new T.Color();
  for (let i = 0; i < 26; i += 1) {
    const x = i % 13;
    const row = Math.floor(i / 13);
    instance.position.set((x - 6) * 0.792, 0.021, (row - 0.5) * 0.52);
    instance.scale.set(0.792, 0.009, 0.52);
    instance.updateMatrix();
    checker.setMatrixAt(i, instance.matrix);
    checker.setColorAt(i, tile.setHex((x + row) % 2 ? 0xeee1cf : 0x3e3e42));
  }
  group.add(checker);

  return {
    update(absolute, distance) {
      group.visible = absolute !== null;
      if (!group.visible) return;
      group.position.set(path(absolute) - path(distance), 0, distance - absolute);
      group.rotation.y = heading(absolute);
    },
  };
}

export function createTrack(scene) {
  const ribbons = [
    ribbon(scene, -ROAD_EDGE, ROAD_EDGE, 0, createAsphalt()),
    ribbon(scene, -6.7, -ROAD_EDGE, -0.055, shoulder),
    ribbon(scene, ROAD_EDGE, 6.7, -0.055, shoulder),
    ribbon(scene, -5.42, -5.04, 0.011, curb, 'curb'),
    ribbon(scene, 5.04, 5.42, 0.011, curb, 'curb'),
    ribbon(scene, -4.93, -4.83, 0.014, paint),
    ribbon(scene, 4.83, 4.93, 0.014, paint),
    ribbon(scene, -0.055, 0.055, 0.019, paint, 'dashed'),
  ];
  const updateBarriers = barriers(scene);
  const points = new Float32Array(SECTIONS + 1);
  return {
    update(distance) {
      const center = path(distance);
      const first = Math.floor(distance / SAMPLE) - 7;
      for (let i = 0; i <= SECTIONS; i += 1) points[i] = path((first + i) * SAMPLE) - center;
      ribbons.forEach(ribbon => ribbon.update(distance, first, points));
      updateBarriers(distance, center);
    },
  };
}
