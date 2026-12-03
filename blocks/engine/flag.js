import * as THREE from 'three';
import { pixelTexture } from './atlas.js';
import { patchShader, uTime } from './materials.js';
import { approach } from './shapes.js';

const WIDTH = 1.6;
const HEIGHT = 1;

function flagTexture(paint) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 10;
  paint(canvas.getContext('2d'));
  const texture = pixelTexture(canvas);
  // Plane uvs point up, so this one texture is flipped the usual way.
  texture.flipY = true;
  return texture;
}

/**
 * The banner that pops out on the structure's pole and waves in the wind.
 * config: { at: [x, y, z] (foot of the pole, structure cells), height, paint(ctx) on a 16 x 10 canvas }.
 */
export function createFlag(atlas, { at: [x, y, z], height, paint }, origin) {
  const geometry = new THREE.PlaneGeometry(WIDTH, HEIGHT, 12, 1);
  geometry.translate(WIDTH / 2, -HEIGHT / 2, 0);
  const material = new THREE.MeshStandardMaterial({ map: flagTexture(paint), side: THREE.DoubleSide, roughness: 0.9 });
  patchShader(material, 'flag-wave', {
    vertexHead: 'uniform float uTime;',
    vertex: { begin_vertex: 'transformed.z += sin(uTime * 5.0 - position.x * 3.0) * 0.14 * position.x;' },
    uniforms: { uTime },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.position.set(origin.x + x + 0.6, origin.y + y + height - 0.05, origin.z + z + 0.5);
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
