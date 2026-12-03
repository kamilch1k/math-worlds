// The night sky: the Milky Way's glowing band with its dark dust lanes, and thousands of stars.
import * as THREE from 'three';
import { seeded } from '../random.js';

const RADIUS = 900;

// The band leans across the sky; its bright middle is where the galaxy's centre lies.
const BAND_POLE = new THREE.Vector3(0.35, 0.86, 0.37).normalize();
const BAND_CORE = new THREE.Vector3(-0.35, 0.28, -0.89).normalize();

const MILKY_WAY = /* glsl */ `
uniform vec3 uPole;
uniform vec3 uCore;
vec4 paint(vec3 p, vec2 uv) {
  float away = dot(p, uPole);
  float clumps = fbm(p * 5.0, 6);
  float core = pow(max(dot(p, uCore), 0.0), 5.0);
  float width = 0.11 + core * 0.13;
  float glow = exp(-pow((away + clumps * 0.07) / width, 2.0)) * (0.55 + clumps * 0.8 + core * 0.9);
  float dust = smoothstep(-0.02, 0.3, fbm(p * 9.0 + 4.0, 6)) * exp(-pow((away - fbm(p * 3.0, 4) * 0.07) / 0.05, 2.0));
  vec3 colour = mix(vec3(0.27, 0.31, 0.52), vec3(0.7, 0.55, 0.42), clamp(core * 1.4, 0.0, 1.0)) * glow * 0.68;
  colour *= 1.0 - dust * 0.8;
  float nebula = smoothstep(0.1, 0.55, fbm(p * 2.2 + 9.0, 6));
  colour += vec3(0.07, 0.028, 0.12) * nebula + vec3(0.028, 0.028, 0.062);
  return vec4(colour, 1.0);
}
`;

const TINTS = ['#ffffff', '#cfe0ff', '#a9c4ff', '#fff2cf', '#ffd7a8', '#ffffff'];

function starPoints(count, size, brightness, random) {
  const positions = new Float32Array(count * 3);
  const colours = new Float32Array(count * 3);
  const point = new THREE.Vector3();
  const colour = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    point.set(random() - 0.5, random() - 0.5, random() - 0.5).normalize();
    // Half of the stars crowd towards the Milky Way.
    if (i % 2) point.addScaledVector(BAND_POLE, -point.dot(BAND_POLE) * (0.65 + random() * 0.3)).normalize();
    point.multiplyScalar(RADIUS * 0.95).toArray(positions, i * 3);
    colour.set(TINTS[Math.floor(random() * TINTS.length)]).multiplyScalar(brightness * (0.35 + random() * 0.65));
    colour.toArray(colours, i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  const material = new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, fog: false });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

export function createSky(stage, baker) {
  const band = baker.bake(MILKY_WAY, { uniforms: { uPole: { value: BAND_POLE }, uCore: { value: BAND_CORE } } });
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(RADIUS, 48, 32),
    new THREE.MeshBasicMaterial({ map: band.texture, side: THREE.BackSide, depthWrite: false, fog: false }),
  );
  dome.renderOrder = -2;
  const ratio = stage.renderer.getPixelRatio();
  const random = seeded(3);
  const faint = starPoints(2600, 1.3 * ratio, 0.75, random);
  const bright = starPoints(220, 2.4 * ratio, 1.5, random);
  const group = new THREE.Group();
  group.add(dome, faint, bright);
  stage.scene.add(group);

  return {
    group,
    // The sky is infinitely far: it travels with the camera.
    update() {
      group.position.copy(stage.camera.position);
    },
  };
}
