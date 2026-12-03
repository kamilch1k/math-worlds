import { el, replayClass } from '../core/dom.js';
import { local } from '../core/i18n.js';

// Star and planet counters over the scene, plus short toasts for new planets and streak rewards.
export const TOASTS = {
  newPlanet: { ru: 'Новая планета!', en: 'New planet!' },
  comet: { ru: 'Хвост кометы!', en: 'Comet tail!' },
  warp: { ru: 'Сверхскорость!', en: 'Warp speed!' },
  shower: { ru: 'Звездопад!', en: 'Star shower!' },
  landed: { ru: 'Посадка!', en: 'Touchdown!' },
};
const TOAST_TIME = 2200;
export const SHORT_FLOOR = 330;

const STAR_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.2 1.3-6.6-4.9-4.6 6.6-.8z" fill="#ffe27a"/></svg>';
const PLANET_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.5" fill="#ff8fb1"/><ellipse cx="12" cy="12" rx="11" ry="3.6" fill="none" stroke="#7ff6ff" stroke-width="2" transform="rotate(-20 12 12)"/></svg>';

function counter(icon) {
  const node = el('span', 'sh-count');
  node.innerHTML = icon;
  const value = el('b', '', '0');
  node.append(value);
  return { node, value };
}

export function createLabels() {
  const chip = el('div', 'sh-chip');
  const stars = counter(STAR_ICON);
  const planets = counter(PLANET_ICON);
  chip.append(stars.node, planets.node);
  const toast = el('div', 'sh-toast');
  const toastTitle = el('strong');
  const toastSub = el('span');
  toast.append(toastTitle, toastSub);
  document.body.append(chip, toast);
  chip.hidden = true;
  toast.hidden = true;
  let hideTimer = 0;
  let madeWay = null;

  return {
    showChip(show) {
      chip.hidden = !show;
    },
    setCounts(starCount, planetCount) {
      if (stars.value.textContent !== String(starCount)) replayClass(stars.node, 'bump');
      if (planets.value.textContent !== String(planetCount)) replayClass(planets.node, 'bump');
      stars.value.textContent = starCount;
      planets.value.textContent = planetCount;
    },
    // title and sub are { ru, en } texts.
    toast(title, sub) {
      toastTitle.textContent = local(title);
      toastSub.textContent = sub ? local(sub) : '';
      toast.hidden = false;
      replayClass(toast, 'show');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        toast.hidden = true;
      }, TOAST_TIME);
    },
    hideToast() {
      toast.hidden = true;
    },
    // While a real object stands, toasts drop to `floor` (px from the top) and a short screen hides the chip.
    makeWay(floor) {
      if (floor === madeWay) return;
      madeWay = floor;
      document.body.classList.toggle('sh-real', floor !== null);
      document.body.classList.toggle('sh-short', floor !== null && floor < SHORT_FLOOR);
      if (floor !== null) document.body.style.setProperty('--sh-floor', `${floor}px`);
    },
  };
}
