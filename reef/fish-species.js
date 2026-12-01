import * as THREE from 'three';
import { time, shade, canvasTexture, TIME_PARS } from './util.js';
import { fishGeometry, tails } from './fish-shape.js';

const TEX_W = 256;
const TEX_H = 128;
const rgb = (hex) => new THREE.Color(hex).toArray();

function bands(ctx, w, h, list, color, edge) {
  for (const [u, width] of list) {
    if (edge) {
      ctx.fillStyle = edge;
      ctx.fillRect((u - width / 2 - 0.018) * w, 0, (width + 0.036) * w, h);
    }
    ctx.fillStyle = color;
    ctx.fillRect((u - width / 2) * w, 0, width * w, h);
  }
}

function gradient(ctx, w, h, stops, vertical = true) {
  const g = vertical ? ctx.createLinearGradient(0, 0, 0, h) : ctx.createLinearGradient(0, 0, w, 0);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function eye(ctx, x, y) {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#10131c';
  ctx.beginPath();
  ctx.arc(x - 1.5, y, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 4, y - 4, 2.5, 2.5);
}

// Original stylised species. paint(ctx, w, h, body) where body = { top, bottom } in canvas y.
export const SPECIES = [
  {
    id: 'silver',
    size: 0.72,
    shape: { length: 1, body: 0.76, height: 0.26, width: 0.12, peak: 0.8, tail: tails.forked(0.12, 0.45), dorsal: [0.35, 0.55, 0.1, 0.04], anal: [0.55, 0.7, 0.05, 0.03], pectoral: 0.1, finColor: rgb('#bfe3ff'), tailColor: rgb('#d8f0ff') },
    paint(ctx, w, h) {
      gradient(ctx, w, h, [[0.2, '#3d6fa8'], [0.5, '#9ed0f0'], [0.7, '#eef8ff']]);
      ctx.fillStyle = 'rgba(160,255,250,0.8)';
      ctx.fillRect(0.15 * w, 0.47 * h, 0.65 * w, 3);
    },
  },
  {
    id: 'clown',
    size: 1.1,
    shape: { length: 1, body: 0.8, height: 0.42, width: 0.2, peak: 0.85, tail: tails.round(0.06), dorsal: [0.25, 0.75, 0.13, 0.02], anal: [0.55, 0.75, 0.1, 0.02], pectoral: 0.14, finColor: rgb('#ff9a4a'), tailColor: rgb('#ffa25a') },
    paint(ctx, w, h) {
      ctx.fillStyle = '#ff7417';
      ctx.fillRect(0, 0, w, h);
      bands(ctx, w, h, [[0.2, 0.08], [0.47, 0.09], [0.77, 0.05]], '#ffffff', '#16121c');
      ctx.fillStyle = 'rgba(20,16,24,0.85)';
      ctx.fillRect(0.9 * w, 0, 0.1 * w, h);
    },
  },
  {
    id: 'tang',
    size: 1.17,
    shape: { length: 1.05, body: 0.8, height: 0.6, width: 0.14, peak: 0.95, tail: tails.forked(0.12, 0.75), dorsal: [0.15, 0.85, 0.08, 0.02], anal: [0.4, 0.85, 0.07, 0.02], pectoral: 0.15, finColor: rgb('#3354d6'), tailColor: rgb('#ffffff') },
    paint(ctx, w, h, body) {
      ctx.fillStyle = '#2a6ae8';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#10142e';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0.2 * w, body.top + 14);
      ctx.bezierCurveTo(0.45 * w, body.top + 4, 0.7 * w, body.top + 30, 0.55 * w, h * 0.55);
      ctx.bezierCurveTo(0.45 * w, h * 0.7, 0.62 * w, h * 0.72, 0.72 * w, h * 0.6);
      ctx.stroke();
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(0.8 * w, 0, 0.2 * w, h);
    },
  },
  {
    id: 'angel',
    size: 1.17,
    shape: { length: 0.9, body: 0.78, height: 0.72, width: 0.12, peak: 1, tail: tails.round(0.12), dorsal: [0.2, 0.75, 0.4, 0.28], anal: [0.3, 0.75, 0.38, 0.26], pectoral: 0.12, finColor: rgb('#ffd75e'), tailColor: rgb('#ffe58a') },
    paint(ctx, w, h) {
      gradient(ctx, w, h, [[0, '#ffe25c'], [1, '#ffb020']], false);
      bands(ctx, w, h, [[0.24, 0.06], [0.42, 0.07], [0.6, 0.06]], '#27346e');
      ctx.fillStyle = '#4bc0ff';
      ctx.fillRect(0, 0, 0.12 * w, h);
    },
  },
  {
    id: 'puffy',
    size: 0.98,
    shape: { length: 0.85, body: 0.82, height: 0.55, width: 0.5, peak: 0.7, tail: tails.round(0.03), dorsal: [0.55, 0.7, 0.1, 0.04], anal: [0.55, 0.7, 0.08, 0.04], pectoral: 0.14, finColor: rgb('#ffe9a0'), tailColor: rgb('#ffe9a0') },
    paint(ctx, w, h) {
      gradient(ctx, w, h, [[0.25, '#d9a441'], [0.55, '#f3d27a'], [0.62, '#ffffff']]);
      ctx.fillStyle = '#6b4220';
      for (let i = 0; i < 26; i++) {
        ctx.beginPath();
        ctx.arc(((i * 37) % 100) / 100 * w, (((i * 53) % 45) / 100 + 0.08) * h, 4 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    },
  },
  {
    id: 'gramma',
    size: 0.91,
    shape: { length: 1, body: 0.78, height: 0.34, width: 0.14, peak: 0.85, tail: tails.forked(0.08, 0.6), dorsal: [0.25, 0.8, 0.12, 0.05], anal: [0.5, 0.8, 0.1, 0.05], pectoral: 0.12, finColor: rgb('#ffffff'), tailColor: rgb('#ffd23f') },
    paint(ctx, w, h) {
      gradient(ctx, w, h, [[0.4, '#9b4dff'], [0.55, '#ffcc2e']], false);
    },
  },
  {
    id: 'neon',
    size: 0.78,
    shape: { length: 1, body: 0.78, height: 0.24, width: 0.1, peak: 0.8, tail: tails.forked(0.1, 0.5), dorsal: [0.35, 0.55, 0.09, 0.04], anal: [0.5, 0.7, 0.06, 0.03], pectoral: 0.09, finColor: rgb('#aab8ff'), tailColor: rgb('#c0d0ff') },
    paint(ctx, w, h) {
      gradient(ctx, w, h, [[0.3, '#1b2a66'], [0.55, '#29407e'], [0.62, '#ff3d6e'], [0.8, '#ffd2dc']]);
    },
    glow(ctx, w, h) {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#35f4ff';
      ctx.fillRect(0.12 * w, 0.44 * h, 0.72 * w, 0.08 * h);
    },
  },
];

// Tail-driven wiggle: the head barely moves, the tail swings the most.
function swimMaterial(map, emissiveMap) {
  const material = new THREE.MeshStandardMaterial({
    map,
    vertexColors: true,
    flatShading: true,
    roughness: 0.45,
    metalness: 0.05,
    side: THREE.DoubleSide,
    emissive: emissiveMap ? '#ffffff' : '#000000',
    emissiveIntensity: 1.6,
    emissiveMap,
  });
  return shade(material, {
    key: 'fish-swim',
    uniforms: { uTime: time },
    vertexPars: `${TIME_PARS}\nattribute vec2 aSwim;`,
    vertex: `
      float fishU = uv.x;
      transformed.x += sin(uTime * aSwim.y - fishU * 5.0 + aSwim.x) * (0.025 + 0.17 * fishU * fishU);`,
  });
}

/** Geometry and painted material for every species, built once. */
export function buildSpecies() {
  return SPECIES.map((species) => {
    const { geometry, eye: eyeUv, bodyTop, bodyBottom } = fishGeometry(species.shape);
    const body = { top: (1 - bodyTop) * TEX_H, bottom: (1 - bodyBottom) * TEX_H };
    const map = canvasTexture(TEX_W, TEX_H, (ctx, w, h) => {
      species.paint(ctx, w, h, body);
      eye(ctx, eyeUv[0] * w, (1 - eyeUv[1]) * h);
    });
    const emissiveMap = species.glow ? canvasTexture(TEX_W, TEX_H, species.glow) : null;
    return { ...species, geometry, material: swimMaterial(map, emissiveMap) };
  });
}
