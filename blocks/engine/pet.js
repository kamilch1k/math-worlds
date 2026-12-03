import * as THREE from 'three';
import { joint, approach, approachAngle } from './shapes.js';

const WANDER = 1.2;
const HOP_TIME = 0.3;
const HOP_STEP = 0.45;
const FLOAT_SPEED = 0.8;
const REACTIONS = { joy: 0.9, flip: 0.8, tilt: 1.4 };

function buildRig(root, { center, body, eyes, top, tail }) {
  const spinner = joint(root, [0, center, 0], body);
  return {
    spinner,
    eyes: joint(spinner, eyes.at, eyes.parts),
    top: top ? joint(spinner, top.at, top.parts) : new THREE.Group(),
    tail: tail ? joint(spinner, tail.at, tail.parts) : new THREE.Group(),
  };
}

/**
 * A little cube creature that wanders near home, cheers on right answers and tilts its head on wrong ones.
 * spec: { scale, center (body height above its feet), body: parts, eyes: { at, parts },
 *   top?: { at, parts } (wiggles), tail?: { at, parts } (wags), motion?: 'hop' | 'float', hover? }.
 * Parts are boxModel parts; the creature faces +z.
 */
export function createCubePet({ scene, home, ground, view }, spec) {
  const floats = spec.motion === 'float';
  const root = new THREE.Group();
  root.scale.setScalar(spec.scale ?? 1.5);
  scene.add(root);
  const rig = buildRig(root, spec);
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

  function drift(dt) {
    const left = pos.distanceTo(goal);
    if (left > 0.05) pos.addScaledVector(to.copy(goal).sub(pos).normalize(), Math.min(left, FLOAT_SPEED * dt));
    else if ((hopState.wait -= dt) <= 0) pickGoal();
  }

  // Returns how high through a hop the pet is (0..1).
  function move(dt) {
    if (floats) {
      drift(dt);
      return 0;
    }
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

  function reactionPose(pose) {
    const p = reaction.t / reaction.duration;
    if (p >= 1) {
      reaction = null;
    } else if (reaction.name === 'joy') {
      pose.lift = Math.abs(Math.sin(p * Math.PI * 2)) * 0.45;
      pose.spin = p * Math.PI * 2;
      pose.squash = 1.08;
    } else if (reaction.name === 'flip') {
      pose.lift = Math.sin(p * Math.PI) * 0.9;
      pose.flip = -p * Math.PI * 2;
    } else {
      pose.tilt = 0.4 * Math.min(1, p * 5, (1 - p) * 5);
      pose.eyes = 1.35;
      pose.lift = p < 0.2 ? Math.sin((p / 0.2) * Math.PI) * 0.12 : 0;
    }
  }

  return {
    update(dt, time) {
      if (!reaction && party) react('joy');
      const air = reaction ? 0 : move(dt);
      const walking = floats ? pos.distanceTo(goal) > 0.05 : hopState.t < HOP_TIME;
      const camera = view();
      const aimX = walking ? goal.x : camera.x;
      const aimZ = walking ? goal.y : camera.z;
      facing = approachAngle(facing, Math.atan2(aimX - pos.x, aimZ - pos.y), 8, dt);

      const pose = { lift: air * 0.22, squash: 1 + Math.sin(time * 3.1) * 0.025, flip: 0, spin: 0, tilt: 0, eyes: 1 };
      if (reaction) {
        reaction.t += dt;
        reactionPose(pose);
      }
      if (!floats && air === 0 && walking) pose.squash = 0.85;
      happy = approach(happy, reaction && reaction.name !== 'tilt' ? 1 : 0, 4, dt);

      const hover = floats ? (spec.hover ?? 0.8) + Math.sin(time * 2) * 0.15 : 0;
      root.position.set(pos.x, ground(pos.x, pos.y) + hover + pose.lift, pos.y);
      root.rotation.set(0, facing + pose.spin, 0);
      const side = 1 / Math.sqrt(pose.squash);
      rig.spinner.scale.set(side, pose.squash, side);
      rig.spinner.rotation.set(pose.flip, 0, pose.tilt);
      rig.top.rotation.z = Math.sin(time * 4) * 0.25 + Math.sin(time * 19) * 0.2 * happy;
      rig.tail.rotation.y = Math.sin(time * (6 + happy * 14)) * (0.3 + happy * 0.4);
      if (time > blink.next) {
        blink.until = time + 0.12;
        blink.next = time + 1.5 + Math.random() * 3;
      }
      rig.eyes.scale.set(pose.eyes, time < blink.until ? 0.12 : pose.eyes, 1);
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
