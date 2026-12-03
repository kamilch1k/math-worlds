import * as THREE from 'three';

// A short phone view looks down steeply so rows lying on the sand stay apart; a tall one keeps more
// of the reef behind them in sight.
const STEEP = THREE.MathUtils.degToRad(58);
const OPEN = THREE.MathUtils.degToRad(48);
const SHORT_VIEW_PX = 480;
const DISTANCE = 14;
// Screen pixels kept clear in the free area; the top bar covers the first of them.
const PAD = { top: 68, bottom: 8, side: 8 };
const MIN_ROOM = 40;
// A small object stops growing here, so the world stays around it on a desktop screen.
const MAX_PX_PER_UNIT = 95;

/** Roughly how far down the camera looks; things that must face it lean back this much. */
export const CAMERA_TILT = (STEEP + OPEN) / 2;

const centre = new THREE.Vector3();
const rel = new THREE.Vector3();
const forward = new THREE.Vector3();
const up = new THREE.Vector3();
const right = new THREE.Vector3(1, 0, 0);

/**
 * Where the camera stands so that `box` fills the screen the HUD leaves free, below the top bar.
 * Writes the position and the look target and returns the vertical fov: the camera keeps its distance
 * (so the water never fogs the object out) and the lens does the fitting.
 */
export function frameBox(camera, box, position, look) {
  const view = camera.view;
  const wide = Math.max(MIN_ROOM, view.width - view.offsetX - 2 * PAD.side);
  const high = Math.max(MIN_ROOM, view.height - view.offsetY - PAD.top - PAD.bottom);
  const elevation = high < SHORT_VIEW_PX ? STEEP : OPEN;
  forward.set(0, -Math.sin(elevation), -Math.cos(elevation));
  up.set(0, Math.cos(elevation), -Math.sin(elevation));
  box.getCenter(centre);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < 8; i++) {
    rel.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(centre);
    const depth = DISTANCE + rel.dot(forward);
    const x = rel.dot(right) / depth;
    const y = rel.dot(up) / depth;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const focal = Math.min(wide / (maxX - minX), high / (maxY - minY), MAX_PX_PER_UNIT * DISTANCE);
  // The middle of the space under the top bar sits this many pixels above the camera's axis.
  const middle = (PAD.bottom - PAD.top) / 2;
  look.copy(centre)
    .addScaledVector(right, ((minX + maxX) / 2) * DISTANCE)
    .addScaledVector(up, ((minY + maxY) / 2 - middle / focal) * DISTANCE);
  position.copy(look).addScaledVector(forward, -DISTANCE);
  return THREE.MathUtils.radToDeg(2 * Math.atan(view.fullHeight / 2 / focal));
}
