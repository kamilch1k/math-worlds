// The pet is a little penguin: it waddles after nothing in particular, flaps when you are right and
// belly-slides on every second one. Also the hero's winter clothes.
import { joint, approach, approachAngle, MOTION } from '../../engine/kit.js';
import { PENGUIN_BODY, PENGUIN_EYES, PENGUIN_EYES_AT, flipper } from './animals.js';

const SIZE = 1.45;
const WANDER = 1;
const SPEED = 0.7;
const DURATIONS = { joy: 1, slide: 1.8, puzzled: 1.4 };
const SLIDE_RADIUS = 0.9;
const SCARF = [
  { s: [0.58, 0.1, 0.5], p: [0, 0.65, 0], c: 0xe0383c },
  { s: [0.13, 0.24, 0.05], p: [0.14, 0.52, 0.27], c: 0xe0383c },
  { s: [0.135, 0.05, 0.055], p: [0.14, 0.46, 0.27], c: 0xffd447 },
];

export function createPenguin({ scene, home, ground, view, particles }) {
  const root = joint(scene, [home.x, 0, home.z]);
  root.scale.setScalar(SIZE);
  // Pivot at the feet: rocking for the waddle and tipping onto the belly both turn about it.
  const body = joint(root, [0, 0, 0], [...PENGUIN_BODY, ...SCARF]);
  const eyes = joint(body, PENGUIN_EYES_AT, PENGUIN_EYES);
  const wings = [-1, 1].map((side) => joint(body, [side * 0.28, 0.62, 0], flipper(side)));

  const goal = { x: home.x, z: home.z };
  const blink = { next: 2, until: 0 };
  const sparkle = { r: 0.8, g: 0.92, b: 1 };
  let wait = 1;
  let reaction = null;
  let party = false;
  let facing = 0;
  let heading = 0;
  let flapping = 0;

  function react(name) {
    reaction = { name, t: 0, x: root.position.x, z: root.position.z };
  }

  function pickGoal() {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.random() * WANDER;
    goal.x = home.x + Math.cos(angle) * r;
    goal.z = home.z + Math.sin(angle) * r;
    wait = 0.8 + Math.random() * 2.5;
  }

  // Waddles toward the goal; returns whether it is on the move.
  function walk(dt) {
    const dx = goal.x - root.position.x;
    const dz = goal.z - root.position.z;
    const left = Math.hypot(dx, dz);
    if (left < 0.08) {
      if ((wait -= dt) <= 0) pickGoal();
      return false;
    }
    const step = Math.min(left, SPEED * dt);
    root.position.x += (dx / left) * step;
    root.position.z += (dz / left) * step;
    facing = Math.atan2(dx, dz);
    return true;
  }

  // One full loop on the belly, back to where it began.
  function slide(pose, p) {
    const turn = p * Math.PI * 2;
    root.position.x = reaction.x + Math.sin(turn) * SLIDE_RADIUS;
    root.position.z = reaction.z + (1 - Math.cos(turn)) * SLIDE_RADIUS * 0.6;
    facing = Math.atan2(Math.cos(turn), Math.sin(turn) * 0.6);
    pose.tip = 1.35 * Math.min(1, p * 6, (1 - p) * 6);
    pose.lift = 0.22 * pose.tip / 1.35;
    pose.flap = 1.1;
    if (Math.random() < 0.6) {
      particles.lit.emit(root.position.x, ground(root.position.x, root.position.z) + 0.1, root.position.z,
        (Math.random() - 0.5) * 2, 0.8 + Math.random(), (Math.random() - 0.5) * 2, sparkle, 0.5, 0.14, MOTION.puff);
    }
  }

  function reactionPose(pose, time) {
    const p = reaction.t / DURATIONS[reaction.name];
    if (p >= 1) {
      reaction = null;
    } else if (reaction.name === 'joy') {
      pose.lift = Math.abs(Math.sin(p * Math.PI * 2)) * 0.4;
      pose.spin = p * Math.PI * 2;
      pose.flap = 1.5 + Math.sin(time * 28) * 0.8;
    } else if (reaction.name === 'slide') {
      slide(pose, p);
    } else {
      pose.roll = 0.32 * Math.min(1, p * 5, (1 - p) * 5);
      pose.flap = 0.8;
      pose.eyes = 1.4;
    }
  }

  return {
    update(dt, time) {
      if (!reaction && party) react('joy');
      const walking = !reaction && walk(dt);
      if (!walking && !reaction) {
        const camera = view();
        facing = Math.atan2(camera.x - root.position.x, camera.z - root.position.z);
      }
      const pose = { lift: 0, spin: 0, tip: 0, roll: 0, flap: 0.12 + Math.max(0, Math.sin(time * 2.3)) ** 8, eyes: 1 };
      if (walking) {
        pose.roll = Math.sin(time * 11) * 0.2;
        pose.lift = Math.abs(Math.cos(time * 11)) * 0.05;
        pose.flap = 0.45;
      }
      if (reaction) {
        reaction.t += dt;
        reactionPose(pose, time);
      }
      flapping = approach(flapping, pose.flap, 18, dt);
      root.position.y = ground(root.position.x, root.position.z) + pose.lift;
      heading = approachAngle(heading, facing, 8, dt);
      root.rotation.y = heading + pose.spin;
      body.rotation.set(pose.tip, 0, pose.roll);
      wings[0].rotation.z = -flapping;
      wings[1].rotation.z = flapping;
      if (time > blink.next) {
        blink.until = time + 0.12;
        blink.next = time + 1.5 + Math.random() * 3;
      }
      eyes.scale.set(pose.eyes, time < blink.until ? 0.12 : pose.eyes, 1);
    },
    cheer(streak) {
      react(streak % 2 ? 'joy' : 'slide');
    },
    puzzled() {
      react('puzzled');
    },
    setParty(on) {
      party = on;
    },
  };
}

// A red parka, a bobble hat and a scarf, so the explorer stands out on the snow.
export const OUTFIT = {
  colors: { hoodie: 0xe2443c, hoodieDark: 0xb72c2a, hoodieLight: 0xff7a62, pants: 0x2c4675, pack: 0x2f8f9a, packDark: 0x1f6672 },
  head: [
    { s: [0.68, 0.2, 0.64], p: [0, 0.66, -0.01], c: 0x23a0a8 },
    { s: [0.5, 0.1, 0.46], p: [0, 0.8, -0.01], c: 0x23a0a8 },
    { s: [0.7, 0.09, 0.66], p: [0, 0.59, -0.01], c: 0xf6f9ff },
    { s: [0.2, 0.18, 0.2], p: [0, 0.93, -0.01], c: 0xf6f9ff },
  ],
  torso: [
    { s: [0.66, 0.13, 0.44], p: [0, 0.53, 0], c: 0xffd447 },
    { s: [0.15, 0.3, 0.05], p: [0.16, 0.38, 0.21], c: 0xffd447 },
  ],
};
