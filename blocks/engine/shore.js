import * as THREE from 'three';

const CELLS = 64;
const MAX_DISTANCE = 8;

// Distance in blocks from every cell around the island to the nearest land, for foam and glow.
function shoreTexture(terrain) {
  const half = CELLS / 2;
  const land = new Uint8Array(CELLS * CELLS);
  for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) land[j * CELLS + i] = terrain.isLand(i - half, j - half) ? 1 : 0;
  const data = new Uint8Array(CELLS * CELLS);
  for (let j = 0; j < CELLS; j++) {
    for (let i = 0; i < CELLS; i++) {
      let best = MAX_DISTANCE;
      for (let dj = -MAX_DISTANCE; dj <= MAX_DISTANCE && best > 0; dj++) {
        for (let di = -MAX_DISTANCE; di <= MAX_DISTANCE; di++) {
          const x = i + di;
          const y = j + dj;
          if (x >= 0 && y >= 0 && x < CELLS && y < CELLS && land[y * CELLS + x]) best = Math.min(best, Math.hypot(di, dj));
        }
      }
      data[j * CELLS + i] = Math.round((best / MAX_DISTANCE) * 255);
    }
  }
  const texture = new THREE.DataTexture(data, CELLS, CELLS, THREE.RedFormat);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// Shared by the liquid shaders: shoreAt(p) is the distance to land, read at quarter-block steps.
const shoreGlsl = `
uniform sampler2D uShore;
float shoreAt(vec2 p) {
  vec2 cell = floor(p * 4.0) / 4.0 + 0.125;
  return texture2D(uShore, (cell + ${CELLS / 2}.0) / ${CELLS}.0).r * ${MAX_DISTANCE}.0;
}`;

const vertexShader = `
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

/** A flat endless sea at height y with a shader that knows the shore, the fog and the clock. */
export function createSeaPlane(scene, terrain, y, { fragmentShader, uniforms, ...options }) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uShore: { value: shoreTexture(terrain) },
      uFogColor: { value: scene.fog.color },
      uFogNear: { value: scene.fog.near },
      uFogFar: { value: scene.fog.far },
      ...uniforms,
    },
    vertexShader,
    fragmentShader: `uniform float uTime, uLight, uFogNear, uFogFar;\nuniform vec3 uFogColor;\nvarying vec3 vWorld;\n${shoreGlsl}\n${fragmentShader}`,
    ...options,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), material);
  sea.position.y = y;
  sea.renderOrder = 1;
  scene.add(sea);
  return sea;
}
