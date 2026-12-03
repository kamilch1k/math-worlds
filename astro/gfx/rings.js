// Planet rings. The ring profile (colour and thickness by distance) is also what casts the shadow
// on the planet: it covers 1.2 to 2.4 planet radii.
import * as THREE from 'three';
import { seeded } from '../random.js';

const FROM = 1.2;
const SPAN = 1.2;
const TEXELS = 512;

// [from, to, red, green, blue, opacity] in planet radii. The gaps are Saturn's real ones.
const SATURN_BANDS = [
  [1.24, 1.52, 120, 102, 84, 0.3], // C ring
  [1.52, 1.66, 196, 168, 128, 0.78], // B ring
  [1.66, 1.95, 232, 210, 166, 0.97],
  [2.025, 2.2, 212, 192, 156, 0.82], // A ring, past the Cassini division
  [2.225, 2.27, 204, 184, 150, 0.75], // past the Encke gap
  [2.315, 2.335, 220, 214, 200, 0.55], // F ring
  [1.95, 2.025, 90, 80, 70, 0.08],
];
const URANUS_BANDS = [
  [1.62, 1.66, 150, 160, 170, 0.28], [1.74, 1.77, 150, 160, 170, 0.24],
  [1.83, 1.86, 160, 170, 180, 0.28], [1.96, 2.04, 190, 205, 215, 0.45],
];

function profile(bands, ripple) {
  const data = new Uint8Array(TEXELS * 4);
  const random = seeded(11);
  let grain = 1;
  for (let i = 0; i < TEXELS; i += 1) {
    const r = FROM + (SPAN * i) / TEXELS;
    if (i % 3 === 0) grain = 1 - random() * ripple;
    const band = bands.find(([from, to]) => r >= from && r < to);
    if (!band) continue;
    const [, , red, green, blue, opacity] = band;
    data.set([red * (0.85 + grain * 0.15), green * (0.85 + grain * 0.15), blue, opacity * grain * 255], i * 4);
  }
  const texture = new THREE.DataTexture(data, TEXELS, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export const saturnProfile = () => profile(SATURN_BANDS, 0.45);
export const uranusProfile = () => profile(URANUS_BANDS, 0.1);

const VERTEX = /* glsl */ `
varying float vDistance;
varying vec3 vWorld;
varying vec3 vCentre;
varying vec3 vAxis;
varying float vRadius;
void main() {
  vDistance = length(position.xz);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vCentre = modelMatrix[3].xyz;
  vAxis = normalize(mat3(modelMatrix)[1]);
  vRadius = length(mat3(modelMatrix)[0]);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

// Lit from either side, and dark where the planet stands between it and the Sun.
const FRAGMENT = /* glsl */ `
uniform sampler2D uRing;
uniform vec3 uLight;
varying float vDistance;
varying vec3 vWorld;
varying vec3 vCentre;
varying vec3 vAxis;
varying float vRadius;
void main() {
  vec4 ring = texture2D(uRing, vec2((vDistance - 1.2) / 1.2, 0.5));
  vec3 toLight = normalize(uLight - vWorld);
  vec3 off = vWorld - vCentre;
  float towards = dot(off, toLight);
  float miss = dot(off, off) - towards * towards;
  float shadow = towards < 0.0 ? smoothstep(0.94, 1.04, sqrt(max(miss, 0.0)) / vRadius) : 1.0;
  float lit = 0.55 + 0.7 * abs(dot(vAxis, toLight));
  gl_FragColor = vec4(ring.rgb * lit * (0.12 + 0.88 * shadow), ring.a);
}
`;

export function ringMesh(texture, light) {
  const geometry = new THREE.RingGeometry(FROM, FROM + SPAN, 160, 1);
  geometry.rotateX(-Math.PI / 2);
  return new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { uRing: { value: texture }, uLight: light },
  }));
}
