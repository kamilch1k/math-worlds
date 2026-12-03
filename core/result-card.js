import { el, button } from './dom.js';
import { t } from './i18n.js';
import { formatClock } from './timing.js';
import { describeTiming, recordText } from './timer-menu.js';

/** The card after a round: score (solve-N: time), the settings used, their record, play again or topics. */
export function createResultCard({ onAgain, onTopics }) {
  const root = el('section', 'card result');
  const title = el('h2', 'result-title');
  const big = el('div', 'result-score');
  const settings = el('div', 'result-timing');
  const rows = el('div', 'result-rows');
  const badge = el('div', 'badge');
  const again = button('big-button', '', onAgain);
  const topics = button('ghost-button', '', onTopics);
  root.append(title, big, settings, rows, badge, again, topics);

  let stats = null;

  function render() {
    again.textContent = t('again');
    topics.textContent = t('topics');
    if (!stats) return;
    const { timing } = stats;
    const solve = timing.mode === 'solve';
    title.textContent = t('roundOver');
    big.textContent = solve ? formatClock(stats.time, true) : stats.score;
    settings.textContent = describeTiming(timing);
    const lines = [`${t('solved')}: ${stats.solved}`, `${t('bestStreak')}: ${stats.bestStreak}`];
    if (solve) lines.push(`${t('score')}: ${stats.score}`);
    if (timing.mode === 'endless') lines.push(`${t('time')}: ${formatClock(stats.time)}`);
    if (stats.best !== null) lines.push(`${t('record')}: ${recordText(stats.best, timing)}`);
    if (stats.unranked) lines.push(t('unranked'));
    rows.replaceChildren(...lines.map((line) => el('div', 'row', line)));
    badge.textContent = t('newBest');
    badge.hidden = !stats.newBest;
  }

  window.addEventListener('langchange', render);
  render();

  return {
    root,
    show(next) {
      stats = next;
      render();
    },
  };
}
