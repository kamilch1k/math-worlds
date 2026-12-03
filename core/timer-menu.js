import { el, button } from './dom.js';
import { t } from './i18n.js';
import { MODES, CHOICES, loadTiming, saveTiming, stepValue, parseValue, formatClock } from './timing.js';

const MODE_SIGN = { countdown: '⏳', solve: '🏁', endless: '∞' };
// The number each mode asks for.
const MODE_VALUE = { countdown: 'seconds', solve: 'count' };

/** The settings of a round in a few words: '⏳ 1:30', '🏁 Solve 20 · 10 s per example'. */
export function describeTiming({ mode, seconds, count, example, tasks }) {
  const main = {
    countdown: () => `${MODE_SIGN.countdown} ${formatClock(seconds)}`,
    solve: () => `${MODE_SIGN.solve} ${t('modeSolve')} ${count}`,
    endless: () => `${MODE_SIGN.endless} ${t('modeEndless')}`,
    tasks: () => `📖 ${tasks} ${t('examples')}`,
  }[mode]();
  return example ? `${main} · ${example} ${t('perExampleShort')}` : main;
}

/** A record as text: solve-N records are times, the others scores. */
export function recordText(value, timing) {
  return timing.mode === 'solve' ? formatClock(value, true) : String(value);
}

function chipText(key, value) {
  if (key === 'seconds') return formatClock(value);
  return value ? String(value) : t('off');
}

// Preset chips and a custom value (typed or stepped) for one number of the timing settings.
function createChoice(key, pick) {
  const { presets } = CHOICES[key];
  const root = el('div', 'timer-choice');
  const chips = el('div', 'chips');
  const chipButtons = presets.map((value) => button('chip', '', () => pick({ [key]: value })));
  chips.append(...chipButtons);

  const label = el('span', 'custom-label');
  const less = button('chip', '−', () => pick({ [key]: stepValue(key, loadTiming()[key], -1) }));
  const more = button('chip', '+', () => pick({ [key]: stepValue(key, loadTiming()[key], 1) }));
  const input = el('input', 'custom-value');
  input.type = 'text';
  input.inputMode = key === 'seconds' ? 'decimal' : 'numeric';
  input.placeholder = '—';
  input.addEventListener('change', () => pick({ [key]: parseValue(key, input.value) ?? loadTiming()[key] }));
  const custom = el('div', 'stepper');
  custom.append(label, less, input, more);
  root.append(chips, custom);

  return {
    root,
    render(timing) {
      const value = timing[key];
      chipButtons.forEach((node, i) => {
        node.textContent = chipText(key, presets[i]);
        node.classList.toggle('active', presets[i] === value);
      });
      label.textContent = t('custom');
      input.value = value ? chipText(key, value) : '';
      input.setAttribute('aria-label', t('custom'));
      input.classList.toggle('active', !presets.includes(value));
      less.setAttribute('aria-label', t('less'));
      more.setAttribute('aria-label', t('more'));
    },
  };
}

/** The timer control of the topic menu: a button with the current choice that opens the options. */
export function createTimerMenu(onChange) {
  const root = el('div', 'timer-menu');
  const toggle = button('timer-toggle', '', () => setOpen(options.hidden));
  const name = el('span', 'timer-name');
  const current = el('span', 'timer-current');
  toggle.append(name, current);

  const options = el('div', 'timer-options');
  const modes = el('div', 'chips modes');
  const modeButtons = MODES.map((mode) => button('chip', '', () => pick({ mode })));
  modes.append(...modeButtons);
  const values = Object.fromEntries(Object.values(MODE_VALUE).map((key) => [key, createChoice(key, pick)]));
  const exampleTitle = el('div', 'settings-label');
  const example = createChoice('example', pick);
  options.append(modes, ...Object.values(values).map((choice) => choice.root), exampleTitle, example.root);
  root.append(toggle, options);

  function setOpen(open) {
    options.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    render();
  }

  function pick(patch) {
    saveTiming(patch);
    render();
    onChange();
  }

  function render() {
    const timing = loadTiming();
    name.textContent = t('timer');
    current.textContent = `${describeTiming(timing)} ${options.hidden ? '▾' : '▴'}`;
    MODES.forEach((mode, i) => {
      const node = modeButtons[i];
      const words = { countdown: t('modeCountdown'), solve: `${t('modeSolve')} ${timing.count}`, endless: t('modeEndless') };
      node.textContent = `${MODE_SIGN[mode]} ${words[mode]}`;
      node.classList.toggle('active', mode === timing.mode);
    });
    for (const [key, choice] of Object.entries(values)) {
      choice.root.hidden = MODE_VALUE[timing.mode] !== key;
      choice.render(timing);
    }
    exampleTitle.textContent = t('perExample');
    example.render(timing);
  }

  setOpen(false);

  return { root, render, close: () => setOpen(false) };
}
