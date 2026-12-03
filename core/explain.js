import { el, button, replayClass } from './dom.js';
import { t, local } from './i18n.js';
import { renderTokens, tokenNode, tokenContent, tokenLine, fittingFont, sameLook } from './tokens.js';
import { sfx, play } from './sound.js';
import { createStory } from './story.js';

const MOVE_MS = 650;
const ARC_MS = 1150;
// Several terms crossing '=' in one step go one after another, not all at once.
const ARC_STAGGER_MS = 800;
const MERGE_MS = 600;
const FADE_MS = 420;
const POP_MS = 450;
// Pause after a step's animation before the next one: base time plus time to read the sentence.
const HOLD_MS = 1600;
const READ_MS_PER_CHAR = 40;
// How high a token flies over the '=' sign, in line heights.
const ARC_LIFT = 1.1;
const EASE = 'cubic-bezier(0.45, 0, 0.25, 1)';
// Rising note while a term flies over '=', landing as its sign flips.
const SWOOSH = [{ f: 420, to: 880, d: ARC_MS / 2000, type: 'sine', gain: 0.12 }, { f: 988, at: ARC_MS / 2000, d: 0.12, type: 'triangle', gain: 0.12 }];

function rectIn(node, origin) {
  const box = node.getBoundingClientRect();
  return { x: box.left - origin.left, y: box.top - origin.top, w: box.width, h: box.height };
}

// -1 left of '=', 1 right of it, 0 when the line has no '='.
function side(tokens, id) {
  const eq = tokens.findIndex((token) => token.role === 'eq');
  if (eq < 0) return 0;
  return tokens.findIndex((token) => token.id === id) < eq ? -1 : 1;
}

function translate(x, y) {
  return `translate(${x}px, ${y}px)`;
}

/**
 * The 'Как решать?' card: plays problem.steps as an animated token line (see CONTRACTS.md).
 * onStep(step, index) runs as each step starts; onClose() when the kid taps 'Got it'.
 */
export function createExplainer({ onStep, onClose }) {
  const root = el('section', 'card explain');
  const title = el('h2', 'explain-title');
  const story = createStory();
  // The unit of a word problem's answer, written after the last line.
  const unit = el('span', 'answer-unit');
  const { box: line, row } = tokenLine('explain-line');
  const say = el('p', 'explain-say');
  const dots = el('div', 'explain-dots');
  const replay = button('ghost-button', '', () => start());
  const done = button('big-button', '', () => onClose());
  const buttons = el('div', 'explain-buttons');
  buttons.append(replay, done);
  root.append(title, story.root, line, say, dots, buttons);

  let steps = [];
  let index = 0;
  let nodes = new Map();
  let timer = 0;
  let fontPx = 0;
  // The card was opened because the example's own time ran out.
  let late = false;
  let answerUnit = null;

  // Writes step i's line and returns its token nodes by id.
  function draw(i) {
    const drawn = renderTokens(row, steps[i].tokens);
    if (answerUnit && i === steps.length - 1) row.append(unit);
    return drawn;
  }

  function fitFont() {
    let size = Infinity;
    for (let i = 0; i < steps.length; i += 1) {
      draw(i);
      size = Math.min(size, fittingFont(line, row));
    }
    fontPx = size;
    line.style.fontSize = `${size}px`;
  }

  function renderDots() {
    dots.replaceChildren(...steps.map((_, i) => el('span', i < index ? 'dot done' : i === index ? 'dot now' : 'dot')));
  }

  function renderText() {
    title.textContent = late ? `⏰ ${t('timeUp')}` : t('howTitle');
    replay.textContent = `↻ ${t('replay')}`;
    done.textContent = t('gotIt');
    say.textContent = steps[index] ? local(steps[index].say) : '';
    unit.textContent = answerUnit ? local(answerUnit) : '';
  }

  function markFocus(step) {
    for (const id of step.focus ?? []) nodes.get(id)?.classList.add('focus');
  }

  function stopAll() {
    clearTimeout(timer);
    for (const animation of line.getAnimations({ subtree: true })) animation.cancel();
    line.querySelectorAll('.ghost').forEach((ghost) => ghost.remove());
  }

  // A token that leaves: flies into its merge target, or fades where it was.
  function ghost(token, from, target) {
    const node = tokenNode(token);
    node.classList.add('ghost');
    node.style.left = `${from.x}px`;
    node.style.top = `${from.y}px`;
    line.append(node);
    const frames = target
      ? [{ transform: 'none', opacity: 1 }, { transform: `${translate(target.x + target.w / 2 - from.x - from.w / 2, target.y - from.y)} scale(0.5)`, opacity: 0 }]
      : [{ opacity: 1 }, { opacity: 0, transform: 'scale(0.7)' }];
    const animation = node.animate(frames, { duration: target ? MERGE_MS : FADE_MS, easing: EASE, fill: 'forwards' });
    animation.finished.then(() => node.remove(), () => node.remove());
    return target ? MERGE_MS : FADE_MS;
  }

  // A kept token: slides (or arcs over '=') to its new place; a changed look swaps at the top.
  // `delay` holds a crossing token at its old place until its turn.
  function move(node, token, before, from, to, crossing, delay) {
    const dx = from.x - to.x;
    const dy = from.y - to.y;
    const timing = { duration: crossing ? ARC_MS : MOVE_MS, delay, easing: EASE, fill: 'backwards' };
    if (crossing) {
      node.classList.add('cross');
      play(SWOOSH.map((note) => ({ ...note, at: (note.at ?? 0) + delay / 1000 })));
      node.animate([
        { transform: translate(dx, dy) },
        { transform: `${translate(dx / 2, -fontPx * ARC_LIFT)} scale(1.25)`, offset: 0.5 },
        { transform: 'none' },
      ], timing);
    } else if (dx || dy) {
      node.animate([{ transform: translate(dx, dy) }, { transform: 'none' }], timing);
    }
    const changed = !sameLook(before, token);
    if (changed) swapLook(node, before, timing);
    return dx || dy || crossing || changed ? delay + timing.duration : 0;
  }

  // Old content fades out and new content pops in at the middle of the move.
  function swapLook(node, before, { duration, delay }) {
    const old = el('span', 'tok-old');
    old.append(tokenContent(before));
    node.append(old);
    old.animate([{ opacity: 1 }, { opacity: 1, offset: 0.42 }, { opacity: 0, offset: 0.55 }, { opacity: 0 }], { duration, delay, fill: 'both' });
    node.firstChild.animate([
      { opacity: 0 },
      { opacity: 0, transform: 'scale(1.6)', offset: 0.45 },
      { opacity: 1, transform: 'scale(1.6)', offset: 0.58 },
      { opacity: 1, transform: 'none' },
    ], { duration, delay, fill: 'backwards' });
  }

  function pop(node, delay) {
    node.firstChild.animate([
      { opacity: 0, transform: 'scale(0.3)' },
      { opacity: 1, transform: 'scale(1.35)', offset: 0.6 },
      { opacity: 1, transform: 'none' },
    ], { duration: POP_MS, delay, easing: EASE, fill: 'backwards' });
    return delay + POP_MS;
  }

  function fadeIn(node, delay) {
    node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, delay, fill: 'backwards' });
    return delay + FADE_MS;
  }

  // Renders step i in place of step `from`, animating every token by id. Returns the animation length (ms).
  function transition(from, i) {
    const prev = steps[from];
    const next = steps[i];
    const origin = line.getBoundingClientRect();
    const before = new Map([...nodes].map(([id, node]) => [id, rectIn(node, origin)]));
    const prevById = new Map(prev.tokens.map((token) => [token.id, token]));
    nodes = draw(i);
    const after = new Map([...nodes].map(([id, node]) => [id, rectIn(node, origin)]));
    const into = next.into ?? {};
    const targets = new Set(Object.values(into));
    let length = 0;
    let crossings = 0;

    for (const token of prev.tokens) {
      if (nodes.has(token.id)) continue;
      length = Math.max(length, ghost(token, before.get(token.id), after.get(into[token.id])));
    }
    for (const token of next.tokens) {
      const node = nodes.get(token.id);
      const old = prevById.get(token.id);
      if (old) {
        const crossing = side(prev.tokens, token.id) * side(next.tokens, token.id) < 0;
        const delay = crossing ? ARC_STAGGER_MS * crossings++ : 0;
        length = Math.max(length, move(node, token, old, before.get(token.id), after.get(token.id), crossing, delay));
      }
      if (targets.has(token.id)) length = Math.max(length, pop(node, MERGE_MS * 0.8));
      else if (!old) length = Math.max(length, fadeIn(node, MOVE_MS * 0.4));
    }
    return length;
  }

  function show(i, animate) {
    const step = steps[i];
    const length = animate ? transition(index, i) : 0;
    if (!animate) nodes = draw(i);
    index = i;
    markFocus(step);
    renderText();
    renderDots();
    replayClass(say, 'show');
    onStep(step, i);
    if (i === steps.length - 1) {
      replayClass(done, 'ready');
      sfx.correct();
      return;
    }
    sfx.key();
    timer = setTimeout(() => show(i + 1, true), length + HOLD_MS + say.textContent.length * READ_MS_PER_CHAR);
  }

  function start() {
    stopAll();
    done.classList.remove('ready');
    show(0, false);
  }

  window.addEventListener('langchange', renderText);
  renderText();

  return {
    root,
    // Call after the card is visible: the line is measured to pick one font size for all steps.
    open(problem, timedOut = false) {
      late = timedOut;
      steps = problem.steps;
      index = 0;
      // The box shows `unit`; after the answer it may agree with the number.
      answerUnit = problem.solvedUnit ?? problem.unit;
      unit.textContent = answerUnit ? local(answerUnit) : '';
      // A word problem keeps its words on the card: the numbers in the lines come from them.
      const wordy = Boolean(problem.story || problem.data);
      story.set(wordy ? { story: problem.story, data: problem.data, ask: problem.prompt } : {});
      root.classList.toggle('wordy', wordy);
      fitFont();
      start();
    },
    close: stopAll,
    // Jumps to step i with its animation; the console and screenshot checks use it.
    step: (i) => {
      stopAll();
      show(i, true);
    },
  };
}
