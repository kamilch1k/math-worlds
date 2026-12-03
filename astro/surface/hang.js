// Puts sky things on the same spot of the free picture on every screen shape: wide or phone.
import * as THREE from 'three';
import { TOP_BAR_PX, focalPixels } from '../camera.js';

// A wide screen's focal length per pixel of free picture height.
const WIDE_FOCAL = 1.52;
// About how far back the camera stands on a wide screen.
const WIDE_DISTANCE = 12;

/** On a phone the camera stands much farther back, so a scene's haze ([colour, near, far]) moves back with it. */
export function backFog({ camera, scene }, base, target) {
  if (!scene.fog || !base) return;
  const back = Math.max(0, camera.position.distanceTo(target) - WIDE_DISTANCE);
  scene.fog.near = base[1] + back;
  scene.fog.far = base[2] + back;
}

/**
 * The camera pitch that keeps the horizon at the height it has on a wide screen: on a narrow phone
 * the lens is much longer, and the wide screen's pitch would push the sky off the top.
 */
export function levelPitch(stage, pitch) {
  const share = (WIDE_FOCAL * (stage.view.freeHeight - TOP_BAR_PX)) / focalPixels(stage);
  return Math.min(pitch, Math.atan(Math.tan(pitch) * share));
}

export function createHanger(stage) {
  const { camera, view } = stage;
  const way = new THREE.Vector3();

  const height = () => Math.max(60, view.freeHeight - TOP_BAR_PX);

  // The point `distance` from the camera seen at u across and v down the free picture (0..1).
  function point(u, v, distance, out) {
    way.set(((u * view.freeWidth) / view.width) * 2 - 1, 1 - ((TOP_BAR_PX + v * height()) / view.height) * 2, 0.5);
    way.unproject(camera).sub(camera.position).normalize();
    return out.copy(camera.position).addScaledVector(way, distance);
  }

  // World size of something `size` of the free picture's short side, that far away.
  function span(size, distance) {
    return (size * Math.min(view.freeWidth, height()) * distance) / focalPixels(stage);
  }

  return {
    point,
    span,
    // The way from the camera to that spot, for the Sun drawn into a sky.
    direction: (u, v, out) => point(u, v, 1, out).sub(camera.position),
    // A ball or sprite of radius 1: `size` is its radius on screen.
    place(object, u, v, distance, size) {
      point(u, v, distance, object.position);
      object.scale.setScalar(span(size, distance));
    },
    get key() {
      return `${view.width}x${view.height}x${view.freeWidth}x${view.freeHeight}`;
    },
  };
}

/** Runs a place's hang functions after a new show and after the screen changes. */
export function createHangs(hanger) {
  let list = [];
  let done = null;
  return {
    set(next) {
      list = next;
      done = null;
    },
    // Call once the camera stands where the picture is seen from.
    frame() {
      if (done === hanger.key) return;
      done = hanger.key;
      for (const hang of list) hang(hanger);
    },
  };
}
