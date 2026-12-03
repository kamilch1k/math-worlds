import { el } from './dom.js';
import { t, local } from './i18n.js';
import { createPlayPanel } from './play-panel.js';
import { createExplainer } from './explain.js';
import { createSettings } from './settings-panel.js';
import { createMenu } from './menu.js';
import { createResultCard } from './result-card.js';
import { createSheetScreen } from './sheet/screen.js';

// Below this width the cards sit at the bottom instead of the right side.
const WIDE_SCREEN = 860;
const SAFE_GAP = 24;
// Shifting the camera further than this shows the edges of a world.
const MAX_SIDE_SHARE = 0.5;
// An Enter meant for the last example must not skip past the result card.
const RESULT_ENTER_DELAY_MS = 800;
const SCREENS = ['menu', 'play', 'explain', 'result', 'sheet'];

/**
 * Builds the page overlay: top bar, topic menu, play card, explanation card, result card, fill-in table sheet.
 * handlers: onStart(topicId), onAnswer(value), onSkip(), onHelp(), onPause(paused), onFinish(), onExplainStep(step, i),
 * onExplainClose(), onMenu(), onSafeArea({ right, bottom }), onSheet(table | null), onSheetFact(problem | null);
 * sheetCheer is how the world answers the sheet (core/sheet/reactions.js).
 */
export function createHud(meta, handlers) {
  const root = el('div', 'hud');

  const top = el('header', 'topbar');
  const back = el('a', 'back');
  back.href = '../';
  const brand = el('div', 'brand');
  top.append(back, brand, createSettings());

  const menu = createMenu(meta, handlers.onStart, handlers.onSheet);
  const play = createPlayPanel({
    onAnswer: handlers.onAnswer,
    onSkip: handlers.onSkip,
    onHelp: handlers.onHelp,
    onPause: handlers.onPause,
    onFinish: handlers.onFinish,
    onQuit: handlers.onMenu,
  });
  const explain = createExplainer({ onStep: handlers.onExplainStep, onClose: handlers.onExplainClose });

  const result = createResultCard({ onAgain: () => handlers.onStart(menu.lastTopic()), onTopics: handlers.onMenu });

  const sheet = createSheetScreen({
    onClose: handlers.onMenu,
    onPractice: handlers.onStart,
    onFact: handlers.onSheetFact,
    cheer: handlers.sheetCheer,
  });

  const cards = { menu: menu.root, play: play.root, explain: explain.root, result: result.root, sheet: sheet.root };
  const side = el('div', 'side');
  side.append(...SCREENS.map((screen) => cards[screen]));
  root.append(top, side);
  document.body.append(root);

  function reportSafeArea() {
    const box = side.getBoundingClientRect();
    const wide = window.innerWidth >= WIDE_SCREEN;
    const right = Math.min(box.width + SAFE_GAP, window.innerWidth * MAX_SIDE_SHARE);
    handlers.onSafeArea(wide ? { right, bottom: 0 } : { right: 0, bottom: box.height + SAFE_GAP });
  }
  new ResizeObserver(reportSafeArea).observe(side);

  function render() {
    back.textContent = `← ${t('worlds')}`;
    brand.textContent = local(meta.title);
  }

  function show(screen) {
    for (const name of SCREENS) cards[name].hidden = name !== screen;
    if (screen !== 'explain') explain.close();
    if (screen !== 'sheet') sheet.close();
    root.dataset.screen = screen;
    // Callers fill the card right after this: measure it once they have. The observer alone misses a new
    // card that fills up to the very height of the one before it.
    queueMicrotask(reportSafeArea);
  }

  window.addEventListener('langchange', render);
  let resultAt = 0;
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.repeat || root.dataset.screen !== 'result') return;
    if (performance.now() - resultAt >= RESULT_ENTER_DELAY_MS) handlers.onStart(menu.lastTopic());
  });

  render();
  show('menu');

  return {
    play,
    explain,
    show,
    startRound(topicId) {
      menu.setLastTopic(topicId);
      menu.closeTimer();
      play.reset();
      show('play');
    },
    // ready() runs between showing the screen and filling it, before the first box takes the focus.
    openSheet(table, ready) {
      menu.closeTimer();
      show('sheet');
      ready();
      sheet.open(table);
    },
    openExplain(problem, timedOut) {
      show('explain');
      explain.open(problem, timedOut);
    },
    showResult(stats) {
      resultAt = performance.now();
      result.show(stats);
      show('result');
    },
    showMenu() {
      menu.render();
      show('menu');
    },
  };
}
