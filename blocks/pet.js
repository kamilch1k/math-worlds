import * as THREE from 'three';
import { joint, approach, approachAngle } from './shapes.js';

// Sprig: a mossy little cube with a leaf sprout, who hops after the hero.
const C = {
  body: 0x86dca8, belly: 0xd2f7df, moss: 0x5bb878, feet: 0x3f8f5c,
  leaf: 0x7fd35a, blush: 0xff9aa8, eye: 0x1f2a24, white: 0xffffff, mouth: 0x2f4a3a,
};
const CENTER = 0.27;
const SCALE = 1.5;
const WANDER = 1.2;
const HOP_TIME = 0.3;
const HOP_STEP = 0.45;
const REACTIONS = { joy: 0.9, flip: 0.8, tilt: 1.4 };

function buildRig(root) {
  const spinner = joint(root, [0, CENTER, 0], [
    { s: [0.5, 0.42, 0.5], p: [0, 0, 0], c: C.body },
    { s: [0.3, 0.18, 0.02], p: [0, -0.08, 0.251], c: C.belly },
    { s: [0.52, 0.08, 0.52], p: [0, 0.22, 0], c: C.moss },
    { s: [0.1, 0.08, 0.02], p: [-0.15, 0.16, 0.255], c: C.moss },
    { s: [0.08, 0.06, 0.02], p: [0.13, 0.17, 0.255], c: C.moss },
    { s: [0.07, 0.04, 0.02], p: [-0.17, -0.03, 0.252], c: C.blush },
    { s: [0.07, 0.04, 0.02], p: [0.17, -0.03, 0.252], c: C.blush },
    { s: [0.06, 0.025, 0.02], p: [0, -0.04, 0.252], c: C.mouth },
    ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([sx, sz]) => ({ s: [0.12, 0.08, 0.14], p: [sx * 0.15, -0.23, sz * 0.14], c: C.feet })),
  ]);
  const eyes = joint(spinner, [0, 0.05, 0.252], [
    { s: [0.08, 0.11, 0.02], p: [-0.1, 0, 0], c: C.eye },
    { s: [0.08, 0.11, 0.02], p: [0.1, 0, 0], c: C.eye },
    { s: [0.03, 0.03, 0.022], p: [-0.115, 0.025, 0.002], c: C.white },
    { s: [0.03, 0.03, 0.022], p: [0.085, 0.025, 0.002], c: C.white },
  ]);
  const sprout = joint(spinner, [0, 0.26, 0], [
    { s: [0.04, 0.16, 0.04], p: [0, 0.08, 0], c: C.feet },
    { s: [0.16, 0.04, 0.1], p: [-0.08, 0.17, 0], c: C.leaf, r: [0, 0, 0.5] },
    { s: [0.16, 0.04, 0.1], p: [0.08, 0.17, 0], c: C.leaf, r: [0, 0, -0.5] },
  ]);
  const tail = joint(spinner, [0, -0.06, -0.25], [{ s: [0.12, 0.12, 0.12], p: [0, 0, -0.05], c: C.moss }]);
  return { spinner, eyes, sprout, tail };
}

/** The pet: wanders and hops near home, cheers on right answers, tilts its head on wrong ones. */
export function createPet(scene, home, ground, getView) {
  const root = new THREE.Group();
  root.scale.setScalar(SCALE);
  scene.add(root);
  const rig = buildRig(root);
  const pos = new THREE.Vector2(home.x, home.z);
  const from = new THREE.Vector2();
  const to = new THREE.Vector2();
  const goal = new THREE.Vector2(home.x, home.z);
  const hopState = { t: HOP_TIME, wait: 1 };
  const blink = { next: 1.5, until: 0 };
  let reaction = null;
  let party = false;
  let facing = 0;
  let happy = 0;

  function pickGoal() {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.random() * WANDER;
    goal.set(home.x + Math.cos(angle) * r, home.z + Math.sin(angle) * r);
    hopState.wait = 0.6 + Math.random() * 2.2;
  }

  function react(name) {
    reaction = { name, t: 0, duration: REACTIONS[name] };
  }

  function move(dt) {
    if (hopState.t < HOP_TIME) {
      hopState.t = Math.min(HOP_TIME, hopState.t + dt);
      const q = hopState.t / HOP_TIME;
      pos.lerpVectors(from, to, q);
      return Math.sin(q * Math.PI);
    }
    const left = pos.distanceTo(goal);
    if (left > 0.1) {
      from.copy(pos);
      to.copy(goal).sub(pos).setLength(Math.min(HOP_STEP, left)).add(pos);
      hopState.t = 0;
      return 0;
    }
    hopState.wait -= dt;
    if (hopState.wait <= 0) pickGoal();
    return 0;
  }

  return {
    update(dt, time) {
      if (!reaction && party) react('joy');
      const air = reaction ? 0 : move(dt);
      const walking = hopState.t < HOP_TIME;
      const view = getView();
      const aimX = walking ? goal.x : view.x;
      const aimZ = walking ? goal.y : view.z;
      facing = approachAngle(facing, Math.atan2(aimX - pos.x, aimZ - pos.y), 8, dt);

      let lift = air * 0.22;
      let squash = 1 + Math.sin(time * 3.1) * 0.025;
      let flip = 0;
      let spin = 0;
      let tilt = 0;
      let eyes = 1;
      if (reaction) {
        reaction.t += dt;
        const p = reaction.t / reaction.duration;
        if (p >= 1) reaction = null;
        else if (reaction.name === 'joy') {
          lift = Math.abs(Math.sin(p * Math.PI * 2)) * 0.45;
          spin = p * Math.PI * 2;
          squash = 1.08;
        } else if (reaction.name === 'flip') {
          lift = Math.sin(p * Math.PI) * 0.9;
          flip = -p * Math.PI * 2;
        } else {
          tilt = 0.4 * Math.min(1, p * 5, (1 - p) * 5);
          eyes = 1.35;
          lift = p < 0.2 ? Math.sin((p / 0.2) * Math.PI) * 0.12 : 0;
        }
      }
      if (air === 0 && walking) squash = 0.85;
      happy = approach(happy, reaction && reaction.name !== 'tilt' ? 1 : 0, 4, dt);

      const groundY = ground(pos.x, pos.y);
      root.position.set(pos.x, groundY + lift, pos.y);
      root.rotation.set(0, facing + spin, 0);
      const side = 1 / Math.sqrt(squash);
      rig.spinner.scale.set(side, squash, side);
      rig.spinner.rotation.set(flip, 0, tilt);
      rig.sprout.rotation.z = Math.sin(time * 4) * 0.25 + Math.sin(time * 19) * 0.2 * happy;
      rig.tail.rotation.y = Math.sin(time * (6 + happy * 14)) * (0.3 + happy * 0.4);
      if (time > blink.next) {
        blink.until = time + 0.12;
        blink.next = time + 1.5 + Math.random() * 3;
      }
      rig.eyes.scale.set(eyes, time < blink.until ? 0.12 : eyes, 1);
    },
    cheer(streak) {
      react(streak % 2 ? 'joy' : 'flip');
    },
    puzzled() {
      react('tilt');
    },
    setParty(on) {
      party = on;
    },
  };
}
