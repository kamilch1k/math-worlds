import * as THREE from 'three';
import { rng } from './random.js';
import { patchShader, uTime } from './materials.js';

// Two crossed quads, each also wound the other way instead of using DoubleSide,
// whose flipped back-face normals would turn half the plants dark. Normals point up
// so the plants take the light like the ground under them.
function crossGeometry() {
  const h = 0.5;
  const positions = [
    -h, 0, 0, h, 0, 0, h, 1, 0, -h, 1, 0,
    0, 0, -h, 0, 0, h, 0, 1, h, 0, 1, -h,
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 8 }, () => [0, 1, 0]).flat(), 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 4, 6, 5, 4, 7, 6]);
  return geometry;
}

// The sprites side by side, 16x16 each; draw(px, random) paints with y = 15 at the ground.
function spriteTexture(sprites) {
  const canvas = document.createElement('canvas');
  canvas.width = 16 * sprites.length;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  const random = rng(31);
  sprites.forEach((sprite, i) => {
    sprite.draw((x, y, color) => {
      if (x < 0 || x > 15 || y < 0 || y > 15) return;
      ctx.fillStyle = color;
      ctx.fillRect(i * 16 + x, y, 1, 1);
    }, random);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

function pickSpots(terrain, config, reserved, random) {
  const spots = [];
  const { range, sprites, on } = config;
  for (let x = -range; x <= range; x++) {
    for (let z = -range; z <= range; z++) {
      const col = terrain.column(x, z);
      if (!col || reserved(x, z) || terrain.get(x, col.top + 1, z) || !terrain.isLand(x, z)) continue;
      if (on && !on(col, x, z)) continue;
      let roll = random();
      const kind = sprites.findIndex((sprite) => (roll -= sprite.chance) < 0);
      if (kind >= 0) spots.push({ x: x + 0.2 + random() * 0.6, y: col.top + 1, z: z + 0.2 + random() * 0.6, kind });
    }
  }
  return spots;
}

function plantMaterial(map, count, glow) {
  const material = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5 });
  if (glow) Object.assign(material, { emissive: new THREE.Color('#ffffff'), emissiveMap: map, emissiveIntensity: glow });
  return patchShader(material, `plants-${count}-${glow ? 'glow' : 'plain'}`, {
    vertexHead: 'attribute float aTile;\nuniform float uTime;',
    vertex: {
      uv_vertex: `vMapUv = vec2((aTile + uv.x) / ${count}.0, uv.y);\n#ifdef USE_EMISSIVEMAP\nvEmissiveMapUv = vMapUv;\n#endif`,
      begin_vertex: [
        'float bend = 1.0 - uv.y;',
        'vec3 root = instanceMatrix[3].xyz;',
        'transformed.x += sin(uTime * 2.1 + root.x * 0.8 + root.z * 0.5) * 0.09 * bend;',
        'transformed.z += cos(uTime * 1.7 + root.z * 0.7) * 0.05 * bend;',
      ].join('\n'),
    },
    uniforms: { uTime },
  });
}

/** Swaying sprite plants on the island's open ground, one instanced draw. */
export function createPlants(terrain, config, reserved) {
  const random = rng(21);
  const spots = pickSpots(terrain, config, reserved, random);
  const geometry = crossGeometry();
  const tiles = new Float32Array(spots.length);
  const material = plantMaterial(spriteTexture(config.sprites), config.sprites.length, config.glow);
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  spots.forEach((spot, i) => {
    const [min, max] = config.sprites[spot.kind].size;
    const size = min + random() * (max - min);
    rotation.setFromAxisAngle(up, random() * Math.PI);
    matrix.compose(position.set(spot.x, spot.y, spot.z), rotation, scale.set(size, size, size));
    mesh.setMatrixAt(i, matrix);
    tiles[i] = spot.kind;
  });
  geometry.setAttribute('aTile', new THREE.InstancedBufferAttribute(tiles, 1));
  mesh.receiveShadow = true;

  // Hides the plants inside a rect of the ground (something is built there); null brings them all back.
  const full = mesh.instanceMatrix.array.slice();
  mesh.userData.cut = (rect) => {
    const matrices = mesh.instanceMatrix.array;
    matrices.set(full);
    spots.forEach((spot, i) => {
      if (rect && spot.x > rect.x0 && spot.x < rect.x1 && spot.z > rect.z0 && spot.z < rect.z1) matrices.fill(0, i * 16, i * 16 + 16);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  return mesh;
}
