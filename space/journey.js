import * as THREE from 'three';
import { createPlanet, PLANET_KINDS } from './planets.js';
import { createStarTrail } from './star-trail.js';
import { easeOutBack, smooth, damp, rand } from './motion.js';

const STARS_PER_PLANET = 5;
const PLANET_RADIUS = 1.75;
const VISIT_RADIUS = 0.55;
const SHOWCASE_RADIUS = 2;
const FAR = new THREE.Vector3(10, 2.6, -46);
const NEAR = new THREE.Vector3(3.9, 0.7, -2.5);
const SHOWCASE = new THREE.Vector3(2.9, 1, -7);
export const LAND = new THREE.Vector3(0, -3.1, 0);
export const LAND_RADIUS = 2.3;
const ROW = { x0: -5.4, step: 1.55, perRow: 7, y: 3.35, z: -2.5 };
const FINALE_ARC = { radius: 6.2, z: -1.5, from: 2.7, to: 0.44, size: 0.75 };
const APPROACH_RATE = 2.2;
const ARRIVED_AT = 0.97;
const ARRIVE_HOLD = 1.2;
const MOVE_TIME = 1.4;
const POP_TIME = 0.7;

function shuffledKinds() {
  const kinds = Object.keys(PLANET_KINDS);
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  return kinds;
}

function rowSlot(index, out) {
  const row = Math.floor(index / ROW.perRow);
  const col = index % ROW.perRow;
  return out.set(ROW.x0 + col * ROW.step + row * ROW.step * 0.5, ROW.y + row * 0.9 + Math.sin(col * 1.7) * 0.22, ROW.z - row * 3);
}

/**
 * The trip: the planet you fly toward, the row of planets already visited,
 * and the trail of collected stars. Every STARS_PER_PLANET stars you arrive somewhere new.
 */
export function createJourney(scene, particles, rocket) {
  const trail = createStarTrail(scene, particles, rocket);
  const planets = [];
  const visited = [];
  let destination = null;
  let leaving = null;
  let leaveIn = 0;
  let kinds = shuffledKinds();
  let kindIndex = 0;

  function addPlanet(kind, pos, radius) {
    const planet = createPlanet(kind);
    scene.add(planet.group);
    const entry = { planet, pos: pos.clone(), radius, pop: 0, progress: 0, target: 0, base: 0, still: false, glide: null, bob: rand(0, 6) };
    planets.push(entry);
    return entry;
  }

  function glide(entry, to, radius, seconds) {
    entry.glide = { from: entry.pos.clone(), to: to.clone(), r0: entry.radius, r1: radius, t: 0, seconds };
  }

  function nextKind() {
    kindIndex += 1;
    return kinds[(kindIndex - 1) % kinds.length];
  }

  // base: how many stars were already collected when this planet became the goal.
  function nextDestination(base) {
    destination = addPlanet(nextKind(), FAR, PLANET_RADIUS);
    destination.base = base;
    destination.still = true;
    aim();
  }

  function aim() {
    destination.target = Math.min(1, (trail.count - destination.base) / STARS_PER_PLANET);
  }

  function clear() {
    for (const entry of planets) entry.planet.dispose();
    planets.length = 0;
    visited.length = 0;
    destination = null;
    leaving = null;
    trail.clear();
  }

  function arrive(entry) {
    if (leaving) settleLeaving();
    entry.still = false;
    leaving = entry;
    leaveIn = ARRIVE_HOLD;
    nextDestination(entry.base + STARS_PER_PLANET);
    journey.onArrive?.(entry.planet, entry.pos);
  }

  function settleLeaving() {
    visited.push(leaving);
    glide(leaving, rowSlot(visited.length - 1, new THREE.Vector3()), VISIT_RADIUS, MOVE_TIME);
    leaving = null;
  }

  function placePlanet(entry, dt, time) {
    entry.pop = Math.min(1, entry.pop + dt / POP_TIME);
    if (entry.glide) {
      const g = entry.glide;
      g.t = Math.min(1, g.t + dt / g.seconds);
      const e = smooth(g.t);
      entry.pos.lerpVectors(g.from, g.to, e);
      entry.radius = g.r0 + (g.r1 - g.r0) * e;
      if (g.t >= 1) entry.glide = null;
    } else if (entry === destination) {
      entry.progress += (entry.target - entry.progress) * damp(dt, APPROACH_RATE);
      entry.pos.lerpVectors(FAR, NEAR, entry.progress);
      if (entry.target >= 1 && entry.progress > ARRIVED_AT) arrive(entry);
    }
    const group = entry.planet.group;
    const bob = entry.still ? 0 : Math.sin(time * 0.8 + entry.bob) * 0.08 * entry.radius;
    group.position.set(entry.pos.x, entry.pos.y + bob, entry.pos.z);
    group.scale.setScalar(entry.radius * easeOutBack(entry.pop));
    entry.planet.update(dt, time);
  }

  const journey = {
    onArrive: null,
    onStarLanded: null,
    trail,
    get visitedCount() {
      return visited.length + (leaving ? 1 : 0);
    },
    showcase() {
      clear();
      addPlanet('gas', SHOWCASE, SHOWCASE_RADIUS);
    },
    reset() {
      clear();
      kinds = shuffledKinds();
      kindIndex = 0;
      nextDestination(0);
    },
    collect() {
      trail.collect();
      if (destination) aim();
    },
    // Lays everything out for the round-end shot; returns the planet the rocket lands on.
    finale() {
      if (leaving) settleLeaving();
      // Planets earned by answers so fast the rocket had no time to reach them pop out of the landing planet.
      const earned = Math.floor(trail.count / STARS_PER_PLANET);
      while (visited.length < earned) {
        visited.push(addPlanet(nextKind(), LAND, FINALE_ARC.size));
      }
      const landing = destination;
      destination = null;
      if (landing) glide(landing, LAND, LAND_RADIUS, 2);
      const n = visited.length;
      const spot = new THREE.Vector3();
      visited.forEach((entry, j) => {
        const a = n === 1 ? Math.PI / 2 : FINALE_ARC.from + ((FINALE_ARC.to - FINALE_ARC.from) * j) / (n - 1);
        spot.set(LAND.x + Math.cos(a) * FINALE_ARC.radius, LAND.y + Math.sin(a) * FINALE_ARC.radius, FINALE_ARC.z);
        glide(entry, spot, FINALE_ARC.size, 1.8);
      });
      trail.arrangeArc(LAND);
      return landing?.planet;
    },
    update(dt, time) {
      if (leaving) {
        leaveIn -= dt;
        if (leaveIn <= 0) settleLeaving();
      }
      for (const entry of planets) placePlanet(entry, dt, time);
      trail.update(dt, time);
    },
  };
  trail.onLanded = (count) => journey.onStarLanded?.(count);
  return journey;
}
