import * as THREE from 'three';
import { makeLathe } from './shapes.js';

const LENGTH = 1.5;
// Teardrop along -y from the nozzle, as [radius, y].
const PROFILE = [[0, 0.06], [0.26, 0.02], [0.36, -0.2], [0.3, -0.65], [0.15, -1.15], [0, -LENGTH]];
const LAYERS = [
  { scale: [1, 1, 1], inner: '#ffc86b', outer: '#ff3d8b', power: 1.1 },
  { scale: [0.5, 0.6, 0.5], inner: '#fff6d8', outer: '#ffb347', power: 1.3 },
];

const VERTEX = /* glsl */ `
uniform float uTime;
uniform float uThrust;
varying float vT;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  vec3 p = position;
  vT = clamp(-p.y / ${LENGTH.toFixed(2)}, 0.0, 1.0);
  float flicker = 1.0 + 0.14 * sin(uTime * 38.0 + vT * 9.0) * vT + 0.08 * sin(uTime * 23.0 + p.x * 20.0) * vT;
  p.xz *= flicker * (0.75 + 0.25 * min(uThrust, 2.0));
  p.y *= uThrust;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

// Bright where the surface faces the camera, so the flame reads as a glowing volume.
const FRAGMENT = /* glsl */ `
uniform vec3 uInner;
uniform vec3 uOuter;
uniform float uPower;
varying float vT;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  float facing = abs(dot(normalize(vNormal), normalize(vView)));
  vec3 col = mix(uInner, uOuter, smoothstep(0.0, 1.0, vT * 1.2 + (1.0 - facing) * 0.5));
  float a = pow(facing, 1.4) * pow(1.0 - vT, 0.7) * uPower;
  gl_FragColor = vec4(col * a, 1.0);
}`;

/** Rocket exhaust flame pointing along -x from its origin; thrust 1 is cruising. */
export function createFlame() {
  const geometry = makeLathe(PROFILE, 28, 20);
  const group = new THREE.Group();
  group.rotation.z = -Math.PI / 2;
  const materials = LAYERS.map(({ scale, inner, outer, power }) => {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uThrust: { value: 1 },
        uInner: { value: new THREE.Color(inner) },
        uOuter: { value: new THREE.Color(outer) },
        uPower: { value: power },
      },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.set(...scale);
    mesh.renderOrder = 1;
    group.add(mesh);
    return material;
  });

  return {
    group,
    update(time, thrust) {
      group.visible = thrust > 0.02;
      for (let i = 0; i < materials.length; i++) {
        const u = materials[i].uniforms;
        u.uTime.value = time;
        u.uThrust.value = thrust;
        u.uPower.value = LAYERS[i].power * Math.min(1, thrust * 1.5);
      }
    },
  };
}
