import * as THREE from 'three';

// Each face: its normal, in-plane axes u and v (u x v = normal) and the corner the quad starts from.
const FACES = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0], o: [1, 0, 1] },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], o: [0, 0, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1], o: [0, 1, 1] },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], o: [0, 0, 0] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], o: [0, 0, 1] },
  { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0], o: [1, 0, 0] },
];
const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]];
// Corner brightness by how many of its three neighbours are solid (voxel ambient occlusion).
const AO_LIGHT = [0.45, 0.64, 0.82, 1];

export class VoxelGrid {
  constructor(min, max) {
    this.min = min;
    this.size = [max[0] - min[0] + 1, max[1] - min[1] + 1, max[2] - min[2] + 1];
    this.cells = new Uint8Array(this.size[0] * this.size[1] * this.size[2]);
  }

  index(x, y, z) {
    const lx = x - this.min[0];
    const ly = y - this.min[1];
    const lz = z - this.min[2];
    const [sx, sy, sz] = this.size;
    if (lx < 0 || ly < 0 || lz < 0 || lx >= sx || ly >= sy || lz >= sz) return -1;
    return (ly * sz + lz) * sx + lx;
  }

  get(x, y, z) {
    const i = this.index(x, y, z);
    return i < 0 ? 0 : this.cells[i];
  }

  set(x, y, z, id) {
    const i = this.index(x, y, z);
    if (i >= 0) this.cells[i] = id;
  }
}

// The [side, top, bottom] tile names of a block type.
export function faceTiles({ all, side = all, top = all ?? side, bottom = all ?? top }) {
  return [side, top, bottom];
}

/**
 * Builds one mesh of all visible faces. types[id] = { all | side, top, bottom, sway }; tiles are atlas names.
 * Vertex colours carry ambient occlusion; the sway attribute marks leaves for the wind shader.
 */
export function meshVoxels(grid, types, atlas) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];
  const sways = [];
  const indices = [];
  const [sx, sy, sz] = grid.size;
  const [mx, my, mz] = grid.min;
  const solid = (x, y, z) => (grid.get(x, y, z) ? 1 : 0);

  for (let ly = 0; ly < sy; ly++) {
    for (let lz = 0; lz < sz; lz++) {
      for (let lx = 0; lx < sx; lx++) {
        const x = lx + mx;
        const y = ly + my;
        const z = lz + mz;
        const id = grid.get(x, y, z);
        if (!id) continue;
        const type = types[id];
        const [side, top, bottom] = faceTiles(type);
        for (const face of FACES) {
          const fx = x + face.n[0];
          const fy = y + face.n[1];
          const fz = z + face.n[2];
          if (solid(fx, fy, fz)) continue;
          const [u0, v0, u1, v1] = atlas.tileRect(face.n[1] > 0 ? top : face.n[1] < 0 ? bottom : side);
          const base = positions.length / 3;
          const ao = [];
          for (const [su, sv] of CORNERS) {
            const du = su ? 1 : -1;
            const dv = sv ? 1 : -1;
            const side1 = solid(fx + face.u[0] * du, fy + face.u[1] * du, fz + face.u[2] * du);
            const side2 = solid(fx + face.v[0] * dv, fy + face.v[1] * dv, fz + face.v[2] * dv);
            const corner = solid(
              fx + face.u[0] * du + face.v[0] * dv,
              fy + face.u[1] * du + face.v[1] * dv,
              fz + face.u[2] * du + face.v[2] * dv,
            );
            const level = side1 && side2 ? 0 : 3 - side1 - side2 - corner;
            ao.push(level);
            const light = AO_LIGHT[level];
            positions.push(
              x + face.o[0] + face.u[0] * su + face.v[0] * sv,
              y + face.o[1] + face.u[1] * su + face.v[1] * sv,
              z + face.o[2] + face.u[2] * su + face.v[2] * sv,
            );
            normals.push(...face.n);
            uvs.push(su ? u1 : u0, sv ? v0 : v1);
            colors.push(light, light, light);
            sways.push(type.sway ?? 0);
          }
          // Flip the diagonal so occlusion shades evenly across the quad.
          if (ao[0] + ao[2] < ao[1] + ao[3]) indices.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
          else indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('sway', new THREE.Float32BufferAttribute(sways, 1));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}
