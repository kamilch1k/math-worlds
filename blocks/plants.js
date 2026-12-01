import * as THREE from 'three';
import { rng } from './random.js';
import { patchShader, uTime } from './materials.js';
import { BUSY, CHANNEL, HERO_SPOT, PET_HOME, ORE_CELL, PATH, inRect } from './layout.js';

const KINDS = 4;
const SIZE = 1;
const FLOWERS = [
  { petal: '#ff5d5d', heart: '#ffd447' },
  { petal: '#ffe14d', heart: '#e0861f' },
  { petal: '#b98cff', heart: '#fff3c4' },
];

// Grass tuft plus three flowers, 16x16 each, side by side.
function plantTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 16 * KINDS;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  const random = rng(31);
  const px = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  };
  const blades = ['#5fb13c', '#73c84c', '#4f9c31', '#8fdc5e'];
  // Blades two pixels wide, so they still read on a small screen.
  for (let i = 0; i < 6; i++) {
    let x = 1 + Math.floor(random() * 12);
    const height = 6 + Math.floor(random() * 8);
    const color = blades[i % blades.length];
    for (let y = 15; y > 15 - height; y--) {
      px(x, y, color);
      px(x + 1, y, blades[(i + 2) % blades.length]);
      if (random() < 0.2) x += random() < 0.5 ? -1 : 1;
    }
  }
  const petals = [[7, 1], [8, 1], [5, 3], [6, 3], [9, 3], [10, 3], [5, 4], [10, 4], [6, 2], [9, 2], [6, 5], [9, 5], [7, 6], [8, 6]];
  FLOWERS.forEach(({ petal, heart }, i) => {
    const ox = (i + 1) * 16;
    for (let y = 6; y < 16; y++) {
      px(ox + 7, y, '#3f8f2c');
      px(ox + 8, y, '#4f9c31');
    }
    for (const [x, y] of [[4, 11], [5, 11], [5, 12], [6, 12], [9, 10], [10, 10], [10, 9], [11, 9]]) px(ox + x, y, '#55a535');
    for (const [x, y] of petals) px(ox + x, y, petal);
    for (const [x, y] of [[7, 2], [8, 2], [6, 4], [9, 4], [7, 5], [8, 5]]) px(ox + x, y, petal);
    for (const [x, y] of [[7, 3], [8, 3], [7, 4], [8, 4]]) px(ox + x, y, heart);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

// Two crossed quads, each also wound the other way instead of using DoubleSide,
// whose flipped back-face normals would turn half the plants dark. Normals point up
// so the plants take the light like the grass under them.
function crossGeometry() {
  const h = SIZE / 2;
  const positions = [
    -h, 0, 0, h, 0, 0, h, SIZE, 0, -h, SIZE, 0,
    0, 0, -h, 0, 0, h, 0, SIZE, h, 0, SIZE, -h,
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 8 }, () => [0, 1, 0]).flat(), 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 4, 6, 5, 4, 7, 6]);
  return geometry;
}

function keepClear(x, z) {
  const cx = x + 0.5;
  const cz = z + 0.5;
  const near = (spot, r) => Math.hypot(cx - spot.x, cz - spot.z) < r;
  return (
    inRect(BUSY, x, z) ||
    inRect(CHANNEL, x, z) ||
    (x === PATH.x && z >= PATH.z0 && z <= PATH.z1 + 1) ||
    near(HERO_SPOT, 1.2) ||
    near(PET_HOME, 1.4) ||
    near({ x: ORE_CELL.x + 0.5, z: ORE_CELL.z + 0.5 }, 1)
  );
}

/** Swaying grass tufts and flowers on the island's grass tops, one instanced draw. */
export function createPlants(island, range) {
  const random = rng(21);
  const spots = [];
  for (let x = -range; x <= range; x++) {
    for (let z = -range; z <= range; z++) {
      const col = island.column(x, z);
      if (!col || col.kind === 'sand' || keepClear(x, z)) continue;
      if (island.grid.get(x, col.top + 1, z)) continue;
      const roll = random();
      const kind = roll < 0.3 ? 0 : roll < 0.4 ? 1 + Math.floor(random() * 3) : -1;
      if (kind >= 0) spots.push({ x: x + 0.2 + random() * 0.6, y: col.top + 1, z: z + 0.2 + random() * 0.6, kind });
    }
  }

  const geometry = crossGeometry();
  const tiles = new Float32Array(spots.length);
  const material = new THREE.MeshLambertMaterial({ map: plantTexture(), alphaTest: 0.5 });
  patchShader(material, 'plants', {
    vertexHead: 'attribute float aTile;\nuniform float uTime;',
    vertex: {
      uv_vertex: `vMapUv = vec2((aTile + uv.x) / ${KINDS}.0, uv.y);`,
      begin_vertex: [
        'float bend = 1.0 - uv.y;',
        'vec3 root = instanceMatrix[3].xyz;',
        'transformed.x += sin(uTime * 2.1 + root.x * 0.8 + root.z * 0.5) * 0.09 * bend;',
        'transformed.z += cos(uTime * 1.7 + root.z * 0.7) * 0.05 * bend;',
      ].join('\n'),
    },
    uniforms: { uTime },
  });
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  spots.forEach((spot, i) => {
    const size = spot.kind ? 0.75 + random() * 0.2 : 0.7 + random() * 0.5;
    rotation.setFromAxisAngle(up, random() * Math.PI);
    matrix.compose(position.set(spot.x, spot.y, spot.z), rotation, scale.set(size, size, size));
    mesh.setMatrixAt(i, matrix);
    tiles[i] = spot.kind;
  });
  geometry.setAttribute('aTile', new THREE.InstancedBufferAttribute(tiles, 1));
  mesh.receiveShadow = true;
  return mesh;
}
