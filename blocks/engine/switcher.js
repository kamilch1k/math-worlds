import { local } from '../../core/i18n.js';
import { el } from '../../core/dom.js';
import { availableIsles } from './loader.js';

const LABEL = { ru: 'Выбери остров', en: 'Choose an island' };

function pixelIcon({ icon, colors }) {
  const canvas = el('canvas', 'isle-icon');
  canvas.width = 8;
  canvas.height = 8;
  const ctx = canvas.getContext('2d');
  icon.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      if (!colors[letter]) return;
      ctx.fillStyle = colors[letter];
      ctx.fillRect(x, y, 1, 1);
    });
  });
  return canvas;
}

function isleUrl(id) {
  const url = new URL(location.href);
  url.searchParams.set('isle', id);
  return url.href;
}

/**
 * The island links shown on the menu screen. The switcher lives outside the core HUD:
 * show(on) is called from the world's menu and round hooks.
 */
export function createSwitcher(currentId) {
  const root = el('nav', 'isles');
  root.hidden = true;
  document.body.append(root);
  let entries = [];

  function render() {
    root.setAttribute('aria-label', local(LABEL));
    root.replaceChildren(...entries.map((isle) => {
      const current = isle.id === currentId;
      const node = el('a', current ? 'isle active' : 'isle');
      node.href = isleUrl(isle.id);
      node.dataset.isle = isle.id;
      node.title = local(isle.name);
      node.setAttribute('aria-label', local(isle.name));
      if (current) node.setAttribute('aria-current', 'page');
      node.append(pixelIcon(isle), el('span', 'isle-name', local(isle.name)));
      return node;
    }));
    centreCurrent();
  }

  function centreCurrent() {
    const current = root.querySelector('[aria-current]');
    if (current && !root.hidden) {
      root.scrollLeft = current.offsetLeft - (root.clientWidth - current.clientWidth) / 2;
    }
  }

  window.addEventListener('langchange', render);
  availableIsles().then((found) => {
    // With a single island there is nothing to switch to.
    entries = found.length > 1 ? found : [];
    render();
  });

  return {
    show(on) {
      root.hidden = !on;
      if (on) centreCurrent();
    },
  };
}
