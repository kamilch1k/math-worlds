// The far skyline: a lone snow-capped mountain and its blue foothills across the sea, melting into
// the haze of whatever colour the sky is, and a great round moon that comes out at round end.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../../engine/kit.js';

const ROCK = '#4a5a9c';
const ROCK_LIGHT = '#5c6eb0';
const SNOW = '#fdf7ff';
// [x, z, base half width, height, snowy share of the top]
const PEAKS = [
  [-176, -158, 60, 27, 0.4],
  [-225, -50, 48, 13, 0],
  [-70, -215, 60, 20, 0],
  [60, -230, 46, 14, 0],
  [190, 70, 55, 18, 0],
  [40, 220, 70, 24, 0.22],
];
const MOON = { at: new THREE.Vector3(-0.5, 0.17, -0.86), far: 330, radius: 7, pixel: 1.7 };

function slab(x, y, z, w, h, d, hex) {
  const geometry = new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  geometry.deleteAttribute('uv');
  geometry.deleteAttribute('normal');
  const color = new THREE.Color(hex);
  const count = geometry.attributes.position.count;
  const colors = new Float32Array(count * 3);
  // Faces turned to the side are a touch darker than the tops, so the steps read.
  for (let i = 0; i < count; i++) {
    const face = Math.floor(i / 4);
    const shade = face === 2 ? 1.08 : face === 4 ? 0.96 : 0.88;
    colors.set([color.r * shade, color.g * shade, color.b * shade], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

// Rounded-square steps with the sweeping flanks of a volcano and a ragged snow line.
function mountain(slabs, [x, z, half, height, snow], random) {
  const layers = Math.round(height / 2);
  const rise = height / layers;
  for (let i = 0; i < layers; i++) {
    const t = i / layers;
    const width = half * (0.11 + 0.89 * (1 - t) ** 1.7);
    const capped = snow && t >= 1 - snow;
    const color = capped ? SNOW : i % 3 === 0 ? ROCK_LIGHT : ROCK;
    const y = i * rise + rise / 2;
    slabs.push(slab(x, y, z, width * 2, rise, width * 1.5, color), slab(x, y, z, width * 1.5, rise, width * 2, color));
    if (!snow || capped || t < 1 - snow - 0.12) continue;
    // Tongues of snow running down the gullies.
    for (let k = 0; k < 7; k++) {
      const angle = random() * Math.PI * 2;
      const drop = rise * (1 + random() * 2);
      slabs.push(slab(x + Math.cos(angle) * width * 0.93, y + rise - drop / 2, z + Math.sin(angle) * width * 0.93,
        3 + random() * 4, drop, 3 + random() * 4, SNOW));
    }
  }
}

const vertexShader = `
attribute vec3 color;
varying vec3 vColor;
varying float vHeight;
void main() {
  vColor = color;
  vHeight = position.y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const fragmentShader = `
uniform vec3 uHorizon;
uniform float uLight;
varying vec3 vColor;
varying float vHeight;
void main() {
  float clear = smoothstep(0.0, 22.0, vHeight) * 0.66 + 0.26;
  vec3 lit = vColor * mix(vec3(0.56, 0.48, 0.76), vec3(1.0), clamp((uLight - 0.66) / 0.34, 0.0, 1.0));
  gl_FragColor = vec4(mix(uHorizon, lit, clear), 1.0);
}`;

// A disc of square pixels with a few soft grey seas.
function moon() {
  const squares = [];
  const { radius, pixel } = MOON;
  for (let x = -radius; x <= radius; x++) {
    for (let y = -radius; y <= radius; y++) {
      if (Math.hypot(x, y) > radius + 0.35) continue;
      const sea = Math.hypot(x + 2, y - 2) < 2.4 || Math.hypot(x - 3, y + 1) < 1.7 || Math.hypot(x, y + 4) < 1.4;
      const square = new THREE.PlaneGeometry(pixel, pixel).translate(x * pixel, y * pixel, 0);
      const color = new THREE.Color(sea ? '#f2c9d8' : '#fff2e4');
      square.setAttribute('color', new THREE.Float32BufferAttribute(Array(4).fill(color.toArray()).flat(), 3));
      squares.push(square);
    }
  }
  const mesh = new THREE.Mesh(mergeGeometries(squares),
    new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.25, 1.25, 1.25), fog: false, transparent: true }));
  mesh.position.copy(MOON.at).normalize().multiplyScalar(MOON.far);
  mesh.lookAt(0, 0, 0);
  return mesh;
}

export function createHorizon(scene, sky) {
  const random = rng(53);
  const slabs = [];
  for (const peak of PEAKS) mountain(slabs, peak, random);
  const material = new THREE.ShaderMaterial({
    uniforms: { uHorizon: { value: sky.horizon }, uLight: sky.light },
    vertexShader,
    fragmentShader,
  });
  const hills = new THREE.Mesh(mergeGeometries(slabs), material);
  hills.frustumCulled = false;
  const disc = moon();
  scene.add(hills, disc);

  return {
    // night: 0 by day, 1 in the full evening.
    update(night) {
      disc.visible = night > 0.02;
      disc.material.opacity = night;
    },
  };
}
