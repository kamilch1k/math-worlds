import { el, button } from './dom.js';
import { t, LANGS, getLang, setLang } from './i18n.js';
import { soundSettings, setSound, sfx } from './sound.js';

/** Gear button plus a small popover: sound on/off, volume, language. */
export function createSettings() {
  const wrap = el('div', 'settings');
  const panel = el('div', 'card settings-panel');
  panel.hidden = true;
  const gear = button('icon-button gear', '⚙', () => {
    panel.hidden = !panel.hidden;
  });

  const soundTitle = el('div', 'settings-label');
  const toggle = button('toggle', '', () => {
    setSound({ on: !soundSettings().on });
    sfx.correct();
    render();
  });

  const volumeTitle = el('div', 'settings-label');
  const volume = el('input', 'volume');
  volume.type = 'range';
  volume.min = '0';
  volume.max = '1';
  volume.step = '0.05';
  volume.addEventListener('input', () => setSound({ volume: Number(volume.value) }));
  volume.addEventListener('change', () => sfx.key());

  const langTitle = el('div', 'settings-label');
  const langRow = el('div', 'lang-row');
  const langButtons = LANGS.map((code) => button('lang', code.toUpperCase(), () => setLang(code)));
  langRow.append(...langButtons);

  panel.append(soundTitle, toggle, volumeTitle, volume, langTitle, langRow);
  wrap.append(gear, panel);

  document.addEventListener('pointerdown', (event) => {
    if (!wrap.contains(event.target)) panel.hidden = true;
  });

  function render() {
    const sound = soundSettings();
    gear.title = t('settings');
    soundTitle.textContent = t('sound');
    toggle.textContent = sound.on ? `🔊 ${t('on')}` : `🔇 ${t('off')}`;
    toggle.classList.toggle('on', sound.on);
    volumeTitle.textContent = t('volume');
    volume.value = String(sound.volume);
    volume.disabled = !sound.on;
    langTitle.textContent = t('language');
    langButtons.forEach((node, i) => node.classList.toggle('active', LANGS[i] === getLang()));
  }

  window.addEventListener('langchange', render);
  render();
  return wrap;
}
