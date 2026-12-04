// The northern lights: rippling curtains low over the horizon, drawn on a dome that travels with the camera.
import * as THREE from 'three';
import { uTime, approach } from '../../engine/kit.js';

const RADIUS = 300;

const vertexShader = `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const fragmentShader = `
uniform float uTime, uAmount;
varying vec3 vDir;
float hash(float n) { return fract(sin(n * 91.17) * 43758.5453); }
// Value noise that repeats every 'period', so it closes up all the way round the sky.
float ring(float x, float period) {
  float i = floor(x);
  float f = fract(x);
  return mix(hash(mod(i, period)), hash(mod(i + 1.0, period)), f * f * (3.0 - 2.0 * f));
}
void main() {
  vec3 d = normalize(vDir);
  float turn = atan(d.x, d.z) / 6.2831853 + 0.5;
  float az = turn * 6.2831853;
  vec3 col = vec3(0.0);
  for (int k = 0; k < 3; k++) {
    float n = float(k);
    float base = -0.012 + n * 0.042
      + sin(az * (3.0 + n) + uTime * 0.17 * (n + 1.0) + n * 2.1) * 0.026
      + sin(az * (9.0 - n) - uTime * 0.31) * 0.009;
    float h = d.y - base;
    // A bright, sharp lower hem with long rays fading upwards.
    float curtain = smoothstep(-0.002, 0.004, h) * (exp(-max(h, 0.0) * 14.0) + exp(-max(h, 0.0) * 120.0) * 0.5);
    float ray = ring(turn * 260.0 + sin(az * 11.0 + uTime * 0.5) * 3.0 + n * 29.0 + uTime * 0.9, 260.0);
    float rays = 0.12 + 0.88 * ray * ray;
    float patches = smoothstep(0.3, 0.75, ring(turn * 19.0 + n * 7.0 + uTime * 0.07, 19.0));
    vec3 hue = mix(vec3(0.1, 1.0, 0.55), vec3(0.15, 0.75, 1.0), smoothstep(0.01, 0.07, h));
    hue = mix(hue, vec3(0.7, 0.3, 1.0), smoothstep(0.06, 0.15, h));
    col += hue * curtain * rays * (0.12 + 1.35 * patches) * (1.0 - n * 0.18);
  }
  gl_FragColor = vec4(col * uAmount * 0.85, 1.0);
}`;

export function createAurora({ scene, camera }) {
  const uniforms = { uTime, uAmount: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader,
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 32, 24, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.22), material);
  dome.visible = false;
  dome.frustumCulled = false;
  scene.add(dome);
  let goal = 0;

  return {
    show(on) {
      goal = on ? 1 : 0;
    },
    update(dt) {
      uniforms.uAmount.value = approach(uniforms.uAmount.value, goal, 0.9, dt);
      dome.visible = uniforms.uAmount.value > 0.01;
      dome.position.copy(camera.position);
    },
  };
}
