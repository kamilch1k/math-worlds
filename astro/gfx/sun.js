// A living star: boiling granules and spots on the ball, and a corona that flickers round it.
// The same code makes the Sun and the stars of other systems, with their own colours.
import * as THREE from 'three';
import { NOISE } from './glsl.js';
import { planetGeometry } from './planet-material.js';

const SUN_LOOK = { deep: '#d9480a', mid: '#ff9a1f', hot: '#ffe69a', cells: 4.5, power: 1.35, spots: 1, reach: 2.4 };

const SURFACE_VERTEX = /* glsl */ `
varying vec3 vObject;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  vObject = position;
  vNormal = normalize(normalMatrix * normal);
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  vView = -view.xyz;
  gl_Position = projectionMatrix * view;
}
`;

const SURFACE = /* glsl */ `
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uHot;
uniform float uCells;
uniform float uPower;
uniform float uSpots;
varying vec3 vObject;
varying vec3 vNormal;
varying vec3 vView;
${NOISE}
void main() {
  float t = uTime * 0.07;
  vec3 p = vObject * uCells;
  float flow = fbm(p + vec3(0.0, t, 0.0) + fbm(p * 2.0 - t, 3) * 0.9, 4);
  float grain = noise(vObject * uCells * 7.0 + t * 3.0);
  vec3 colour = mix(uDeep, uMid, smoothstep(-0.4, 0.05, flow));
  colour = mix(colour, uHot, smoothstep(0.05, 0.55, flow + grain * 0.45));
  float spots = smoothstep(0.36, 0.5, noise(vObject * 6.5 + 7.0 + t * 0.2)) * uSpots;
  colour = mix(colour, uDeep * 0.25, spots);
  float facing = clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0);
  colour *= 0.5 + 0.55 * sqrt(facing);
  colour += uMid * pow(1.0 - facing, 3.0) * 0.9;
  gl_FragColor = vec4(colour * uPower, 1.0);
}
`;

const CORONA_VERTEX = /* glsl */ `
uniform float uReach;
varying vec2 vAt;
void main() {
  vAt = position.xy * uReach;
  vec4 view = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  view.xy += vAt * length(mat3(modelMatrix)[0]);
  gl_Position = projectionMatrix * view;
}
`;

const CORONA = /* glsl */ `
uniform float uTime;
uniform vec3 uMid;
uniform vec3 uHot;
uniform float uReach;
uniform float uHalo;
varying vec2 vAt;
${NOISE}
void main() {
  float r = length(vAt);
  vec2 way = vAt / max(r, 0.001);
  float streams = fbm(vec3(way * 3.5, r * 1.2 - uTime * 0.12), 4);
  float glow = exp(-(r - 1.0) * (3.6 - streams * 2.2)) * (0.7 + streams * 0.7);
  glow *= smoothstep(uReach, uReach * 0.55, r) * smoothstep(0.85, 1.0, r);
  gl_FragColor = vec4(mix(uMid, uHot, clamp(glow - 0.35, 0.0, 1.0)) * clamp(glow, 0.0, 1.4) * uHalo, 1.0);
}
`;

const quad = new THREE.PlaneGeometry(2, 2);

/** A star of radius 1. Call update(time) each frame; scale the group to size it. */
export function createStar(look = SUN_LOOK) {
  const { deep, mid, hot, cells, power, spots, reach } = { ...SUN_LOOK, ...look };
  const uniforms = {
    uTime: { value: 0 },
    uDeep: { value: new THREE.Color(deep) },
    uMid: { value: new THREE.Color(mid) },
    uHot: { value: new THREE.Color(hot) },
    uCells: { value: cells },
    uPower: { value: power },
    uSpots: { value: spots },
    uReach: { value: reach },
    uHalo: { value: 1 },
  };
  const ball = new THREE.Mesh(planetGeometry(), new THREE.ShaderMaterial({
    vertexShader: SURFACE_VERTEX, fragmentShader: SURFACE, uniforms,
  }));
  const corona = new THREE.Mesh(quad, new THREE.ShaderMaterial({
    vertexShader: CORONA_VERTEX,
    fragmentShader: CORONA,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  corona.frustumCulled = false;
  const group = new THREE.Group();
  group.add(ball, corona);
  return {
    group,
    update(time) {
      uniforms.uTime.value = time;
    },
    // Corona strength: turned down when a big star would wash out its neighbours.
    halo(strength) {
      uniforms.uHalo.value = strength;
    },
  };
}
