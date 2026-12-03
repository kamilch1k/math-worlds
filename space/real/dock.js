// Stands a real object in space in front of the play camera, sized to the part of the screen the HUD
// leaves free. It is placed from the camera's resting pose, so the camera's drift still shows its depth.
import * as THREE from 'three';
import { TILT } from './thing.js';
import { damp } from '../motion.js';
import { SHORT_FLOOR } from '../labels.js';

// Below this width the HUD card is at the bottom (core/hud.js).
const WIDE = 860;
const MARGIN = { side: 10, bottom: 12, wideTop: 76, top: 106, shortTop: 62 };
// A wide screen keeps a strip on the left where the rocket peeks out.
const ROCKET_STRIP = { px: 110, minFree: 700 };
const MAX_CELL_PX = { wide: 112, narrow: 80 };
// How far the object stands from the camera, as a part of the way to the shot's centre.
const DEPTH = 0.68;
const UNIT_HEIGHT = 0.8;
const FOLLOW = 9;
const UP = new THREE.Vector3(0, 1, 0);

export function createDock(stage, rig) {
  const { camera, view } = stage;
  const eye = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const back = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const goal = new THREE.Vector3();

  // Writes the world point behind screen pixel (px, py), `depth` of the way to the shot's centre,
  // into `out`; returns how many world units a pixel is there.
  function point(out, px, py, depth) {
    const range = rig.restPose(eye, forward) * depth;
    forward.sub(eye).normalize();
    right.crossVectors(forward, UP).normalize();
    up.crossVectors(right, forward);
    const perPixel = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * range) / camera.view.fullHeight;
    // The camera looks at the middle of the free area (core/stage.js).
    out.copy(eye)
      .addScaledVector(forward, range)
      .addScaledVector(right, (px - view.freeWidth / 2) * perPixel)
      .addScaledVector(up, (view.freeHeight / 2 - py) * perPixel);
    return perPixel;
  }

  // The whole times table covers more than the camera shifts aside for (core/stage.js), so on a wide
  // screen the room also ends where the cards begin.
  function openWidth() {
    const cards = document.querySelector('.hud .side')?.getBoundingClientRect();
    return cards ? Math.min(view.freeWidth, cards.left) : view.freeWidth;
  }

  function freeBox() {
    const wide = view.width >= WIDE;
    const width = wide ? openWidth() : view.freeWidth;
    const strip = wide && width > ROCKET_STRIP.minFree ? ROCKET_STRIP.px : MARGIN.side;
    const narrowTop = view.freeHeight < SHORT_FLOOR ? MARGIN.shortTop : MARGIN.top;
    return {
      wide,
      left: strip,
      right: width - MARGIN.side,
      top: wide ? MARGIN.wideTop : narrowTop,
      bottom: view.freeHeight - MARGIN.bottom,
    };
  }

  return {
    point,
    /** Eases the object to its place; with no `dt` it goes there at once. */
    place(thing, dt) {
      const box = freeBox();
      const { width, height } = thing.size;
      const standing = height * Math.cos(TILT) + UNIT_HEIGHT * Math.sin(TILT);
      // The camera's focal length in pixels. The leaning object's near edge comes closer and so looks
      // bigger: a cell fits when cell * span * focal / (focal - cell * near) stays within the room.
      const focal = camera.view.fullHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
      const near = (height / 2) * Math.sin(TILT);
      const fit = (room, span) => (room * focal) / (span * focal + room * near);
      const cellPx = Math.max(1, Math.min(
        fit(box.right - box.left, width),
        fit(box.bottom - box.top, standing),
        box.wide ? MAX_CELL_PX.wide : MAX_CELL_PX.narrow,
      ));
      const perPixel = point(goal, (box.left + box.right) / 2, (box.top + box.bottom) / 2, DEPTH);
      const k = dt === undefined ? 1 : damp(dt, FOLLOW);
      const { root } = thing;
      root.position.lerp(goal, k);
      root.scale.setScalar(root.scale.x + (cellPx * perPixel - root.scale.x) * k);
      root.quaternion.setFromRotationMatrix(basis.makeBasis(right, up, back.copy(forward).negate()));
    },
  };
}
