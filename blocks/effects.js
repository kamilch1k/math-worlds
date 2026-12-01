import * as THREE from 'three';
import { MOTION } from './particles.js';
import { tunes } from './sounds.js';
import { PLAY_AZ } from './camera.js';
import { WATER_Y } from './layout.js';

const MAX_ROCKETS = 8;
const SPARKS_PER_BURST = 80;
// Just enough over 1 to bloom while each burst keeps its colour.
const SPARK_BOOST = 1.25;
const LAUNCH_GAP = 0.35;
const BUBBLE_TIME = 1.8;
// The bubble floats beside the head; the wobbling block sits on top of it.
const BUBBLE_SIDE = 1.1;
const FIREFLY_RATE = 7;
const FIREWORK_COLORS = ['#ff5a7a', '#ffd447', '#4fe6ff', '#7cff7a', '#c77dff', '#ff9f43'].map((hex) => new THREE.Color(hex));
const CONFETTI = ['#ff5a5a', '#ffd447', '#4dc3ff', '#6ee06e', '#c77dff', '#ff9f43'].map((hex) => new THREE.Color(hex));
const FIREFLY = new THREE.Color('#fff2a0');
const TRAIL = new THREE.Color('#ffe2b0');

// A white pixel speech bubble with an orange question mark, 16x16.
function bubbleSprite() {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  const rows = [
    '..oooooooooooo..',
    '.owwwwwwwwwwwwo.',
    'owwwwwqqqqwwwwwo',
    'owwwwqqwwqqwwwwo',
    'owwwwwwwwqqwwwwo',
    'owwwwwwwqqwwwwwo',
    'owwwwwwqqwwwwwwo',
    'owwwwwwqqwwwwwwo',
    'owwwwwwwwwwwwwwo',
    'owwwwwwqqwwwwwwo',
    '.owwwwwwwwwwwwo.',
    '..oooowwoooooo..',
    '......owo.......',
    '.......oo.......',
  ];
  const colors = { o: '#5a3a24', w: '#fffaf0', q: '#ff8a2a' };
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (!colors[ch]) return;
      ctx.fillStyle = colors[ch];
      ctx.fillRect(x, y + 1, 1, 1);
    });
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  // Slightly grey so the white bubble stays under the bloom threshold.
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color: 0xdedede, transparent: true, depthTest: false }));
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Fireworks, the puzzled bubble, and the round-end fireflies and confetti (unlit, so it stays bright at dusk). */
export function createEffects(scene, glow, area, onBoom) {
  const rockets = Array.from({ length: MAX_ROCKETS }, () => ({ live: false, delay: 0, pos: new THREE.Vector3(), vel: new THREE.Vector3(), a: null, b: null }));
  const bubble = bubbleSprite();
  bubble.visible = false;
  bubble.renderOrder = 10;
  scene.add(bubble);
  const bubbleAt = new THREE.Vector3();
  let bubbleT = BUBBLE_TIME;
  let fireflies = false;
  let fireflyDebt = 0;

  function launch(rocket, delay) {
    // Launch from the beaches left and right of the house so the bursts frame it.
    const side = rockets.indexOf(rocket) % 2 ? 1 : -1;
    const angle = PLAY_AZ + side * (1.1 + Math.random() * 0.7);
    const radius = 9 + Math.random() * 2;
    rocket.live = true;
    rocket.delay = delay;
    rocket.pos.set(area.x + Math.sin(angle) * radius, WATER_Y + 0.5, area.z + Math.cos(angle) * radius);
    rocket.vel.set(-Math.sin(angle) * 1.2, 12 + Math.random() * 2.5, -Math.cos(angle) * 1.2);
    rocket.a = pick(FIREWORK_COLORS);
    rocket.b = pick(FIREWORK_COLORS);
    tunes.rocket(delay);
  }

  function explode(rocket) {
    rocket.live = false;
    const { x, y, z } = rocket.pos;
    for (let i = 0; i < SPARKS_PER_BURST; i++) {
      const u = Math.random() * 2 - 1;
      const phi = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const speed = 6 + Math.random() * 1.5;
      glow.emit(x, y, z, Math.cos(phi) * s * speed, u * speed, Math.sin(phi) * s * speed,
        i % 2 ? rocket.a : rocket.b, 1.1 + Math.random() * 0.5, 0.2 + Math.random() * 0.08, MOTION.spark, SPARK_BOOST);
    }
    tunes.burst(0);
    onBoom();
  }

  function updateRockets(dt) {
    for (const rocket of rockets) {
      if (!rocket.live) continue;
      if (rocket.delay > 0) {
        rocket.delay -= dt;
        continue;
      }
      rocket.vel.y -= 9 * dt;
      rocket.pos.addScaledVector(rocket.vel, dt);
      glow.emit(rocket.pos.x, rocket.pos.y, rocket.pos.z, (Math.random() - 0.5) * 0.6, -1, (Math.random() - 0.5) * 0.6, TRAIL, 0.45, 0.16, MOTION.trail, 1.6);
      if (rocket.vel.y < 2.5) explode(rocket);
    }
  }

  function updateBubble(dt, time) {
    if (bubbleT >= BUBBLE_TIME) return;
    bubbleT += dt;
    const p = bubbleT / BUBBLE_TIME;
    const pop = p < 0.15 ? Math.sin((p / 0.15) * Math.PI * 0.75) * 1.25 : 1;
    const size = 0.95 * pop * (p > 0.85 ? (1 - p) / 0.15 : 1);
    bubble.scale.set(size, size, 1);
    bubble.position.set(bubbleAt.x + BUBBLE_SIDE, bubbleAt.y + Math.sin(time * 5) * 0.08 + p * 0.3, bubbleAt.z);
    bubble.visible = p < 1;
  }

  function updateFireflies(dt) {
    if (!fireflies) return;
    fireflyDebt += dt * FIREFLY_RATE;
    while (fireflyDebt >= 1) {
      fireflyDebt -= 1;
      glow.emit(
        area.x + (Math.random() - 0.5) * 16, area.y + Math.random() * 5, area.z + (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 0.6, (Math.random() - 0.2) * 0.4, (Math.random() - 0.5) * 0.6,
        FIREFLY, 2.4 + Math.random(), 0.1, MOTION.firefly, 3,
      );
    }
  }

  return {
    fireworks(count) {
      let delay = 0;
      for (const rocket of rockets) {
        if (count <= 0) break;
        if (rocket.live) continue;
        launch(rocket, delay);
        delay += LAUNCH_GAP;
        count--;
      }
    },
    puzzled(at) {
      bubbleAt.copy(at);
      bubbleT = 0;
    },
    celebrate() {
      fireflies = true;
      bubbleT = BUBBLE_TIME;
      bubble.visible = false;
      for (let i = 0; i < 160; i++) {
        glow.emit(area.x + (Math.random() - 0.5) * 14, area.y + 11 + Math.random() * 4, area.z + (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 2, -Math.random(), (Math.random() - 0.5) * 2, pick(CONFETTI), 2.6 + Math.random(), 0.18, MOTION.confetti);
      }
    },
    calm() {
      fireflies = false;
    },
    update(dt, time) {
      updateRockets(dt);
      updateBubble(dt, time);
      updateFireflies(dt);
    },
  };
}
