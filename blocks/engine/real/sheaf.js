// One clump of wheat: five thin stalks with pointed ears, whiskers and two leaves, standing in a unit square.
import * as THREE from 'three';

// Foot (x, z), tip (x, z) and height of each stalk. They fan out and lean back, toward the steep camera.
const STALKS = [
  [-0.12, 0.06, -0.33, -0.1, 0.62],
  [-0.05, -0.08, -0.17, -0.32, 0.74],
  [0, 0.08, 0.01, -0.14, 0.8],
  [0.06, -0.06, 0.18, -0.3, 0.72],
  [0.12, 0.07, 0.34, -0.08, 0.6],
];
const STALK_WIDTH = { foot: 0.03, neck: 0.022 };
const EAR = { length: 0.32, radius: 0.095, widest: 0.4 };
const AWN = { length: 0.14, spread: 0.07, width: 0.018 };
// Foot x, tip x, tip height of the two leaves.
const LEAVES = [[-0.05, -0.38, 0.28], [0.05, 0.38, 0.34]];

const around = (centre, radius, sides, turn = 0) => Array.from({ length: sides }, (_, i) => {
  const angle = turn + (i / sides) * Math.PI * 2;
  return new THREE.Vector3(centre.x + Math.cos(angle) * radius, centre.y, centre.z + Math.sin(angle) * radius);
});

/** palette.wheat is [stalk, ear, other ear]; the colours are baked into the vertices. */
export function sheafGeometry(palette) {
  const [stalk, ear, otherEar] = palette.wheat.map((css) => new THREE.Color(css));
  const positions = [];
  const colors = [];
  const triangle = (color, ...corners) => {
    for (const corner of corners) {
      positions.push(corner.x, corner.y, corner.z);
      colors.push(color.r, color.g, color.b);
    }
  };

  STALKS.forEach(([x0, z0, x1, z1, height], i) => {
    const foot = new THREE.Vector3(x0, 0, z0);
    const tip = new THREE.Vector3(x1, height, z1);
    const along = tip.clone().sub(foot).normalize();
    const neck = tip.clone().addScaledVector(along, -EAR.length);

    // A flat blade facing the camera.
    const [footLeft, footRight] = [-1, 1].map((side) => new THREE.Vector3(foot.x + side * STALK_WIDTH.foot, foot.y, foot.z));
    const [neckLeft, neckRight] = [-1, 1].map((side) => new THREE.Vector3(neck.x + side * STALK_WIDTH.neck, neck.y, neck.z));
    triangle(stalk, footLeft, footRight, neckLeft);
    triangle(stalk, footRight, neckRight, neckLeft);

    const grain = i % 2 ? otherEar : ear;
    const belly = around(neck.clone().addScaledVector(along, EAR.length * EAR.widest), EAR.radius, 4, Math.PI / 4);
    for (let s = 0; s < 4; s++) {
      const next = (s + 1) % 4;
      triangle(grain, neck, belly[s], belly[next]);
      triangle(grain, tip, belly[next], belly[s]);
    }

    for (const side of [-1, 1]) {
      const end = tip.clone().addScaledVector(along, AWN.length);
      end.x += side * AWN.spread;
      triangle(grain, new THREE.Vector3(tip.x - AWN.width, tip.y - 0.05, tip.z), new THREE.Vector3(tip.x + AWN.width, tip.y - 0.05, tip.z), end);
    }
  });

  for (const [x0, x1, y] of LEAVES) {
    triangle(stalk, new THREE.Vector3(x0, 0.04, 0.08), new THREE.Vector3(x0, 0.18, 0.08), new THREE.Vector3(x1, y, 0.1));
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  // Every vertex reads the middle of the plain tile.
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((positions.length / 3) * 2).fill(0.5), 2));
  geometry.computeVertexNormals();
  return geometry;
}
