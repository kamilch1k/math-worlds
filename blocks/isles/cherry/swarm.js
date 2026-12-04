// Many small coloured boxes in one instanced draw, placed afresh as things move.
import * as THREE from 'three';

const matrix = new THREE.Matrix4();
const position = new THREE.Vector3();
const scale = new THREE.Vector3();
const rotation = new THREE.Quaternion();
const euler = new THREE.Euler(0, 0, 0, 'YXZ');
const color = new THREE.Color();

/** `material` defaults to a lit one; pass an unlit one for things that glow. */
export function createSwarm(scene, count, { material = new THREE.MeshLambertMaterial(), geometry = new THREE.BoxGeometry(1, 1, 1), shadow = false } = {}) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.castShadow = shadow;
  mesh.setColorAt(0, color.set('#ffffff'));
  scene.add(mesh);
  return {
    mesh,
    paint(i, hex) {
      mesh.setColorAt(i, color.set(hex));
      mesh.instanceColor.needsUpdate = true;
    },
    // Box i: middle (x, y, z), size (w, h, d), turned by yaw, then pitched and rolled.
    put(i, x, y, z, w, h, d, yaw = 0, pitch = 0, roll = 0) {
      rotation.setFromEuler(euler.set(pitch, yaw, roll));
      mesh.setMatrixAt(i, matrix.compose(position.set(x, y, z), rotation, scale.set(w, h, d)));
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
