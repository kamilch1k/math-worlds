import * as THREE from 'three';

const c = (hex) => new THREE.Color(hex);
const mixed = new THREE.Color();
const PUPIL = c('#241a2e');
const MOUTH = c('#b8526a');
const TONGUE = c('#f2869a');

// Soft blobs for calico patches: smooth, deterministic, no texture needed.
function blobs(p, seed) {
  return Math.sin(p.x * 7.3 + seed) * Math.sin(p.y * 5.1 + p.z * 3.7 + seed * 2) + 0.7 * Math.sin(p.z * 8.2 - p.y * 4.4 + seed * 3);
}

function tabbyStripes(part, p) {
  if (part === 'tail') return Math.sin(p.z * 34) > 0.25;
  if (part === 'leg') return p.y > 0.22 && Math.sin(p.y * 40) > 0.4;
  if (part === 'head') {
    if (p.y > 1.12 && p.z > 0.05) return Math.sin(p.x * 34) > 0.35;
    if (Math.abs(p.x) > 0.27) return Math.sin(p.y * 46) > 0.45;
    return false;
  }
  if (part === 'body' || part === 'haunch') {
    if (p.z > 0.08 && part === 'body') return false;
    return Math.sin(p.y * 26 + Math.sin(Math.atan2(p.x, p.z) * 3) * 0.8) > 0.35;
  }
  return false;
}

// Parts that are the "light" fur on most coats: chest bib, muzzle, chin, feet.
const LIGHT_PARTS = new Set(['chest', 'muzzle', 'chin', 'foot', 'paw']);

function striped(coat, part, p) {
  if (LIGHT_PARTS.has(part)) return coat.light;
  return tabbyStripes(part, p) ? coat.dark : coat.base;
}

function calico(coat, part, p) {
  if (LIGHT_PARTS.has(part) || part === 'leg') return coat.base;
  if (part === 'ear') return p.x < 0 ? coat.patch : coat.dark;
  const n = blobs(p, part === 'tail' ? 2.1 : 0.4);
  if (n > 0.55) return coat.patch;
  if (n < -0.75) return coat.dark;
  return coat.base;
}

function siamese(coat, part, p) {
  let point = 0;
  if (part === 'ear' || part === 'paw' || part === 'nose') point = 1;
  else if (part === 'leg') point = THREE.MathUtils.smoothstep(0.45, 0.15, p.y);
  else if (part === 'tail') point = THREE.MathUtils.smoothstep(-0.4, -0.85, p.z);
  else if (part === 'muzzle' || part === 'chin') point = 0.9;
  else if (part === 'head') point = THREE.MathUtils.smoothstep(0.32, 0.12, Math.hypot(p.x * 1.3, p.y - 0.94, (p.z - 0.45) * 0.8)) * 0.85;
  return mixed.copy(coat.base).lerp(coat.dark, point);
}

function tuxedo(coat, part, p) {
  if (LIGHT_PARTS.has(part)) return coat.light;
  if (part === 'head' && p.z > 0.32 && p.y < 1.02 && Math.abs(p.x) < 0.07 + (1.02 - p.y) * 0.9) return coat.light;
  if (part === 'body' && p.z > 0.12 && p.y < 0.75) return coat.light;
  return coat.base;
}

function solid(coat, part) {
  return LIGHT_PARTS.has(part) ? coat.light : coat.base;
}

const COATS = {
  tabby: { paint: striped, base: c('#f39a4c'), dark: c('#cf6a2c'), light: c('#fde6c8'), nose: c('#ee8a8f'), inner: c('#f7b1b2'), eye: c('#8dcc4f'), whisker: c('#fffaf0') },
  black: { paint: solid, base: c('#3d3a4b'), light: c('#4a4659'), nose: c('#6a4c5e'), inner: c('#8a6478'), eye: c('#f5c64e'), whisker: c('#f2eee8') },
  white: { paint: solid, base: c('#f8f4ee'), light: c('#ffffff'), nose: c('#f4a0aa'), inner: c('#f7b6c0'), eye: c('#6cb8f0'), whisker: c('#bdb3a8') },
  grey: { paint: striped, base: c('#a3abba'), dark: c('#848ca0'), light: c('#e3e6ec'), nose: c('#e99aa6'), inner: c('#f0b4bc'), eye: c('#f0b84a'), whisker: c('#fbf8f2') },
  calico: { paint: calico, base: c('#faf5ee'), patch: c('#f0994d'), dark: c('#423d4a'), light: c('#faf5ee'), nose: c('#f3a0a6'), inner: c('#f6b4b8'), eye: c('#9ccf52'), whisker: c('#bdb3a8') },
  siamese: { paint: siamese, base: c('#f3e8d6'), dark: c('#5e463c'), light: c('#f3e8d6'), nose: c('#5e463c'), inner: c('#8a6a5c'), eye: c('#5fb4f4'), whisker: c('#fffaf0') },
  tuxedo: { paint: tuxedo, base: c('#36343f'), light: c('#faf7f1'), nose: c('#f0a0aa'), inner: c('#8a6478'), eye: c('#b2dc52'), whisker: c('#fffaf0') },
};

export const KITTEN_COATS = ['black', 'white', 'grey', 'calico', 'siamese', 'tuxedo'];

/** Returns the vertex colour function for one body part of one coat. */
export function coatPainter(coatId, part) {
  const coat = COATS[coatId];
  if (part === 'nose') return () => (coat.paint === siamese ? coat.dark : coat.nose);
  if (part === 'earInner') return () => coat.inner;
  if (part === 'whisker') return () => coat.whisker;
  if (part === 'mouth') return (p) => (p.y < 0.85 ? TONGUE : MOUTH);
  return (p) => coat.paint(coat, part, p);
}

/** Eye colour: a big dark pupil with a coloured lower crescent, the classic cute look. */
export function eyePainter(coatId, center) {
  const iris = COATS[coatId].eye;
  const bright = iris.clone().multiplyScalar(1.35);
  return (p) => {
    const dx = (p.x - center.x) / 0.075;
    const dy = (p.y - center.y) / 0.088;
    if (p.z - center.z < 0.01) return PUPIL;
    const r = Math.hypot(dx, dy * 0.9);
    if (r < 0.58 && dy > -0.35) return PUPIL;
    return dy < -0.2 ? bright : iris;
  };
}
