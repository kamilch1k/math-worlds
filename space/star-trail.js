import * as THREE from 'three';
import { makeStarGeometry } from './shapes.js';
import { glowPalette } from './particles.js';
import { ROCKET_POINTS } from './rocket.js';
import { sounds } from './sounds.js';
import { bezier, easeOutBack, smooth, rand } from './motion.js';

const MAX_STARS = 90;
const TINTS = glowPalette(['#ffe27a', '#7ff6ff', '#ff9ad5', '#b69bff', '#9dffb0', '#ffb36b'], 1.7);
const BURSTS = ['ring', 'sphere', 'fountain'];
const AHEAD = new THREE.Vector3(1.9, 0.3, 0);
const APPEAR = 0.32;
const FLY = 0.95;
const CATCH_SCALE = 1.1;
const REST_SCALE = 0.42;
const BIG_SCALE = 0.64;
const TRAIL = { x0: -6.3, step: 0.52, perRow: 24, y: -3.35, z: -1.4, rowDrop: 0.62 };
const ARC = { radius: 8.4, z: -2.5, from: 2.95, to: 0.19 };

function trailSlot(index, out) {
  const row = Math.floor(index / TRAIL.perRow);
  const col = index % TRAIL.perRow;
  return out.set(
    TRAIL.x0 + col * TRAIL.step + row * TRAIL.step * 0.5,
    TRAIL.y - row * TRAIL.rowDrop + Math.sin(col * 0.75 + row) * 0.28,
    TRAIL.z - row * 0.8,
  );
}

const dummy = new THREE.Object3D();
const lift = new THREE.Vector3(0, 3.2, 1.2);

/**
 * Collected stars: each one pops up in front of the rocket, gets caught in a burst,
 * then flies to its place in a glowing constellation trail.
 */
export function createStarTrail(scene, particles, rocket) {
  const mesh = new THREE.InstancedMesh(makeStarGeometry(0.5, 0.23, 0.12), new THREE.MeshBasicMaterial({ color: '#ffffff' }), MAX_STARS);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const linePositions = new Float32Array(MAX_STARS * 6);
  const lineGeometry = new THREE.BufferGeometry();
  lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3).setUsage(THREE.DynamicDrawUsage));
  lineGeometry.setDrawRange(0, 0);
  const lines = new THREE.LineSegments(lineGeometry, new THREE.LineBasicMaterial({
    color: new THREE.Color('#9fd8ff').multiplyScalar(1.4), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  lines.frustumCulled = false;
  scene.add(mesh, lines);

  const stars = [];
  let quiet = false;

  function landStar(star, index) {
    star.phase = 'rest';
    particles.burst('ring', star.pos, [star.tint], 10, 1.6, 0.16, 0.5);
    if (quiet) return;
    sounds.star(index);
    trail.onLanded?.(index + 1);
  }

  function catchStar(star, index) {
    star.phase = 'fly';
    star.t = 0;
    star.from.copy(star.pos);
    star.ctrl.lerpVectors(star.pos, star.to, 0.5).add(lift);
    const big = Math.min(60, 24 + index * 2);
    particles.burst(BURSTS[index % BURSTS.length], star.pos, [star.tint, TINTS[(index + 2) % TINTS.length]], big, 4.5, 0.3, 0.9);
  }

  function updateStar(star, index, dt, time) {
    const restScale = star.big ? BIG_SCALE : REST_SCALE;
    let scale = restScale;
    if (star.phase === 'appear') {
      star.t += dt;
      scale = easeOutBack(star.t / APPEAR) * CATCH_SCALE;
      star.spin += dt * 9;
      if (star.t >= APPEAR) catchStar(star, index);
    } else if (star.phase === 'fly') {
      star.t += dt / FLY;
      const e = smooth(star.t);
      bezier(star.pos, star.from, star.ctrl, star.to, e);
      scale = CATCH_SCALE + (restScale - CATCH_SCALE) * e;
      star.spin += dt * 7 * (1 - e);
      if (star.t >= 1) landStar(star, index);
    } else {
      star.pos.copy(star.to);
      scale = restScale * (1 + 0.14 * Math.sin(time * 3 + index * 1.3));
    }
    dummy.position.copy(star.pos);
    dummy.rotation.set(0, Math.sin(time * 1.4 + index) * 0.5, star.spin);
    dummy.scale.setScalar(Math.max(0.001, scale));
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  }

  function updateLines() {
    let segments = 0;
    for (let i = 0; i + 1 < stars.length; i++) {
      if (stars[i].phase !== 'rest' || stars[i + 1].phase !== 'rest') continue;
      stars[i].pos.toArray(linePositions, segments * 6);
      stars[i + 1].pos.toArray(linePositions, segments * 6 + 3);
      segments += 1;
    }
    lineGeometry.setDrawRange(0, segments * 2);
    lineGeometry.attributes.position.needsUpdate = true;
  }

  const trail = {
    onLanded: null,
    get count() {
      return stars.length;
    },
    // Adds a star in front of the rocket; returns the new total.
    collect() {
      const index = stars.length;
      if (index >= MAX_STARS) return index;
      const tint = TINTS[index % TINTS.length];
      const pos = rocket.pointToWorld(new THREE.Vector3(), ROCKET_POINTS.nose).add(AHEAD);
      stars.push({ phase: 'appear', t: 0, spin: rand(0, 6), pos, from: new THREE.Vector3(), ctrl: new THREE.Vector3(), to: trailSlot(index, new THREE.Vector3()), tint, big: (index + 1) % 5 === 0 });
      mesh.count = stars.length;
      mesh.setColorAt(index, tint);
      mesh.instanceColor.needsUpdate = true;
      return stars.length;
    },
    // Sends every star to a wide arch over the landing planet (round end).
    arrangeArc(center) {
      quiet = true;
      const n = stars.length;
      stars.forEach((star, i) => {
        const a = n === 1 ? Math.PI / 2 : ARC.from + ((ARC.to - ARC.from) * i) / (n - 1);
        star.to.set(center.x + Math.cos(a) * ARC.radius, center.y + Math.sin(a) * ARC.radius, ARC.z);
        if (star.phase !== 'rest') return;
        star.phase = 'fly';
        star.t = -i * 0.03;
        star.from.copy(star.pos);
        star.ctrl.lerpVectors(star.pos, star.to, 0.5).add(lift);
      });
    },
    clear() {
      stars.length = 0;
      mesh.count = 0;
      quiet = false;
      lineGeometry.setDrawRange(0, 0);
    },
    update(dt, time) {
      for (let i = 0; i < stars.length; i++) updateStar(stars[i], i, dt, time);
      mesh.instanceMatrix.needsUpdate = true;
      updateLines();
    },
  };
  return trail;
}
