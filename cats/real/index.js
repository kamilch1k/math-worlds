// The café's real objects (world.real, core/CONTRACTS.md): picks what a problem is made of, builds it
// when shown and hands it the camera.
import { GridModel } from './grid.js';
import { ShareModel } from './share.js';
import { arrayStory, areaStory, shareStory } from './words.js';
import { catSounds } from '../sounds.js';

// Taken in turn, so one kind of problem keeps changing what it is made of.
const SKINS = {
  array: ['cushions', 'shelves', 'trays', 'window'],
  share: ['fish', 'yarn'],
  shape: ['tiles', 'quilt'],
};

function storyOf(skin, spec) {
  if (spec.type === 'array') return arrayStory(skin, spec.rows, spec.cols);
  if (spec.type === 'share') return shareStory(skin, spec.n, spec.groups);
  return areaStory(skin, spec.rects, spec.ask);
}

export function createReal(scene, { fx, rig }) {
  const turns = { array: 0, share: 0, shape: 0 };
  const shown = new Set();
  const deps = { fx, sounds: catSounds };

  function make(problem) {
    const spec = problem.viz;
    const kinds = SKINS[spec.type];
    // The fill-in sheet changes facts all the time, so it keeps to one kind.
    const skin = problem.topic === 'sheet' ? kinds[0] : kinds[turns[spec.type]++ % kinds.length];
    let model = null;

    return {
      story: storyOf(skin, spec),
      show() {
        const Model = spec.type === 'share' ? ShareModel : GridModel;
        model = new Model(skin, spec, deps);
        scene.add(model.root);
        shown.add(model);
        rig.focus(model.view);
      },
      step(state, step, index) {
        model.explain(state, index === problem.steps.length - 1);
      },
      wrong() {
        model.wiggle();
        model.hint();
      },
      solved: () => model.finish(false),
      reveal: () => model.finish(true),
      clear() {
        shown.delete(model);
        model.dispose();
        rig.focus(null);
      },
    };
  }

  return {
    make,
    update(dt) {
      for (const model of shown) model.update(dt);
    },
  };
}
