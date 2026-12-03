// Deep Reef's real objects (world.real, core/CONTRACTS.md): picks what a problem is made of, builds it
// on the sand when shown and points the camera at it.
import { createSkins } from './skins.js';
import { GridThing } from './grid.js';
import { ShareThing } from './share.js';
import { arrayStory, areaStory, shareStory } from './words.js';

// Taken in turn, so one kind of problem keeps changing what it is made of.
const KINDS = {
  array: ['shells', 'pearls', 'fish', 'garden', 'mosaic'],
  share: ['clams', 'rings'],
  shape: ['floor', 'bed'],
};

function storyOf(kind, spec) {
  if (spec.type === 'array') return arrayStory(kind, spec.rows, spec.cols);
  if (spec.type === 'share') return shareStory(kind, spec.n, spec.groups);
  return areaStory(kind, spec.rects, spec.ask);
}

/** deps: { director, particles, sounds, species } of the reef. */
export function createReal(scene, { director, particles, sounds, species }) {
  const skins = createSkins(species);
  const turns = { array: 0, share: 0, shape: 0 };
  const shown = new Set();
  const deps = { particles, sounds };

  function build(kind, spec) {
    return spec.type === 'share' ? new ShareThing(deps, kind, spec) : new GridThing(deps, skins[kind], spec);
  }

  const aim = () => director.focus([...shown].at(-1)?.box ?? null);

  function make(problem) {
    const spec = problem.viz;
    const kinds = KINDS[spec.type];
    // The fill-in sheet changes facts all the time, so it keeps to one kind.
    const kind = problem.topic === 'sheet' ? kinds[0] : kinds[turns[spec.type]++ % kinds.length];
    let thing = null;

    return {
      story: storyOf(kind, spec),
      show() {
        thing = build(kind, spec);
        scene.add(thing.root);
        thing.update(0);
        shown.add(thing);
        aim();
      },
      step(state, step, index) {
        thing.explain(state, index === problem.steps.length - 1);
      },
      wrong() {
        thing.wiggle();
        thing.hint();
      },
      solved: () => thing.finish(false),
      reveal: () => thing.finish(true),
      clear() {
        shown.delete(thing);
        thing.dispose();
        aim();
      },
    };
  }

  return {
    make,
    update(dt) {
      for (const thing of shown) thing.update(dt);
    },
  };
}
