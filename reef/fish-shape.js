import * as THREE from 'three';

const RINGS = 9;
const SIDES = 8;
const NOSE_SIZE = 0.22;
const WHITE = [1, 1, 1];

/**
 * Low-poly fish along +z (nose forward). Shape params:
 *   length, body (share of length before the tail), height, width, peak (where it is tallest),
 *   tail(rootHalfHeight) -> [[y, z], ...] outline behind the root,
 *   dorsal/anal: [from, to, height, sweep], pectoral: size, colours fin/tail.
 * uv.x runs nose (0) to tail tip (1); the vertex shader uses it for the tail wiggle.
 * Returns the geometry and the eye position in uv space for the texture painter.
 */
export function fishGeometry(shape) {
  const positions = [];
  const colors = [];
  const bodyLength = shape.length * shape.body;
  const noseZ = shape.length / 2;
  const zAt = (t) => noseZ - t * bodyLength;
  const sizeAt = (t) => NOSE_SIZE + (1 - NOSE_SIZE) * Math.pow(Math.sin(Math.PI * Math.pow(t, shape.peak)), 0.75);
  const halfHeight = (t) => (shape.height / 2) * sizeAt(t);
  const halfWidth = (t) => (shape.width / 2) * sizeAt(t) * (1 - 0.35 * t);

  const tri = (a, b, c, color) => {
    positions.push(...a, ...b, ...c);
    colors.push(...color, ...color, ...color);
  };
  const fan = (center, outline, color) => {
    for (let i = 0; i < outline.length - 1; i++) tri(center, outline[i], outline[i + 1], color);
  };

  const rings = [];
  for (let r = 0; r <= RINGS; r++) {
    const t = r / RINGS;
    const ring = [];
    for (let j = 0; j < SIDES; j++) {
      const a = (j / SIDES) * Math.PI * 2;
      const sx = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.8);
      const sy = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.8);
      ring.push([halfWidth(t) * sx, halfHeight(t) * sy, zAt(t)]);
    }
    rings.push(ring);
  }
  for (let r = 0; r < RINGS; r++) {
    for (let j = 0; j < SIDES; j++) {
      const k = (j + 1) % SIDES;
      tri(rings[r][j], rings[r + 1][j], rings[r + 1][k], WHITE);
      tri(rings[r][j], rings[r + 1][k], rings[r][k], WHITE);
    }
  }
  const nose = [0, -shape.height * 0.04, noseZ + shape.length * 0.04];
  const rootZ = zAt(1);
  for (let j = 0; j < SIDES; j++) {
    const k = (j + 1) % SIDES;
    tri(nose, rings[0][k], rings[0][j], WHITE);
    tri([0, 0, rootZ], rings[RINGS][j], rings[RINGS][k], WHITE);
  }

  const rootHalf = halfHeight(1);
  const tail = [[rootHalf, rootZ], ...shape.tail(rootHalf, shape.length - bodyLength, rootZ), [-rootHalf, rootZ]];
  fan([0, 0, rootZ + 0.02], tail.map(([y, z]) => [0, y, z]), shape.tailColor);

  const fin = ([from, to, height, sweep], side) => {
    const top = (t) => side * halfHeight(t) * 0.95;
    const peakT = from + (to - from) * 0.3;
    const outline = [
      [0, top(peakT) + side * height, zAt(peakT) - sweep],
      [0, top(to) + side * height * 0.35, zAt(to) - sweep * 1.1],
      [0, top(to), zAt(to)],
    ];
    fan([0, top(from), zAt(from)], outline, shape.finColor);
  };
  if (shape.dorsal) fin(shape.dorsal, 1);
  if (shape.anal) fin(shape.anal, -1);

  for (const side of [-1, 1]) {
    const t0 = 0.24;
    const t1 = 0.34;
    const x = side * halfWidth(0.3) * 0.9;
    const y = -halfHeight(0.3) * 0.25;
    const size = shape.pectoral;
    tri([x, y, zAt(t0)], [x + side * size * 0.7, y - size * 0.4, zAt(t1) - size], [x, y, zAt(t1)], shape.finColor);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const uvs = new Float32Array((positions.length / 3) * 2);
  for (let i = 0; i < positions.length / 3; i++) {
    uvs[i * 2] = (noseZ + shape.length * 0.04 - positions[i * 3 + 2]) / (box.max.z - box.min.z);
    uvs[i * 2 + 1] = (positions[i * 3 + 1] - box.min.y) / (box.max.y - box.min.y);
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  const eyeT = 0.1;
  const eye = [
    (shape.length * 0.04 + eyeT * bodyLength) / (box.max.z - box.min.z),
    (halfHeight(eyeT) * 0.35 - box.min.y) / (box.max.y - box.min.y),
  ];
  const bodyTop = (halfHeight(0.4) - box.min.y) / (box.max.y - box.min.y);
  const bodyBottom = (-halfHeight(0.4) - box.min.y) / (box.max.y - box.min.y);
  return { geometry, eye, bodyTop, bodyBottom };
}

// Tail outlines: [y, z] points from top to bottom, behind the root at rootZ.
export const tails = {
  forked: (spread, notch) => (root, length, rootZ) => [
    [root + spread, rootZ - length],
    [0, rootZ - length * notch],
    [-root - spread, rootZ - length],
  ],
  round: (spread) => (root, length, rootZ) => {
    const points = [];
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI * (0.38 - (0.76 * i) / 6);
      points.push([Math.sin(a) * (root + spread), rootZ - Math.cos(a) * length]);
    }
    return points;
  },
};
