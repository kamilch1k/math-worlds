import * as THREE from 'three';
import { joint, approach, approachAngle } from './shapes.js';

// The explorer kid: orange hoodie, goggles up on the forehead, a little green backpack.
export const HERO_COLORS = {
  skin: 0xf5c49c, blush: 0xf28c8c, hair: 0x7a4524, hairDark: 0x5e331a,
  hoodie: 0xf2782f, hoodieDark: 0xd35d1c, hoodieLight: 0xffa057, white: 0xffffff,
  pants: 0x3b5a9a, shoes: 0x4a2f1f, sole: 0xe8e0d0,
  pack: 0x6f9a3c, packDark: 0x4f7a2a, roll: 0xd9b27a,
  strap: 0x3a3f4a, lens: 0x8ff0ff, eye: 0x2b1d16, mouth: 0x8a3b2a,
};
const HIP = 0.5;
const SCALE = 1.6;
// Top of the hair in rig units, where the wrong-answer block teeters.
const HEAD_TOP = 1.86;
const ARM_UP = Math.PI - 0.5;
const TURN_RATE = 9;

const ACTIONS = {
  place: 0.62,
  spin: 0.75,
  cheer: 0.7,
  scratch: 1.6,
  wave: 1.8,
};

// extra: { head, torso } are more box parts (hats, scarves), in the joint's own coordinates.
function buildRig(root, C, extra) {
  const squash = joint(root, [0, 0, 0]);
  const legs = [-1, 1].map((side) =>
    joint(squash, [side * 0.13, HIP, 0], [
      { s: [0.24, 0.4, 0.26], p: [0, -0.2, 0], c: C.pants },
      { s: [0.26, 0.12, 0.32], p: [0, -0.44, 0.03], c: C.shoes },
      { s: [0.265, 0.03, 0.325], p: [0, -0.49, 0.03], c: C.sole },
    ]),
  );
  const torso = joint(squash, [0, HIP, 0], [
    { s: [0.6, 0.52, 0.36], p: [0, 0.26, 0], c: C.hoodie },
    { s: [0.62, 0.08, 0.38], p: [0, 0.04, 0], c: C.hoodieDark },
    { s: [0.36, 0.12, 0.02], p: [0, 0.14, 0.185], c: C.hoodieDark },
    { s: [0.04, 0.36, 0.02], p: [0, 0.32, 0.185], c: C.hoodieLight },
    { s: [0.46, 0.14, 0.14], p: [0, 0.5, -0.16], c: C.hoodieDark },
    { s: [0.03, 0.12, 0.02], p: [-0.08, 0.42, 0.19], c: C.white },
    { s: [0.03, 0.12, 0.02], p: [0.08, 0.42, 0.19], c: C.white },
    { s: [0.07, 0.4, 0.02], p: [-0.2, 0.3, 0.185], c: C.packDark },
    { s: [0.07, 0.4, 0.02], p: [0.2, 0.3, 0.185], c: C.packDark },
    { s: [0.46, 0.44, 0.2], p: [0, 0.28, -0.28], c: C.pack },
    { s: [0.48, 0.14, 0.22], p: [0, 0.46, -0.28], c: C.packDark },
    { s: [0.3, 0.14, 0.04], p: [0, 0.16, -0.39], c: C.packDark },
    { s: [0.56, 0.13, 0.13], p: [0, 0.57, -0.3], c: C.roll },
    ...(extra.torso ?? []),
  ]);
  const arms = [-1, 1].map((side) =>
    joint(torso, [side * 0.39, 0.48, 0], [
      { s: [0.18, 0.38, 0.2], p: [0, -0.17, 0], c: C.hoodie },
      { s: [0.19, 0.06, 0.21], p: [0, -0.36, 0], c: C.hoodieDark },
      { s: [0.15, 0.13, 0.17], p: [0, -0.45, 0], c: C.skin },
    ]),
  );
  const head = joint(torso, [0, 0.52, 0], [
    { s: [0.58, 0.54, 0.54], p: [0, 0.27, 0], c: C.skin },
    { s: [0.62, 0.14, 0.58], p: [0, 0.56, -0.01], c: C.hair },
    { s: [0.62, 0.36, 0.12], p: [0, 0.36, -0.25], c: C.hair },
    { s: [0.06, 0.24, 0.4], p: [-0.3, 0.42, -0.06], c: C.hair },
    { s: [0.06, 0.24, 0.4], p: [0.3, 0.42, -0.06], c: C.hair },
    { s: [0.5, 0.1, 0.08], p: [0.04, 0.46, 0.27], c: C.hairDark },
    { s: [0.14, 0.14, 0.14], p: [0.1, 0.66, 0.04], c: C.hair, r: [0, 0, 0.5] },
    { s: [0.12, 0.12, 0.12], p: [-0.08, 0.65, -0.1], c: C.hairDark, r: [0.4, 0, -0.3] },
    { s: [0.66, 0.07, 0.62], p: [0, 0.5, 0], c: C.strap },
    { s: [0.21, 0.16, 0.06], p: [-0.13, 0.5, 0.3], c: C.strap },
    { s: [0.21, 0.16, 0.06], p: [0.13, 0.5, 0.3], c: C.strap },
    { s: [0.15, 0.1, 0.03], p: [-0.13, 0.5, 0.335], c: C.lens },
    { s: [0.15, 0.1, 0.03], p: [0.13, 0.5, 0.335], c: C.lens },
    { s: [0.08, 0.05, 0.02], p: [-0.19, 0.16, 0.275], c: C.blush },
    { s: [0.08, 0.05, 0.02], p: [0.19, 0.16, 0.275], c: C.blush },
    ...(extra.head ?? []),
  ]);
  const eyes = [-1, 1].map((side) =>
    joint(head, [side * 0.12, 0.28, 0.275], [
      { s: [0.09, 0.13, 0.02], p: [0, 0, 0], c: C.eye },
      { s: [0.035, 0.035, 0.022], p: [-0.018, 0.03, 0.002], c: C.white },
    ]),
  );
  const mouth = joint(head, [0, 0.12, 0.275], [{ s: [0.13, 0.04, 0.02], p: [0, 0, 0], c: C.mouth }]);
  return { squash, legs, torso, arms, head, eyes, mouth };
}

function idlePose(pose, time) {
  const breathe = Math.sin(time * 2.4);
  pose.lift = 0;
  pose.squash = 1 + breathe * 0.012;
  pose.spin = 0;
  pose.armLx = Math.sin(time * 1.2) * 0.05;
  pose.armRx = -pose.armLx;
  pose.armLz = -0.08 - breathe * 0.02;
  pose.armRz = 0.08 + breathe * 0.02;
  pose.legs = 0;
  pose.tilt = 0;
  pose.nod = 0;
  pose.mouth = 1;
}

// Crouch, jump, land. Returns how far through the air the hop is (0..1).
function hop(pose, p, height) {
  if (p < 0.15) {
    pose.squash = 1 - 0.22 * (p / 0.15);
    return 0;
  }
  if (p < 0.8) {
    const q = (p - 0.15) / 0.65;
    pose.lift = height * 4 * q * (1 - q);
    pose.squash = 1.08;
    pose.legs = 0.5 * Math.sin(q * Math.PI);
    return q;
  }
  pose.squash = 1 - 0.18 * Math.sin(((p - 0.8) / 0.2) * Math.PI);
  return 1;
}

function actionPose(pose, name, p, time) {
  const ease = Math.min(1, p * 6, (1 - p) * 6);
  switch (name) {
    case 'place':
      hop(pose, p, 0.7);
      pose.armRx = -2.7 * ease;
      pose.armLx = 0.5 * ease;
      pose.mouth = 1.8;
      break;
    case 'spin':
      pose.spin = hop(pose, p, 0.9) * Math.PI * 2;
      pose.armLz = -1.3 * ease;
      pose.armRz = 1.3 * ease;
      pose.mouth = 1.8;
      break;
    case 'cheer':
      hop(pose, p, 0.6);
      pose.armLz = -ARM_UP * ease;
      pose.armRz = ARM_UP * ease;
      pose.mouth = 2;
      break;
    case 'scratch':
      pose.armRz = (2.85 + Math.sin(time * 26) * 0.14) * ease;
      pose.armRx = -0.35 * ease;
      pose.tilt = -0.22 * ease;
      pose.nod = -0.08 * ease;
      pose.mouth = 0.55;
      pose.squash = 1 - 0.03 * ease;
      break;
    case 'wave':
      pose.armRz = (2.5 + Math.sin(time * 14) * 0.3) * ease;
      pose.tilt = 0.12 * ease;
      pose.mouth = 1.6;
      break;
  }
}

/**
 * The hero with idle life (breathing, blinking, looking around) and short actions.
 * getView() returns the camera position, so idle glances go to the player.
 * outfit (biome.hero): { colors, head, torso }.
 */
export function createHero(scene, spot, getView, outfit = {}) {
  const root = new THREE.Group();
  root.position.set(spot.x, spot.y, spot.z);
  root.scale.setScalar(SCALE);
  scene.add(root);
  const rig = buildRig(root, { ...HERO_COLORS, ...outfit.colors }, outfit);
  const pose = {};
  const look = { yaw: 0, goal: 0, next: 1 };
  const blink = { next: 2, until: 0 };
  let action = null;
  let party = false;
  let facing = 0;
  let faceTarget = null;

  function start(name, target = null) {
    action = { name, t: 0, duration: ACTIONS[name] };
    faceTarget = target;
  }

  function faceGoal() {
    const aim = faceTarget ?? getView();
    return Math.atan2(aim.x - root.position.x, aim.z - root.position.z);
  }

  function updateIdleLife(dt, time) {
    if (time > look.next) {
      look.goal = Math.random() < 0.35 ? 0 : (Math.random() - 0.5) * 1.4;
      look.next = time + 1.8 + Math.random() * 2.5;
    }
    look.yaw = approach(look.yaw, action ? 0 : look.goal, 5, dt);
    if (time > blink.next) {
      blink.until = time + 0.13;
      blink.next = time + (Math.random() < 0.2 ? 0.25 : 2 + Math.random() * 3);
    }
  }

  function apply(time) {
    const sx = 1 / Math.sqrt(pose.squash);
    rig.squash.scale.set(sx, pose.squash, sx);
    rig.squash.position.y = pose.lift / SCALE;
    rig.squash.rotation.y = pose.spin;
    rig.legs[0].rotation.x = pose.legs;
    rig.legs[1].rotation.x = -pose.legs;
    rig.arms[0].rotation.set(pose.armLx, 0, pose.armLz);
    rig.arms[1].rotation.set(pose.armRx, 0, pose.armRz);
    rig.head.rotation.set(pose.nod, look.yaw, pose.tilt);
    const eyeScale = time < blink.until ? 0.12 : 1;
    rig.eyes[0].scale.y = eyeScale;
    rig.eyes[1].scale.y = eyeScale;
    rig.mouth.scale.set(pose.mouth > 1 ? 1.2 : 1, pose.mouth, 1);
  }

  return {
    update(dt, time) {
      updateIdleLife(dt, time);
      idlePose(pose, time);
      if (!action && party) start('cheer');
      if (action) {
        action.t += dt;
        const p = action.t / action.duration;
        if (p >= 1) {
          action = null;
          faceTarget = null;
        } else {
          actionPose(pose, action.name, p, time);
        }
      }
      facing = approachAngle(facing, faceGoal(), TURN_RATE, dt);
      root.rotation.y = facing;
      apply(time);
    },
    // Three different happy hops so right answers do not all look the same.
    celebrate(variant, target) {
      start(['place', 'spin', 'cheer'][variant % 3], target);
    },
    scratch() {
      start('scratch');
    },
    wave() {
      if (!action) start('wave');
    },
    setParty(on) {
      party = on;
    },
    headTop(out) {
      return out.set(root.position.x, root.position.y + HEAD_TOP * SCALE, root.position.z);
    },
  };
}
