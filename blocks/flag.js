import * as THREE from 'three';
import { pixelTexture } from './atlas.js';
import { patchShader, uTime } from './materials.js';
import { approach } from './shapes.js';
import { FLAG_POLE } from './blueprint.js';
import { BUILD_ORIGIN } from './layout.js';

const WIDTH = 1.6;
const HEIGHT = 1;

// A green banner with a little golden cube on it, 16x10 pixels.
function flagTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 10;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#3f9f38';
  ctx.fillRect(0, 0, 16, 10);
  ctx.fillStyle = '#2f7f2a';
  ctx.fillRect(0, 9, 16, 1);
  ctx.fillRect(15, 0, 1, 10);
  const cube = [
    ['#fff1a8', [[7, 2], [8, 2], [6, 3], [7, 3], [8, 3], [9, 3]]],
    ['#ffd447', [[6, 4], [7, 4], [6, 5], [7, 5], [6, 6], [7, 6], [7, 7]]],
    ['#e0a020', [[8, 4], [9, 4], [8, 5], [9, 5], [8, 6], [9, 6], [8, 7]]],
  ];
  for (const [color, cells] of cube) {
    ctx.fillStyle = color;
    for (const [x, y] of cells) ctx.fillRect(x, y, 1, 1);
  }
  const texture = pixelTexture(canvas);
  // Plane uvs point up, so this one texture is flipped the usual way.
  texture.flipY = true;
  return texture;
}

/** The flag that pops out on the tower's pole and waves in the wind. */
export function createFlag() {
  const geometry = new THREE.PlaneGeometry(WIDTH, HEIGHT, 12, 1);
  geometry.translate(WIDTH / 2, -HEIGHT / 2, 0);
  const material = new THREE.MeshStandardMaterial({ map: flagTexture(), side: THREE.DoubleSide, roughness: 0.9 });
  patchShader(material, 'flag-wave', {
    vertexHead: 'uniform float uTime;',
    vertex: { begin_vertex: 'transformed.z += sin(uTime * 5.0 - position.x * 3.0) * 0.14 * position.x;' },
    uniforms: { uTime },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.position.set(
    BUILD_ORIGIN.x + FLAG_POLE.x + 0.6,
    BUILD_ORIGIN.y + FLAG_POLE.y + FLAG_POLE.height - 0.05,
    BUILD_ORIGIN.z + FLAG_POLE.z + 0.5,
  );
  let size = 0;
  let goal = 0;

  return {
    mesh,
    raise() {
      goal = 1;
    },
    lower() {
      goal = 0;
      size = 0;
    },
    update(dt) {
      size = approach(size, goal, 6, dt);
      mesh.visible = size > 0.01;
      mesh.scale.set(size, size, 1);
    },
  };
}
