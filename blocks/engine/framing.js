import * as THREE from 'three';

// Screen pixels kept clear around a close shot; the top bar covers the first of them.
const PAD = { top: 74, bottom: 12, side: 12 };
const MIN_ROOM = 40;
const FAR = 300;
const SEARCH_STEPS = 24;

const back = new THREE.Vector3();
const right = new THREE.Vector3();
const up = new THREE.Vector3();
const offset = new THREE.Vector3();

/**
 * The range of camera shifts along one axis that keeps every point inside [lo, hi] screen pixels
 * from the view's centre at this distance; empty (min > max) when the points do not fit.
 */
function shiftRange(points, axis, distance, focal, lo, hi) {
  let min = -Infinity;
  let max = Infinity;
  for (const point of points) {
    const depth = Math.max(1, distance + point.z);
    min = Math.max(min, point[axis] - (hi * depth) / focal);
    max = Math.min(max, point[axis] - (lo * depth) / focal);
  }
  return [min, max];
}

/**
 * Where a camera at azimuth az and elevation el must look, and from how far, so that all the world
 * points fill the part of the screen the HUD leaves free. Writes the target and returns the distance.
 */
export function fitShot(camera, { points, center, az, el }, target) {
  const view = camera.view;
  const focal = view.fullHeight / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const halfW = Math.max(MIN_ROOM, (view.width - view.offsetX) / 2);
  const halfH = Math.max(MIN_ROOM, (view.height - view.offsetY) / 2);
  const wide = Math.max(MIN_ROOM, halfW - PAD.side);
  const high = Math.max(MIN_ROOM / 2, halfH - PAD.top);
  const low = Math.max(MIN_ROOM, halfH - PAD.bottom);
  back.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  right.set(Math.cos(az), 0, -Math.sin(az));
  up.crossVectors(back, right);
  // Each point in camera axes around the centre: x right, y up, z away from the camera.
  const local = points.map((point) => {
    offset.subVectors(point, center);
    return { x: offset.dot(right), y: offset.dot(up), z: -offset.dot(back) };
  });

  const fits = (distance) => {
    const x = shiftRange(local, 'x', distance, focal, -wide, wide);
    const y = shiftRange(local, 'y', distance, focal, -low, high);
    return x[0] <= x[1] && y[0] <= y[1] ? [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2] : null;
  };
  let near = 1;
  let far = FAR;
  for (let i = 0; i < SEARCH_STEPS; i++) {
    const mid = (near + far) / 2;
    if (fits(mid)) far = mid;
    else near = mid;
  }
  const [sx, sy] = fits(far) ?? [0, 0];
  target.copy(center).addScaledVector(right, sx).addScaledVector(up, sy);
  return far;
}
