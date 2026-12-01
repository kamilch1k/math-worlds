import { BoxGeometry, Color, ConeGeometry, Mesh } from 'three';
import { Picture, POP } from './picture.js';
import { colourMaterial, numberSprite } from './kit-helpers.js';
import { popOut } from './tween.js';

// Shared by the pictures drawn on a scale (number line, thermometer, coordinates, area grid).
export const INK = '#2b3145';
export const FADED_INK = '#8a93a8';
// Below zero is cold and blue, above zero warm; the inks are darker so numbers read on the white backdrop.
export const COOL = '#5aa9ff';
export const WARM = '#ff8a5c';
const COOL_INK = '#1f62d0';
const WARM_INK = '#d0432a';
const MINUS = '−';
// Pale versions of COOL and WARM for backgrounds: this far towards white.
const PALE = 0.62;
const white = new Color('#ffffff');
const TEXT_SHADE = 0.72;
export const LABEL_STEPS = [1, 2, 5, 10, 20, 50, 100];
// Bars are this much deeper (towards the camera) than they are thick.
const BAR_DEPTH = 1.6;
// A number sprite has this much empty canvas on each side, as a share of its height (TEXT_PAD / height).
const SPRITE_PAD = 0.15;
const AXIS = { thickness: 0.13, arrow: 0.5 };

export const signedText = (n) => (n < 0 ? `${MINUS}${-n}` : String(n));
export const changeText = (n) => (n < 0 ? `${MINUS}${-n}` : `+${n}`);

export function inkFor(n) {
  if (n < 0) return COOL_INK;
  return n > 0 ? WARM_INK : INK;
}

export const paleOf = (colour) => `#${new Color(colour).lerp(white, PALE).getHexString()}`;
// Tints are made for objects; text in a tint reads better a little darker.
export const inkOf = (colour) => `#${new Color(colour).multiplyScalar(TEXT_SHADE).getHexString()}`;

// How wide the drawn text of a label is, per unit of label size.
export function textWidth(text) {
  return numberSprite(text, INK).scale.x - 2 * SPRITE_PAD;
}

// Label every `step` numbers, so that fewer than `most` labels share the span.
export function labelStep(span, most) {
  return LABEL_STEPS.find((step) => span / step < most) ?? LABEL_STEPS[LABEL_STEPS.length - 1];
}

const unitBox = new BoxGeometry(1, 1, 1);
const arrowCone = new ConeGeometry(0.5, 1, 20);

/** A Picture with bars, arrows, aligned labels and label sets that change by diffing. */
export class ScalePicture extends Picture {
  add(obj, z = obj.position.z) {
    obj.position.z = z;
    this.inner.add(obj);
    return obj;
  }

  // A straight bar from (x1, y1) to (x2, y2): ticks, axes, outline edges.
  bar(material, x1, y1, x2, y2, thickness, z = 0) {
    const mesh = new Mesh(unitBox, material);
    mesh.scale.set(Math.hypot(x2 - x1, y2 - y1) + thickness, thickness, thickness * BAR_DEPTH);
    mesh.rotation.z = Math.atan2(y2 - y1, x2 - x1);
    mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2, z);
    return this.add(mesh);
  }

  // A flat box covering minX..maxX, minY..maxY: backgrounds and bands.
  panel(material, minX, minY, maxX, maxY, depth, z = 0) {
    const mesh = new Mesh(unitBox, material);
    mesh.scale.set(maxX - minX, maxY - minY, depth);
    mesh.position.set((minX + maxX) / 2, (minY + maxY) / 2, z);
    return this.add(mesh);
  }

  // A cone of `size` with its tip at (x, y), pointing along `angle`.
  arrow(material, x, y, angle, size, z = 0) {
    const mesh = new Mesh(arrowCone, material);
    mesh.scale.setScalar(size);
    mesh.rotation.z = angle - Math.PI / 2;
    mesh.position.set(x - (Math.cos(angle) * size) / 2, y - (Math.sin(angle) * size) / 2, z);
    return this.add(mesh);
  }

  /**
   * An axis for the numbers min..max, `at(n)` giving the point of number n: the part below zero
   * cool, the part above warm, an arrow past the plus end. Returns the meshes.
   */
  signedAxis(min, max, at, overhang, z = 0) {
    const start = at(min - overhang);
    const end = at(max + overhang);
    const zero = at(Math.min(max + overhang, Math.max(min - overhang, 0)));
    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    const parts = [];
    if (min < 0) parts.push(this.bar(colourMaterial(COOL), start.x, start.y, zero.x, zero.y, AXIS.thickness, z));
    if (max > 0) parts.push(this.bar(colourMaterial(WARM), zero.x, zero.y, end.x, end.y, AXIS.thickness, z));
    const tip = { x: end.x + Math.cos(angle) * AXIS.arrow, y: end.y + Math.sin(angle) * AXIS.arrow };
    parts.push(this.arrow(colourMaterial(max > 0 ? WARM : COOL), tip.x, tip.y, angle, AXIS.arrow, z));
    return parts;
  }

  // A label whose left edge (align 1) or right edge (align -1) is at x; align 0 centres it.
  alignedLabel(text, colour, x, y, size, align, delay = 0, z = 0.8) {
    const holder = this.label(text, colour, x, y, size, delay, z);
    holder.position.x += align * (holder.children[0].scale.x / 2 - SPRITE_PAD) * size;
    return holder;
  }

  /**
   * Keeps a set of labels in step with `entries` ([{ text, colour, x, y, size, align? }]):
   * labels no longer wanted pop out, new ones pop in after `delay`, unchanged ones stay.
   */
  syncLabels(set, entries, delay = 0) {
    const wanted = new Map(entries.map((entry) => [`${entry.text}|${entry.colour}|${entry.x}|${entry.y}|${entry.size}`, entry]));
    for (const [key, holder] of set) {
      if (wanted.has(key)) continue;
      popOut(this.tweens, holder, POP / 2);
      set.delete(key);
    }
    for (const [key, entry] of wanted) {
      if (!set.has(key)) set.set(key, this.alignedLabel(entry.text, entry.colour, entry.x, entry.y, entry.size, entry.align ?? 0, delay));
    }
  }

  // Removes objects with a quick pop; for pieces a morph no longer needs.
  drop(objects, delay = 0) {
    for (const obj of objects) if (obj) popOut(this.tweens, obj, POP / 2, delay);
  }
}
