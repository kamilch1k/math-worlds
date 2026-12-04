// The macaw that keeps the child company on real wings, and the toucan that glides across the sky.
import * as THREE from 'three';
import { boxModel, joint, approach, approachAngle } from '../../engine/kit.js';
import { MACAW, MACAW_WING, TOUCAN, TOUCAN_WING, wing } from './animals.js';

const SHOULDER = [0.17, 0.44, 0];
const FLIGHT_SPEED = 5.5;
const LOOP = { time: 4.5, radius: 7.4, lift: 8.5 };
const REST = [4, 9];
// Sitting, it half turns from the camera so the beak and long tail show.
const PROFILE = 0.75;

function makeBird(scene, body, colors, size) {
  const root = boxModel(body);
  root.scale.setScalar(size);
  root.rotation.order = 'YXZ';
  const [x, y, z] = SHOULDER;
  const wings = [-1, 1].map((side) => joint(root, [side * x, y, z], wing(side, colors)));
  for (const node of wings) node.traverse((child) => { child.castShadow = false; });
  scene.add(root);
  return {
    root,
    // 0 folds the wings down the sides; 1 beats them.
    flap(time, flying, excited) {
      wings.forEach((node, i) => {
        const side = i ? 1 : -1;
        const beat = Math.sin(time * 15) * 0.9;
        const rest = -1.35 + excited * (0.9 + Math.sin(time * 24) * 0.6);
        node.rotation.z = side * (rest + (beat - rest) * flying);
        node.scale.setScalar(0.75 + flying * 0.35);
      });
    },
  };
}

/** The macaw hops between its perches, flaps when the child is right and loops round the village on streaks. */
export function createMacaw(scene, { perches, area, view }) {
  const bird = makeBird(scene, MACAW, MACAW_WING, 1.5);
  const at = new THREE.Vector3(...perches[0]);
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  const before = new THREE.Vector3();
  let perch = 0;
  let flight = null;
  let rest = REST[1];
  let excited = 0;
  let joy = 0;
  let facing = 0;

  function flyTo(next) {
    perch = next;
    from.copy(at);
    to.set(...perches[perch]);
    flight = { t: 0, duration: Math.max(1, from.distanceTo(to) / FLIGHT_SPEED), loop: false };
  }

  // A full circle over the village that starts and ends where the bird sits.
  function loop() {
    if (flight) return;
    from.copy(at);
    flight = { t: 0, duration: LOOP.time, loop: true };
  }

  function along(p, out) {
    if (!flight.loop) return out.lerpVectors(from, to, p).setY(THREE.MathUtils.lerp(from.y, to.y, p) + Math.sin(p * Math.PI) * 1.8);
    const out01 = Math.min(1, Math.sin(p * Math.PI) * 1.6);
    const angle = Math.atan2(from.x - area.x, from.z - area.z) + p * Math.PI * 2;
    out.set(area.x + Math.sin(angle) * LOOP.radius, area.y + LOOP.lift, area.z + Math.cos(angle) * LOOP.radius);
    return out.lerpVectors(from, out, out01);
  }

  function fly(dt) {
    flight.t += dt;
    const p = Math.min(1, flight.t / flight.duration);
    before.copy(at);
    along(p, at);
    const dx = at.x - before.x;
    const dz = at.z - before.z;
    if (dx || dz) facing = approachAngle(facing, Math.atan2(dx, dz), 10, dt);
    if (p < 1) return;
    flight = null;
    rest = REST[0] + Math.random() * (REST[1] - REST[0]);
  }

  return {
    loop,
    cheer() {
      joy = 1;
    },
    update(dt, time) {
      if (flight) {
        fly(dt);
      } else {
        facing = approachAngle(facing, Math.atan2(view().x - at.x, view().z - at.z) + PROFILE, 4, dt);
        if ((rest -= dt) <= 0) flyTo((perch + 1) % perches.length);
      }
      joy = Math.max(0, joy - dt * 0.8);
      excited = approach(excited, joy > 0 ? 1 : 0, 8, dt);
      const bob = flight ? 0 : Math.abs(Math.sin(time * 9)) * 0.22 * excited;
      bird.root.position.set(at.x, at.y + bob, at.z);
      bird.root.rotation.set(flight ? 0.35 : 0, facing, flight ? 0 : Math.sin(time * 1.7) * 0.05);
      bird.flap(time, flight ? 1 : 0, excited);
    },
  };
}

/** A toucan gliding in a wide, slow ring over the forest, wings spread: one mesh, no shadow. */
export function createToucan(scene, { center: [cx, cy, cz], radius, speed }) {
  const spread = [-1, 1].flatMap((side) => wing(side, TOUCAN_WING).map((part) => ({ ...part, p: [part.p[0] + side * 0.17, part.p[1] + 0.44, part.p[2]] })));
  const root = boxModel([...TOUCAN, ...spread]);
  root.children[0].castShadow = false;
  root.scale.setScalar(1.7);
  root.rotation.order = 'YXZ';
  scene.add(root);
  return {
    update(dt, time) {
      const angle = time * speed;
      root.position.set(cx + Math.sin(angle) * radius, cy + Math.sin(time * 1.3) * 0.6, cz + Math.cos(angle) * radius * 0.6);
      root.rotation.set(0.3, Math.atan2(Math.cos(angle), -Math.sin(angle) * 0.6), Math.sin(time * 2.1) * 0.18);
    },
  };
}
