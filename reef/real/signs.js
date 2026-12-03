// Number buoys that stand on a real object: camera-facing pills drawn over everything.
import * as THREE from 'three';
import { canvasTexture, easeOutBack } from '../util.js';

const TEX_H = 128;
const FONT = '900 100px Nunito, system-ui, sans-serif';
const PAD = 22;
const BORDER = 10;
const POP_TIME = 0.3;
const STYLES = {
  total: { fill: '#063a4c', edge: '#9fd8dc', ink: '#e8ffff' },
  answer: { fill: '#f2a900', edge: '#5c3300', ink: '#1e1000', scale: 1.25 },
  ask: { fill: '#5a1fc0', edge: '#cdb4ff', ink: '#f4eeff' },
  side: { fill: '#6b3f14', edge: '#dcb87c', ink: '#fff0d0' },
  more: { fill: '#b3261a', edge: '#ffc2b8', ink: '#fff0ee' },
};

const materials = new Map();

function paintPill(ctx, w, h, text, { fill, edge, ink }) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = edge;
  ctx.lineWidth = BORDER;
  ctx.beginPath();
  ctx.roundRect(BORDER / 2, BORDER / 2, w - BORDER, h - BORDER, (h - BORDER) / 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ink;
  ctx.fillText(text, w / 2, h / 2 + 6);
}

function materialFor(text, style) {
  const key = `${style}:${text}`;
  if (!materials.has(key)) {
    const measure = document.createElement('canvas').getContext('2d');
    measure.font = FONT;
    const width = Math.max(TEX_H, Math.ceil(measure.measureText(text).width) + 2 * PAD);
    const map = canvasTexture(width, TEX_H, (ctx, w, h) => paintPill(ctx, w, h, text, STYLES[style]));
    materials.set(key, new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false, transparent: true, fog: false }));
  }
  return materials.get(key);
}

/**
 * One buoy at `position` (in the parent's space). anchor: 0 grows to the right of the point, 0.5 is centred,
 * 1 grows to the left. show() with what it already says does not pop again.
 */
export function createSign(parent, height, anchor = 0.5) {
  const sprite = new THREE.Sprite();
  sprite.center.set(anchor, 0.5);
  sprite.renderOrder = 10;
  sprite.visible = false;
  parent.add(sprite);
  let key = '';
  let size = height;
  let age = 0;

  return {
    position: sprite.position,
    show(text, style = 'total') {
      const next = `${style}:${text}`;
      if (sprite.visible && key === next) return;
      key = next;
      age = 0;
      sprite.material = materialFor(String(text), style);
      size = height * (STYLES[style].scale ?? 1);
      sprite.visible = true;
    },
    hide() {
      sprite.visible = false;
    },
    update(dt) {
      if (!sprite.visible) return;
      age += dt;
      const s = size * Math.max(0.01, easeOutBack(age / POP_TIME));
      const { width, height: tall } = sprite.material.map.image;
      sprite.scale.set((s * width) / tall, s, 1);
    },
  };
}
