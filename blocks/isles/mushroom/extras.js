// Life on the isle: wandering sporelings, glow moths, frogs in the lake, floating spore puffs,
// and the rewards (spore bursts and the fairy ring).
import { createWanderers, createFlutter, createLeapers } from '../../engine/kit.js';
import { SPORELING, BLUE_SPORELING, PINK_SPORELING, FROG } from './folk.js';
import { createPuffs } from './puffs.js';
import { createFairyRing } from './fairy-ring.js';

export function extras(game) {
  const { scene, particles, biome, terrain } = game;
  const puffs = createPuffs(game);
  const ring = createFairyRing(game);
  const life = [
    createWanderers(scene, {
      animals: [
        { parts: SPORELING, at: [8.4, 3.6] },
        { parts: BLUE_SPORELING, at: [-7.2, -4.6] },
        { parts: PINK_SPORELING, at: [-6.6, 6.2] },
      ],
      ground: terrain.surface,
      radius: 1.2,
      scale: 1.15,
    }),
    createFlutter(scene, { count: 7, colors: ['#7affee', '#ff8ad8', '#fff07a'], center: [0, 4, 0], radius: 11, height: 4 }),
    createLeapers(scene, particles, {
      count: 2,
      y: biome.liquid.y,
      // Off to the left: the water in front is where rafts float.
      ring: { x: 0, z: 0, radius: [16, 20], arc: [-1.5, -0.7] },
      parts: FROG,
      splash: ['#d8c8ff', '#7affee'],
    }),
    puffs,
    ring,
  ];

  // Streak rewards call these (see streak() in index.js).
  game.sporeBurst = (times) => puffs.burst(times);
  game.fairyRing = () => ring.sprout();

  function morning() {
    puffs.setNight(false);
    puffs.calm();
    ring.clear();
  }

  return {
    update(dt, time) {
      for (const part of life) part.update(dt, time);
    },
    onMenu: morning,
    onRoundStart: morning,
    onRoundEnd() {
      puffs.setNight(true);
      puffs.burst(3);
      ring.sprout();
    },
    onBuildDone() {
      puffs.burst(3);
      ring.sprout();
    },
  };
}
