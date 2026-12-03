import * as THREE from 'three';
import { frameBox } from './real/view.js';

const FOLLOW = 2.2;
const FOCUS_FOLLOW = 3.5;
const SNAP_FRAMES = 2;

// Each shot fills `out`: what to keep in view (width x height around target) and from where.
const SHOTS = {
  menu(out, t) {
    out.target.set(0, 1.15, 0.25);
    out.width = 3.6;
    out.height = 2.8;
    out.yaw = 0.28 * Math.sin(t * 0.07) + 0.08 * Math.sin(t * 0.17);
    out.elevation = 0.22 + 0.04 * Math.sin(t * 0.09);
  },
  play(out, t, crowd) {
    out.target.set(0, 1.0 + crowd * 0.08, -0.4 - crowd * 0.15);
    out.width = 6.3 + crowd * 1.4;
    out.height = 3.4 + crowd * 1.2;
    out.yaw = 0.06 * Math.sin(t * 0.1);
    out.elevation = 0.25;
  },
  end(out, t, crowd) {
    out.target.set(0, 0.45, 0.25);
    out.width = 4.6 + crowd * 2.8;
    out.height = 2.6 + crowd * 1.4;
    out.yaw = 0.35 * Math.cos(t * 0.16);
    // Higher than the play shot, so the curled-up ring of cats spreads out instead of stacking.
    out.elevation = 0.5 + 0.04 * Math.sin(t * 0.21);
  },
};

/**
 * Frames the café in the part of the screen the HUD leaves free:
 * the distance is fitted so the shot's box fits both the free width and height.
 */
export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.mode = 'menu';
    this.modeTime = 0;
    this.crowd = 0;
    // { box, elevation } of a real object to look at instead of the café shot.
    this.focused = null;
    this.pos = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.goalPos = new THREE.Vector3();
    this.goalLook = new THREE.Vector3();
    this.snap = SNAP_FRAMES;
    this.shot = { target: new THREE.Vector3(), width: 1, height: 1, yaw: 0, elevation: 0 };
  }

  setMode(mode) {
    this.mode = mode;
    this.modeTime = 0;
  }

  focus(view) {
    this.focused = view;
  }

  // 0..1: how full the café is; the play shot widens to show every kitten.
  setCrowd(amount) {
    this.crowd = THREE.MathUtils.clamp(amount, 0, 1);
  }

  fitDistance(width, height) {
    const camera = this.camera;
    const view = camera.view;
    const fx = view ? (view.width - view.offsetX) / view.fullWidth : 1;
    const fy = view ? (view.height - view.offsetY) / view.fullHeight : 1;
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return Math.max(width / (2 * tanV * camera.aspect * fx), height / (2 * tanV * fy));
  }

  aimAtShot() {
    const shot = this.shot;
    SHOTS[this.mode](shot, this.modeTime, this.crowd);
    const distance = this.fitDistance(shot.width, shot.height);
    this.goalLook.copy(shot.target);
    const flat = Math.cos(shot.elevation) * distance;
    this.goalPos.set(Math.sin(shot.yaw) * flat, Math.sin(shot.elevation) * distance, Math.cos(shot.yaw) * flat).add(this.goalLook);
  }

  update(dt) {
    this.modeTime += dt;
    if (this.focused) frameBox(this.camera, this.focused, this.goalPos, this.goalLook);
    else this.aimAtShot();
    const follow = this.focused ? FOCUS_FOLLOW : FOLLOW;
    const k = this.snap > 0 ? 1 : 1 - Math.exp(-follow * dt);
    this.snap -= 1;
    this.pos.lerp(this.goalPos, k);
    this.look.lerp(this.goalLook, k);
    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.look);
  }
}
