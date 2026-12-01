import * as THREE from 'three';

// Shared sun direction: the key light and the planet shaders use the same one.
export const SUN_DIR = new THREE.Vector3(-0.45, 0.6, 0.66).normalize();

const ENV_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

// Violet sky, teal floor, cyan glow on one side and a warm sun spot: gives the rocket colourful gloss.
const ENV_FRAGMENT = /* glsl */ `
uniform vec3 uSun;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  vec3 c = mix(vec3(0.04, 0.12, 0.14), vec3(0.45, 0.3, 0.95), smoothstep(-0.3, 0.9, d.y));
  c += vec3(0.2, 0.85, 1.0) * smoothstep(0.4, 1.0, d.x) * 0.7;
  c += vec3(1.0, 0.85, 0.7) * pow(max(dot(d, uSun), 0.0), 20.0) * 5.0;
  gl_FragColor = vec4(c, 1.0);
}`;

// Soft coloured light: violet sky, teal bounce, a warm key and a cyan rim from behind.
export function createLighting(scene, renderer) {
  scene.add(new THREE.HemisphereLight('#b9a2ff', '#1d6f7a', 0.8));
  const key = new THREE.DirectionalLight('#fff1dc', 1.9);
  key.position.copy(SUN_DIR).multiplyScalar(20);
  const rim = new THREE.DirectionalLight('#5ef3ff', 2.2);
  rim.position.set(6, 3, -8);
  scene.add(key, rim);
  scene.environment = bakeEnvironment(renderer);
  scene.environmentIntensity = 0.55;
}

function bakeEnvironment(renderer) {
  const envScene = new THREE.Scene();
  const geometry = new THREE.SphereGeometry(10, 32, 16);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uSun: { value: SUN_DIR } },
    vertexShader: ENV_VERTEX,
    fragmentShader: ENV_FRAGMENT,
  });
  envScene.add(new THREE.Mesh(geometry, material));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(envScene, 0).texture;
  pmrem.dispose();
  geometry.dispose();
  material.dispose();
  return texture;
}
