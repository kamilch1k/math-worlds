// Where things stand: on their orbits, or side by side in the line-up. Also the camera shot of each.
import * as THREE from 'three';
import { VIEW, PLANETS, START_ANGLE } from '../catalog.js';
import { BODIES } from '../../core/topics/astro/data.js';

const MIN_ORBIT_FRAME = VIEW.earth.orbit;
// Angles (0 is nearest the camera) for the planets a question is about, by how many there are.
const SLOTS = { 1: [-0.85], 2: [-0.95, 0.9], 3: [-1.15, -0.1, 1.15], 4: [-1.3, -0.45, 0.45, 1.3] };
const LINEUP = { width: 18, radius: 5.2, gap: 0.035 };
// How far each body's picture reaches sideways and up, in radii (rings stick out; Uranus's stand upright).
const EXTENT = { saturn: 2.15, uranus: 1.15 };
const HEIGHT = { uranus: 2.05 };
// Other planets this close (radians) to an asked-about one are moved out of its way.
const CLEARANCE = 0.5;

export function createOrbitClock() {
  const angle = { ...START_ANGLE, moon: 1.2 };

  function position(id, out) {
    if (id === 'sun') return out.set(0, 0, 0);
    if (id === 'moon') {
      position('earth', out);
      const around = VIEW.moon.orbit;
      out.x += Math.sin(angle.moon) * around;
      out.y += around * 0.12;
      out.z += Math.cos(angle.moon) * around;
      return out;
    }
    const radius = VIEW[id].orbit;
    return out.set(Math.sin(angle[id]) * radius, 0, Math.cos(angle[id]) * radius);
  }

  return {
    angle,
    position,
    // pace: 1 is the usual speed, 0 holds the planets still. held: ids that do not move.
    advance(dt, pace, held = []) {
      for (const id of [...PLANETS, 'moon']) {
        if (!held.includes(id)) angle[id] += VIEW[id].pace * pace * dt;
      }
    },
    // Puts the asked-about planets in front, nearest the Sun first from the left.
    arrange(ids) {
      const sorted = [...ids].sort((a, b) => VIEW[a].orbit - VIEW[b].orbit);
      sorted.forEach((id, i) => {
        angle[id] = SLOTS[Math.min(sorted.length, 4)]?.[i] ?? angle[id];
      });
      for (const other of PLANETS.filter((id) => !sorted.includes(id))) {
        const near = sorted.some((id) => Math.cos(angle[other] - angle[id]) > Math.cos(CLEARANCE));
        if (near) angle[other] += Math.PI;
      }
      return sorted;
    },
  };
}

// Aimed a little in front of the Sun: perspective makes the near half of an orbit reach further.
const orbitShot = (radius, pitch) => () => ({
  target: new THREE.Vector3(0, 0, radius * 0.17),
  halfW: radius * 1.06 + 0.7,
  halfH: radius * Math.sin(pitch) * 1.1 + 1.4,
  yaw: 0,
  pitch,
});

export const exploreShot = orbitShot(VIEW.neptune.orbit, 0.66);

export function orbitsShot(ids) {
  return orbitShot(Math.max(MIN_ORBIT_FRAME, ...ids.map((id) => VIEW[id]?.orbit ?? 0)), 0.72);
}

export const yearShot = (id) => orbitShot(Math.max(VIEW[id].orbit, VIEW.mercury.orbit), 0.95);

// Turned a good way from the Sun's direction, so part of the night side shows.
const sunnyYaw = (at) => Math.atan2(-at.x, -at.z) + 0.75;

/** A close look at one body from its sunny side; it follows the body as it moves. */
export function focusShot(clock, id) {
  const target = new THREE.Vector3();
  const reach = id === 'sun' ? 1.5 : id === 'saturn' ? 2.35 : 1.35;
  const size = VIEW[id].size * reach;
  const tall = VIEW[id].size * Math.max(reach, HEIGHT[id] ?? 0);
  // The Moon goes beside the Earth as seen by the camera: a far camera (a phone's) would
  // otherwise find the Earth standing in front of it.
  if (id === 'moon') clock.angle.moon = sunnyYaw(clock.position('earth', target)) - Math.PI / 2;
  return () => {
    clock.position(id, target);
    const yaw = id === 'sun' ? 0 : sunnyYaw(target);
    return { target, halfW: size, halfH: tall, yaw, pitch: 0.16 };
  };
}

/** True relative sizes, side by side. Returns { radius, x } per id and the shot that fits them. */
export function lineup(ids) {
  const diameters = ids.map((id) => BODIES[id].diameterK);
  const extents = ids.map((id) => EXTENT[id] ?? 1);
  const total = diameters.reduce((sum, d, i) => sum + d * extents[i], 0);
  const biggest = Math.max(...diameters);
  const gap = Math.max(total * LINEUP.gap, biggest * 0.06);
  const scale = Math.min(
    LINEUP.width / (total + gap * (ids.length - 1)),
    (LINEUP.radius * 2) / biggest,
  );
  const width = (total + gap * (ids.length - 1)) * scale;
  const spots = {};
  let left = -width / 2;
  ids.forEach((id, i) => {
    const slot = diameters[i] * extents[i] * scale;
    spots[id] = { x: left + slot / 2, radius: (diameters[i] * scale) / 2 };
    left += slot + gap * scale;
  });
  const tall = (biggest * scale) / 2;
  const ringTop = Math.max(...ids.map((id) => spots[id].radius * (HEIGHT[id] ?? 0)));
  const shot = () => ({
    target: new THREE.Vector3(0, -tall * 0.14, 0),
    halfW: width / 2 + tall * 0.08 + 0.8,
    halfH: Math.max(tall * 1.3, ringTop + tall * 0.14) + 0.4,
    yaw: 0,
    pitch: 0.03,
  });
  return { spots, shot };
}
