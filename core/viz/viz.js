import { createTray } from './tray.js';
import { defaultKit } from './default-kit.js';
import { CountPicture, TakePicture } from './counting.js';
import { ArrayPicture, SharePicture } from './grouping.js';
import { FractionPicture } from './fractions.js';
import { BalancePicture } from './balance.js';
import { ShapePicture } from './area.js';
import { LinePicture } from './number-line.js';
import { ThermoPicture } from './thermometer.js';
import { CoordsPicture } from './coords.js';

const PICTURES = {
  count: CountPicture,
  take: TakePicture,
  array: ArrayPicture,
  share: SharePicture,
  fraction: FractionPicture,
  balance: BalancePicture,
  shape: ShapePicture,
  line: LinePicture,
  thermo: ThermoPicture,
  coords: CoordsPicture,
};
// The answer shown after misses counts up this much slower than a right answer.
const REVEAL_SPEED = 0.5;

// A world kit may theme only some pieces (or some material roles); the plain default fills in the rest.
function withDefaults(kit = {}) {
  const material = (role) => kit.material?.(role) ?? defaultKit.material(role);
  return { ...defaultKit, ...kit, material, tints: { ...defaultKit.tints, ...kit.tints } };
}

/**
 * The 3D picture of the current problem, floating in a tray over the world (see CONTRACTS.md).
 * A new problem waits while the last one finishes its short payoff, then they swap: the old one
 * whooshes off as the new one pops in. Only the newest waiting problem is kept, so nothing piles up.
 */
export function createViz(stage, worldKit) {
  const kit = withDefaults(worldKit);
  const tray = createTray(stage, kit);
  let current = null;
  let waiting = null;

  function build(spec, problem) {
    const Type = PICTURES[spec?.type];
    if (!Type) return null;
    const picture = new Type(kit, spec, problem);
    picture.popAll(picture.build());
    return picture;
  }

  function retire() {
    if (current) tray.leave(current);
    current = null;
  }

  function enter(spec, problem) {
    retire();
    current = build(spec, problem);
    if (current) tray.enter(current);
  }

  // A waiting problem that is about to be revealed or explained comes in at once.
  function bringIn() {
    if (!waiting) return;
    enter(waiting.viz, waiting);
    waiting = null;
  }

  // A picture of only the first action ((8 + 1) × 4 shows 8 + 1) would count to the wrong number,
  // so the payoff plays on the problem's last explanation picture instead.
  function payoffPicture(problem) {
    const value = current.value();
    if (value === null || problem.answer.kind !== 'number' || value === problem.answer.value) return;
    const last = problem.steps?.findLast((step) => step.viz)?.viz;
    if (last) enter(last, problem);
  }

  // Right answer (speed 1) or the answer shown after misses (slower).
  function finish(problem, speed) {
    if (current?.problem !== problem || current.finished) return;
    payoffPicture(problem);
    current?.finish(problem, speed);
  }

  stage.onUpdate((dt) => {
    if (current && !current.busy && (waiting || current.finished)) {
      retire();
      bringIn();
    }
    tray.update(dt, current);
  });

  return {
    show(problem) {
      if (current?.busy) waiting = problem;
      else enter(problem.viz, problem);
    },
    solved(problem) {
      // Answered before its picture came in: drop it rather than replay a stale payoff.
      if (waiting === problem) {
        waiting = null;
        retire();
        return;
      }
      finish(problem);
    },
    wrong() {
      current?.wiggle();
    },
    reveal(problem) {
      if (waiting === problem) bringIn();
      finish(problem, REVEAL_SPEED);
    },
    morph(spec) {
      bringIn();
      if (current && !current.finished) {
        if (JSON.stringify(spec) === JSON.stringify(current.spec)) return;
        if (current.type === spec.type && current.morph(spec)) return;
      }
      enter(spec, current?.problem ?? null);
    },
    clear() {
      waiting = null;
      retire();
    },
    // The next problem is shown elsewhere: a picture in its payoff finishes it and leaves by itself.
    dismiss() {
      waiting = null;
      if (!current?.finished) retire();
    },
  };
}
