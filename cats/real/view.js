// Where the camera stands so that a box fills the screen the HUD leaves free, below the top bar.
import * as THREE from 'three';

const TOP_BAR_PX = 64;
const MARGIN_PX = 10;
const ROOMY_PX = 600;

const centre = new THREE.Vector3();
const corner = new THREE.Vector3();
const forward = new THREE.Vector3();
const up = new THREE.Vector3();

/**
 * view = { box, elevation, roomy? }: `roomy` is a bigger box for tall screens. Writes the camera
 * position and what it looks at.
 */
export function frameBox(camera, { box: tight, elevation, roomy }, position, look) {
  const view = camera.view;
  const fullHeight = view?.fullHeight ?? window.innerHeight;
  const freeWidth = view ? view.fullWidth - 2 * view.offsetX : window.innerWidth;
  const freeHeight = view ? view.fullHeight - 2 * view.offsetY : window.innerHeight;
  // Pixels per unit of tangent: the camera's focal length on screen.
  const focal = fullHeight / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const halfWide = Math.max(40, freeWidth / 2 - MARGIN_PX) / focal;
  const halfTall = Math.max(40, (freeHeight - TOP_BAR_PX) / 2 - MARGIN_PX) / focal;

  forward.set(0, -Math.sin(elevation), -Math.cos(elevation));
  up.set(0, Math.cos(elevation), -Math.sin(elevation));
  const box = roomy && freeHeight >= ROOMY_PX ? roomy : tight;
  box.getCenter(centre);
  let distance = 0;
  for (let i = 0; i < 8; i++) {
    corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(centre);
    const depth = corner.dot(forward);
    distance = Math.max(distance, Math.abs(corner.x) / halfWide - depth, Math.abs(corner.dot(up)) / halfTall - depth);
  }
  // Aim a little above the box, so it sits in the middle of what the top bar leaves.
  look.copy(centre).addScaledVector(up, (TOP_BAR_PX / 2 / focal) * distance);
  position.copy(look).addScaledVector(forward, -distance);
}
