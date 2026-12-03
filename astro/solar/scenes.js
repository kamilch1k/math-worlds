// What each scene kind of the solar system does: which bodies stand where, how they move,
// what is drawn over them, the camera shot and the name tags.
import * as THREE from 'three';
import { local } from '../../core/i18n.js';
import { BODIES } from '../../core/topics/astro/data.js';
import { VIEW, ORDER, PLANETS } from '../catalog.js';
import { TEXT, FORMAT, bodyName } from '../text.js';
import { NIGHT_FILL } from '../gfx/planet-material.js';
import { exploreShot, orbitsShot, yearShot, focusShot, lineup } from './layouts.js';

const FAR_LIGHT = new THREE.Vector3(-600, 260, 520);
const SUNLIGHT = new THREE.Vector3(0, 0, 0);
const LAP_SECONDS = 6;
const LAP_REST = 2.5;
const PULSE_REST = 1.8;
// Line-up radius under which names would crowd each other.
const SMALL_BODY = 0.7;
// Map-like views light the night sides too, so every planet can be told apart.
const MAP_FILL = 0.22;

const factLine = {
  distance: (id, facts) => facts.shows(BODIES[id].distanceM) && FORMAT.distance(BODIES[id].distanceM),
  size: (id, facts) => facts.shows(BODIES[id].diameterK) && FORMAT.size(BODIES[id].diameterK),
  // The long years of the outer planets are told in Earth years, so they are written that way too.
  year(id, facts) {
    const { yearDays, yearEarthYears } = BODIES[id];
    const [length, format] = yearEarthYears ? [yearEarthYears, FORMAT.years] : [yearDays, FORMAT.days];
    return facts.shows(length) && `${local(TEXT.year)}: ${format(length)}`;
  },
};

// Everything a scene may leave out has a plain default.
const base = (tools) => ({
  visible: ORDER,
  radius: (id) => VIEW[id].size,
  position: (id, out) => tools.clock.position(id, out),
  light: () => SUNLIGHT,
  facing: () => null,
  pace: 1,
  held: [],
  // Light on the night sides.
  fill: NIGHT_FILL,
  labels: [],
  bloom: 0.75,
  draw() {},
  replay() {},
});

// A tag hanging just under (or over) a body.
function tag(tools, id, text, { over = false, kind = 'name', gap = 1.15, optional = false } = {}) {
  const up = new THREE.Vector3();
  const { root } = tools.bodies[id];
  return {
    kind,
    over,
    optional,
    text,
    at(out) {
      up.set(0, 1, 0).applyQuaternion(tools.camera.quaternion);
      out.copy(root.position).addScaledVector(up, root.scale.x * (over ? gap : -gap));
    },
  };
}

function explore(tools) {
  return {
    ...base(tools),
    shot: exploreShot,
    radius: (id) => VIEW[id].size * (id === 'sun' ? 1 : 1.35),
    pace: 0.35,
    fill: MAP_FILL,
    labels: ['sun', ...PLANETS].map((id) => tag(tools, id, () => [bodyName(id)], { kind: 'name small', optional: true })),
  };
}

function focus(tools, { body }) {
  return {
    ...base(tools),
    shot: focusShot(tools.clock, body),
    pace: 0,
    facing: (id, yaw) => (id === body || (body === 'earth' && id === 'moon') ? yaw : null),
    bloom: body === 'sun' ? 0.45 : 0.6,
  };
}

function highlighted(tools, ids, facts) {
  const planets = tools.clock.arrange(ids.filter((id) => PLANETS.includes(id)));
  return {
    ...base(tools),
    visible: ORDER.filter((id) => id !== 'moon'),
    shot: orbitsShot(planets),
    orbitsLit: planets,
    fill: MAP_FILL,
    // Planets asked about grow a little so they are easy to tell apart.
    radius: (id) => VIEW[id].size * (planets.includes(id) ? 1.3 : 1),
    held: planets,
    pace: 0.5,
    labels: [
      tag(tools, 'sun', () => [bodyName('sun')], { over: true, gap: 1.05 }),
      ...planets.map((id) => tag(tools, id, () => [bodyName(id), factLine.distance(id, facts)], { gap: 1.55 })),
    ],
  };
}

function orbits(tools, { bodies }, facts) {
  const scene = highlighted(tools, bodies, facts);
  return {
    ...scene,
    draw(time) {
      scene.orbitsLit.forEach((id, i) => {
        const { root } = tools.bodies[id];
        tools.overlays.mark(i, root.position, root.scale.x, time, true);
      });
    },
  };
}

function light(tools, { to }, facts) {
  const minutes = BODIES[to].lightMinutes;
  const duration = 1.4 + 3.6 * Math.sqrt(minutes / BODIES.neptune.lightMinutes);
  const at = new THREE.Vector3();
  let elapsed = 0;
  let progress = 0;
  const scene = highlighted(tools, [to], facts);
  // A running count would pass the answer on its way, so the counter is blank in flight and writes
  // the whole trip on arrival, once the problem has told it or the child has the answer.
  const reading = () => {
    if (progress < 1) return '…';
    return FORMAT.minutes(facts.shows(minutes) ? minutes : '?');
  };
  scene.labels = [
    tag(tools, to, () => [bodyName(to)], { gap: 1.55 }),
    {
      kind: 'counter',
      over: true,
      // Rides above the pulse, and clears the planet as it gets there.
      at: (out) => out.copy(at).setY(at.y + 0.45 + tools.bodies[to].root.scale.x * progress),
      text: () => [`⏱ ${reading()}`],
    },
  ];
  return {
    ...scene,
    draw(time, dt) {
      elapsed += dt;
      progress = Math.min(1, (elapsed % (duration + PULSE_REST)) / duration);
      const { root } = tools.bodies[to];
      at.copy(tools.overlays.pulse(root.position, progress));
      tools.overlays.mark(0, root.position, root.scale.x, time, false);
    },
    replay() {
      elapsed = 0;
    },
  };
}

function year(tools, { body, laps }, facts) {
  const { clock, bodies, overlays } = tools;
  const start = -0.6;
  const counted = laps && !facts.hides(laps) ? laps : null;
  let elapsed = 0;
  let turned = 0;
  clock.angle[body] = start;
  const moons = body === 'earth' ? ['moon'] : [];
  return {
    ...base(tools),
    visible: ['sun', body, ...moons],
    shot: yearShot(body),
    fill: MAP_FILL,
    orbitsLit: [body],
    radius: (id) => (id === 'sun' ? Math.min(VIEW.sun.size, VIEW[body].orbit * 0.34) : VIEW[id].size * 1.4),
    held: [body],
    labels: [
      tag(tools, body, () => [bodyName(body), factLine.year(body, facts)], { gap: 1.6 }),
      {
        kind: 'counter',
        over: true,
        at: (out) => out.set(0, VIEW.sun.size * 1.1, 0),
        text: () => (counted ? [`${local(TEXT.lap)} ${Math.min(counted, Math.floor(turned / (Math.PI * 2)) + 1)} / ${counted}`] : []),
      },
    ],
    draw(time, dt) {
      elapsed += dt;
      const lapTime = counted ? elapsed % (counted * LAP_SECONDS + LAP_REST) : elapsed;
      turned = (Math.min(lapTime, counted ? counted * LAP_SECONDS : lapTime) / LAP_SECONDS) * Math.PI * 2;
      clock.angle[body] = start + turned;
      overlays.trail(VIEW[body].orbit, start, turned);
      overlays.mark(0, bodies[body].root.position, bodies[body].root.scale.x, time, false);
    },
    replay() {
      elapsed = 0;
    },
  };
}

function inLine(tools, { bodies: ids }, facts) {
  const { spots, shot } = lineup(ids);
  return {
    ...base(tools),
    visible: ids,
    shot,
    noOrbits: true,
    radius: (id) => spots[id].radius,
    position: (id, out) => out.set(spots[id].x, 0, 0),
    light: () => FAR_LIGHT,
    facing: () => 0,
    pace: 0,
    bloom: ids.includes('sun') ? 0.25 : 0.4,
    sunHalo: 0.25,
    // Every other small body is named from above, so neighbouring names stay with their owners.
    labels: ids.map((id, i) => tag(tools, id, () => [bodyName(id), factLine.size(id, facts)], {
      gap: id === 'saturn' ? 1.35 : 1.08,
      over: i % 2 === 1 && spots[id].radius < SMALL_BODY,
    })),
  };
}

export const SCENES = { explore, focus, orbits, light, year, lineup: inLine };
