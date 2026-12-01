import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { time, rng, damp } from './util.js';
import { CAUSTIC_GLSL } from './caustics.js';
import { createRayMaterial, rayCone } from './rays.js';

export const FOG_COLOR = new THREE.Color('#0f6a86');
export const FOG_DENSITY = 0.032;
const SURFACE_Y = 22;
const SHAFTS = 9;
const SHAFT_LIGHT = 0.16;
const SHADOW_SIZE = 2048;
const SHADOW_SPAN = 18;

const SKY_VERTEX = `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

// Bright near the surface, fog colour at the horizon, deep blue below.
const SKY_FRAGMENT = `
uniform vec3 uTop;
uniform vec3 uMid;
uniform vec3 uDeep;
varying vec3 vDir;
void main() {
  float h = normalize(vDir).y;
  vec3 c = mix(uMid, uTop, smoothstep(0.02, 0.75, h));
  c = mix(c, uDeep, smoothstep(0.0, -0.5, h));
  c += uTop * pow(max(h, 0.0), 10.0) * 0.6;
  gl_FragColor = vec4(c, 1.0);
}`;

const SURFACE_VERTEX = `
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

// The underside of the waves: a moving light web that fades into the distance.
const SURFACE_FRAGMENT = `
uniform float uTime;
uniform vec3 uColor;
varying vec3 vWorld;
${CAUSTIC_GLSL}
void main() {
  float web = caustic(vWorld.xz * 0.12, uTime * 0.5);
  float fade = exp(-length(vWorld.xz - cameraPosition.xz) * 0.022);
  gl_FragColor = vec4(uColor * (0.18 + web * 0.5) * fade, 1.0);
}`;

function createSky() {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color('#8ff0f0') },
      uMid: { value: FOG_COLOR },
      uDeep: { value: new THREE.Color('#06243d') },
    },
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), material);
  sky.renderOrder = -1;
  return sky;
}

function createSurface() {
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: time, uColor: { value: new THREE.Color('#bff8ff') } },
    vertexShader: SURFACE_VERTEX,
    fragmentShader: SURFACE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), material);
  surface.rotation.x = Math.PI / 2;
  surface.position.y = SURFACE_Y;
  return surface;
}

// Slanted cones of sunlight falling from the surface, merged into one draw call.
function createShafts() {
  const random = rng(7);
  const cones = [];
  for (let i = 0; i < SHAFTS; i++) {
    const x = -16 + (32 * (i + random())) / SHAFTS;
    const z = -14 + random() * 16;
    const top = new THREE.Vector3(x + 3, SURFACE_Y + 2, z - 2);
    const bottom = new THREE.Vector3(x - 2.5, -1, z + 1.5);
    cones.push(rayCone(top, bottom, 0.6 + random() * 0.8, 2.2 + random() * 2.2, random()));
  }
  const material = createRayMaterial('#d8fbff', SHAFT_LIGHT);
  return new THREE.Mesh(mergeGeometries(cones), material);
}

function createLights(scene) {
  const hemi = new THREE.HemisphereLight('#a8f0ff', '#2f5f6c', 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#e6fbff', 2.1);
  sun.position.set(6, 30, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
  const cam = sun.shadow.camera;
  cam.left = -SHADOW_SPAN;
  cam.right = SHADOW_SPAN;
  cam.top = SHADOW_SPAN;
  cam.bottom = -SHADOW_SPAN;
  cam.near = 5;
  cam.far = 60;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);
}

/** Water colour, fog, sunlight, light shafts and the shimmering surface overhead. */
export function createWater(scene, camera) {
  scene.fog = new THREE.FogExp2(FOG_COLOR, FOG_DENSITY);
  const sky = createSky();
  const shafts = createShafts();
  scene.add(sky, shafts, createSurface());
  createLights(scene);

  let boost = 1;
  let boostTarget = 1;

  return {
    // Brighter shafts while something big happens (the whale), back to calm after.
    setBoost(value) {
      boostTarget = value;
    },
    update(dt) {
      sky.position.copy(camera.position);
      boost = damp(boost, boostTarget, 1.5, dt);
      shafts.material.uniforms.uIntensity.value = SHAFT_LIGHT * boost;
    },
  };
}
