import * as THREE from 'three';
import { patchShader, uTime } from '../materials.js';
import { sheafGeometry } from './sheaf.js';

// Enough for the largest object with its ground, and one wheat clump per square of 12 x 12.
const MAX_BOXES = 2000;
const MAX_QUADS = 800;
const MAX_SHEAVES = 144;
const EMISSIVE = 1.4;
const FIELD_WIND = `
  vec3 root = instanceMatrix[3].xyz;
  float bend = position.y * position.y;
  transformed.x += sin(uTime * 2.2 + root.x * 1.1 + root.z * 0.4) * bend * 0.15;
  transformed.z += cos(uTime * 1.8 + root.z * 0.9) * bend * 0.08;
`;

// Instances of one shape: each has its own atlas tiles, colour tint and glow.
function instances(atlas, geometry, max, { castShadow, wind = false, ...look }) {
  const attribute = (name, size) => {
    const values = new THREE.InstancedBufferAttribute(new Float32Array(max * size), size);
    values.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute(name, values);
    return values;
  };
  const tiles = attribute('aTiles', 3);
  const looks = attribute('aLook', 4);
  const material = new THREE.MeshStandardMaterial({ map: atlas.map, emissiveMap: atlas.glowMap, emissive: 0xffffff, emissiveIntensity: EMISSIVE, roughness: 0.85, ...look });
  patchShader(material, wind ? 'real-pieces-wind' : 'real-pieces', {
    vertexHead: `attribute vec3 aTiles;\nattribute vec4 aLook;\nvarying vec4 vLook;\n${wind ? 'uniform float uTime;' : ''}\n${atlas.glsl}`,
    vertex: {
      begin_vertex: wind ? FIELD_WIND : '',
      uv_vertex: [
        'float tileId = normal.y > 0.5 ? aTiles.y : normal.y < -0.5 ? aTiles.z : aTiles.x;',
        'vMapUv = atlasUv(tileId, uv);',
        'vEmissiveMapUv = vMapUv;',
        'vLook = aLook;',
      ].join('\n'),
    },
    fragmentHead: 'varying vec4 vLook;',
    fragment: {
      map_fragment: 'diffuseColor.rgb *= vLook.rgb;',
      emissivemap_fragment: 'totalEmissiveRadiance += diffuseColor.rgb * vLook.a;',
    },
    uniforms: wind ? { uTime } : {},
  });
  const mesh = new THREE.InstancedMesh(geometry, material, max);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.count = 0;
  let count = 0;

  return {
    mesh,
    begin() {
      count = 0;
    },
    // ids: [side, top, bottom] atlas tile ids; tint: [r, g, b] multipliers.
    write(matrix, ids, tint, shade, glow) {
      if (count >= max) return;
      mesh.setMatrixAt(count, matrix);
      tiles.setXYZ(count, ids[0], ids[1], ids[2]);
      looks.setXYZW(count, tint[0] * shade, tint[1] * shade, tint[2] * shade, glow);
      count += 1;
    },
    finish() {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      tiles.needsUpdate = true;
      looks.needsUpdate = true;
    },
  };
}

/**
 * Every part of a real object in one instanced draw per shape: 'box' (origin in the middle of its bottom
 * face), 'quad' (a flat square facing up, for ground and soil) and 'sheaf' (a clump of wheat). Only boxes
 * cast shadows, to stay inside the triangle budget.
 */
export function createPieceMesh(atlas, palette) {
  const box = new THREE.BoxGeometry(1, 1, 1);
  box.translate(0, 0.5, 0);
  const quad = new THREE.PlaneGeometry(1, 1);
  quad.rotateX(-Math.PI / 2);
  const shapes = {
    box: instances(atlas, box, MAX_BOXES, { castShadow: true }),
    quad: instances(atlas, quad, MAX_QUADS, { castShadow: false }),
    sheaf: instances(atlas, sheafGeometry(palette), MAX_SHEAVES, { castShadow: false, wind: true, vertexColors: true, side: THREE.DoubleSide }),
  };
  const all = Object.values(shapes);

  return {
    meshes: all.map((shape) => shape.mesh),
    begin() {
      for (const shape of all) shape.begin();
    },
    write(name, matrix, ids, tint, shade, glow) {
      shapes[name].write(matrix, ids, tint, shade, glow);
    },
    finish() {
      for (const shape of all) shape.finish();
    },
  };
}
