import { el, button } from './dom.js';
import { t, local } from './i18n.js';
import { createPlayPanel } from './play-panel.js';
import { createExplainer } from './explain.js';
import { createSettings } from './settings-panel.js';
import { createMenu } from './menu.js';

// Below this width the cards sit at the bottom instead of the right side.
const WIDE_SCREEN = 860;
const SAFE_GAP = 24;
const SCREENS = ['menu', 'play', 'explain', 'result'];

/**
 * Builds the page overlay: top bar, topic menu, play card, explanation card, result card.
 * handlers: onStart(topicId), onAnswer(value), onHelp(), onExplainStep(step, i), onExplainClose(),
 * onMenu(), onSafeArea({ right, bottom }).
 */
export function createHud(meta, handlers) {
  const root = el('div', 'hud');

  const top = el('header', 'topbar');
  const back = el('a', 'back');
  back.href = '../';
  const brand = el('div', 'brand');
  top.append(back, brand, createSettings());

  const menu = createMenu(meta, handlers.onStart);
  const play = createPlayPanel({ onAnswer: handlers.onAnswer, onHelp: handlers.onHelp });
  const explain = createExplainer({ onStep: handlers.onExplainStep, onClose: handlers.onExplainClose });

  const result = el('section', 'card result');
  const resultTitle = el('h2', 'result-title');
  const resultScore = el('div', 'result-score');
  const resultRows = el('div', 'result-rows');
  const badge = el('div', 'badge');
  const again = button('big-button', '', () => handlers.onStart(menu.lastTopic()));
  const toTopics = button('ghost-button', '', handlers.onMenu);
  result.append(resultTitle, resultScore, resultRows, badge, again, toTopics);

  const cards = { menu: menu.root, play: play.root, explain: explain.root, result };
  const side = el('div', 'side');
  side.append(...SCREENS.map((screen) => cards[screen]));
  root.append(top, side);
  document.body.append(root);

  let lastStats = null;

  function reportSafeArea() {
    const box = side.getBoundingClientRect();
    const wide = window.innerWidth >= WIDE_SCREEN;
    handlers.onSafeArea(wide ? { right: box.width + SAFE_GAP, bottom: 0 } : { right: 0, bottom: box.height + SAFE_GAP });
  }
  new ResizeObserver(reportSafeArea).observe(side);

  function renderResult() {
    if (!lastStats) return;
    resultTitle.textContent = t('roundOver');
    resultScore.textContent = lastStats.score;
    resultRows.replaceChildren(
      el('div', 'row', `${t('solved')}: ${lastStats.solved}`),
      el('div', 'row', `${t('bestStreak')}: ${lastStats.bestStreak}`),
    );
    badge.textContent = t('newBest');
    badge.hidden = !lastStats.newBest;
  }

  function render() {
    back.textContent = `← ${t('worlds')}`;
    brand.textContent = local(meta.title);
    again.textContent = t('again');
    toTopics.textContent = t('topics');
    renderResult();
  }

  function show(screen) {
    for (const name of SCREENS) cards[name].hidden = name !== screen;
    if (screen !== 'explain') explain.close();
    root.dataset.screen = screen;
    reportSafeArea();
  }

  window.addEventListener('langchange', render);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && root.dataset.screen === 'result') handlers.onStart(menu.lastTopic());
  });

  render();
  show('menu');

  return {
    play,
    explain,
    show,
    startRound(topicId) {
      menu.setLastTopic(topicId);
      play.reset();
      show('play');
    },
    openExplain(problem) {
      show('explain');
      explain.open(problem);
    },
    showResult(stats) {
      lastStats = stats;
      render();
      show('result');
    },
    showMenu() {
      menu.render();
      show('menu');
    },
  };
}
