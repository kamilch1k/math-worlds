// The dune field from the edge of the voxel ground to the horizon, with far pyramids and buttes:
// one mesh of the same sand tile, in bigger blocks the further out they are.
import * as THREE from 'three';
import { sandHeight, inCore } from './dunes.js';

// Square rings round the middle: [half width, cell size]. Each half is a multiple of the sizes it joins.
const RINGS = [[30, 1], [60, 3], [150, 10]];
const FAR = 380;
const FAR_HEIGHT = 2;
const WATER_BED = -1;
// Step faces keep the sand's colour, a little warmer and lighter, so dunes stay soft.
const SLIP = [1.08, 0.98, 0.88];

const cellSize = (x, z) => RINGS.find(([half]) => x >= -half && x < half && z >= -half && z < half)?.[1] ?? null;

/** Height of the drawn sand under a world point, in the voxel middle or out in the field. */
export function heightAt(x, z) {
  const size = cellSize(x, z);
  if (!size) return FAR_HEIGHT;
  const centre = (v) => Math.floor(v / size) * size + size / 2;
  return sandHeight(centre(x), centre(z)) ?? WATER_BED;
}

function createBuffers() {
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  // Corners in counter-clockwise order seen from the front; uv in blocks, so the tile repeats once a block.
  function quad(corners, normal, uv, tint) {
    const base = positions.length / 3;
    corners.forEach((corner, i) => {
      positions.push(...corner);
      normals.push(...normal);
      uvs.push(...uv[i]);
      colors.push(...tint);
    });
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const top = (x0, x1, z0, z1, y, tint) => quad(
    [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], [0, 1, 0],
    [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]], tint,
  );
  // A wall facing (nx, nz) along one edge, from low to high.
  function side(x0, x1, z0, z1, low, high, [nx, nz], tint) {
    const [a, b] = nz > 0 ? [[x0, z1], [x1, z1]] : nz < 0 ? [[x1, z0], [x0, z0]] : nx > 0 ? [[x1, z1], [x1, z0]] : [[x0, z0], [x0, z1]];
    const u0 = nz ? a[0] : a[1];
    const u1 = nz ? b[0] : b[1];
    quad([[a[0], low, a[1]], [b[0], low, b[1]], [b[0], high, b[1]], [a[0], high, a[1]]], [nx, 0, nz],
      [[u0, low], [u1, low], [u1, high], [u0, high]], tint);
  }
  function geometry() {
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    out.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    out.setIndex(indices);
    out.computeBoundingSphere();
    return out;
  }
  return { top, side, geometry };
}

const EDGES = [[0, 1], [0, -1], [1, 0], [-1, 0]];

// The lowest ground just past one edge of a cell (the neighbours there may be smaller cells).
function lowestBeside(x, z, size, [nx, nz]) {
  let low = Infinity;
  const steps = Math.min(size, 5);
  for (let i = 0; i < steps; i++) {
    const along = ((i + 0.5) / steps - 0.5) * size;
    const px = x + (nx ? nx * (size / 2 + 0.5) : along);
    const pz = z + (nz ? nz * (size / 2 + 0.5) : along);
    low = Math.min(low, heightAt(px, pz));
  }
  return low;
}

function dunes(buffers) {
  let inner = 0;
  for (const [half, size] of RINGS) {
    for (let x0 = -half; x0 < half; x0 += size) {
      // Level cells in a line share one top quad.
      let run = null;
      for (let z0 = -half; z0 <= half; z0 += size) {
        const x = x0 + size / 2;
        const z = z0 + size / 2;
        const covered = z0 === half || (Math.abs(x) < inner && Math.abs(z) < inner) || (size === 1 && inCore(x0, z0));
        const height = covered ? null : sandHeight(x, z);
        if (run && run.height !== height) {
          // Crests catch more light, so the ridges read from far away.
          const light = 0.98 + Math.min(0.14, (run.height - 2) * 0.022);
          buffers.top(x0, x0 + size, run.from, z0, run.height, [light, light, light]);
          run = null;
        }
        if (height === null) continue;
        run ??= { from: z0, height };
        for (const edge of EDGES) {
          const low = lowestBeside(x, z, size, edge);
          if (low < height) buffers.side(x0, x0 + size, z0, z0 + size, low, height, edge, SLIP);
        }
      }
    }
    inner = half;
  }
  const edge = RINGS[RINGS.length - 1][0];
  const flat = [1, 0.98, 0.95];
  buffers.top(-FAR, FAR, -FAR, -edge, FAR_HEIGHT, flat);
  buffers.top(-FAR, FAR, edge, FAR, FAR_HEIGHT, flat);
  buffers.top(-FAR, -edge, -edge, edge, FAR_HEIGHT, flat);
  buffers.top(edge, FAR, -edge, edge, FAR_HEIGHT, flat);
}

function slab(buffers, x, z, half, low, high, tint) {
  buffers.top(x - half, x + half, z - half, z + half, high, tint);
  for (const edge of EDGES) {
    const dark = edge[0] < 0 || edge[1] > 0 ? 1 : 0.78;
    buffers.side(x - half, x + half, z - half, z + half, low, high, edge, tint.map((c) => c * dark));
  }
}

// [x, z, base half width, steps]: stepped pyramids of an older age, each with a bright cap.
const PYRAMIDS = [[-58, -72, 19, 9], [-28, -96, 12, 7], [-92, -40, 10, 6]];
// [x, z, half width, height]: banded buttes standing out of the dunes.
const BUTTES = [[40, -86, 9, 26], [60, -74, 5, 18], [92, -18, 11, 22], [-96, 44, 9, 20], [64, 78, 8, 17], [-30, 104, 10, 19]];
const BUTTE_BANDS = [[0.9, 0.5, 0.42], [1.05, 0.68, 0.5], [0.74, 0.36, 0.34], [1.14, 0.86, 0.66]];

function monuments(buffers) {
  for (const [x, z, half, steps] of PYRAMIDS) {
    const rise = half / steps;
    for (let i = 0; i < steps; i++) {
      const width = half * (1 - i / steps) + 0.4;
      const tint = i === steps - 1 ? [1.5, 1.35, 0.7] : i % 2 ? [1.02, 0.92, 0.8] : [1.12, 1.04, 0.92];
      slab(buffers, x, z, width, 2 + i * rise, 2 + (i + 1) * rise, tint);
    }
  }
  for (const [x, z, half, height] of BUTTES) {
    const layers = 6;
    for (let i = 0; i < layers; i++) {
      // A wide foot of fallen rock, then sheer banded walls.
      const width = i === 0 ? half * 1.45 : half * (1 - i * 0.045);
      slab(buffers, x, z, width, 2 + (i * height) / layers, 2 + ((i + 1) * height) / layers, BUTTE_BANDS[i % BUTTE_BANDS.length]);
    }
  }
}

export function createHorizon(scene, atlas) {
  const buffers = createBuffers();
  dunes(buffers);
  monuments(buffers);
  const material = new THREE.MeshStandardMaterial({ map: atlas.tileTexture('dune'), vertexColors: true, roughness: 0.92 });
  const mesh = new THREE.Mesh(buffers.geometry(), material);
  mesh.receiveShadow = true;
  scene.add(mesh);
}
