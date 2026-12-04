// A polar bear ambling beside the frozen pond; it stands up on its hind legs to cheer.
import { joint, approach, approachAngle } from '../../engine/kit.js';

const FUR = 0xfff0cc;
const FUR_SHADE = 0xe8cf9c;
const DARK = 0x241c1a;
const SIZE = 1.35;
const SPEED = 0.55;
const WAVE_TIME = 2.6;
const REAR_ANGLE = -0.95;
// Where the hind legs meet the body: the bear rears up about this line.
const HIP = [0, 0.62, -0.52];
const SHOULDER_Z = 0.5;

const BODY = [
  { s: [0.94, 0.78, 1.34], p: [0, 0.94, 0], c: FUR },
  { s: [1.02, 0.86, 0.62], p: [0, 0.98, -0.5], c: FUR },
  { s: [0.8, 0.12, 1.2], p: [0, 0.52, 0], c: FUR_SHADE },
  { s: [0.62, 0.58, 0.4], p: [0, 1.12, 0.74], c: FUR },
  { s: [0.22, 0.2, 0.14], p: [0, 1.12, -0.86], c: FUR_SHADE },
];
const HEAD = [
  { s: [0.66, 0.54, 0.52], p: [0, 0.06, 0.16], c: FUR },
  { s: [0.36, 0.26, 0.3], p: [0, -0.07, 0.55], c: FUR_SHADE },
  { s: [0.18, 0.12, 0.08], p: [0, 0.02, 0.72], c: DARK },
  { s: [0.2, 0.03, 0.02], p: [0, -0.14, 0.705], c: DARK },
  { s: [0.09, 0.09, 0.02], p: [-0.17, 0.14, 0.425], c: DARK },
  { s: [0.09, 0.09, 0.02], p: [0.17, 0.14, 0.425], c: DARK },
  ...[-1, 1].flatMap((side) => [
    { s: [0.18, 0.18, 0.12], p: [side * 0.25, 0.4, 0.02], c: FUR },
    { s: [0.09, 0.09, 0.02], p: [side * 0.25, 0.39, 0.085], c: FUR_SHADE },
  ]),
];
// A pair of legs hanging from their shared joint line.
const LEGS = [-1, 1].flatMap((side) => [
  { s: [0.34, 0.56, 0.38], p: [side * 0.31, -0.24, 0], c: FUR },
  { s: [0.36, 0.13, 0.46], p: [side * 0.31, -0.55, 0.04], c: FUR_SHADE },
]);

export function createBear({ scene, ground, view }, home, radius) {
  const root = joint(scene, [home.x, 0, home.z]);
  root.scale.setScalar(SIZE);
  const hips = joint(root, HIP);
  const front = joint(hips, [-HIP[0], -HIP[1], -HIP[2]]);
  joint(front, [0, 0, 0], BODY);
  const head = joint(front, [0, 1.18, 0.9], HEAD);
  const forelegs = joint(front, [0, HIP[1], SHOULDER_Z], LEGS);
  const hindlegs = joint(root, [0, HIP[1], HIP[2]], LEGS);

  const goal = { x: home.x, z: home.z };
  let wait = 2;
  let facing = 0.6;
  let waving = WAVE_TIME;
  let stride = 0;

  function pickGoal() {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.random() * radius;
    goal.x = home.x + Math.cos(angle) * r;
    goal.z = home.z + Math.sin(angle) * r;
    wait = 2 + Math.random() * 5;
  }

  function walk(dt) {
    const dx = goal.x - root.position.x;
    const dz = goal.z - root.position.z;
    const left = Math.hypot(dx, dz);
    if (left < 0.1) {
      if ((wait -= dt) <= 0) pickGoal();
      return false;
    }
    const step = Math.min(left, SPEED * dt);
    root.position.x += (dx / left) * step;
    root.position.z += (dz / left) * step;
    facing = Math.atan2(dx, dz);
    return true;
  }

  return {
    update(dt, time) {
      const cheering = waving < WAVE_TIME;
      let walking = false;
      if (cheering) {
        waving += dt;
        const camera = view();
        facing = Math.atan2(camera.x - root.position.x, camera.z - root.position.z);
      } else {
        walking = walk(dt);
      }
      stride = approach(stride, walking ? 1 : 0, 6, dt);
      const swing = Math.sin(time * 5) * 0.38 * stride;
      const rear = cheering && waving < WAVE_TIME - 0.4 ? REAR_ANGLE : 0;
      hips.rotation.x = approach(hips.rotation.x, rear, 6, dt);
      const up = hips.rotation.x / REAR_ANGLE;
      // Reared up, the paws pat the air.
      forelegs.rotation.x = swing * (1 - up) + (-0.5 + Math.sin(time * 11) * 0.45) * up;
      hindlegs.rotation.x = -swing;
      // At rest it sniffs the snow now and then.
      const sniff = walking || cheering ? 0 : Math.max(0, Math.sin(time * 0.7)) ** 4 * 0.55;
      head.rotation.x = sniff - hips.rotation.x * 0.8;
      head.rotation.y = walking ? 0 : Math.sin(time * 0.9) * 0.35;
      head.rotation.z = Math.sin(time * 7) * 0.18 * up;
      root.rotation.y = approachAngle(root.rotation.y, facing, 4, dt);
      root.position.y = ground(root.position.x, root.position.z) + Math.abs(Math.sin(time * 5)) * 0.05 * stride;
    },
    wave() {
      waving = 0;
    },
  };
}
