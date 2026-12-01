import * as THREE from 'three';
import { approach, approachAngle } from './shapes.js';

// Azimuth 0 looks from +z (the house front); positive turns toward +x.
export const PLAY_AZ = 0.38;
// frame scales the focus radius: the round-end orbit pulls back to show the whole house.
const MODES = {
  menu: { el: 0.24, frame: 1, spin: 0.06, rate: 1.2 },
  play: { el: 0.42, frame: 1, spin: 0, rate: 2 },
  result: { el: 0.3, frame: 1.08, spin: 0.2, rate: 1.5 },
};
const MENU_CENTER = new THREE.Vector3(-0.5, 4, -0.5);
const MENU_RADIUS = 14;

/**
 * Moves the camera on a sphere around a target: a slow island orbit in the menu,
 * a steady view of the build while playing, and an orbit of the house at round end.
 * The distance fits the target radius into the part of the screen the HUD leaves free.
 */
export function createDirector(camera) {
  const target = MENU_CENTER.clone();
  const goalTarget = MENU_CENTER.clone();
  const offset = new THREE.Vector3();
  const state = { az: 0.9, el: MODES.menu.el, dist: 40, radius: MENU_RADIUS };
  let mode = MODES.menu;
  let goalAz = state.az;
  let kick = 0;

  // Distance at which a sphere of this radius fills the free part of the screen.
  function fitDistance(radius) {
    const view = camera.view;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const perPixel = (2 * tanHalf) / view.fullHeight;
    const free = Math.min(view.width - view.offsetX, view.height - view.offsetY) * perPixel / 2;
    return (radius * Math.sqrt(1 + free * free)) / free;
  }

  return {
    setMode(name) {
      mode = MODES[name];
      if (name === 'menu') {
        goalTarget.copy(MENU_CENTER);
        state.radius = MENU_RADIUS;
      }
      if (name === 'play') goalAz = PLAY_AZ;
    },
    // Where to look and how much to keep in frame (the build grows taller over the round).
    focus(point, radius) {
      goalTarget.copy(point);
      state.radius = radius;
    },
    nudge(amount) {
      kick = Math.max(kick, amount);
    },
    update(dt, time) {
      if (mode.spin) goalAz += mode.spin * dt;
      else goalAz = PLAY_AZ + Math.sin(time * 0.23) * 0.06;
      state.az = approachAngle(state.az, goalAz, mode.rate, dt);
      state.el = approach(state.el, mode.el + Math.sin(time * 0.31) * 0.02, mode.rate, dt);
      state.dist = approach(state.dist, fitDistance(state.radius * mode.frame), mode.rate, dt);
      target.lerp(goalTarget, 1 - Math.exp(-mode.rate * dt));
      kick = Math.max(0, kick - dt * 2);
      const dist = state.dist * (1 - kick * 0.04);
      offset.set(Math.sin(state.az) * Math.cos(state.el), Math.sin(state.el), Math.cos(state.az) * Math.cos(state.el));
      camera.position.copy(target).addScaledVector(offset, dist);
      camera.position.y += Math.sin(time * 40) * kick * 0.05;
      camera.lookAt(target);
    },
  };
}
