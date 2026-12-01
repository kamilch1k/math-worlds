import { el, button } from './dom.js';
import { t, local } from './i18n.js';
import { TOPICS } from './math.js';
import { bestScore } from './round.js';
import { createPlayPanel } from './play-panel.js';
import { createSettings } from './settings-panel.js';

// Below this width the cards sit at the bottom instead of the right side.
const WIDE_SCREEN = 860;
const SAFE_GAP = 24;

/**
 * Builds the page overlay: top bar, topic menu, play card, result card.
 * handlers: onStart(topicId), onAnswer(value), onMenu(), onSafeArea({ right, bottom }).
 */
export function createHud(meta, handlers) {
  const root = el('div', 'hud');

  const top = el('header', 'topbar');
  const back = el('a', 'back');
  back.href = '../';
  const brand = el('div', 'brand');
  top.append(back, brand, createSettings());

  const menu = el('section', 'card menu');
  const title = el('h1', 'title');
  const subtitle = el('p', 'subtitle');
  const pickTitle = el('h2', 'pick');
  const grid = el('div', 'topics');
  const topicButtons = TOPICS.map((topic) => {
    const node = button('topic', '', () => handlers.onStart(topic.id));
    node.append(el('span', 'topic-sign', topic.sign), el('span', 'topic-name'), el('span', 'topic-best'));
    grid.append(node);
    return node;
  });
  menu.append(title, subtitle, pickTitle, grid);

  const play = createPlayPanel(handlers.onAnswer);

  const result = el('section', 'card result');
  const resultTitle = el('h2', 'result-title');
  const resultScore = el('div', 'result-score');
  const resultRows = el('div', 'result-rows');
  const badge = el('div', 'badge');
  const again = button('big-button', '', () => handlers.onStart(lastTopic));
  const toTopics = button('ghost-button', '', handlers.onMenu);
  result.append(resultTitle, resultScore, resultRows, badge, again, toTopics);

  const side = el('div', 'side');
  side.append(menu, play.root, result);
  root.append(top, side);
  document.body.append(root);

  let lastTopic = TOPICS[0].id;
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
    title.textContent = local(meta.title);
    subtitle.textContent = local(meta.subtitle);
    pickTitle.textContent = t('pickTopic');
    TOPICS.forEach((topic, i) => {
      const node = topicButtons[i];
      const best = bestScore(topic.id);
      node.querySelector('.topic-name').textContent = local(topic.name);
      node.querySelector('.topic-best').textContent = best ? `${t('best')} ${best}` : '';
      node.classList.toggle('last', topic.id === lastTopic);
    });
    again.textContent = t('again');
    toTopics.textContent = t('topics');
    renderResult();
  }

  function show(screen) {
    menu.hidden = screen !== 'menu';
    play.root.hidden = screen !== 'play';
    result.hidden = screen !== 'result';
    root.dataset.screen = screen;
    reportSafeArea();
  }

  window.addEventListener('langchange', render);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && root.dataset.screen === 'result') handlers.onStart(lastTopic);
  });

  render();
  show('menu');

  return {
    play,
    show,
    startRound(topicId) {
      lastTopic = topicId;
      play.reset();
      show('play');
    },
    showResult(stats) {
      lastStats = stats;
      render();
      show('result');
    },
    showMenu() {
      render();
      show('menu');
    },
  };
}
