// Two systems seen from space: TRAPPIST-1's seven planets and Kepler-186's five.
// Real counts, letters and star colours; the planets' looks are drawings.
import { RED, ORANGE, blankScene, addStar, addPlanet, orbitLine, glow, letterTag } from './common.js';

const place = (planet, orbit, angle) => planet.root.position.set(Math.sin(angle) * orbit, 0, Math.cos(angle) * orbit);

// [letter, map, radius, orbit, angle]: angles chosen so that no planet hides behind the star.
const SEVEN = [
  ['b', 'rust', 0.36, 2.05, 1.25],
  ['c', 'grey', 0.35, 2.7, -1.15],
  ['d', 'ice', 0.27, 3.35, 0.45],
  ['e', 'ocean', 0.33, 4.05, -0.35],
  ['f', 'rust', 0.36, 4.8, 1.65],
  ['g', 'ice', 0.4, 5.6, -1.55],
  ['h', 'grey', 0.28, 6.4, 0.1],
];

export function trappist(maps) {
  const scene = blankScene({ halfW: 6.9, halfH: 3.7, pitch: 0.5, z: 0.8 });
  const warmth = glow([[0, 'rgba(255,90,40,0.55)'], [0.35, 'rgba(200,40,20,0.18)'], [1, 'rgba(0,0,0,0)']], 9);
  scene.group.add(warmth);
  addStar(scene, { ...RED, reach: 2.1 }, 1.2);
  const planets = SEVEN.map(([letter, kind, radius, orbit, angle], i) => {
    const planet = addPlanet(scene, maps, kind, radius);
    orbitLine(scene, orbit, 0.4);
    scene.labels.push(letterTag(planet, letter));
    return { planet, orbit, angle, i };
  });
  scene.updates.push((dt, time) => {
    for (const { planet, orbit, angle, i } of planets) {
      // Swaying instead of circling keeps all seven in sight to be counted.
      place(planet, orbit, angle + Math.sin(time * (0.5 - i * 0.05) + i) * 0.16);
      planet.ball.rotation.y += dt * 0.12;
    }
  });
  scene.bloom = 0.75;
  return scene;
}

// [letter, map, radius, orbit, start angle, radians a second]
const INNER = [
  ['b', 'grey', 0.13, 1.35, 2.2, 0.55],
  ['c', 'rust', 0.15, 1.75, -1.9, 0.42],
  ['d', 'ice', 0.17, 2.2, 0.9, 0.32],
  ['e', 'grey', 0.19, 2.75, -0.2, 0.25],
];
const OUTER = { orbit: 4.9, angle: -0.46, radius: 1.15 };

export function kepler186(maps) {
  const scene = blankScene({ halfW: 4.7, halfH: 2.9, pitch: 0.24, z: 1.8 });
  addStar(scene, { ...ORANGE, reach: 2.2 }, 0.78);
  const inner = INNER.map(([letter, kind, radius, orbit, angle, speed]) => {
    const planet = addPlanet(scene, maps, kind, radius);
    orbitLine(scene, orbit);
    scene.labels.push(letterTag(planet, letter));
    return { planet, orbit, angle, speed };
  });
  const far = addPlanet(scene, maps, 'garden', OUTER.radius, undefined, 0.36);
  orbitLine(scene, OUTER.orbit, 0.45);
  scene.labels.push(letterTag(far, 'f'));
  scene.updates.push((dt, time) => {
    for (const item of inner) {
      item.angle += item.speed * dt;
      place(item.planet, item.orbit, item.angle);
    }
    place(far, OUTER.orbit, OUTER.angle + Math.sin(time * 0.17) * 0.08);
    far.ball.rotation.y += dt * 0.12;
  });
  return scene;
}
