// The explore mode's own overlay: a row of planet buttons, a hint, and the fact card of one body.
import { local } from '../core/i18n.js';
import { el, button } from '../core/dom.js';
import { BODIES } from '../core/topics/astro/data.js';
import { ORDER, VIEW } from './catalog.js';
import { TOP_BAR_PX } from './camera.js';
import { TEXT, FORMAT, bodyName } from './text.js';

function facts(id) {
  const { diameterK, distanceM, yearDays, yearEarthYears, lightMinutes, tempC } = BODIES[id];
  const long = yearEarthYears && FORMAT.years(yearEarthYears);
  return [
    [TEXT.size, diameterK && FORMAT.size(diameterK)],
    [TEXT.distance, distanceM && FORMAT.distance(distanceM)],
    [TEXT.year, long || (yearDays && FORMAT.days(yearDays))],
    [TEXT.light, lightMinutes && FORMAT.minutes(lightMinutes)],
    [TEXT.temp, tempC !== undefined && FORMAT.temp(tempC)],
  ].filter(([, value]) => value);
}

/** onPick(id) asks to look at a body; onBack() returns to the whole system. */
export function createFactCard(stage, { onPick, onBack }) {
  const root = el('div', 'astro-explore');
  const picker = el('nav', 'astro-picker');
  const hint = el('p', 'astro-hint');
  const card = el('article', 'astro-card');
  const title = el('h2');
  const close = button('astro-back', '', onBack);
  const list = el('dl');
  const fact = el('p', 'astro-fact');
  const head = el('header');
  head.append(title, close);
  card.append(head, list, fact);
  root.append(picker, hint, card);
  document.body.append(root);

  const buttons = ORDER.map((id) => {
    const node = button('astro-pick', '', () => onPick(id));
    node.style.setProperty('--dot', VIEW[id].colour);
    picker.append(node);
    return [id, node];
  });
  let shown = null;

  function render() {
    for (const [id, node] of buttons) {
      node.textContent = bodyName(id);
      node.classList.toggle('active', id === shown);
    }
    hint.textContent = local(TEXT.hint);
    hint.hidden = Boolean(shown);
    card.hidden = !shown;
    if (!shown) return;
    title.textContent = bodyName(shown);
    close.textContent = `✕ ${local(TEXT.back)}`;
    list.replaceChildren(...facts(shown).map(([label, value]) => {
      const row = el('div');
      row.append(el('dt', '', local(label)), el('dd', '', value));
      return row;
    }));
    fact.textContent = local(BODIES[shown].fact);
  }

  // The part of the screen the menu card leaves free, for the style sheet.
  function fit(view) {
    root.style.setProperty('--free-width', `${view.freeWidth}px`);
    root.style.setProperty('--free-height', `${view.freeHeight}px`);
  }

  stage.onResize(fit);
  fit(stage.view);
  window.addEventListener('langchange', render);
  render();
  root.hidden = true;

  return {
    // null shows the whole system again.
    select(id) {
      shown = id;
      render();
    },
    open(open) {
      root.hidden = !open;
    },
    // Pixels of the free area the card covers, so the camera can frame around it.
    insets() {
      if (root.hidden) return { left: 0, bottom: 0, top: 0 };
      // The planet buttons (and the hint under them) take the strip below the top bar.
      const above = hint.hidden ? picker : hint;
      const top = Math.max(0, above.getBoundingClientRect().bottom - TOP_BAR_PX);
      if (card.hidden) return { left: 0, bottom: 0, top };
      if (stage.view.freeWidth >= 640) return { left: card.offsetWidth + 18, bottom: 40, top };
      return { left: 0, bottom: card.offsetHeight + 8, top };
    },
  };
}
