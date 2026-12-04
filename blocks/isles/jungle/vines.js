// Lianas hanging from the crowns, the ruin and the cliff ledges, swaying; one instanced draw.
import * as THREE from 'three';
import { pixelTexture, patchShader, uTime, rng } from '../../engine/kit.js';

const HANGS_FROM = new Set(['leafDeep', 'leafMid', 'leafLime', 'blossom', 'ruin', 'mossRock']);
const AREA = { x0: -22, x1: 20, z0: -23, z1: 8, top: 18 };
const CHANCE = 0.2;
const LENGTH = [1.2, 5];
const WIDTH = 0.7;

// A twisting stem with a leaf to each side in turn; the tile repeats downwards.
function vineTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  const dot = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  };
  const stem = (y) => 7 + Math.round(Math.sin((y / 16) * Math.PI * 2) * 1.4);
  for (let y = 0; y < 16; y++) {
    dot(stem(y), y, '#3c6a22');
    dot(stem(y) + 1, y, '#58902c');
  }
  [1, 5, 9, 13].forEach((y, i) => {
    const side = i % 2 ? 1 : -1;
    for (let k = 1; k <= 5; k++) {
      const x = stem(y) + (side > 0 ? 1 : 0) + side * k;
      dot(x, y + (k > 2 ? 1 : 0), k > 3 ? '#a4e048' : '#5cb82c');
      if (k < 5) dot(x, y + 1 + (k > 2 ? 1 : 0), '#3a8a28');
      if (k > 1 && k < 4) dot(x, y - 1, '#78c834');
    }
  });
  const texture = pixelTexture(canvas);
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// The cells that have something to hang from above and open air below.
function anchors(terrain) {
  const random = rng(77);
  const found = [];
  for (let x = AREA.x0; x <= AREA.x1; x++) {
    for (let z = AREA.z0; z <= AREA.z1; z++) {
      for (let y = AREA.top; y > 3; y--) {
        if (!HANGS_FROM.has(terrain.get(x, y, z)) || terrain.get(x, y - 1, z)) continue;
        let air = 0;
        while (air < LENGTH[1] && !terrain.get(x, y - 1 - air, z)) air++;
        const length = Math.min(air - 0.3, LENGTH[0] + random() * (LENGTH[1] - LENGTH[0]));
        // Front faces get the vines, where the camera sees them.
        const front = !terrain.get(x, y, z + 1);
        if (length >= LENGTH[0] && random() < (front ? CHANCE * 1.6 : CHANCE * 0.5)) {
          found.push({ x: x + 0.2 + random() * 0.6, y, z: z + (front ? 1.03 : 0.3 + random() * 0.4), length, yaw: (random() - 0.5) * 0.9 });
        }
        break;
      }
    }
  }
  return found;
}

export function createVines(scene, terrain) {
  const spots = anchors(terrain);
  const geometry = new THREE.PlaneGeometry(WIDTH, 1, 1, 4).translate(0, -0.5, 0);
  const lengths = new THREE.InstancedBufferAttribute(new Float32Array(spots.map((spot) => spot.length)), 1);
  geometry.setAttribute('aLength', lengths);
  const material = patchShader(
    new THREE.MeshLambertMaterial({ map: vineTexture(), alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#1c3a14' }),
    'jungle-vines',
    {
      vertexHead: 'attribute float aLength;\nuniform float uTime;',
      vertex: {
        uv_vertex: 'vMapUv = vec2(uv.x, (1.0 - uv.y) * aLength);',
        begin_vertex: [
          'float hang = -position.y * aLength;',
          'transformed.x += sin(uTime * 1.3 + instanceMatrix[3].x * 0.9 + instanceMatrix[3].z) * 0.045 * hang;',
          'transformed.z += cos(uTime * 1.1 + instanceMatrix[3].x) * 0.025 * hang;',
        ].join('\n'),
      },
      uniforms: { uTime },
    },
  );
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const scale = new THREE.Vector3();
  spots.forEach((spot, i) => {
    rotation.setFromAxisAngle(up, spot.yaw);
    mesh.setMatrixAt(i, matrix.compose(position.set(spot.x, spot.y, spot.z), rotation, scale.set(1, spot.length, 1)));
  });
  scene.add(mesh);
}
