// The instruments: the big thermometer and the scales, with the things that can lie on them.
import * as THREE from 'three';
import { part, rod, solid, glowing, canvasTexture } from './parts.js';

const metal = solid('#c9ced8', { roughness: 0.35, metalness: 0.7 });
const white = solid('#f4f4f0');
const black = solid('#2a2c33', { roughness: 0.9 });

const TUBE = 1.9;
// The scale of the picture: from the coldest to the hottest place visited.
const COLDEST = -220;
const HOTTEST = 500;

const level = (value) => THREE.MathUtils.clamp((value - COLDEST) / (HOTTEST - COLDEST), 0.05, 0.97);
const heightOf = (value) => 0.45 + level(value) * TUBE;

/** set(value) pours to a temperature; compare(other) marks a second one and the gap between. */
export function thermometer() {
  const group = new THREE.Group();
  part(group, new THREE.BoxGeometry(0.62, TUBE + 0.75, 0.08), white, 0, TUBE / 2 + 0.3, -0.1);
  for (let i = 0; i <= 12; i += 1) {
    part(group, new THREE.BoxGeometry(i % 3 ? 0.1 : 0.17, 0.018, 0.02), black, 0.2, 0.45 + (TUBE * i) / 12, -0.05);
  }
  const glass = solid('#dff6ff', { transparent: true, opacity: 0.28, roughness: 0.05 });
  part(group, new THREE.CylinderGeometry(0.1, 0.1, TUBE + 0.1, 20, 1, true), glass, 0, 0.45 + TUBE / 2, 0.02).castShadow = false;
  const liquid = new THREE.MeshStandardMaterial({ roughness: 0.3, emissiveIntensity: 0.55 });
  part(group, new THREE.SphereGeometry(0.17, 20, 16), liquid, 0, 0.34, 0.02);
  const column = part(group, new THREE.CylinderGeometry(0.065, 0.065, 1, 16).translate(0, 0.5, 0), liquid, 0, 0.4, 0.02);

  const gold = glowing('#ffd23f', 0.9);
  const mark = part(group, new THREE.TorusGeometry(0.13, 0.025, 8, 28).rotateX(Math.PI / 2), gold, 0, 0, 0.02);
  const gap = new THREE.Group();
  part(gap, new THREE.BoxGeometry(0.04, 1, 0.04).translate(0, 0.5, 0), gold);
  const ends = [0, 1].map(() => part(group, new THREE.BoxGeometry(0.22, 0.035, 0.04), gold));
  group.add(gap);

  let goal = 0.5;
  let now = 0.05;
  let from = 0;
  let to = 0;
  let grown = 0;

  function showGap(shown) {
    for (const node of [mark, gap, ...ends]) node.visible = shown;
  }

  return {
    group,
    top: TUBE + 0.75,
    heightOf,
    set(value) {
      goal = level(value);
      now = 0.05;
      from = heightOf(value);
      const colour = value > 0 ? '#ff3b2f' : '#2f8dff';
      liquid.color.set(colour);
      liquid.emissive.set(colour);
      showGap(false);
    },
    compare(other) {
      to = heightOf(other);
      grown = 0;
      mark.position.y = to;
      ends[0].position.set(0.45, from, 0.02);
      ends[1].position.set(0.45, to, 0.02);
      gap.position.set(0.45, from, 0.02);
      showGap(true);
    },
    update(dt) {
      now += (goal - now) * Math.min(1, dt * 2.2);
      column.scale.y = now * TUBE + 0.05;
      if (!gap.visible) return;
      grown = Math.min(1, grown + dt * 1.2);
      const length = (to - from) * grown;
      gap.scale.y = Math.max(0.001, Math.abs(length));
      gap.position.y = from + Math.min(0, length);
    },
  };
}

function dog() {
  const group = new THREE.Group();
  const fur = solid('#c98a4a');
  const dark = solid('#7a4a28');
  part(group, new THREE.CapsuleGeometry(0.19, 0.42, 6, 14).rotateZ(Math.PI / 2), fur, 0, 0.42, 0);
  part(group, new THREE.SphereGeometry(0.2, 18, 14), fur, 0.36, 0.7, 0.06);
  part(group, new THREE.SphereGeometry(0.1, 12, 10), solid('#e8b983'), 0.45, 0.65, 0.19).scale.z = 1.3;
  part(group, new THREE.SphereGeometry(0.035, 8, 8), black, 0.49, 0.67, 0.31);
  for (const side of [-1, 1]) {
    part(group, new THREE.SphereGeometry(0.03, 8, 8), black, 0.39 + side * 0.08, 0.76, 0.22);
    part(group, new THREE.CapsuleGeometry(0.055, 0.14, 4, 8), dark, 0.36 + side * 0.17, 0.74, 0.04).rotation.z = side * 0.4;
    for (const x of [-0.22, 0.22]) rod(group, [x, 0.35, side * 0.1], [x, 0.04, side * 0.1], 0.055, fur);
  }
  rod(group, [-0.38, 0.48, 0], [-0.55, 0.78, 0], 0.04, dark);
  return group;
}

function backpack() {
  const group = new THREE.Group();
  const cloth = solid('#2f8f5b');
  part(group, new THREE.CapsuleGeometry(0.28, 0.24, 6, 18), cloth, 0, 0.5, 0).scale.set(1.15, 1, 0.75);
  part(group, new THREE.BoxGeometry(0.42, 0.26, 0.1), solid('#ffb340'), 0, 0.38, 0.22);
  part(group, new THREE.TorusGeometry(0.12, 0.03, 8, 20, Math.PI), black, 0, 0.88, 0);
  return group;
}

function stone() {
  const group = new THREE.Group();
  part(group, new THREE.DodecahedronGeometry(0.36, 0), solid('#8d8780', { flatShading: true, roughness: 1 }), 0, 0.28, 0)
    .scale.set(1.2, 0.85, 1);
  return group;
}

const ITEMS = { dog, backpack, stone };

/** Scales: set(kg) points the needle and writes the number; set(null) swings and asks "?". */
export function scales() {
  const group = new THREE.Group();
  part(group, new THREE.CylinderGeometry(0.62, 0.7, 0.16, 32), metal, 0, 0.08, 0);
  part(group, new THREE.CylinderGeometry(0.05, 0.05, 1.5, 12), metal, 0.92, 0.75, 0);
  const head = new THREE.Group();
  head.position.set(0.92, 1.75, 0);
  group.add(head);
  part(head, new THREE.CylinderGeometry(0.5, 0.5, 0.14, 40).rotateX(Math.PI / 2), metal);

  let text = '?';
  const paint = (g) => {
    g.fillStyle = '#fffdf2';
    g.beginPath();
    g.arc(128, 128, 127, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#2a2c33';
    for (let i = 0; i <= 30; i += 1) {
      const a = Math.PI * (0.75 + (i / 30) * 1.5);
      g.lineWidth = i % 5 ? 3 : 7;
      g.beginPath();
      g.moveTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118);
      g.lineTo(128 + Math.cos(a) * (i % 5 ? 105 : 96), 128 + Math.sin(a) * (i % 5 ? 105 : 96));
      g.stroke();
    }
    g.fillStyle = '#c2410c';
    g.font = `900 ${text === '?' ? 100 : 66}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 128, 182);
  };
  const face = canvasTexture(256, 256, paint);
  face.userData.owned = false;
  part(head, new THREE.CircleGeometry(0.45, 40), new THREE.MeshBasicMaterial({ map: face, color: '#c4c4c4' }), 0, 0, 0.075);
  const needle = new THREE.Group();
  needle.position.z = 0.09;
  part(needle, new THREE.BoxGeometry(0.03, 0.36, 0.01), solid('#d1301c'), 0, 0.16, 0);
  part(needle, new THREE.SphereGeometry(0.04, 12, 10), black);
  head.add(needle);

  const items = {};
  let kg = null;

  return {
    group,
    set(value) {
      kg = value;
      text = value === null ? '?' : String(value);
      paint(face.image.getContext('2d'));
      face.needsUpdate = true;
    },
    // 'dog' | 'backpack' | 'stone' on the plate, or null when the astronaut stands there.
    load(kind) {
      for (const node of Object.values(items)) node.visible = false;
      if (!kind) return;
      if (!items[kind]) {
        items[kind] = ITEMS[kind]();
        items[kind].position.y = 0.16;
        group.add(items[kind]);
      }
      items[kind].visible = true;
    },
    update(dt, time) {
      // The dial runs from 0 to 150 kg over three quarters of a turn.
      const goal = kg === null
        ? Math.sin(time * 2.1) * 1.1 + Math.sin(time * 5.3) * 0.25
        : Math.PI * 0.75 - (Math.min(kg, 150) / 150) * Math.PI * 1.5;
      needle.rotation.z += (goal - needle.rotation.z) * Math.min(1, dt * 5);
    },
  };
}

/** Two marks on a post: how high a jump goes on Earth and how high here. */
export function jumpPost() {
  const group = new THREE.Group();
  part(group, new THREE.CylinderGeometry(0.025, 0.025, 1, 8).translate(0, 0.5, 0), metal);
  const post = group.children[0];
  const bar = (colour) => part(group, new THREE.BoxGeometry(0.5, 0.045, 0.05), glowing(colour, 0.9), -0.2, 0, 0);
  const low = bar('#5fd8ff');
  const high = bar('#ffd23f');
  return {
    group,
    set(lowY, highY) {
      low.position.y = lowY;
      high.position.y = highY;
      post.scale.y = highY + 0.15;
    },
    pulse(time, on) {
      high.scale.set(1, on ? 1.6 + Math.sin(time * 7) * 0.6 : 1, 1);
    },
  };
}
