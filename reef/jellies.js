import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { time, damp, tagGeometry } from './util.js';

const SPOTS = [[-6.5, 6.2, -4], [5.5, 7, -6], [-2, 8, -9], [9.5, 5.6, -1.5], [-10.5, 7.2, -7], [2.5, 6.6, -3.5], [12, 7.5, -8]];
const COLORS = ['#ff8ad8', '#8fb4ff', '#c58bff', '#7ff5ff', '#ffb38a', '#ff8ad8', '#a0ffcf'];
const IDLE_GLOW = 0.35;
const BRIGHT_GLOW = 2.6;
const BRIGHT_TIME = 7;

// Bell (part 0) with a scalloped rim, plus trailing tentacles (part 1).
function jellyGeometry() {
  const profile = [[0, 1], [0.35, 0.95], [0.62, 0.75], [0.78, 0.45], [0.82, 0.15], [0.74, 0.02]];
  const bell = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 24);
  const pos = bell.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y > 0.3) continue;
    const angle = Math.atan2(pos.getZ(i), pos.getX(i));
    const k = 1 + 0.07 * Math.sin(angle * 8);
    pos.setXYZ(i, pos.getX(i) * k, y, pos.getZ(i) * k);
  }
  bell.deleteAttribute('uv');
  const parts = [tagGeometry(bell, 'aPart', [0])];
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const inner = i % 3 === 0;
    const r = inner ? 0.2 : 0.68;
    const length = inner ? 1.6 : 2.6;
    const ribbon = new THREE.PlaneGeometry(inner ? 0.16 : 0.05, length, 1, 14);
    ribbon.translate(0, -length / 2 + 0.1, 0);
    ribbon.rotateY(angle);
    ribbon.translate(Math.cos(angle) * r, 0, Math.sin(angle) * r);
    ribbon.deleteAttribute('uv');
    parts.push(tagGeometry(ribbon.toNonIndexed(), 'aPart', [1]));
  }
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
}

const VERTEX = `
attribute float aPart;
uniform float uTime;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vColor;
varying float vPart;
varying float vPulse;
void main() {
  vec3 root = instanceMatrix[3].xyz;
  float phase = root.x * 1.3 + root.z * 0.7;
  float pulse = sin(uTime * 1.9 + phase);
  vec3 p = position;
  if (aPart < 0.5) {
    p.xz *= 1.0 + 0.11 * pulse * (1.1 - p.y);
    p.y *= 1.0 - 0.08 * pulse;
  } else {
    float k = -p.y;
    p.x += sin(uTime * 1.5 + phase + k * 1.8) * 0.14 * k;
    p.z += cos(uTime * 1.2 + phase + k * 1.5) * 0.14 * k;
    p.y *= 1.0 + 0.05 * pulse;
  }
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
  vNormal = normalize(normalMatrix * mat3(instanceMatrix) * normal);
  vView = -mv.xyz;
  vColor = instanceColor;
  vPart = aPart;
  vPulse = pulse;
  gl_Position = projectionMatrix * mv;
}`;

// Self-lit and additive: a soft rim on the bell, faint tentacles, fading into the deep.
const FRAGMENT = `
uniform float uGlow;
uniform float uFog;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vColor;
varying float vPart;
varying float vPulse;
void main() {
  float dist = length(vView);
  float rim = 1.0 - abs(dot(normalize(vNormal), vView / dist));
  float bell = 0.12 + 0.9 * rim * rim;
  float shape = mix(bell, 0.3, vPart);
  float light = 0.35 + uGlow * (0.6 + 0.4 * vPulse);
  float fog = exp(-dist * dist * uFog * uFog);
  gl_FragColor = vec4(vColor * shape * light * fog, 1.0);
}`;

/** Drifting jellyfish. A streak of 5 lights them up and makes them pulse brightly. */
export function createJellies(scene, fogDensity) {
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: time, uGlow: { value: IDLE_GLOW }, uFog: { value: fogDensity } },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.InstancedMesh(jellyGeometry(), material, SPOTS.length);
  mesh.frustumCulled = false;
  const color = new THREE.Color();
  SPOTS.forEach((_, i) => mesh.setColorAt(i, color.set(COLORS[i])));
  scene.add(mesh);

  const m = new THREE.Matrix4();
  const s = new THREE.Vector3();
  let bright = 0;
  let glow = IDLE_GLOW;

  return {
    lightUp() {
      bright = BRIGHT_TIME;
    },
    update(dt, t) {
      bright = Math.max(0, bright - dt);
      glow = damp(glow, bright > 0 ? BRIGHT_GLOW : IDLE_GLOW, 2.5, dt);
      material.uniforms.uGlow.value = glow;
      for (let i = 0; i < SPOTS.length; i++) {
        const [x, y, z] = SPOTS[i];
        m.makeRotationZ(Math.sin(t * 0.3 + i) * 0.15);
        m.scale(s.setScalar(0.55 + (i % 3) * 0.15));
        m.setPosition(x + Math.sin(t * 0.13 + i * 2) * 1.2, y + Math.sin(t * 0.4 + i) * 0.7, z + Math.cos(t * 0.11 + i) * 0.8);
        mesh.setMatrixAt(i, m);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
