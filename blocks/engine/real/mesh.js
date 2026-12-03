import * as THREE from 'three';
import { patchShader } from '../materials.js';

// Enough for the largest object (a 10 x 10 wheat field) with its ground.
const MAX_PIECES = 2000;
const EMISSIVE = 1.4;

function attribute(geometry, name, size) {
  const values = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PIECES * size), size);
  values.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute(name, values);
  return values;
}

/**
 * Every box of a real object in one instanced draw: each instance has its own atlas tiles,
 * colour tint and glow. The box's origin is the middle of its bottom face.
 */
export function createPieceMesh(atlas) {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  geometry.translate(0, 0.5, 0);
  const tiles = attribute(geometry, 'aTiles', 3);
  const looks = attribute(geometry, 'aLook', 4);
  const material = new THREE.MeshStandardMaterial({ map: atlas.map, emissiveMap: atlas.glowMap, emissive: 0xffffff, emissiveIntensity: EMISSIVE, roughness: 0.85 });
  patchShader(material, 'real-pieces', {
    vertexHead: `attribute vec3 aTiles;\nattribute vec4 aLook;\nvarying vec4 vLook;\n${atlas.glsl}`,
    vertex: {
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
  });
  const mesh = new THREE.InstancedMesh(geometry, material, MAX_PIECES);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.count = 0;

  return {
    mesh,
    // ids: [side, top, bottom] atlas tile ids; tint: [r, g, b] multipliers.
    write(i, matrix, ids, tint, shade, glow) {
      mesh.setMatrixAt(i, matrix);
      tiles.setXYZ(i, ids[0], ids[1], ids[2]);
      looks.setXYZW(i, tint[0] * shade, tint[1] * shade, tint[2] * shade, glow);
    },
    finish(count) {
      mesh.count = Math.min(count, MAX_PIECES);
      mesh.instanceMatrix.needsUpdate = true;
      tiles.needsUpdate = true;
      looks.needsUpdate = true;
    },
  };
}
