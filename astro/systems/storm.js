// HD 189733b close up: a deep blue giant wrapped in screaming winds, with glinting glass rain.
import * as THREE from 'three';
import { NOISE } from '../gfx/glsl.js';
import { planetGeometry, airShell } from '../gfx/planet-material.js';
import { seeded } from '../random.js';
import { ORANGE, blankScene, addStar } from './common.js';

const RADIUS = 2.25;
const STAR_AT = new THREE.Vector3(-5.4, 2.5, -7);

const VERTEX = /* glsl */ `
varying vec3 vObject;
varying vec3 vNormal;
varying vec3 vWorld;
void main() {
  vObject = position;
  vNormal = mat3(modelMatrix) * normal;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

// Jets: every latitude blows round at its own speed.
const FRAGMENT = /* glsl */ `
uniform float uTime;
uniform vec3 uLight;
varying vec3 vObject;
varying vec3 vNormal;
varying vec3 vWorld;
${NOISE}
void main() {
  vec3 p = normalize(vObject);
  float turn = uTime * (0.22 + 0.16 * sin(p.y * 11.0));
  p.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * p.xz;
  vec3 warp = vec3(fbm(p * 2.2, 4), fbm(p * 2.2 + 8.0, 4), fbm(p * 2.2 + 3.0, 4));
  float flow = fbm(vec3(p.x, p.y * 5.0, p.z) * 1.7 + warp * 1.6, 6);
  vec3 colour = mix(vec3(0.004, 0.018, 0.12), vec3(0.02, 0.12, 0.55), smoothstep(-0.3, 0.2, flow));
  colour = mix(colour, vec3(0.06, 0.35, 0.85), smoothstep(0.05, 0.4, flow));
  float streak = fbm(vec3(p.x * 0.7, p.y * 13.0, p.z * 0.7) * 1.4 + warp * 2.0, 5);
  colour = mix(colour, vec3(0.55, 0.75, 1.0), smoothstep(0.2, 0.55, streak));
  // One great whirlpool.
  vec3 eye = normalize(vec3(sin(0.5), -0.28, cos(0.5)));
  vec3 here = normalize(vObject);
  float r = distance(here, eye) / 0.34;
  if (r < 1.4) {
    float spin = (1.4 - r) * 6.0 - uTime * 1.1;
    vec3 wound = here * cos(spin) + cross(eye, here) * sin(spin) + eye * dot(eye, here) * (1.0 - cos(spin));
    float arms = smoothstep(-0.05, 0.3, fbm(wound * 9.0, 4));
    vec3 whirl = mix(vec3(0.01, 0.04, 0.25), vec3(0.6, 0.82, 1.0), arms * smoothstep(0.1, 0.5, r));
    colour = mix(colour, whirl, 1.0 - smoothstep(0.8, 1.35, r));
  }
  vec3 n = normalize(vNormal);
  float lit = clamp((dot(n, normalize(uLight - vWorld)) + 0.45) / 1.45, 0.0, 1.0);
  float limb = pow(1.0 - clamp(dot(n, normalize(cameraPosition - vWorld)), 0.0, 1.0), 2.5);
  gl_FragColor = vec4(colour * (lit * 2.1 + 0.18) + vec3(0.05, 0.2, 0.75) * limb, 1.0);
}
`;

// Short bright arcs that race round the planet just above its clouds.
function winds(random) {
  const group = new THREE.Group();
  const look = new THREE.MeshBasicMaterial({ color: '#bfe2ff', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const arcs = Array.from({ length: 46 }, () => {
    const height = (random() - 0.5) * 1.8 * RADIUS * 0.85;
    const round = Math.sqrt(RADIUS ** 2 - height ** 2) * (1.02 + random() * 0.16);
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(round, 0.008 + random() * 0.016, 4, 40, 0.2 + random() * 0.55), look);
    mesh.rotation.set(Math.PI / 2, 0, random() * 6);
    mesh.position.y = height;
    group.add(mesh);
    return { mesh, speed: 0.7 + random() * 1.1 };
  });
  return { group, arcs };
}

function glassRain(random, count = 420) {
  const positions = new Float32Array(count * 3);
  const way = new THREE.Vector3();
  for (let i = 0; i < count; i += 1) {
    way.set(random() - 0.5, (random() - 0.5) * 0.8, random() - 0.5).normalize().multiplyScalar(RADIUS * (1.04 + random() * 0.35));
    way.toArray(positions, i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({
    color: '#e8faff', size: 0.035, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
}

export function hotBlue() {
  const scene = blankScene({ halfW: 3.9, halfH: 3, pitch: 0.06 });
  const random = seeded(189);
  addStar(scene, { ...ORANGE, reach: 2.6 }, 1.5).group.position.copy(STAR_AT);
  const uniforms = { uTime: { value: 0 }, uLight: { value: STAR_AT.clone().setZ(3) } };
  const axis = new THREE.Group();
  axis.position.set(0.55, -0.15, 0);
  axis.rotation.z = -0.22;
  axis.rotation.x = 0.12;
  const ball = new THREE.Mesh(planetGeometry(), new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
  ball.scale.setScalar(RADIUS);
  const air = airShell('#2f7cff', uniforms.uLight, 0.12);
  air.scale.multiplyScalar(RADIUS);
  const { group: streaks, arcs } = winds(random);
  const rain = glassRain(random);
  axis.add(ball, air, streaks, rain);
  scene.group.add(axis);
  scene.updates.push((dt, time) => {
    uniforms.uTime.value = time;
    for (const { mesh, speed } of arcs) mesh.rotation.z -= speed * dt;
    rain.rotation.y += dt * 0.8;
    rain.material.size = 0.035 + Math.sin(time * 9) * 0.008;
  });
  scene.bloom = 0.55;
  return scene;
}
