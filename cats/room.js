import * as THREE from 'three';
import { Kit, ball, shaped, toonMaterial, outlineMaterial } from './toon.js';
import { addDecor } from './decor.js';
import { addStringLights } from './lights.js';

const ROOM = { half: 7, back: -6, front: 10, height: 5.4 };
const WINDOW = { half: 2.4, bottom: 1.0, top: 4.0 };
const WALL_DEPTH = 0.3;
const PLANK = 0.46;
const WAINSCOT = 1.25;

const col = (hex) => new THREE.Color(hex);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const rand = (seed) => {
  const x = Math.sin(seed * 91.7) * 43758.5453;
  return x - Math.floor(x);
};

const PALETTE = {
  wood: col('#c98a58'),
  woodDark: col('#9a5f3e'),
  cream: col('#fff1e2'),
  wall: col('#f6c7ae'),
  wallDot: col('#fbdccb'),
  panel: col('#b06f4b'),
  curtain: col('#ff9f8e'),
  curtainLight: col('#ffb7a6'),
  brass: col('#e2aa5c'),
};

function addFloor(kit) {
  kit.add(shaped(box(ROOM.half * 2, 0.06, ROOM.front - ROOM.back), { p: [0, -0.1, 0] }), { color: col('#6b3d2a'), outline: 0 });
  const tones = [col('#cf9160'), col('#d99d6b'), col('#c4855a'), col('#d4955f')];
  let seed = 1;
  for (let x = -ROOM.half + PLANK / 2; x < ROOM.half; x += PLANK) {
    const split = ROOM.back + 2 + rand(seed++) * 7;
    for (const [z0, z1] of [[ROOM.back, split], [split, ROOM.front]]) {
      const tone = tones[Math.floor(rand(seed++) * tones.length)];
      kit.add(shaped(box(PLANK - 0.025, 0.1, z1 - z0 - 0.025), { p: [x, -0.05, (z0 + z1) / 2] }), { color: tone, outline: 0 });
    }
  }
}

function addWallStrip(kit, x0, x1, y0, y1) {
  const w = x1 - x0;
  const h = y1 - y0;
  kit.add(shaped(box(w, h, WALL_DEPTH), { p: [(x0 + x1) / 2, (y0 + y1) / 2, ROOM.back - WALL_DEPTH / 2] }), { color: PALETTE.wall, outline: 0 });
}

// Wallpaper dots, a lower wood panel and a cream rail on one stretch of back wall.
function addWallDressing(kit, x0, x1) {
  for (let x = x0 + 0.35; x < x1 - 0.2; x += 0.5) {
    for (let y = WAINSCOT + 0.35; y < ROOM.height - 0.2; y += 0.5) {
      const shift = Math.round((y - WAINSCOT) / 0.5) % 2 ? 0.25 : 0;
      if (x + shift > x1 - 0.2) continue;
      const dot = shaped(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 8), { r: [Math.PI / 2, 0, 0] });
      kit.add(shaped(dot, { p: [x + shift, y, ROOM.back + 0.01] }), { color: PALETTE.wallDot, outline: 0 });
    }
  }
  kit.add(shaped(box(x1 - x0, WAINSCOT, 0.08), { p: [(x0 + x1) / 2, WAINSCOT / 2, ROOM.back + 0.04] }), { color: PALETTE.panel, outline: 0 });
  for (let x = x0 + 0.5; x < x1 - 0.3; x += 0.9) {
    kit.add(shaped(box(0.6, WAINSCOT - 0.45, 0.04), { p: [x + 0.15, WAINSCOT / 2, ROOM.back + 0.09] }), { color: col('#bf7d56'), outline: 0.5 });
  }
  kit.add(shaped(box(x1 - x0, 0.1, 0.16), { p: [(x0 + x1) / 2, WAINSCOT, ROOM.back + 0.08] }), { color: PALETTE.cream });
}

function addWalls(kit) {
  addWallStrip(kit, -ROOM.half, -WINDOW.half, 0, ROOM.height);
  addWallStrip(kit, WINDOW.half, ROOM.half, 0, ROOM.height);
  addWallStrip(kit, -WINDOW.half, WINDOW.half, 0, WINDOW.bottom);
  addWallStrip(kit, -WINDOW.half, WINDOW.half, WINDOW.top, ROOM.height);
  addWallDressing(kit, -ROOM.half, -WINDOW.half - 0.2);
  addWallDressing(kit, WINDOW.half + 0.2, ROOM.half);
  for (const side of [-1, 1]) {
    const wall = shaped(box(WALL_DEPTH, ROOM.height, ROOM.front - ROOM.back), { p: [side * (ROOM.half + WALL_DEPTH / 2), ROOM.height / 2, 0] });
    kit.add(wall, { color: col('#efb79c'), outline: 0 });
    kit.add(shaped(box(0.08, WAINSCOT, ROOM.front - ROOM.back), { p: [side * (ROOM.half - 0.04), WAINSCOT / 2, 0] }), { color: PALETTE.panel, outline: 0 });
  }
  kit.add(shaped(box(ROOM.half * 2, 0.14, 0.12), { p: [0, 0.07, ROOM.back + 0.1] }), { color: PALETTE.cream, outline: 0.5 });
}

function addWindow(kit) {
  const { half, bottom, top } = WINDOW;
  const z = ROOM.back + 0.05;
  const frame = PALETTE.cream;
  const t = 0.18;
  kit.add(shaped(box(t, top - bottom + t, 0.36), { p: [-half - t / 2, (top + bottom) / 2, z] }), { color: frame });
  kit.add(shaped(box(t, top - bottom + t, 0.36), { p: [half + t / 2, (top + bottom) / 2, z] }), { color: frame });
  kit.add(shaped(box(half * 2 + t * 2, t, 0.36), { p: [0, top + t / 2, z] }), { color: frame });
  for (const x of [-half / 3, half / 3]) {
    kit.add(shaped(box(0.07, top - bottom, 0.1), { p: [x, (top + bottom) / 2, ROOM.back - 0.05] }), { color: frame, outline: 0.5 });
  }
  kit.add(shaped(box(half * 2, 0.07, 0.1), { p: [0, bottom + (top - bottom) * 0.62, ROOM.back - 0.05] }), { color: frame, outline: 0.5 });

  // Window bench: a wide seat under the glass with a long coral pad.
  kit.add(shaped(box(half * 2 + 0.6, bottom, 0.9), { p: [0, bottom / 2, ROOM.back + 0.45] }), { color: col('#b97650') });
  for (let x = -half; x < half; x += 1.2) {
    kit.add(shaped(box(0.9, bottom - 0.4, 0.04), { p: [x + 0.6, bottom / 2, ROOM.back + 0.91] }), { color: col('#c98962'), outline: 0.5 });
  }
  const pad = shaped(new THREE.CapsuleGeometry(0.1, half * 2 + 0.2, 6, 12), { r: [0, 0, Math.PI / 2], s: [1, 0.7, 3.6] });
  kit.add(shaped(pad, { p: [0, bottom + 0.06, ROOM.back + 0.47] }), { color: col('#ff8e7a') });
}

function addCurtains(kit) {
  const z = ROOM.back + 0.3;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const fold = shaped(new THREE.CylinderGeometry(0.16, 0.2, 3.9, 12), { p: [side * (WINDOW.half + 0.15 + i * 0.2), 2.3, z + (i % 2) * 0.05] });
      kit.add(fold, { color: i % 2 ? PALETTE.curtainLight : PALETTE.curtain });
    }
    const tie = shaped(new THREE.TorusGeometry(0.55, 0.06, 8, 20), { r: [Math.PI / 2, 0, 0], s: [1, 1, 0.6], p: [side * (WINDOW.half + 0.55), 2.1, z] });
    kit.add(tie, { color: PALETTE.brass });
  }
  const rod = shaped(new THREE.CylinderGeometry(0.05, 0.05, WINDOW.half * 2 + 2.6, 10), { r: [0, 0, Math.PI / 2], p: [0, 4.28, z] });
  kit.add(rod, { color: PALETTE.brass });
  for (const side of [-1, 1]) kit.add(shaped(ball(0.11, 12, 8), { p: [side * (WINDOW.half + 1.35), 4.28, z] }), { color: PALETTE.brass });
  for (let x = -WINDOW.half - 1.1; x <= WINDOW.half + 1.1; x += 0.36) {
    kit.add(shaped(ball(0.2, 10, 8), { p: [x, 4.2, z + 0.05], s: [1, 0.75, 0.5] }), { color: PALETTE.curtain });
  }
}

function addRug(kit) {
  const rings = [[2.8, '#f58f7c'], [2.55, '#fde2cc'], [2.05, '#f7b096'], [1.35, '#fde2cc'], [0.7, '#f7c3a8']];
  rings.forEach(([radius, hex], i) => {
    kit.add(shaped(new THREE.CylinderGeometry(radius, radius, 0.03, 48), { p: [0, 0.01 + i * 0.004, 0.2], s: [1, 1, 0.78] }), { color: col(hex), outline: i ? 0 : 0.6 });
  });
}

/** Builds the whole café: one merged toon mesh with outline, plus slots for cats and toys. */
export function buildRoom(scene) {
  const kit = new Kit();
  addFloor(kit);
  addWalls(kit);
  addWindow(kit);
  addCurtains(kit);
  addRug(kit);
  const layout = addDecor(kit);
  const bulbs = addStringLights(kit);

  const geometry = kit.build();
  const mesh = new THREE.Mesh(geometry, toonMaterial());
  mesh.add(new THREE.Mesh(geometry, outlineMaterial(0.022)));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh, bulbs.mesh);
  return { ...layout, bulbs };
}
