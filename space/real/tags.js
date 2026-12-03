// Number signs that stand on the real objects: light digits with a dark rim, kept just under the bloom
// threshold so they stay crisp.
import * as THREE from 'three';
import { textTexture } from '../../core/viz/kit-helpers.js';

export const INK = { count: '#ffffff', ask: '#ff7aa8', total: '#ffe45c' };
const RIM = '#2a0f70';
const DIM = '#e2e2e2';

const materials = new Map();

function material(text, colour) {
  const key = `${text}:${colour}`;
  if (!materials.has(key)) {
    materials.set(key, new THREE.SpriteMaterial({
      map: textTexture(text, colour, RIM), color: DIM, depthTest: false, depthWrite: false, transparent: true,
    }));
  }
  return materials.get(key);
}

/** A camera-facing sign `size` units tall, drawn over the objects. */
export function sign(text, colour, size) {
  const surface = material(String(text), colour);
  const sprite = new THREE.Sprite(surface);
  const { width, height } = surface.map.image;
  sprite.scale.set((size * width) / height, size, 1);
  sprite.renderOrder = 10;
  return sprite;
}
