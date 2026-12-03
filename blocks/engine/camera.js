import * as THREE from 'three';
import { approach, approachAngle } from './shapes.js';
import { fitShot } from './framing.js';

// How fast the camera glides to a close shot.
const CLOSE_RATE = 3.5;

/**
 * Moves the camera on a sphere around a target: a slow island orbit in the menu,
 * a steady view of the build while playing, and an orbit of it at round end (biome.camera).
 * Azimuth 0 looks from +z (the structure's front); positive turns toward +x.
 * The distance fits the target radius into the part of the screen the HUD leaves free.
 * closeUp(shot) overrides all of that to frame one object (framing.js) until release().
 */
export function createDirector(camera, config) {
  const modes = {
    menu: { el: config.menu.el, frame: 1, spin: config.menu.spin, rate: 1.2 },
    play: { el: config.play.el, frame: 1, spin: 0, rate: 2 },
    result: { el: config.result.el, frame: config.result.frame, spin: config.result.spin, rate: 1.5 },
  };
  const menuCenter = new THREE.Vector3(...config.menu.center);
  const target = menuCenter.clone();
  const goalTarget = menuCenter.clone();
  const offset = new THREE.Vector3();
  const state = { az: config.menu.az, el: modes.menu.el, dist: 40, radius: config.menu.radius };
  let mode = modes.menu;
  let goalAz = state.az;
  let kick = 0;
  let shot = null;
  const shotTarget = new THREE.Vector3();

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
      mode = modes[name];
      if (name === 'menu') {
        goalTarget.copy(menuCenter);
        state.radius = config.menu.radius;
      }
      if (name === 'play') goalAz = config.play.az;
    },
    // Where to look and how much to keep in frame (the structure grows taller over the round).
    focus(point, radius) {
      goalTarget.copy(point);
      state.radius = radius;
    },
    nudge(amount) {
      kick = Math.max(kick, amount);
    },
    closeUp(next) {
      shot = next;
    },
    release() {
      shot = null;
    },
    update(dt, time) {
      if (mode.spin) goalAz += mode.spin * dt;
      else goalAz = config.play.az + Math.sin(time * 0.23) * 0.06;
      const rate = shot ? CLOSE_RATE : mode.rate;
      const fitted = shot ? fitShot(camera, shot, shotTarget) : fitDistance(state.radius * mode.frame);
      state.az = approachAngle(state.az, shot ? shot.az : goalAz, rate, dt);
      state.el = approach(state.el, shot ? shot.el : mode.el + Math.sin(time * 0.31) * 0.02, rate, dt);
      state.dist = approach(state.dist, fitted, rate, dt);
      target.lerp(shot ? shotTarget : goalTarget, 1 - Math.exp(-rate * dt));
      kick = Math.max(0, kick - dt * 2);
      const dist = state.dist * (1 - kick * 0.04);
      offset.set(Math.sin(state.az) * Math.cos(state.el), Math.sin(state.el), Math.cos(state.az) * Math.cos(state.el));
      camera.position.copy(target).addScaledVector(offset, dist);
      camera.position.y += Math.sin(time * 40) * kick * 0.05;
      camera.lookAt(target);
    },
  };
}
