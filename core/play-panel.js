import { el, button, replayClass } from './dom.js';
import { t } from './i18n.js';
import { ROUND_SECONDS } from './round.js';
import { sfx } from './sound.js';

const MAX_DIGITS = 4;
const KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '⌫', '0', '✓'];

/** The card shown during a round: timer, problem, answer box and number pad. */
export function createPlayPanel(onAnswer) {
  const root = el('section', 'card play');

  const stats = el('div', 'stats');
  const timeBar = el('div', 'time-bar');
  const timeFill = el('div', 'time-fill');
  timeBar.append(timeFill);
  const score = el('div', 'stat');
  const streak = el('div', 'stat streak');
  stats.append(score, streak);

  const problemText = el('div', 'problem');
  const answerBox = el('div', 'answer');
  const pop = el('div', 'points-pop');
  const answerWrap = el('div', 'answer-wrap');
  answerWrap.append(answerBox, pop);
  const feedback = el('div', 'feedback');

  const pad = el('div', 'pad');
  for (const key of KEYS) {
    const kind = key === '✓' ? 'key ok' : key === '⌫' ? 'key back' : 'key';
    pad.append(button(kind, key, () => press(key)));
  }

  root.append(timeBar, stats, problemText, answerWrap, feedback, pad);

  let value = '';

  function renderValue() {
    answerBox.textContent = value || ' ';
    answerBox.classList.toggle('empty', !value);
  }

  function press(key) {
    if (key === '✓') {
      if (value) onAnswer(value);
      return;
    }
    sfx.key();
    if (key === '⌫') value = value.slice(0, -1);
    else if (value.length < MAX_DIGITS) value += key;
    renderValue();
  }

  function onKey(event) {
    if (root.hidden || event.target.closest('input, select')) return;
    if (/^[0-9]$/.test(event.key)) press(event.key);
    else if (event.key === 'Backspace') press('⌫');
    else if (event.key === 'Enter') press('✓');
    else return;
    event.preventDefault();
  }
  window.addEventListener('keydown', onKey);

  function say(text, kind) {
    feedback.textContent = text;
    feedback.className = `feedback ${kind}`;
    replayClass(feedback, 'show');
  }

  return {
    root,
    setProblem(problem) {
      problemText.textContent = problem.text.replace('?', '□');
      value = '';
      renderValue();
    },
    setStats(round) {
      timeFill.style.transform = `scaleX(${round.timeLeft / ROUND_SECONDS})`;
      timeBar.classList.toggle('low', round.timeLeft < 10);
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
      say(result.revealed === null ? t('tryAgain') : `${t('answerWas')}: ${result.problem.full}`, 'bad');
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
