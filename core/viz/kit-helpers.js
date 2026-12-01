import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Gap between neighbouring slices, so the cuts show.
const SLICE_GAP = 0.05;
const BEVEL = 0.05;
const ARC_POINTS = 64;
const BAR_DEPTH = 0.6;
const BAR_ROUND = 0.12;
const TEXT_PX = 112;
const TEXT_PAD = 24;
const OUTLINE_PX = 18;
const FONT = `800 ${TEXT_PX}px Rubik, "Arial Rounded MT Bold", system-ui, sans-serif`;

// Kits ask for the same pieces again and again; geometry, textures and sprite materials are shared.
const cache = new Map();

function cached(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}

// Angle where slice i of d starts; slices go clockwise from 12 o'clock like a clock face.
export function sliceStartAngle(i, d) {
  return Math.PI / 2 - (i * 2 * Math.PI) / d;
}

/**
 * Slice i of a round whole cut into d, standing in the XY plane facing the camera,
 * built in whole coordinates (the whole's centre is the origin), `height` thick along z.
 */
export function wedgeGeometry(i, d, radius = 1.6, height = 0.4) {
  return cached(`wedge:${i}:${d}:${radius}:${height}`, () => {
    const span = (2 * Math.PI) / d;
    const start = sliceStartAngle(i, d);
    const mid = start - span / 2;
    const gap = d > 1 ? SLICE_GAP : 0;
    const ox = Math.cos(mid) * gap;
    const oy = Math.sin(mid) * gap;
    const shape = new THREE.Shape();
    const points = Math.max(4, Math.ceil(ARC_POINTS / d));
    const r = radius - BEVEL;
    if (d > 1) shape.moveTo(ox, oy);
    for (let p = 0; p <= points; p++) {
      const a = start - (span * p) / points;
      const x = ox + Math.cos(a) * r;
      const y = oy + Math.sin(a) * r;
      if (p === 0 && d === 1) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: height - 2 * BEVEL,
      bevelEnabled: true,
      bevelSize: BEVEL,
      bevelThickness: BEVEL,
      bevelSegments: 2,
      curveSegments: 1,
    });
    geometry.translate(0, 0, -height / 2 + BEVEL);
    geometry.computeVertexNormals();
    return geometry;
  });
}

/** Piece i of a strip `length` long cut into d, in whole coordinates (the strip's centre is the origin). */
export function barGeometry(i, d, length = 4.4, height = 1) {
  return cached(`bar:${i}:${d}:${length}:${height}`, () => {
    const piece = length / d;
    const width = piece - (d > 1 ? 2 * SLICE_GAP : 0);
    const geometry = new RoundedBoxGeometry(width, height, BAR_DEPTH, 2, Math.min(BAR_ROUND, width / 4));
    geometry.translate(-length / 2 + piece * (i + 0.5), 0, 0);
    return geometry;
  });
}

function cssColour(colour) {
  return `#${new THREE.Color(colour).getHexString()}`;
}

/** Canvas texture with bold outlined text; also used for faces such as the mystery box's "?". */
export function textTexture(text, colour, outline = '#ffffff') {
  return cached(`text:${text}:${cssColour(colour)}:${cssColour(outline)}`, () => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx.font = FONT;
    const width = Math.ceil(ctx.measureText(text).width) + 2 * TEXT_PAD;
    canvas.width = width;
    canvas.height = TEXT_PX + 2 * TEXT_PAD;
    ctx.font = FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = OUTLINE_PX;
    ctx.strokeStyle = cssColour(outline);
    const x = width / 2;
    const y = canvas.height / 2 + TEXT_PX * 0.04;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = cssColour(colour);
    ctx.fillText(text, x, y);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  });
}

/** A camera-facing number (or any short text) one world unit tall, drawn over the objects. */
export function numberSprite(text, colour) {
  const label = String(text);
  const material = cached(`sprite:${label}:${cssColour(colour)}`, () => new THREE.SpriteMaterial({
    map: textTexture(label, colour),
    depthTest: false,
    depthWrite: false,
    transparent: true,
  }));
  const sprite = new THREE.Sprite(material);
  const image = material.map.image;
  sprite.scale.set(image.width / image.height, 1, 1);
  sprite.renderOrder = 10;
  return sprite;
}

/** A plain lit material in any colour, or an unlit glowing one; shared by every picture that asks. */
export function colourMaterial(colour, glow = false) {
  return cached(`material:${cssColour(colour)}:${glow}`, () => (glow
    ? new THREE.MeshBasicMaterial({ color: colour })
    : new THREE.MeshStandardMaterial({ color: colour, roughness: 0.55, metalness: 0 })));
}
