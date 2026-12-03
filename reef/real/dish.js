// The two halves of an open clam that things are shared into: a flat scalloped dish with ribs fanning
// out from the hinge at the back, and the other half standing open behind it.
import * as THREE from 'three';
import { shellGeometry } from '../clam.js';

const THICK = 0.1;
const POINTS = 96;
const SCALLOPS = 14;
// How far from an ellipse towards a rectangle: a grid of things must fit inside.
const SQUARENESS = 4;
const RIB_SHADE = 0.7;

const corner = (value) => Math.sign(value) * Math.abs(value) ** (2 / SQUARENESS);

/** A w x d dish, its top at y = THICK / 2, white and ribbed so an instance colour tints it. */
export function dishGeometry(w, d) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= POINTS; i++) {
    const a = (i / POINTS) * Math.PI * 2;
    const bump = 1.02 + 0.05 * Math.abs(Math.sin((a * SCALLOPS) / 2));
    const x = corner(Math.cos(a)) * (w / 2) * bump;
    const y = corner(Math.sin(a)) * (d / 2) * bump;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const flat = new THREE.ExtrudeGeometry(shape, { depth: THICK, bevelEnabled: false });
  const geometry = flat.rotateX(-Math.PI / 2).translate(0, -THICK / 2, 0);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, 0.5 - pos.getZ(i) / d);
  return geometry;
}

export function ribTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = `rgba(0, 0, 0, ${1 - RIB_SHADE})`;
  ctx.lineWidth = 5;
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(64, 4);
    ctx.lineTo(64 + i * 24, 140);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Poses `dummy` as the open upper half behind a dish `w` wide whose back edge is at (x, z). */
export function poseLid(dummy, x, z, w) {
  dummy.position.set(x, 0.06, z);
  dummy.rotation.set(-1.85, 0, 0);
  dummy.scale.set(w * 0.52, 0.5, 0.5);
  dummy.updateMatrix();
}

export const lidGeometry = shellGeometry(1);
