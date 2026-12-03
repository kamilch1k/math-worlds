// Moving liquids: glowing lava and a sea that mirrors its sky. Both fade into their own haze.
import * as THREE from 'three';
import { NOISE } from '../gfx/glsl.js';

const FLAT_VERTEX = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const LAVA = /* glsl */ `
uniform float uTime;
uniform float uScale;
uniform vec3 uHaze;
uniform vec2 uFade;
varying vec3 vWorld;
${NOISE}
void main() {
  vec3 p = vec3(vWorld.x, 0.0, vWorld.z) * uScale;
  vec3 flow = vec3(uTime * 0.05, uTime * 0.03, uTime * 0.02);
  vec3 warp = vec3(fbm(p + flow, 4), 0.0, fbm(p + 7.0 - flow, 4));
  float field = fbm(p * 0.8 + warp * 1.4, 5);
  float cracks = 1.0 - smoothstep(0.0, 0.065, abs(field));
  float pools = smoothstep(0.26, 0.5, fbm(p * 0.45 + warp, 4));
  float heat = clamp(max(cracks, pools), 0.0, 1.0);
  vec3 crust = vec3(0.03, 0.012, 0.01) * (1.0 + fbm(p * 6.0, 4));
  crust += vec3(0.25, 0.02, 0.0) * (1.0 - smoothstep(0.0, 0.3, abs(field)));
  float churn = 0.5 + fbm(p * 3.0 + flow * 6.0, 4);
  vec3 molten = mix(vec3(1.0, 0.09, 0.0), vec3(2.0, 0.75, 0.08), smoothstep(0.4, 0.95, churn));
  vec3 colour = mix(crust, molten, heat);
  float far = smoothstep(uFade.x, uFade.y, distance(vWorld, cameraPosition));
  gl_FragColor = vec4(mix(colour, uHaze, far), 1.0);
}
`;

// Waves: [x way, z way, length, height, speed].
const WAVES = /* glsl */ `
uniform float uTime;
vec3 wave(vec2 at, vec2 way, float length, float height, float speed) {
  float k = 6.2831853 / length;
  float phase = dot(at, normalize(way)) * k + uTime * speed;
  vec2 slope = normalize(way) * cos(phase) * height * k;
  return vec3(sin(phase) * height, slope);
}
vec3 swell(vec2 at) {
  return wave(at, vec2(0.2, 1.0), 9.0, 0.16, 1.1) + wave(at, vec2(-0.7, 1.0), 5.0, 0.08, 1.4)
    + wave(at, vec2(1.0, 0.4), 2.6, 0.035, 2.0);
}
`;

const SEA_VERTEX = /* glsl */ `
${WAVES}
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  world.y += swell(world.xz).x;
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const SEA = /* glsl */ `
${WAVES}
uniform vec3 uDeep;
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uSun;
uniform vec3 uSunColour;
uniform vec2 uFade;
varying vec3 vWorld;
${NOISE}
void main() {
  vec3 big = swell(vWorld.xz);
  vec3 p = vec3(vWorld.x * 1.3, uTime * 0.35, vWorld.z * 1.3);
  float here = fbm(p, 3);
  vec2 ripple = vec2(fbm(p + vec3(0.12, 0.0, 0.0), 3) - here, fbm(p + vec3(0.0, 0.0, 0.12), 3) - here) * 1.6;
  float far = smoothstep(uFade.x, uFade.y, distance(vWorld, cameraPosition));
  vec3 n = normalize(vec3(-(big.y + ripple.x * (1.0 - far)), 1.0, -(big.z + ripple.y * (1.0 - far))));
  vec3 eye = normalize(cameraPosition - vWorld);
  vec3 back = reflect(-eye, n);
  vec3 sky = mix(uHorizon, uTop, pow(clamp(back.y * 2.4, 0.0, 1.0), 0.7));
  float fresnel = 0.06 + 0.94 * pow(1.0 - clamp(dot(n, eye), 0.0, 1.0), 4.0);
  vec3 body = uDeep * (0.7 + big.x * 1.6);
  vec3 colour = mix(body, sky, fresnel);
  float glint = max(dot(back, uSun), 0.0);
  colour += uSunColour * (pow(glint, 260.0) * 3.0 + pow(glint, 30.0) * 0.25);
  colour += vec3(0.5, 0.7, 0.75) * smoothstep(0.17, 0.27, big.x + here * 0.12) * (1.0 - far) * 0.3;
  gl_FragColor = vec4(mix(colour, uHorizon, far), 1.0);
}
`;

const plane = (segments) => new THREE.PlaneGeometry(220, 220, segments, segments).rotateX(-Math.PI / 2);

/** A lake or sea of lava. Call update(time). */
export function lavaSea({ y = 0, scale = 0.28, haze = '#c8501a', fade = [18, 90] } = {}) {
  const uniforms = {
    uTime: { value: 0 },
    uScale: { value: scale },
    uHaze: { value: new THREE.Color(haze) },
    uFade: { value: new THREE.Vector2(...fade) },
  };
  const mesh = new THREE.Mesh(plane(1), new THREE.ShaderMaterial({ uniforms, vertexShader: FLAT_VERTEX, fragmentShader: LAVA }));
  mesh.position.y = y;
  return { mesh, update: (time) => { uniforms.uTime.value = time; } };
}

/** Strips of lava along a path on the ground: path(k) gives [x, z] for k in 0..1. */
export function lavaStream(ground, path, width, lift = 0.1) {
  const STEPS = 90;
  const points = [];
  const faces = [];
  for (let i = 0; i <= STEPS; i += 1) {
    const [x, z] = path(i / STEPS);
    const [nextX, nextZ] = path(Math.min(1, i / STEPS + 0.01));
    const [lastX, lastZ] = path(Math.max(0, i / STEPS - 0.01));
    const length = Math.hypot(nextX - lastX, nextZ - lastZ) || 1;
    const sideX = -(nextZ - lastZ) / length;
    const sideZ = (nextX - lastX) / length;
    const half = (width / 2) * (0.75 + 0.35 * Math.sin(i * 0.7) * Math.sin(i * 0.23));
    const y = ground.height(x, z) + lift;
    points.push(x + sideX * half, y, z + sideZ * half, x - sideX * half, y, z - sideZ * half);
    if (i < STEPS) faces.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const lava = lavaSea({ scale: 0.9 });
  lava.mesh.geometry.dispose();
  lava.mesh.geometry = new THREE.BufferGeometry();
  lava.mesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  lava.mesh.geometry.setIndex(faces);
  lava.mesh.material.side = THREE.DoubleSide;
  return lava;
}

/** An ocean to the horizon. sun: direction as [x, y, z]. Call update(time), setSun(direction). */
export function openSea({ y = 0, deep, top, horizon, sun = [0, 0.3, -1], sunColour, fade = [20, 100] }) {
  const uniforms = {
    uTime: { value: 0 },
    uDeep: { value: new THREE.Color(deep) },
    uTop: { value: new THREE.Color(top) },
    uHorizon: { value: new THREE.Color(horizon) },
    uSun: { value: new THREE.Vector3(...sun).normalize() },
    uSunColour: { value: new THREE.Color(sunColour) },
    uFade: { value: new THREE.Vector2(...fade) },
  };
  const mesh = new THREE.Mesh(plane(200), new THREE.ShaderMaterial({ uniforms, vertexShader: SEA_VERTEX, fragmentShader: SEA }));
  mesh.position.y = y;
  return {
    mesh,
    update: (time) => { uniforms.uTime.value = time; },
    setSun: (direction) => uniforms.uSun.value.copy(direction).normalize(),
  };
}
