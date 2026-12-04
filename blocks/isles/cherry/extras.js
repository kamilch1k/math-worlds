// Life in the blossom garden: the scenery, koi, rabbits, butterflies and cranes, the far mountain,
// the evening lanterns and the streak rewards.
import { createFlutter, createFlock, createWanderers, approach } from '../../engine/kit.js';
import { createScenery } from './scenery.js';
import { createKoi } from './koi.js';
import { createHorizon } from './horizon.js';
import { createLights } from './lights.js';
import { createPetalWhirl, createStreamers } from './rewards.js';
import { BUNNY } from './pet.js';

export function extras(game) {
  const { scene, particles, terrain, sky, area, biome } = game;
  createScenery(scene);
  const horizon = createHorizon(scene, sky);
  const lights = createLights(scene);
  const koi = createKoi(scene, particles);
  const whirl = createPetalWhirl(particles, area);
  const streamers = createStreamers(scene);
  const { day, evening } = biome.sky;
  const parts = [
    koi,
    whirl,
    streamers,
    createFlutter(scene, { count: 8, colors: ['#ffffff', '#ffe27a', '#ffb4d4', '#b8a4ff'], center: [-3, 2.6, 4], radius: 8 }),
    createFlock(scene, { count: 5, color: '#ffffff', center: [-8, 17, -10], radius: 19, size: 0.85, speed: 0.11 }),
    createWanderers(scene, { animals: [{ parts: BUNNY, at: [-6.8, 6] }], ground: terrain.surface, radius: 0.8, scale: 1.15 }),
  ];

  // Streak rewards call these (see streak() in index.js).
  game.petalWhirl = () => whirl.start();
  game.koiLeap = () => koi.leap();

  const reset = () => {
    streamers.lower();
    lights.clear();
  };

  return {
    update(dt, time) {
      for (const part of parts) part.update(dt, time);
      // The sky's own daylight says how far the evening has come.
      const night = Math.min(1, Math.max(0, (day.light - sky.light.value) / (day.light - evening.light) * 1.25));
      horizon.update(night);
      lights.update(dt, time, night);
    },
    onMenu: reset,
    onRoundStart: reset,
    onRoundEnd() {
      lights.release();
      koi.leap();
    },
    onBuildDone() {
      streamers.raise();
      whirl.start();
      koi.leap();
    },
  };
}
