// Bloop the glow snail: glides around its spot, waves its eye stalks and lights its shell spiral.
import * as THREE from 'three';
import { joint, approach, approachAngle, MOTION } from '../../engine/kit.js';

const SCALE = 1.5;
const ROAM = 0.9;
const SPEED = 0.35;
const REACTIONS = { joy: 0.9, flip: 0.9, hide: 1.4 };
const TRAIL_EVERY = 0.35;
const SPARKS = ['#7affee', '#ff9ae0', '#fff09a'].map((hex) => new THREE.Color(hex));
const SIDES = [-1, 1];

const FOOT = [
  { s: [0.42, 0.14, 0.94], p: [0, 0.07, 0.02], c: 0xaede52 },
  { s: [0.3, 0.1, 0.2], p: [0, 0.05, -0.52], c: 0x9aca44 },
];
const HEAD = [
  { s: [0.38, 0.34, 0.26], p: [0, 0.15, 0], c: 0xc8f066 },
  { s: [0.14, 0.035, 0.02], p: [0, 0.11, 0.135], c: 0x6a2a4a },
  ...SIDES.map((side) => ({ s: [0.07, 0.05, 0.02], p: [side * 0.13, 0.15, 0.135], c: 0xff8ab0 })),
];
const stalkOf = (side) => [
  { s: [0.06, 0.24, 0.06], p: [0, 0.12, 0], c: 0xaede52 },
  { s: [0.16, 0.16, 0.14], p: [side * 0.015, 0.3, 0], c: 0xffffff },
  { s: [0.08, 0.1, 0.02], p: [side * 0.015, 0.3, 0.075], c: 0x2a1430 },
  { s: [0.03, 0.03, 0.022], p: [side * 0.015 - 0.02, 0.325, 0.077], c: 0xffffff },
];
// The shell: a plum dome with a glowing spiral on both sides.
const spiral = (x) => [
  [0.42, 0.06, 0.02, 0.18], [0.06, 0.34, -0.19, 0.01], [0.34, 0.06, -0.02, -0.15], [0.06, 0.2, 0.14, -0.04],
  [0.18, 0.06, 0.05, 0.07], [0.07, 0.08, -0.04, 0.02],
].map(([length, height, z, y]) => ({ s: [0.02, height, length], p: [x, y, z], c: 0x6affe0, g: true }));
const SHELL = [
  { s: [0.46, 0.5, 0.58], p: [0, 0, 0], c: 0x9a44a8 },
  { s: [0.4, 0.62, 0.42], p: [0, 0, 0], c: 0xb858bc },
  { s: [0.42, 0.42, 0.68], p: [0, 0, 0], c: 0x84389a },
  ...spiral(-0.237),
  ...spiral(0.237),
  { s: [0.12, 0.02, 0.12], p: [0.06, 0.32, 0.04], c: 0xffb0e8, g: true },
];

function build(scene) {
  const root = new THREE.Group();
  root.scale.setScalar(SCALE);
  scene.add(root);
  const body = joint(root, [0, 0, 0], FOOT);
  const head = joint(body, [0, 0.1, 0.38], HEAD);
  const stalks = SIDES.map((side) => joint(head, [side * 0.11, 0.3, 0], stalkOf(side)));
  const shell = joint(body, [0, 0.42, -0.12], SHELL);
  return { root, body, head, stalks, shell };
}

/** biome.pet as a function: { update, cheer, puzzled, setParty }. */
export function createSnail({ scene, home, ground, view, particles }) {
  const rig = build(scene);
  const pos = new THREE.Vector2(home.x, home.z);
  const goal = pos.clone();
  const step = new THREE.Vector2();
  let wait = 1;
  let facing = 0;
  let reaction = null;
  let party = false;
  let trail = 0;
  let tucked = 0;

  function react(name) {
    reaction = { name, t: 0, duration: REACTIONS[name] };
  }

  function glide(dt) {
    const left = step.copy(goal).sub(pos).length();
    if (left > 0.05) {
      pos.addScaledVector(step.normalize(), Math.min(left, SPEED * dt));
      return true;
    }
    wait -= dt;
    if (wait <= 0) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * ROAM;
      goal.set(home.x + Math.cos(angle) * r, home.z + Math.sin(angle) * r);
      wait = 1.5 + Math.random() * 3;
    }
    return false;
  }

  function sparkle(count) {
    for (let i = 0; i < count; i++) {
      particles.glow.emit(rig.root.position.x + Math.random() - 0.5, rig.root.position.y + 0.3 + Math.random(),
        rig.root.position.z + Math.random() - 0.5, (Math.random() - 0.5) * 1.5, 1 + Math.random(), (Math.random() - 0.5) * 1.5,
        SPARKS[i % SPARKS.length], 0.8 + Math.random() * 0.5, 0.1, MOTION.firefly, 2);
    }
  }

  return {
    update(dt, time) {
      if (!reaction && party) react('joy');
      const moving = !reaction && glide(dt);
      const camera = view();
      const aimX = moving ? goal.x : camera.x;
      const aimZ = moving ? goal.y : camera.z;
      // Turned a little aside at rest, so the shell shows.
      facing = approachAngle(facing, Math.atan2(aimX - pos.x, aimZ - pos.y) + (moving ? 0 : 0.7), 4, dt);
      let lift = 0;
      let spin = 0;
      let hiding = 0;
      if (reaction) {
        reaction.t += dt;
        const p = Math.min(1, reaction.t / reaction.duration);
        if (reaction.name === 'hide') hiding = Math.min(1, p * 5, (1 - p) * 5);
        else lift = Math.sin(p * Math.PI) * 0.7;
        if (reaction.name === 'flip') spin = p * Math.PI * 2;
        if (p >= 1) reaction = null;
      }
      tucked = approach(tucked, hiding, 10, dt);
      const squash = moving ? Math.sin(time * 7) * 0.08 : Math.sin(time * 2.5) * 0.025;
      rig.root.position.set(pos.x, ground(pos.x, pos.y) + lift, pos.y);
      rig.root.rotation.y = facing + spin;
      rig.body.scale.set(1, 1 - squash * 0.5, 1 + squash);
      rig.head.position.z = 0.38 - tucked * 0.26;
      rig.head.scale.setScalar(1 - tucked * 0.35);
      rig.stalks.forEach((stalk, i) => {
        stalk.scale.y = 1 - tucked * 0.8;
        stalk.rotation.z = Math.sin(time * 2.2 + i * 2) * 0.18 + (i ? -0.12 : 0.12);
      });
      rig.shell.rotation.z = Math.sin(time * (reaction ? 14 : 1.6)) * (reaction ? 0.14 : 0.03);
      trail -= dt;
      if (moving && trail <= 0) {
        trail = TRAIL_EVERY;
        particles.glow.emit(pos.x - Math.sin(facing) * 0.8, rig.root.position.y + 0.05, pos.y - Math.cos(facing) * 0.8,
          0, 0.05, 0, SPARKS[0], 2, 0.1, MOTION.firefly, 1.4);
      }
    },
    cheer(streak) {
      react(streak % 2 ? 'joy' : 'flip');
      sparkle(10);
    },
    puzzled() {
      react('hide');
    },
    setParty(on) {
      party = on;
    },
  };
}
