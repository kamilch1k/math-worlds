import { el, button } from './dom.js';
import { t } from './i18n.js';
import { formatClock } from './timing.js';

function bar(name) {
  const box = el('div', `${name}-bar`);
  const fill = el('div', `${name}-fill`);
  box.append(fill);
  return { box, fill };
}

/**
 * The clocks on the play card: round bar (or the Finish button of an endless round), per-example bar,
 * m:ss digits and the pause button, plus the cover that hides the example while paused.
 * onPause(paused), onFinish(), onQuit() (back to the topics without a result).
 */
export function createPlayClock({ onPause, onFinish, onQuit }) {
  const row = el('div', 'clock');
  const bars = el('div', 'clock-bars');
  const time = bar('time');
  const finish = button('finish-button', '', onFinish);
  const example = bar('example');
  bars.append(time.box, finish, example.box);
  const digits = el('div', 'clock-digits');
  let paused = false;
  const pause = button('pause-button', '', () => onPause(!paused));
  row.append(bars, digits, pause);

  const cover = el('div', 'pause-cover');
  const title = el('div', 'pause-title');
  const resume = button('big-button', '', () => onPause(false));
  const quit = button('ghost-button', '', onQuit);
  cover.append(title, resume, quit);

  function renderText() {
    finish.textContent = `🏁 ${t('finish')}`;
    title.textContent = t('paused');
    resume.textContent = `▶ ${t('resume')}`;
    quit.textContent = t('topics');
    pause.textContent = paused ? '▶' : '❚❚';
    pause.setAttribute('aria-label', paused ? t('resume') : t('paused'));
  }

  function setPaused(next) {
    paused = next;
    cover.hidden = !paused;
    renderText();
    if (paused) resume.focus();
  }

  window.addEventListener('langchange', renderText);
  setPaused(false);

  return {
    row,
    cover,
    setPaused,
    update(round) {
      const left = round.remaining();
      time.box.hidden = left === null;
      time.box.classList.toggle('steps', round.timing.mode !== 'countdown');
      if (left !== null) time.fill.style.transform = `scaleX(${left})`;
      finish.hidden = round.timing.mode !== 'endless';
      const own = round.exampleRemaining();
      example.box.hidden = own === null;
      example.box.classList.toggle('low', round.exampleLow);
      if (own !== null) example.fill.style.transform = `scaleX(${own})`;
      const seconds = round.clockSeconds();
      digits.hidden = seconds === null;
      if (seconds !== null) digits.textContent = formatClock(seconds);
      row.classList.toggle('low', round.low);
    },
  };
}
