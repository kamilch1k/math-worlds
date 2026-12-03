// Cube Isle's world.real (core/CONTRACTS.md): multiplication, division and area problems stand on
// the island as things built at their exact size.
import { createRig } from './rig.js';
import { realPalette } from './palette.js';
import { ArrayObject } from './array.js';
import { ShareObject } from './share.js';
import { AreaObject } from './area.js';
import { pickArray, pickShare } from './pick.js';

const MAX_SIDE = 12;
const MAX_THINGS = 100;
// Division with more than this many in one place stays in the floating picture.
const MAX_PER_PLACE = 30;

const MAKERS = {
  array(rig, problem, last) {
    const { rows, cols } = problem.viz;
    if (rows > MAX_SIDE || cols > MAX_SIDE) return null;
    last.array = pickArray(rows, cols, last.array?.id);
    return new ArrayObject(rig, problem, last.array);
  },
  share(rig, problem, last) {
    const { n, groups } = problem.viz;
    if (n > MAX_THINGS || n / groups > MAX_PER_PLACE || n % groups) return null;
    last.share = pickShare(last.share);
    return new ShareObject(rig, problem, last.share);
  },
  shape(rig, problem) {
    const { rects } = problem.viz;
    const fits = rects.every((rect) => rect.w <= MAX_SIDE && rect.h <= MAX_SIDE);
    return fits ? new AreaObject(rig, problem) : null;
  },
};

/** deps: what createRig needs, but the palette. */
export function createReal(deps) {
  const rig = createRig({ ...deps, palette: realPalette(deps.biome, deps.terrain) });
  const last = {};
  const waiting = [];

  return {
    make: (problem) => MAKERS[problem.viz.type]?.(rig, problem, last) ?? null,
    // Runs `grow` when the parts of the solved object reach the house (at once if none fly).
    afterArrival(grow) {
      const wait = rig.takeDelay();
      if (wait) waiting.push({ wait, grow });
      else grow();
    },
    // The round ends: everything still on its way lands now.
    flush() {
      for (const job of waiting.splice(0)) job.grow();
    },
    drop() {
      waiting.length = 0;
      rig.takeDelay();
    },
    update(dt) {
      rig.update(dt);
      for (let i = 0; i < waiting.length; i++) {
        waiting[i].wait -= dt;
        if (waiting[i].wait <= 0) waiting.splice(i--, 1)[0].grow();
      }
    },
  };
}
