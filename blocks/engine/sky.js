import * as THREE from 'three';
import { uTime } from './materials.js';

const SHADOW_SIZE = 2048;
const SHADOW_REACH = 21;
const DUSK_SPEED = 0.6;
const DOME_RADIUS = 420;
// The dome is centred on the island and the camera can stand 200 blocks back from it.
const CAMERA_FAR = 900;

const vertexShader = `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const fragmentShader = `
uniform vec3 uZenith, uBand, uHorizon, uGlow, uDisc, uSun;
uniform float uDiscSize, uStars, uTime;
varying vec3 vDir;
float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(uHorizon, uBand, smoothstep(0.0, 0.16, h));
  col = mix(col, uZenith, smoothstep(0.1, 0.55, h));
  float s = max(dot(d, uSun), 0.0);
  col += uGlow * (pow(s, 8.0) * 0.6 + s * s * 0.15) * smoothstep(-0.2, 0.15, d.y);
  // Twinkling square stars on a grid over the dome.
  vec3 cell = floor(d * 140.0);
  float star = step(0.9965, hash(cell)) * (0.6 + 0.4 * sin(uTime * 3.0 + hash(cell.zxy) * 40.0));
  col += vec3(star) * uStars * smoothstep(0.02, 0.2, d.y) * 1.2;
  // A square sun (or moon), drawn in its own tangent plane.
  vec3 right = normalize(cross(uSun, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, uSun);
  vec2 q = vec2(dot(d, right), dot(d, up));
  float facing = step(0.0, dot(d, uSun)) * step(0.001, uDiscSize);
  float disc = step(max(abs(q.x), abs(q.y)), uDiscSize) * facing;
  float halo = step(max(abs(q.x), abs(q.y)), uDiscSize * 1.55) * facing * 0.35;
  col = mix(col, uDisc * 3.0, max(disc, halo));
  gl_FragColor = vec4(col, 1.0);
}`;

const COLORS = ['zenith', 'band', 'horizon', 'glow', 'disc', 'sun', 'sky', 'ground'];
const NUMBERS = ['sunPower', 'skyPower', 'light', 'stars'];

function palette(spec) {
  const out = { ...spec };
  for (const name of COLORS) out[name] = new THREE.Color(spec[name]);
  return out;
}

/** Sky dome, sun, ambient light and fog, with a dusk control for the round-end shot (biome.sky). */
export function createSky(stage, config) {
  const { scene, camera } = stage;
  camera.far = CAMERA_FAR;
  camera.updateProjectionMatrix();
  const day = palette(config.day);
  const evening = palette(config.evening);
  const now = palette(config.day);
  const sunDir = new THREE.Vector3(...config.sunDir).normalize();
  const uniforms = {
    uZenith: { value: now.zenith },
    uBand: { value: now.band },
    uHorizon: { value: now.horizon },
    uGlow: { value: now.glow },
    uDisc: { value: now.disc },
    uSun: { value: sunDir },
    uDiscSize: { value: config.discSize },
    uStars: { value: now.stars },
    uTime,
  };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(DOME_RADIUS, 32, 16),
    new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: THREE.BackSide, depthWrite: false, fog: false }),
  );
  dome.renderOrder = -1;

  scene.fog = new THREE.Fog(now.horizon.clone(), config.fog[0], config.fog[1]);

  const sun = new THREE.DirectionalLight(now.sun, now.sunPower);
  sun.position.copy(sunDir).multiplyScalar(60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
  Object.assign(sun.shadow.camera, { left: -SHADOW_REACH, right: SHADOW_REACH, top: SHADOW_REACH, bottom: -SHADOW_REACH, near: 10, far: 120 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 3;

  const hemi = new THREE.HemisphereLight(now.sky, now.ground, now.skyPower);
  scene.add(dome, sun, sun.target, hemi);

  // Overall daylight for the custom liquid shaders (1 = day, lower at dusk).
  const light = { value: now.light };
  let amount = 0;
  let goal = 0;

  function apply() {
    for (const name of COLORS) now[name].lerpColors(day[name], evening[name], amount);
    for (const name of NUMBERS) now[name] = THREE.MathUtils.lerp(day[name], evening[name], amount);
    uniforms.uStars.value = now.stars;
    scene.fog.color.copy(now.horizon);
    sun.color.copy(now.sun);
    sun.intensity = now.sunPower;
    hemi.color.copy(now.sky);
    hemi.groundColor.copy(now.ground);
    hemi.intensity = now.skyPower;
    light.value = now.light;
  }

  return {
    sunDir,
    light,
    horizon: now.horizon,
    zenith: now.zenith,
    sunColor: sun.color,
    // 0 = day, 1 = the biome's full evening palette.
    setDusk(value) {
      goal = value;
    },
    update(dt) {
      if (amount === goal) return;
      const step = DUSK_SPEED * dt;
      amount = Math.abs(goal - amount) <= step ? goal : amount + Math.sign(goal - amount) * step;
      apply();
    },
  };
}
