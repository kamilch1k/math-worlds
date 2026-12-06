// Cube Isle's world.real (core/CONTRACTS.md): multiplication, division and area problems stand on
// the island as things built at their exact size.
import { createRig } from './rig.js';
import { realPalette } from './palette.js';
import { ArrayObject } from './array.js';
import { ShareObject } from './share.js';
import { AreaObject } from './area.js';
import { pickArray, pickShare } from './pick.js';
import { SheetField } from './sheet-field.js';

const MAX_SIDE = 12;
const MAX_THINGS = 100;
// Division with more than this many in one place stays in the floating picture.
const MAX_PER_PLACE = 30;

const MAKERS = {
  array(rig, problem, last, asked) {
    const { rows, cols } = problem.viz;
    if (rows > MAX_SIDE || cols > MAX_SIDE) return null;
    if (problem.topic === 'sheet') {
      const seen = last.sheet;
      last.sheet = { rows, cols };
      return new SheetField(rig, problem, seen);
    }
    last.array = pickArray(rows, cols, last.array?.id, asked || last.openingArray);
    last.openingArray = null;
    return new ArrayObject(rig, problem, last.array);
  },
  share(rig, problem, last, asked) {
    const { n, groups } = problem.viz;
    if (n > MAX_THINGS || n / groups > MAX_PER_PLACE || n % groups) return null;
    last.share = pickShare(last.share, asked);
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
  const openingArray = deps.biome.real?.openingArray;
  const last = { openingArray };
  const waiting = [];
  // ?thing=<theme id> always builds that thing, to check it (BIOMES.md).
  const asked = new URLSearchParams(location.search).get('thing');

  return {
    make: (problem) => MAKERS[problem.viz.type]?.(rig, problem, last, asked) ?? null,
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
      last.openingArray = openingArray;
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
