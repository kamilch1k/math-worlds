import * as THREE from 'three';

const VERTEX = /* glsl */ `
attribute vec3 aHead;
attribute vec2 aDir;
attribute float aLen;
attribute float aAlpha;
attribute vec3 aColor;
uniform float uWidth;
varying float vT;
varying float vY;
varying float vAlpha;
varying vec3 vColor;
void main() {
  float t = position.x + 0.5;
  vec2 side = vec2(-aDir.y, aDir.x);
  vec3 p = aHead + vec3(aDir * (t - 1.0) * aLen + side * position.y * uWidth * (0.25 + t), 0.0);
  vT = t;
  vY = position.y * 2.0;
  vAlpha = aAlpha;
  vColor = aColor;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

// Bright head fading to a thin tail.
const FRAGMENT = /* glsl */ `
varying float vT;
varying float vY;
varying float vAlpha;
varying vec3 vColor;
void main() {
  float a = vAlpha * pow(vT, 1.6) * (1.0 - vY * vY);
  if (a < 0.003) discard;
  gl_FragColor = vec4(vColor * a * (1.0 + 2.0 * pow(vT, 10.0)), 1.0);
}`;

/** Many glowing streak quads in one draw call; the caller moves them with set() and calls commit(). */
export function createStreakPool(scene, count, width) {
  const base = new THREE.PlaneGeometry(1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = base.index;
  geometry.setAttribute('position', base.getAttribute('position'));
  geometry.instanceCount = count;
  const arrays = {
    aHead: new Float32Array(count * 3),
    aDir: new Float32Array(count * 2),
    aLen: new Float32Array(count),
    aAlpha: new Float32Array(count),
    aColor: new Float32Array(count * 3),
  };
  const sizes = { aHead: 3, aDir: 2, aLen: 1, aAlpha: 1, aColor: 3 };
  for (const name of Object.keys(arrays)) {
    geometry.setAttribute(name, new THREE.InstancedBufferAttribute(arrays[name], sizes[name]).setUsage(THREE.DynamicDrawUsage));
  }
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: { uWidth: { value: width } },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  }));
  mesh.frustumCulled = false;
  scene.add(mesh);

  return {
    mesh,
    set(i, x, y, z, dx, dy, length, alpha, color) {
      arrays.aHead[i * 3] = x;
      arrays.aHead[i * 3 + 1] = y;
      arrays.aHead[i * 3 + 2] = z;
      arrays.aDir[i * 2] = dx;
      arrays.aDir[i * 2 + 1] = dy;
      arrays.aLen[i] = length;
      arrays.aAlpha[i] = alpha;
      arrays.aColor[i * 3] = color.r;
      arrays.aColor[i * 3 + 1] = color.g;
      arrays.aColor[i * 3 + 2] = color.b;
    },
    commit() {
      for (const name in arrays) geometry.attributes[name].needsUpdate = true;
    },
  };
}
