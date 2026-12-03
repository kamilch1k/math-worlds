// A repeating grain for the ground (colour and bumps in one): speckles, small pits, wind ripples.
import * as THREE from 'three';
import { seeded } from '../random.js';
import { canvasTexture } from './parts.js';

const SIZE = 256;
const BASE = 218;

// Value noise that repeats every `cells` across the picture, so the tiles meet.
function tiled(random, cells) {
  const table = Float32Array.from({ length: cells * cells }, () => random() * 2 - 1);
  const at = (x, y) => table[(y % cells) * cells + (x % cells)];
  return (u, v) => {
    const x = u * cells;
    const y = v * cells;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = THREE.MathUtils.smoothstep(x - ix, 0, 1);
    const fy = THREE.MathUtils.smoothstep(y - iy, 0, 1);
    const near = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * fx;
    const far = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * fx;
    return near + (far - near) * fy;
  };
}

// A little hollow with a bright rim, drawn again past the edges so it wraps round.
function pit(g, x, y, radius) {
  for (const dx of [-SIZE, 0, SIZE]) {
    for (const dy of [-SIZE, 0, SIZE]) {
      const fill = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, radius);
      fill.addColorStop(0, 'rgba(60,60,60,0.55)');
      fill.addColorStop(0.65, 'rgba(110,110,110,0.35)');
      fill.addColorStop(0.82, 'rgba(255,255,255,0.45)');
      fill.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = fill;
      g.fillRect(x + dx - radius, y + dy - radius, radius * 2, radius * 2);
    }
  }
}

export function grainTexture({ seed = 2, speckle = 40, pits = 0, ripples = 0, repeat = 38 } = {}) {
  const random = seeded(seed);
  const coarse = tiled(random, 8);
  const mid = tiled(random, 32);
  const fine = tiled(random, 128);
  const texture = canvasTexture(SIZE, SIZE, (g) => {
    const image = g.createImageData(SIZE, SIZE);
    for (let y = 0; y < SIZE; y += 1) {
      for (let x = 0; x < SIZE; x += 1) {
        const u = x / SIZE;
        const v = y / SIZE;
        let tone = BASE + (coarse(u, v) * 0.45 + mid(u, v) * 0.35 + fine(u, v) * 0.5) * speckle;
        if (ripples) tone += Math.sin((v * 14 + coarse(u, v) * 1.4) * Math.PI * 2) * ripples;
        image.data.set([tone, tone, tone, 255], (y * SIZE + x) * 4);
      }
    }
    g.putImageData(image, 0, 0);
    for (let i = 0; i < pits; i += 1) pit(g, random() * SIZE, random() * SIZE, 2 + random() ** 3 * 22);
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.anisotropy = 4;
  return texture;
}
