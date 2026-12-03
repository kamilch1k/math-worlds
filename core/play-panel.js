import { el, button, replayClass } from './dom.js';
import { t, local } from './i18n.js';
import { sfx } from './sound.js';
import { renderTokens, tokenLine, fitLine, isOnlyUnknown } from './tokens.js';
import { createPlayClock } from './play-clock.js';
import { createStory } from './story.js';

// Longest number the kid can type; a fraction allows this many digits on each side of '/'.
const MAX_DIGITS = 4;
const MINUS = '−';
const NUMBER_KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '⌫', '0', '✓'];
const KEY_CLASS = { '✓': 'key ok', '⌫': 'key back', 0: 'key zero', '/': 'key slash', [MINUS]: 'key sign' };

// Plain answers get a 3-wide pad; a fraction or signed answer adds its key on a 4-wide pad with ✓ along the bottom.
function padKeys({ fraction, signed }) {
  if (!fraction && !signed) return NUMBER_KEYS;
  const keys = ['7', '8', '9', '⌫', '4', '5', '6', fraction ? '/' : MINUS, '1', '2', '3', '0'];
  if (fraction && signed) keys.push(MINUS);
  return [...keys, '✓'];
}

function padKind(problem) {
  return { fraction: problem.answer.kind === 'fraction', signed: Boolean(problem.answer.signed) };
}

const samePad = (a, b) => a.fraction === b.fraction && a.signed === b.signed;

/**
 * The card shown during a round: clocks, prompt, problem tokens, answer box and number pad.
 * onAnswer(value) gets the typed string ('7', '3/4', '-5'); onHelp() opens the explanation; onSkip() is a key
 * pressed while the card holds a solved example (hold());
 * onPause(paused), onFinish() and onQuit() come from the clocks (core/play-clock.js).
 * A problem may add a story line, fact rows and a unit for its answer (see CONTRACTS.md).
 */
export function createPlayPanel({ onAnswer, onSkip, onHelp, onPause, onFinish, onQuit }) {
  const root = el('section', 'card play');

  const clock = createPlayClock({ onPause, onFinish, onQuit });
  const stats = el('div', 'stats');
  const score = el('div', 'stat');
  const streak = el('div', 'stat streak');
  stats.append(score, streak);

  const story = createStory();
  const promptRow = el('div', 'prompt-row');
  const prompt = el('div', 'prompt');
  const help = button('help-button', '', onHelp);
  promptRow.append(prompt, help);

  const { box: problemBox, row: problemRow } = tokenLine('problem');
  const { box: answerBox, row: answerRow } = tokenLine('answer');
  const unit = el('span', 'answer-unit');
  answerBox.append(unit);
  const pop = el('div', 'points-pop');
  const answerWrap = el('div', 'answer-wrap');
  answerWrap.append(answerBox, pop);
  const feedback = el('div', 'feedback');
  const pad = el('div', 'pad');

  root.append(clock.row, stats, story.root, promptRow, problemBox, answerWrap, feedback, pad, clock.cover);

  let problem = null;
  // A word problem: a story or fact rows to read.
  let wordy = false;
  let kind = null;
  let value = '';
  // The solved example stays on the card: keys only ask to move on.
  let held = false;

  function buildPad(next) {
    kind = next;
    pad.replaceChildren(...padKeys(kind).map((key) => button(KEY_CLASS[key] ?? 'key', key, () => press(key))));
    pad.classList.toggle('wide', kind.fraction || kind.signed);
    answerBox.classList.toggle('fraction', kind.fraction);
  }

  function renderValue() {
    const [n, d] = value.split('/');
    const token = d === undefined ? { id: 'v', role: 'num', text: n } : { id: 'v', role: 'frac', frac: [n, d] };
    renderTokens(answerRow, value ? [token] : []);
    answerBox.classList.toggle('empty', !value);
    answerBox.setAttribute('aria-label', value);
  }

  const digits = () => value.replace(MINUS, '');

  function canType(key) {
    const parts = digits().split('/');
    if (key === '/') return kind.fraction && parts.length === 1 && parts[0] !== '';
    return parts[parts.length - 1].length < MAX_DIGITS;
  }

  // The minus key flips the sign of the whole number, wherever the kid is in typing it.
  function flipSign() {
    value = value.startsWith(MINUS) ? value.slice(1) : MINUS + value;
  }

  function press(key) {
    if (held) {
      onSkip();
      return;
    }
    if (key === '✓') {
      // Checking reads a plain hyphen-minus, as typed on a keyboard: '−5' goes out as '-5'.
      if (digits()) onAnswer(value.replace(MINUS, '-'));
      return;
    }
    sfx.key();
    if (key === '⌫') value = value.slice(0, -1);
    else if (key === MINUS) flipSign();
    else if (canType(key)) value += key;
    renderValue();
  }

  function keyOf(event) {
    if (/^[0-9/]$/.test(event.key)) return event.key;
    if (event.key === '-' || event.key === MINUS) return kind.signed ? MINUS : null;
    return { Backspace: '⌫', Enter: '✓' }[event.key] ?? null;
  }

  function onKey(event) {
    if (root.hidden || root.classList.contains('paused') || event.target.closest('input, select')) return;
    const key = keyOf(event);
    if (!key) return;
    // A held-down Enter is one press, not a way past the next example's payoff.
    if (!(event.repeat && key === '✓')) press(key);
    event.preventDefault();
  }
  window.addEventListener('keydown', onKey);

  function renderText() {
    prompt.textContent = problem?.prompt ? local(problem.prompt) : '';
    // The style sheet drops the word on the cards short of room.
    help.replaceChildren('💡', el('span', 'help-word', ` ${t('how')}`));
    help.setAttribute('aria-label', t('how'));
    unit.textContent = problem?.unit ? local(problem.unit) : '';
  }
  window.addEventListener('langchange', renderText);

  new ResizeObserver(() => fitLine(problemBox, problemRow)).observe(problemBox);

  function say(text, tone) {
    feedback.textContent = text;
    feedback.className = `feedback ${tone}`;
    replayClass(feedback, 'show');
  }

  function clearValue() {
    value = '';
    renderValue();
  }

  function setPaused(paused) {
    root.classList.toggle('paused', paused);
    clock.setPaused(paused);
  }

  return {
    root,
    setPaused,
    // line: the story of the problem's real object in the world, if it has one.
    setProblem(next, line) {
      if (!kind || !samePad(kind, padKind(next))) buildPad(padKind(next));
      held = false;
      problem = next;
      renderTokens(problemRow, next.tokens);
      problemBox.setAttribute('aria-label', next.text);
      // A word problem asks in words: a lone '?' line would only take room from them.
      problemBox.hidden = isOnlyUnknown(next.tokens);
      fitLine(problemBox, problemRow);
      story.set({ story: line ?? next.story, data: next.data });
      wordy = Boolean(next.story || next.data);
      root.classList.toggle('wordy', wordy);
      root.classList.toggle('storied', wordy || Boolean(line));
      unit.hidden = !next.unit;
      answerBox.classList.toggle('with-unit', Boolean(next.unit));
      help.hidden = !next.steps;
      promptRow.classList.toggle('empty', !next.prompt && !next.steps);
      renderText();
      clearValue();
    },
    setStats(round) {
      clock.update(round);
      const { mode, count, tasks } = round.timing;
      let progress = '';
      if (mode === 'solve') progress = `${round.solved} / ${count} · `;
      if (mode === 'tasks') progress = `${Math.min(round.index + 1, tasks)} / ${tasks} · `;
      score.textContent = `${progress}${t('score')}: ${round.score}`;
      streak.textContent = round.streak > 1 ? `${t('streak')} ×${round.streak}` : '';
    },
    showCorrect(result) {
      const praise = t('yes');
      say(praise[Math.floor(Math.random() * praise.length)], 'good');
      pop.textContent = `+${result.points}`;
      replayClass(pop, 'show');
      replayClass(root, 'flash-good');
    },
    showWrong(result) {
      const shown = `${result.timedOut ? '⏰ ' : ''}${t('answerWas')}: ${result.problem.full}`;
      say(result.revealed ? shown : t('tryAgain'), 'bad');
      clearValue();
      replayClass(root, 'shake');
    },
    // The typed fraction is right but not reduced to the end: name it and let the kid go on.
    showUnreduced(typed) {
      say(`${typed} ${t('simplifyMore')}`, 'hint');
      clearValue();
    },
    hold() {
      held = true;
    },
    reset() {
      setPaused(false);
      held = false;
      feedback.textContent = '';
      feedback.className = 'feedback';
      // A CSS animation left on a hidden card plays again when the card comes back.
      pop.classList.remove('show');
      root.classList.remove('flash-good', 'shake');
    },
  };
}
