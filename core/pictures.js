// Who shows the picture of the current problem: a real object in the world (world.real) or the floating
// tray (core/viz). The handle contract is in core/CONTRACTS.md, "Real objects".

const sameRects = (a, b) => JSON.stringify(a.rects) === JSON.stringify(b.rects);

// Per spec type: is `spec` the object of `first`, seen at another moment?
const SAME_OBJECT = {
  array: (spec, first) => spec.cols === first.cols && spec.rows <= first.rows,
  share: (spec, first) => spec.n === first.n && spec.groups === first.groups,
  shape: (spec, first) => spec.show === 'area' && sameRects(spec, first),
};

/** True when the problem's picture and every explanation picture are states of one countable object. */
export function canBeReal(problem) {
  const first = problem.viz;
  const same = SAME_OBJECT[first.type];
  if (!same) return false;
  const specs = [first, ...(problem.steps ?? []).flatMap((step) => (step.viz ? [step.viz] : []))];
  return specs.every((spec) => spec.type === first.type && same(spec, first));
}

// A step without its own picture keeps the latest one before it, so jumping to a step still shows it.
const specAt = (problem, index) => problem.steps.slice(0, index + 1).findLast((step) => step.viz)?.viz ?? problem.viz;

/** world.real is read on every problem; viz is the tray of createViz. */
export function createPictures(world, viz) {
  // The current problem's real object, if the world made one, and whether its show() has run.
  let handle = null;
  let up = false;
  // { handle, left }: an object still playing its payoff; the next one waits `left` seconds.
  let leaving = null;
  // The sheet fact whose object is current.
  let factText = null;

  const make = (problem) => (canBeReal(problem) && world.real?.make(problem)) || null;

  function dropLeaving() {
    leaving?.handle.clear();
    leaving = null;
  }

  function bringIn() {
    if (!handle || up) return;
    dropLeaving();
    handle.show();
    up = true;
  }

  // Takes the current object out of the world but keeps its handle.
  function takeDown() {
    if (up) handle.clear();
    up = false;
  }

  // Everything out of sight; restore() brings the current problem's picture back.
  function hide() {
    dropLeaving();
    takeDown();
    viz.clear();
  }

  function clear() {
    hide();
    handle = null;
    factText = null;
  }

  // Right answer ('solved') or the answer shown after misses ('reveal'). True when a real object plays it.
  function end(how, problem) {
    if (!handle) {
      viz[how](problem);
      return false;
    }
    if (how === 'reveal') bringIn();
    // Answered before its object came in: it is dropped without ever showing.
    const playing = up;
    if (playing) leaving = { handle, left: handle[how]() ?? 0 };
    handle = null;
    up = false;
    return playing;
  }

  return {
    /** A new problem. Returns the story line of its real object, or null. */
    show(problem) {
      takeDown();
      factText = null;
      handle = make(problem);
      if (!handle) {
        viz.show(problem);
        return null;
      }
      viz.dismiss();
      if (!leaving) bringIn();
      return handle.story;
    },
    /** The fill-in sheet: the focused fact as a real object, never the tray; null removes it. */
    fact(problem) {
      if (problem && problem.text === factText) return;
      clear();
      if (!problem) return;
      handle = make(problem);
      factText = problem.text;
      bringIn();
    },
    solved: (problem) => end('solved', problem),
    reveal: (problem) => end('reveal', problem),
    /** True while a finished object is still in the world. */
    get playing() {
      return leaving !== null;
    },
    /** Takes a finished object away before its payoff is over. */
    cut: dropLeaving,
    wrong() {
      if (!handle) {
        viz.wrong();
        return;
      }
      bringIn();
      handle.wrong();
    },
    step(problem, index) {
      const spec = specAt(problem, index);
      if (!handle) {
        viz.morph(spec);
        return;
      }
      bringIn();
      handle.step(spec, problem.steps[index], index);
    },
    hide,
    restore(problem) {
      if (handle) bringIn();
      else viz.show(problem);
    },
    clear,
    update(dt) {
      if (!leaving) return;
      leaving.left -= dt;
      if (leaving.left > 0) return;
      dropLeaving();
      bringIn();
    },
  };
}
