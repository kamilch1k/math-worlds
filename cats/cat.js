import * as THREE from 'three';
import { buildCat } from './catModel.js';

// Pose knobs, 0..1 unless noted. Actions set targets; values ease toward them every frame.
const REST = {
  crouch: 0,
  pawsUp: 0,
  reach: 0,
  tilt: 0,
  sleep: 0,
  stand: 0,
  groom: 0,
  yawn: 0,
  squint: 0,
  widen: 0,
  tailUp: 0,
  wiggle: 0,
};
const EASE = 9;
const LOOK_EASE = 6;
const MAX_YAW = 0.85;
const MAX_PITCH = 0.45;

const lookLocal = new THREE.Vector3();
const headWorld = new THREE.Vector3();

export class Cat {
  constructor(coatId, scale = 1) {
    const { group, bones } = buildCat(coatId);
    this.coat = coatId;
    this.group = group;
    this.bones = bones;
    this.scale = scale;
    group.scale.setScalar(scale);
    this.home = new THREE.Vector3();
    this.homeYaw = 0;
    this.offset = new THREE.Vector3();
    this.p = { ...REST };
    this.target = { ...REST };
    this.look = null;
    this.lookYaw = 0;
    this.lookPitch = 0;
    this.action = null;
    this.seed = Math.random() * 100;
    this.blink = 0;
    this.nextBlink = 1 + Math.random() * 3;
    this.twitch = { ear: null, t: 0, next: 2 + Math.random() * 4 };
    this.walkPhase = 0;
    this.tailSpeed = 1;
  }

  placeAt(position, yaw = 0) {
    this.home.copy(position);
    this.homeYaw = yaw;
    this.offset.set(0, 0, 0);
    this.group.rotation.y = yaw;
  }

  play(action) {
    Object.assign(this.target, REST, { sleep: this.target.sleep });
    this.look = null;
    this.tailSpeed = 1;
    this.offset.set(0, 0, 0);
    this.group.rotation.y = this.homeYaw;
    this.action = action ? { t: 0, ...action } : null;
  }

  get busy() {
    return this.action !== null;
  }

  headPosition(out) {
    return this.bones.eyes.getWorldPosition(out);
  }

  update(dt, time) {
    const action = this.action;
    if (action) {
      action.t += dt;
      // An action may chain the next one from its own callbacks; only clear it if it is still current.
      if (action.update(this, action.t, dt) && this.action === action) this.play(null);
    }
    const k = 1 - Math.exp(-EASE * dt);
    for (const key in this.p) this.p[key] += (this.target[key] - this.p[key]) * k;
    this.updateBlink(dt);
    this.updateLook(dt, time);
    this.group.position.copy(this.home).add(this.offset);
    this.pose(dt, time);
  }

  updateBlink(dt) {
    this.nextBlink -= dt;
    if (this.nextBlink <= 0) {
      this.blink = 0.16;
      this.nextBlink = 1.8 + Math.random() * 3.5;
    }
    this.blink = Math.max(0, this.blink - dt);
    const t = this.twitch;
    t.next -= dt;
    if (t.next <= 0) {
      t.ear = Math.random() < 0.5 ? this.bones.earL : this.bones.earR;
      t.t = 0.35;
      t.next = 2.5 + Math.random() * 5;
    }
    t.t = Math.max(0, t.t - dt);
  }

  updateLook(dt, time) {
    let yaw = 0.25 * Math.sin(time * 0.37 + this.seed) + 0.12 * Math.sin(time * 0.91 + this.seed * 2);
    let pitch = 0.08 * Math.sin(time * 0.53 + this.seed);
    if (this.look) {
      this.headPosition(headWorld);
      lookLocal.copy(this.look).sub(headWorld);
      lookLocal.applyAxisAngle(THREE.Object3D.DEFAULT_UP, -this.group.rotation.y);
      yaw = Math.atan2(lookLocal.x, Math.max(lookLocal.z, 0.05));
      pitch = -Math.atan2(lookLocal.y, Math.hypot(lookLocal.x, lookLocal.z));
    }
    const k = 1 - Math.exp(-LOOK_EASE * dt);
    this.lookYaw += (THREE.MathUtils.clamp(yaw, -MAX_YAW, MAX_YAW) - this.lookYaw) * k;
    this.lookPitch += (THREE.MathUtils.clamp(pitch, -MAX_PITCH, MAX_PITCH) - this.lookPitch) * k;
  }

  pose(dt, time) {
    const { p, bones } = this;
    const awake = 1 - p.sleep;
    const breath = Math.sin(time * 2.3 + this.seed);

    bones.body.position.y = bones.body.userData.rest.y - 0.08 * p.crouch - 0.12 * p.sleep;
    bones.body.rotation.set(0.5 * p.stand + 0.2 * p.reach, 0, 0.18 * p.sleep + 0.12 * p.wiggle * Math.sin(time * 22));
    bones.belly.scale.set(
      1 + 0.07 * p.crouch + 0.2 * p.sleep + 0.012 * breath,
      1 - 0.14 * p.crouch - 0.38 * p.sleep + 0.022 * breath,
      1 + 0.07 * p.crouch + 0.22 * p.sleep + 0.012 * breath,
    );

    const head = bones.head;
    head.position.copy(head.userData.rest);
    head.position.y += -0.05 * p.crouch - 0.3 * p.sleep;
    head.position.z += 0.14 * p.sleep;
    const lick = p.groom * 0.12 * Math.sin(time * 11);
    head.rotation.set(
      awake * this.lookPitch - 0.5 * p.stand - 0.2 * p.reach + 0.3 * p.sleep + 0.38 * p.groom - 0.5 * p.yawn + lick,
      awake * this.lookYaw * (1 - p.groom) + 0.22 * p.groom,
      0.42 * p.tilt + 0.32 * p.sleep - 0.22 * p.groom,
    );

    this.poseEars(p, time);
    this.poseEyes(p);
    bones.mouth.scale.setScalar(Math.max(0.001, p.yawn));
    this.poseLegs(p, time, dt);
    this.poseTail(p, time);
  }

  poseEars(p, time) {
    const twitch = this.twitch.t > 0 ? Math.sin((this.twitch.t / 0.35) * Math.PI * 3) * 0.35 : 0;
    for (const [ear, side] of [[this.bones.earL, -1], [this.bones.earR, 1]]) {
      const flick = ear === this.twitch.ear ? twitch : 0;
      ear.rotation.set(-0.35 * p.yawn - 0.25 * p.sleep, 0, side * (0.45 * p.tilt * (side > 0 ? 1 : -0.3) + 0.25 * p.sleep) + flick);
      ear.rotation.x += 0.04 * Math.sin(time * 1.7 + side);
    }
  }

  poseEyes(p) {
    const blink = this.blink > 0 ? Math.abs(Math.cos((this.blink / 0.16) * Math.PI)) : 1;
    const open = Math.min(blink, 1 - 0.72 * p.squint, 1 - 0.95 * p.yawn, 1 - 0.94 * p.sleep);
    const eyes = this.bones.eyes;
    eyes.scale.set(1 + 0.12 * p.widen, Math.max(0.06, open) * (1 + 0.15 * p.widen), 1);
  }

  poseLegs(p, time, dt) {
    this.walkPhase += dt * 14 * p.stand;
    const swing = 0.55 * p.stand * Math.sin(this.walkPhase);
    for (const [leg, side] of [[this.bones.legL, -1], [this.bones.legR, 1]]) {
      const groom = side > 0 ? p.groom : 0;
      const paddle = p.pawsUp * 0.25 * Math.sin(time * 16 + side);
      leg.rotation.set(
        -2.1 * p.pawsUp - 0.9 * p.reach - 0.5 * p.stand + side * swing + 1.3 * p.sleep - 2.0 * groom + paddle,
        0,
        side * -0.25 * p.pawsUp - 0.45 * groom,
      );
    }
  }

  poseTail(p, time) {
    const speed = this.tailSpeed;
    const tail = this.bones.tail;
    tail.forEach((bone, i) => {
      const f = i / (tail.length - 1);
      const sway = Math.sin(time * 1.6 * speed - i * 0.55 + this.seed) * (0.08 + 0.22 * f);
      const curl = (0.32 + 0.12 * p.sleep) * (1 - p.tailUp);
      bone.rotation.y = curl + sway * (1 - 0.7 * p.sleep);
      const lift = i === 0 ? 1.35 * p.tailUp : -0.1 * p.tailUp * f;
      const flick = f > 0.6 ? 0.25 * (1 - p.sleep) * Math.max(0, Math.sin(time * 0.9 + this.seed)) : 0;
      bone.rotation.x = lift + flick - 0.04 * p.sleep;
    });
  }
}
