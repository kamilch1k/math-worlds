// The other cars of the race. Each keeps its own distance and a steady pace a little above the player's
// cruise, so a player who stops solving drops back and every right answer (a nitro burst) gains ground.
import { createCar } from './car.js';
import { heading, path } from './track.js';

const RIVALS = [
  { color: 0xf07851, stripe: 0xefe4be, lane: 1.8, start: 11, pace: 11.6 },
  { color: 0x8a7dff, stripe: 0xfff3c4, lane: -3.75, start: 24, pace: 12.1 },
  { color: 0xffd25a, stripe: 0x2f3440, lane: 4.1, start: 37, pace: 12.6 },
  { color: 0x5fd0ff, stripe: 0xff6f91, lane: 1.8, start: 52, pace: 13.1 },
];
// A rival too far ahead or behind eases off or pushes on, so the race never runs away from either side.
const MAX_LEAD = 70;
const MAX_TRAIL = 45;
const CATCH_UP = 0.05;
const MAX_PULL = 0.5;
const clampPull = (pull) => Math.max(-MAX_PULL, Math.min(MAX_PULL, pull));
// Shown from just behind the camera to the end of the drawn road.
const SHOW_BEHIND = -6;
const SHOW_AHEAD = 170;

export function createRivals(scene) {
  const cars = RIVALS.map((spec) => {
    const car = createCar({ ...spec, rival: true });
    scene.add(car.group);
    return { ...spec, car, distance: 0, speed: 0 };
  });

  return {
    reset(playerDistance) {
      for (const rival of cars) {
        rival.distance = playerDistance + rival.start;
        rival.speed = 0;
      }
    },

    /** Moves the field; `racing` is false on the menu, where the grid waits. */
    update(dt, time, playerDistance, racing) {
      const centre = path(playerDistance);
      cars.forEach((rival, i) => {
        const gap = rival.distance - playerDistance;
        const pull = clampPull(gap > MAX_LEAD ? -(gap - MAX_LEAD) * CATCH_UP : gap < -MAX_TRAIL ? (-MAX_TRAIL - gap) * CATCH_UP : 0);
        const target = racing ? rival.pace * (1 + 0.06 * Math.sin(time * 0.4 + i * 1.7)) + pull * rival.pace : 0;
        rival.speed += (target - rival.speed) * Math.min(1, dt * 1.5);
        rival.distance += rival.speed * dt;

        const offset = rival.distance - playerDistance;
        rival.car.group.visible = offset > SHOW_BEHIND && offset < SHOW_AHEAD;
        rival.car.group.position.set(path(rival.distance) - centre + rival.lane, 0, -offset);
        rival.car.group.rotation.y = heading(rival.distance);
        rival.car.update(dt, time, rival.speed, 0, 0, 0);
      });
    },

    /** 1 when the player leads the field. */
    place(playerDistance) {
      return 1 + cars.filter((rival) => rival.distance > playerDistance).length;
    },

    count: cars.length + 1,
  };
}
