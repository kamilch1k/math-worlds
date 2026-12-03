// The top of a giant planet's clouds seen from just above: drifting belts, curls, thin fast
// streaks and one great storm.
import * as THREE from 'three';
import { NOISE } from '../gfx/glsl.js';

const VERTEX = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  world.y -= dot(world.xz, world.xz) / 900.0;
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const FRAGMENT = /* glsl */ `
uniform float uTime;
uniform vec3 uLow;
uniform vec3 uMid;
uniform vec3 uHigh;
uniform vec3 uStormColour;
uniform vec3 uStreakColour;
uniform vec3 uHaze;
uniform vec4 uStorm;
uniform float uSpeed;
uniform float uBelts;
uniform float uStreaks;
varying vec3 vWorld;
${NOISE}

vec3 belts(vec2 p) {
  float wind = uTime * uSpeed;
  float warp = fbm(vec3(p.x * 0.06 - wind * 0.05, p.y * 0.09, uTime * 0.01), 5);
  float band = noise(vec3(1.0, p.y * uBelts + warp * 2.4, 3.0));
  float curl = fbm(vec3((p.x - wind) * 0.16, p.y * 0.42, warp * 2.0), 6);
  vec3 colour = mix(uLow, uMid, smoothstep(-0.2, 0.22, band + curl * 0.25));
  return mix(colour, uHigh, smoothstep(0.02, 0.4, curl));
}

void main() {
  vec2 p = vWorld.xz;
  vec3 colour = belts(p);
  // Sunlit tops and shaded hollows of the billows.
  vec3 q = vec3((p.x - uTime * uSpeed) * 0.33, p.y * 0.55, 4.0);
  float billow = fbm(q, 4) - fbm(q + vec3(0.25, 0.3, 0.0), 4);
  colour *= 1.0 + billow * 0.55;

  vec2 from = (p - uStorm.xy) / vec2(uStorm.z, uStorm.z * 0.65);
  float r = length(from);
  if (uStorm.w > 0.0 && r < 1.7) {
    float turn = (1.7 - r) * 3.2 - uTime * 0.25;
    vec2 wound = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * from;
    float arms = fbm(vec3(wound * 3.4, 7.0), 5);
    float rings = sin(r * 15.0 + arms * 5.0);
    vec3 storm = uStormColour * (0.9 + arms * 1.2 + rings * 0.22);
    storm = mix(storm, uMid, smoothstep(0.2, 0.6, arms) * 0.5);
    colour = mix(colour, uHigh, smoothstep(1.7, 1.2, r) * (1.0 - smoothstep(1.0, 1.3, r)) * 0.7);
    colour = mix(colour, storm, smoothstep(1.2, 0.85, r + arms * 0.25) * uStorm.w);
  }

  float streak = noise(vec3((p.x - uTime * uSpeed * 2.5) * 0.09, p.y * 0.85, 5.0)) + fbm(vec3(p * 0.7, 2.0), 3) * 0.2;
  colour = mix(colour, uStreakColour, smoothstep(0.17, 0.45, streak) * uStreaks);
  float far = smoothstep(14.0, 85.0, length(p));
  gl_FragColor = vec4(mix(colour, uHaze, far), 1.0);
}
`;

/** storm: { x, z, radius, colour }. Call update(time). */
export function cloudDeck({ low, mid, high, haze, storm = null, speed = 0.6, belts = 0.22, streaks = 0.3, streakColour = '#ffffff', y = -3.4 }) {
  const uniforms = {
    uTime: { value: 0 },
    uLow: { value: new THREE.Color(low) },
    uMid: { value: new THREE.Color(mid) },
    uHigh: { value: new THREE.Color(high) },
    uHaze: { value: new THREE.Color(haze) },
    uStormColour: { value: new THREE.Color(storm?.colour ?? '#000000') },
    uStreakColour: { value: new THREE.Color(streakColour) },
    uStorm: { value: new THREE.Vector4(storm?.x ?? 0, storm?.z ?? 0, storm?.radius ?? 1, storm ? 1 : 0) },
    uSpeed: { value: speed },
    uBelts: { value: belts },
    uStreaks: { value: streaks },
  };
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 260, 90, 90).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT }),
  );
  mesh.position.y = y;
  return { mesh, update: (time) => { uniforms.uTime.value = time; } };
}
