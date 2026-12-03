// The solar system set: one Sun, planets and Moon that fly from wherever they were into each
// new scene (orbits, light, year, line-up, explore, close look).
import * as THREE from 'three';
import { createBodies } from '../bodies.js';
import { ORDER } from '../catalog.js';
import { createOverlays } from './overlays.js';
import { createOrbitClock } from './layouts.js';
import { SCENES } from './scenes.js';

const TRANSITION = 1.4;

const ease = (k) => k * k * (3 - 2 * k);

// Moves round the Sun instead of straight through it.
function polarLerp(out, from, to, k) {
  const fromR = Math.hypot(from.x, from.z);
  const toR = Math.hypot(to.x, to.z);
  const fromA = fromR > 0.01 ? Math.atan2(from.x, from.z) : Math.atan2(to.x, to.z);
  const toA = toR > 0.01 ? Math.atan2(to.x, to.z) : fromA;
  const turn = THREE.MathUtils.euclideanModulo(toA - fromA + Math.PI, Math.PI * 2) - Math.PI;
  const r = THREE.MathUtils.lerp(fromR, toR, k);
  const a = fromA + turn * k;
  return out.set(Math.sin(a) * r, THREE.MathUtils.lerp(from.y, to.y, k), Math.cos(a) * r);
}

export function createSolar(stage, maps) {
  const group = new THREE.Group();
  stage.scene.add(group);
  const bodies = createBodies(group, maps);
  // Nothing stands anywhere until the first scene places it, so the first one does not fly in.
  for (const body of Object.values(bodies)) body.root.visible = false;
  const clock = createOrbitClock();
  const overlays = createOverlays(group);
  const tools = { bodies, clock, overlays, camera: stage.camera };
  const from = Object.fromEntries(ORDER.map((id) => [id, { position: new THREE.Vector3(), radius: 0, light: new THREE.Vector3() }]));
  const goal = new THREE.Vector3();
  let scene = null;
  let blend = 1;
  let yaw = 0;

  // glide: the solar system was already on screen, so the planets move from where they stand.
  function show(spec, facts, glide) {
    for (const id of ORDER) {
      const { root, light } = bodies[id];
      from[id].position.copy(root.position);
      from[id].radius = root.visible ? root.scale.x : 0;
      from[id].light.copy(light.value);
    }
    scene = SCENES[spec.kind](tools, spec, facts);
    blend = glide && from.sun.radius > 0 ? 0 : 1;
    for (const id of ORDER) bodies[id].fill.value = scene.fill;
    overlays.reset(scene.orbitsLit, scene.visible);
    if (scene.noOrbits) overlays.showOrbits(false);
    bodies.sun.star.halo(scene.sunHalo ?? 1);
    return { camera: scene.shot, labels: scene.labels, bloom: scene.bloom };
  }

  function place(id) {
    const { root, light } = bodies[id];
    const k = ease(blend);
    const wanted = scene.visible.includes(id);
    const radius = wanted ? scene.radius(id) : 0;
    if (wanted) scene.position(id, goal);
    else goal.copy(from[id].position);
    // A body appearing from nowhere grows where it belongs.
    if (from[id].radius === 0) root.position.copy(goal);
    else polarLerp(root.position, from[id].position, goal, k);
    const size = THREE.MathUtils.lerp(from[id].radius, radius, k);
    root.visible = size > 0.001;
    root.scale.setScalar(Math.max(size, 0.001));
    light.value.lerpVectors(from[id].light, scene.light(id), k);
  }

  return {
    group,
    show,
    update(dt, time, cameraYaw) {
      if (!scene) return;
      yaw = cameraYaw;
      blend = Math.min(1, blend + dt / TRANSITION);
      clock.advance(dt, scene.pace, scene.held);
      for (const id of ORDER) {
        place(id);
        bodies[id].face(scene.facing(id, yaw));
        bodies[id].update(dt, time);
      }
      scene.draw(time, dt);
    },
    replay() {
      scene?.replay();
    },
    // Lights up the planets a question is about (explanation steps).
    glow(strength) {
      for (const id of scene?.orbitsLit ?? []) {
        const uniforms = bodies[id].material?.uniforms;
        if (uniforms) uniforms.uGlow.value = strength;
      }
    },
    clearGlow() {
      for (const id of ORDER) {
        const uniforms = bodies[id].material?.uniforms;
        if (uniforms) uniforms.uGlow.value = 0;
      }
    },
    // The body under a tap: the nearest to it, with room for small planets and big fingers.
    pick(x, y) {
      const { width, height } = stage.view;
      const point = new THREE.Vector3();
      const edge = new THREE.Vector3();
      const side = new THREE.Vector3(1, 0, 0).applyQuaternion(stage.camera.quaternion);
      let best = null;
      let bestScore = Infinity;
      for (const id of ORDER) {
        const { root } = bodies[id];
        if (!root.visible) continue;
        point.copy(root.position).project(stage.camera);
        if (point.z > 1) continue;
        edge.copy(root.position).addScaledVector(side, root.scale.x).project(stage.camera);
        const radius = Math.abs(edge.x - point.x) * 0.5 * width;
        const distance = Math.hypot(((point.x + 1) / 2) * width - x, ((1 - point.y) / 2) * height - y);
        const score = distance - radius;
        if (distance < Math.max(radius, 28) && score < bestScore) {
          best = id;
          bestScore = score;
        }
      }
      return best;
    },
  };
}
