import { el, button, replayClass } from './dom.js';
import { t, local } from './i18n.js';
import { ROUND_SECONDS } from './round.js';
import { sfx } from './sound.js';
import { renderTokens, tokenLine, fitLine } from './tokens.js';

// Longest number the kid can type; a fraction allows this many digits on each side of '/'.
const MAX_DIGITS = 4;
const LOW_TIME = 10;
const NUMBER_KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '⌫', '0', '✓'];
const FRACTION_KEYS = ['7', '8', '9', '⌫', '4', '5', '6', '/', '1', '2', '3', '0', '✓'];
const KEY_CLASS = { '✓': 'key ok', '⌫': 'key back', '/': 'key slash' };

function wantsFraction(problem) {
  return problem.answer.kind === 'fraction';
}

/**
 * The card shown during a round: timer, prompt, problem tokens, answer box and number pad.
 * onAnswer(value) gets the typed string ('7', '3/4'); onHelp() opens the explanation.
 */
export function createPlayPanel({ onAnswer, onHelp }) {
  const root = el('section', 'card play');

  const timeBar = el('div', 'time-bar');
  const timeFill = el('div', 'time-fill');
  timeBar.append(timeFill);
  const stats = el('div', 'stats');
  const score = el('div', 'stat');
  const streak = el('div', 'stat streak');
  stats.append(score, streak);

  const promptRow = el('div', 'prompt-row');
  const prompt = el('div', 'prompt');
  const help = button('help-button', '', onHelp);
  promptRow.append(prompt, help);

  const { box: problemBox, row: problemRow } = tokenLine('problem');
  const { box: answerBox, row: answerRow } = tokenLine('answer');
  const pop = el('div', 'points-pop');
  const answerWrap = el('div', 'answer-wrap');
  answerWrap.append(answerBox, pop);
  const feedback = el('div', 'feedback');
  const pad = el('div', 'pad');

  root.append(timeBar, stats, promptRow, problemBox, answerWrap, feedback, pad);

  let problem = null;
  let value = '';

  function buildPad(fraction) {
    const keys = fraction ? FRACTION_KEYS : NUMBER_KEYS;
    pad.replaceChildren(...keys.map((key) => button(KEY_CLASS[key] ?? 'key', key, () => press(key))));
    pad.classList.toggle('fraction', fraction);
    answerBox.classList.toggle('fraction', fraction);
  }

  function renderValue() {
    const [n, d] = value.split('/');
    const token = d === undefined ? { id: 'v', role: 'num', text: n } : { id: 'v', role: 'frac', frac: [n, d] };
    renderTokens(answerRow, value ? [token] : []);
    answerBox.classList.toggle('empty', !value);
    answerBox.setAttribute('aria-label', value);
  }

  function canType(key) {
    const parts = value.split('/');
    if (key === '/') return wantsFraction(problem) && parts.length === 1 && parts[0] !== '';
    return parts[parts.length - 1].length < MAX_DIGITS;
  }

  function press(key) {
    if (key === '✓') {
      if (value) onAnswer(value);
      return;
    }
    sfx.key();
    if (key === '⌫') value = value.slice(0, -1);
    else if (canType(key)) value += key;
    renderValue();
  }

  function onKey(event) {
    if (root.hidden || event.target.closest('input, select')) return;
    if (/^[0-9/]$/.test(event.key)) press(event.key);
    else if (event.key === 'Backspace') press('⌫');
    else if (event.key === 'Enter') press('✓');
    else return;
    event.preventDefault();
  }
  window.addEventListener('keydown', onKey);

  function renderText() {
    prompt.textContent = problem?.prompt ? local(problem.prompt) : '';
    help.textContent = `💡 ${t('how')}`;
  }
  window.addEventListener('langchange', renderText);

  new ResizeObserver(() => fitLine(problemBox, problemRow)).observe(problemBox);

  function say(text, kind) {
    feedback.textContent = text;
    feedback.className = `feedback ${kind}`;
    replayClass(feedback, 'show');
  }

  return {
    root,
    setProblem(next) {
      if (!problem || wantsFraction(problem) !== wantsFraction(next)) buildPad(wantsFraction(next));
      problem = next;
      renderTokens(problemRow, next.tokens);
      problemBox.setAttribute('aria-label', next.text);
      fitLine(problemBox, problemRow);
      help.hidden = !next.steps;
      promptRow.classList.toggle('empty', !next.prompt && !next.steps);
      renderText();
      value = '';
      renderValue();
    },
    setStats(round) {
      timeFill.style.transform = `scaleX(${round.timeLeft / ROUND_SECONDS})`;
      timeBar.classList.toggle('low', round.timeLeft < LOW_TIME);
      score.textContent = `${t('score')}: ${round.score}`;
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
      say(result.revealed ? `${t('answerWas')}: ${result.problem.full}` : t('tryAgain'), 'bad');
      value = '';
      renderValue();
      replayClass(root, 'shake');
    },
    reset() {
      feedback.textContent = '';
      feedback.className = 'feedback';
    },
  };
}
