import * as THREE from 'three';
import { damp } from './util.js';
import { frameBox } from './real/framing.js';

const BASE_FOV = 48;
const MAX_FOV = 130;
// Angular size the free (non-HUD) part of the screen should always show, in degrees.
const FREE_WIDTH = 58;
const FREE_HEIGHT = 40;
const MOVE_RATE = 1.1;
const LOOK_RATE = 1.8;
// Quicker onto a real object: its question is already on the card.
const SUBJECT_RATE = 3.2;
const END_DISTANCE = 8.2;
const END_HEIGHT = 3.4;
// How far the view tilts up for the whale; more would hide the clam on phones.
const LIFT_LOOK = 1.6;
const tanHalf = (deg) => Math.tan(THREE.MathUtils.degToRad(deg / 2));

/**
 * Moves the camera: slow drift on the menu, a steady view in play, an orbit round the chest at the end,
 * and a close look from above whenever a real object (a world box) is in focus.
 */
export function createDirector(camera) {
  const pos = new THREE.Vector3();
  const look = new THREE.Vector3();
  const wantPos = new THREE.Vector3();
  const wantLook = new THREE.Vector3();
  const focus = new THREE.Vector3();
  let mode = 'menu';
  let started = 0;
  let snapped = false;
  let lift = 0;
  let subject = null;
  let subjectFov = BASE_FOV;

  function aim(t) {
    if (subject && camera.view) {
      subjectFov = frameBox(camera, subject, wantPos, wantLook);
      return;
    }
    if (mode === 'menu') {
      const a = Math.sin(t * 0.045) * 0.65;
      wantPos.set(Math.sin(a) * 15, 5.4 + Math.sin(t * 0.11) * 0.8, Math.cos(a) * 15 - 1);
      wantLook.set(0, 2.9, -1.5);
    } else if (mode === 'play') {
      wantPos.set(Math.sin(t * 0.13) * 0.5, 4.2 + Math.sin(t * 0.19) * 0.2, 12.5);
      wantLook.set(0.3, 2.6, 0);
    } else {
      // Swings gently in front of the chest, left of the puffer, instead of orbiting through the coral.
      const a = -0.1 + Math.sin((t - started) * 0.15) * 0.25;
      wantPos.set(focus.x + Math.sin(a) * END_DISTANCE, focus.y + END_HEIGHT, focus.z + Math.cos(a) * END_DISTANCE);
      wantLook.set(focus.x, focus.y + 0.6, focus.z);
      return;
    }
    wantPos.y += lift;
    wantLook.y += lift * LIFT_LOOK;
  }

  // Widens the lens until the free part of the screen shows enough of the reef (phones need a lot more).
  function fitLens(dt) {
    const view = camera.view;
    const freeWidth = view.width - view.offsetX;
    const freeHeight = view.height - view.offsetY;
    const need = Math.max(
      tanHalf(BASE_FOV),
      (tanHalf(FREE_WIDTH) * view.fullHeight) / freeWidth,
      (tanHalf(FREE_HEIGHT) * view.fullHeight) / freeHeight,
    );
    const wide = subject ? subjectFov : THREE.MathUtils.radToDeg(2 * Math.atan(need));
    const fov = Math.min(MAX_FOV, wide);
    const next = snapped ? damp(camera.fov, fov, 3, dt) : fov;
    if (Math.abs(next - camera.fov) > 0.01) {
      camera.fov = next;
      camera.updateProjectionMatrix();
    }
  }

  return {
    menu() {
      mode = 'menu';
    },
    play() {
      mode = 'play';
    },
    celebrate(center, t) {
      mode = 'end';
      focus.copy(center);
      started = t;
    },
    focus(box) {
      subject = box;
    },
    // 0..1: tilts the view up to watch something overhead.
    setLift(value) {
      lift = value;
    },
    update(dt, t) {
      aim(t);
      if (!snapped) {
        pos.copy(wantPos);
        look.copy(wantLook);
      }
      const move = subject ? SUBJECT_RATE : MOVE_RATE;
      const turn = subject ? SUBJECT_RATE : LOOK_RATE;
      pos.x = damp(pos.x, wantPos.x, move, dt);
      pos.y = damp(pos.y, wantPos.y, move, dt);
      pos.z = damp(pos.z, wantPos.z, move, dt);
      look.x = damp(look.x, wantLook.x, turn, dt);
      look.y = damp(look.y, wantLook.y, turn, dt);
      look.z = damp(look.z, wantLook.z, turn, dt);
      camera.position.copy(pos);
      camera.lookAt(look);
      if (camera.view) fitLens(dt);
      snapped = true;
    },
  };
}
