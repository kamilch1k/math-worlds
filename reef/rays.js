import * as THREE from 'three';
import { time, tagGeometry } from './util.js';

const RAY_VERTEX = `
attribute float aSeed;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;
varying float vSeed;
void main() {
  vUv = uv;
  vSeed = aSeed;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vNormal = normalize(mat3(modelMatrix) * normal);
  vView = cameraPosition - world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

// Soft streaky light that fades at the cone's edges, its ends and close to the camera.
const RAY_FRAGMENT = `
uniform float uTime;
uniform float uIntensity;
uniform vec3 uColor;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;
varying float vSeed;
void main() {
  float ends = smoothstep(0.0, 0.55, vUv.y) * smoothstep(1.0, 0.8, vUv.y);
  float dist = length(vView);
  float facing = abs(dot(normalize(vNormal), vView / dist));
  float streak = 0.55 + 0.45 * sin(vUv.x * 37.0 + uTime * 0.35 + vSeed * 9.0) * sin(vUv.x * 13.0 - uTime * 0.23);
  float flicker = 0.75 + 0.25 * sin(uTime * (0.4 + vSeed * 0.3) + vSeed * 20.0);
  float near = smoothstep(1.5, 7.0, dist);
  float a = ends * facing * facing * streak * flicker * near * uIntensity;
  gl_FragColor = vec4(uColor * a, 1.0);
}`;

export function createRayMaterial(color, intensity) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: time, uIntensity: { value: intensity }, uColor: { value: new THREE.Color(color) } },
    vertexShader: RAY_VERTEX,
    fragmentShader: RAY_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
}

/** Open cone from top (narrow) to bottom (wide), already placed in the world. */
export function rayCone(top, bottom, topRadius, bottomRadius, seed) {
  const height = top.distanceTo(bottom);
  const geometry = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 20, 1, true);
  const dir = new THREE.Vector3().subVectors(top, bottom).normalize();
  const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const middle = new THREE.Vector3().addVectors(top, bottom).multiplyScalar(0.5);
  geometry.applyMatrix4(new THREE.Matrix4().compose(middle, quaternion, new THREE.Vector3(1, 1, 1)));
  return tagGeometry(geometry, 'aSeed', [seed]);
}
