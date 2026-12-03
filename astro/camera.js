// The camera: it frames a box in the part of the screen left free, flies smoothly from shot to
// shot, and lets the child's drag and pinch add to the view.
import * as THREE from 'three';

export const TOP_BAR_PX = 66;
const MIN_PX = 60;
const PITCH_LIMIT = 1.45;
const ZOOM = { min: 0.35, max: 2.6 };

const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const mixLog = (a, b, k) => Math.exp(THREE.MathUtils.lerp(Math.log(a), Math.log(b), k));
const turnTo = (a, b, k) => a + (THREE.MathUtils.euclideanModulo(b - a + Math.PI, Math.PI * 2) - Math.PI) * k;

/** Pixels per world unit at distance 1. */
export const focalPixels = ({ camera, view }) =>
  (camera.view?.fullHeight ?? view.height) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));

const blank = () => ({ target: new THREE.Vector3(), halfW: 10, halfH: 6, yaw: 0, pitch: 0.4 });

/**
 * A shot is a function of time returning { target, halfW, halfH, yaw, pitch }.
 * insets(): pixels of the free area that astro's own cards cover ({ left, bottom, top }), top
 * counted from under the HUD's top bar.
 */
export function createRig(stage) {
  const { camera, view } = stage;
  const from = blank();
  const now = blank();
  const user = { yaw: 0, pitch: 0, zoom: 1 };
  const pad = { left: 0, bottom: 0, top: 0 };
  let shot = () => now;
  let insets = () => pad;
  let k = 1;
  let duration = 1;

  function copy(to, source) {
    to.target.copy(source.target);
    Object.assign(to, { halfW: source.halfW, halfH: source.halfH, yaw: source.yaw, pitch: source.pitch });
  }

  function go(next, seconds = 1.6) {
    copy(from, now);
    // What the child dragged becomes part of the start of the flight.
    from.yaw += user.yaw;
    from.pitch = THREE.MathUtils.clamp(from.pitch + user.pitch, -PITCH_LIMIT, PITCH_LIMIT);
    from.halfW *= user.zoom;
    from.halfH *= user.zoom;
    Object.assign(user, { yaw: 0, pitch: 0, zoom: 1 });
    shot = next;
    duration = seconds;
    k = seconds > 0 ? 0 : 1;
  }

  function update(dt, time) {
    const goal = shot(time);
    k = Math.min(1, k + (duration > 0 ? dt / duration : 1));
    const e = ease(k);
    now.target.lerpVectors(from.target, goal.target, e);
    now.halfW = mixLog(from.halfW, goal.halfW, e);
    now.halfH = mixLog(from.halfH, goal.halfH, e);
    now.yaw = turnTo(from.yaw, goal.yaw, e);
    now.pitch = THREE.MathUtils.lerp(from.pitch, goal.pitch, e);
    place();
  }

  const right = new THREE.Vector3();
  const up = new THREE.Vector3();

  function place() {
    const yaw = now.yaw + user.yaw;
    const pitch = THREE.MathUtils.clamp(now.pitch + user.pitch, -PITCH_LIMIT, PITCH_LIMIT);
    const scale = focalPixels(stage);
    const inset = insets();
    const width = Math.max(MIN_PX, view.freeWidth - inset.left);
    const top = TOP_BAR_PX + inset.top;
    const height = Math.max(MIN_PX, view.freeHeight - top - inset.bottom);
    const distance = Math.max((2 * now.halfW * scale) / width, (2 * now.halfH * scale) / height) * user.zoom;
    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    ).multiplyScalar(distance).add(now.target);
    camera.lookAt(now.target);
    // Slide sideways and down so the box sits in the middle of what is really free.
    right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    camera.position.addScaledVector(right, (-inset.left / 2) * distance / scale);
    camera.position.addScaledVector(up, ((top - inset.bottom) / 2) * distance / scale);
    camera.updateMatrixWorld();
  }

  return {
    go,
    update,
    setInsets(fn) {
      insets = fn ?? (() => pad);
    },
    drag(dx, dy) {
      user.yaw -= dx * 0.006;
      user.pitch = THREE.MathUtils.clamp(now.pitch + user.pitch + dy * 0.005, -PITCH_LIMIT, PITCH_LIMIT) - now.pitch;
    },
    zoom(factor) {
      user.zoom = THREE.MathUtils.clamp(user.zoom * factor, ZOOM.min, ZOOM.max);
    },
    get yaw() {
      return now.yaw + user.yaw;
    },
  };
}
