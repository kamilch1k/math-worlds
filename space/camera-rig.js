import * as THREE from 'three';
import { damp } from './motion.js';

// Each shot frames a box (half width/height around a centre) inside the part of the screen the HUD leaves free.
const SHOTS = {
  menu: { center: [0.7, 0.35, -1], halfW: 5.4, halfH: 3.3, yaw: 0.2, pitch: 0.1, sway: 0.24, swayRate: 0.11 },
  play: { center: [0.3, 0.1, -0.8], halfW: 6.9, halfH: 4.3, yaw: 0.05, pitch: 0.05, sway: 0.05, swayRate: 0.15 },
  end: { center: [0, 0.2, -0.5], halfW: 9.2, halfH: 6.8, yaw: 0, pitch: 0.1, sway: 0.32, swayRate: 0.12 },
};
const MIN_FREE_PX = 60;
// The back button, title and star counters sit along the top, so shots stay below them.
const TOP_RESERVE_PX = 100;
const FOLLOW_RATE = 1.6;
// Drift left while something close to the camera has to be counted.
const STEADY_SWAY = 0.2;

/** Smooth camera that moves between shots, drifts gently and can shake. */
export function createCameraRig(camera) {
  const center = new THREE.Vector3(0, 0, 0);
  const goalCenter = new THREE.Vector3();
  const look = new THREE.Vector3();
  let shot = SHOTS.menu;
  let halfW = shot.halfW;
  let halfH = shot.halfH;
  let yaw = shot.yaw;
  let pitch = shot.pitch;
  let sway = shot.sway;
  let shake = 0;
  let steady = false;

  // World units per screen pixel at distance 1.
  function unitsPerPixel() {
    return (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / camera.view.fullHeight;
  }

  // Distance at which the box fits the free part of the screen below the top bar.
  function fitDistance(perPixel, boxW, boxH) {
    const view = camera.view;
    const freeW = Math.max(view.width - view.fullWidth / 2, MIN_FREE_PX) * perPixel;
    const freeH = Math.max(view.height - view.fullHeight / 2 - TOP_RESERVE_PX / 2, MIN_FREE_PX) * perPixel;
    return Math.max(boxW / freeW, boxH / freeH);
  }

  // Writes the camera position and look point of a shot into the two vectors; returns their distance.
  function pose(position, target, at, boxW, boxH, a, b) {
    const perPixel = unitsPerPixel();
    const range = fitDistance(perPixel, boxW, boxH);
    // Raising the camera moves the framed box down, centring it in the space under the top bar.
    const lift = (TOP_RESERVE_PX / 2) * perPixel * range;
    position.set(
      at.x + Math.sin(a) * Math.cos(b) * range,
      at.y + lift + Math.sin(b) * range,
      at.z + Math.cos(a) * Math.cos(b) * range,
    );
    target.copy(at);
    target.y += lift;
    return range;
  }

  function setShot(name) {
    shot = SHOTS[name];
    goalCenter.set(...shot.center);
  }

  function update(dt, time) {
    const k = damp(dt, FOLLOW_RATE);
    center.lerp(goalCenter, k);
    halfW += (shot.halfW - halfW) * k;
    halfH += (shot.halfH - halfH) * k;
    yaw += (shot.yaw - yaw) * k;
    pitch += (shot.pitch - pitch) * k;
    sway += (shot.sway * (steady ? STEADY_SWAY : 1) - sway) * k;

    const a = yaw + Math.sin(time * shot.swayRate * Math.PI * 2) * sway;
    const b = pitch + Math.sin(time * shot.swayRate * 4.1) * sway * 0.25;
    pose(camera.position, look, center, halfW, halfH, a, b);
    shake = Math.max(0, shake - dt * 1.8);
    if (shake > 0) {
      const s = shake * shake;
      look.x += Math.sin(time * 61) * s;
      look.y += Math.sin(time * 53 + 1) * s;
    }
    camera.lookAt(look);
  }

  setShot('menu');
  center.copy(goalCenter);
  return {
    setShot,
    update,
    steady(on) {
      steady = on;
    },
    // Where the current shot comes to rest (no easing, sway or shake).
    restPose(position, target) {
      return pose(position, target, goalCenter, shot.halfW, shot.halfH, shot.yaw, shot.pitch);
    },
    shake(amount) {
      shake = Math.max(shake, amount);
    },
  };
}
