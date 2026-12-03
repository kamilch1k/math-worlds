import * as THREE from 'three';
import { patchShader } from './materials.js';
import { faceTiles } from './voxels.js';

const matrix = new THREE.Matrix4();
const position = new THREE.Vector3();
const rotation = new THREE.Quaternion();
const scale = new THREE.Vector3();

/** Loose blocks of the structure as instances: one material, each instance picking its own tiles. */
export function createBlockInstances(atlas, blocks, origin, glow) {
  const material = new THREE.MeshStandardMaterial({ map: atlas.map, emissiveMap: atlas.glowMap, emissive: 0xffffff, emissiveIntensity: glow, roughness: 0.85 });
  patchShader(material, 'build-blocks', {
    vertexHead: `attribute vec3 aTiles;\n${atlas.glsl}`,
    vertex: {
      uv_vertex: [
        'float tileId = normal.y > 0.5 ? aTiles.y : normal.y < -0.5 ? aTiles.z : aTiles.x;',
        'vMapUv = atlasUv(tileId, uv);',
        'vEmissiveMapUv = vMapUv;',
      ].join('\n'),
    },
  });

  const kind = (type) => {
    if (!blocks[type]) throw new Error(`Unknown block '${type}'`);
    return blocks[type];
  };

  function setTiles(mesh, i, type) {
    const attribute = mesh.geometry.attributes.aTiles;
    attribute.setXYZ(i, ...faceTiles(kind(type)).map(atlas.id));
    attribute.needsUpdate = true;
  }

  return {
    material,
    setTiles,
    // An instanced mesh with one slot per block of the list.
    mesh(list) {
      const geometry = new THREE.BoxGeometry(1, 1, 1);
      geometry.setAttribute('aTiles', new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3));
      const mesh = new THREE.InstancedMesh(geometry, material, list.length);
      list.forEach((b, i) => setTiles(mesh, i, b.type));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      return mesh;
    },
    // Matrix of a block at its cell, squashed (sy) around its bottom and lifted.
    matrix(out, b, sy = 1, lift = 0) {
      const [w, h, d] = kind(b.type).size ?? [1, 1, 1];
      const off = b.off ?? [0, 0, 0];
      const sxz = 1 / Math.sqrt(sy);
      position.set(origin.x + b.x + 0.5 + off[0], origin.y + b.y + (h * sy) / 2 + off[1] + lift, origin.z + b.z + 0.5 + off[2]);
      return out.compose(position, rotation.identity(), scale.set(w * sxz, h * sy, d * sxz));
    },
    tint: (type) => kind(type).tint ?? '#cccccc',
  };
}
