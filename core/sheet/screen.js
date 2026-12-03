// The fill-in times table screen, as in Math Rush: pick a table, then look, fill the gaps, and
// write it from memory against a stopwatch.
import { el, button, replayClass } from '../dom.js';
import { t, local } from '../i18n.js';
import { formatClock } from '../timing.js';
import { tableProblem, practiceId } from '../topics/tables.js';
import { loadKind } from '../table-picker.js';
import {
  WHOLE, STEPS, LIMITS, numbersTo, loadSheet, saveSheet, canShuffle, createRun, isRight, score,
  typeInto, nextEmpty, nextTable, loadLearned, bestTime, completeRun, pickedPatch,
} from './model.js';
import { createGrid } from './grid.js';
import { watchKeyboard } from './keyboard.js';

const CLOCK_EVERY = 100;
const STEP_NAMES = { look: 'stepLook', gaps: 'stepGaps', memory: 'stepMemory' };
const [SHORT_LIMIT, LONG_LIMIT] = LIMITS;

const title = (table) => (table === WHOLE
  ? t('sheetWhole')
  : local({ ru: `Таблица на ${table}`, en: `${table} times table` }));

function option(onChange) {
  const label = el('label', 'sheet-option');
  const box = el('input');
  box.type = 'checkbox';
  box.addEventListener('change', () => onChange(box.checked));
  const text = el('span');
  label.append(box, text);
  return {
    label,
    render(checked, name) {
      box.checked = checked;
      text.textContent = name;
    },
  };
}

// A button that leaves the focus (and a phone's keyboard) where it is, so it cannot move away under the tap.
function action(className, text, onClick) {
  const node = button(className, text, onClick);
  node.addEventListener('pointerdown', (event) => event.preventDefault());
  return node;
}

/**
 * onClose(): back to the topics; onPractice(topicId): a timed round of this table;
 * onFact(problem | null): the fact being typed, for the world to show.
 * cheer is how the world answers (core/sheet/reactions.js). open(table | null) shows a sheet; close() stops it.
 */
export function createSheetScreen({ onClose, onPractice, onFact, cheer }) {
  const root = el('section', 'card sheet');
  const head = el('div', 'sheet-head');
  const back = button('sheet-back', '←', onClose);
  const heading = el('h2', 'sheet-title');
  const clock = el('div', 'sheet-clock');
  const time = el('span');
  const record = el('span', 'sheet-best');
  clock.append(time, record);
  head.append(back, heading, clock);

  const tables = el('div', 'sheet-chips');
  const steps = el('div', 'sheet-steps');
  const options = el('div', 'sheet-options');
  const shuffle = option((on) => change({ shuffle: on }));
  const upToTen = option((on) => change({ limit: on ? LONG_LIMIT : SHORT_LIMIT }));
  const fromOne = option((on) => change({ fromOne: on }));
  options.append(shuffle.label, upToTen.label, fromOne.label);

  const grid = createGrid({ onType: type, onEnter: enter, onFocus: focused });
  const foot = el('div', 'sheet-foot');
  const tally = el('div', 'sheet-score');
  const badge = el('div', 'badge');
  const actions = el('div', 'sheet-actions');
  foot.append(tally, badge, actions);
  root.append(head, tables, steps, options, grid.root, foot);
  watchKeyboard();

  let settings = loadSheet();
  let run = null;
  // The box last in use, or -1.
  let active = -1;
  let peeking = false;
  let startedAt = 0;
  // Seconds on the stopwatch once it has stopped.
  let stoppedAt = null;
  let ticker = 0;
  let outcome = null;

  const elapsed = () => stoppedAt ?? (performance.now() - startedAt) / 1000;

  function stopClock() {
    stoppedAt = elapsed();
    clearInterval(ticker);
  }

  function startClock() {
    clearInterval(ticker);
    startedAt = performance.now();
    stoppedAt = null;
    if (settings.step === 'memory') ticker = setInterval(renderClock, CLOCK_EVERY);
  }

  function newRun() {
    run = createRun(settings);
    active = -1;
    peeking = false;
    outcome = null;
    cheer.newSheet();
    onFact(null);
    startClock();
    render();
    grid.toStart();
    focusFirst();
  }

  // A touch screen would throw its keyboard over the sheet before the child has looked at it.
  function focusFirst() {
    if (window.matchMedia('(pointer: fine)').matches) grid.focus(nextEmpty(run, -1));
  }

  function change(patch) {
    settings = saveSheet(patch);
    newRun();
  }

  const problemOf = (cell) => ({ topic: 'sheet', ...tableProblem(cell.a, cell.b) });

  function focused(index) {
    active = index;
    onFact(problemOf(run.cells[index]));
  }

  function type(index, text) {
    const typed = typeInto(run, index, text);
    if (typed.first) cheer.right(problemOf(run.cells[index]), run.total);
    renderScore();
    if (typed.complete) finish();
    else if (typed.right) grid.focus(nextEmpty(run, index));
    return typed;
  }

  function enter(index) {
    const next = nextEmpty(run, index);
    if (next >= 0 && next !== index) grid.focus(next);
    else check();
  }

  function finish() {
    stopClock();
    outcome = completeRun(run, settings, elapsed());
    document.activeElement?.blur();
    onFact(null);
    cheer.done(run.total, outcome);
    render();
  }

  function check() {
    if (!run.cells.some((cell) => cell.hidden && cell.typed)) {
      grid.focus(nextEmpty(run, -1));
      replayClass(foot, 'shake');
      return;
    }
    run.checked = true;
    peeking = false;
    stopClock();
    document.activeElement?.blur();
    onFact(null);
    const mistake = run.cells.find((cell) => cell.hidden && !isRight(cell));
    cheer.wrong(problemOf(mistake));
    render();
    grid.show(mistake.index);
  }

  function peek() {
    peeking = !peeking;
    run.peeked = true;
    grid.render(run, peeking);
    renderActions();
    if (!peeking) focusFirst();
  }

  function footButtons() {
    const { step, table } = settings;
    const primary = (text, onClick) => action('big-button', text, onClick);
    const ghost = (text, onClick) => action('ghost-button', text, onClick);
    const practise = table === WHOLE
      ? []
      : [ghost(`⚡ ${t('practice')}`, () => onPractice(practiceId([table], loadKind())))];
    if (step === 'look') return [primary(t('nextStep'), () => change({ step: 'gaps' })), ...practise];
    if (!run.checked) {
      // A phone's number pad has no Enter key: this button is it (hidden where there is a mouse).
      const confirm = peeking ? [] : [action('ghost-button sheet-enter', 'OK ↓', () => enter(active))];
      return [...confirm, primary(t('check'), check), ghost(peeking ? t('hide') : t('peek'), peek)];
    }
    if (score(run) < run.total) return [primary(t('replay'), newRun)];
    const again = ghost(t('replay'), newRun);
    if (step === 'gaps') return [primary(t('nextStep'), () => change({ step: 'memory' })), again];
    const after = nextTable(settings);
    if (after === null) return [again, ...practise];
    const label = after === WHOLE ? `${t('sheetWhole')} →` : `×${after} →`;
    return [primary(label, () => change({ table: after, step: 'look' })), again, ...practise];
  }

  function renderClock() {
    const memory = settings.step === 'memory';
    clock.hidden = !memory;
    if (!memory) return;
    time.textContent = `⏱ ${formatClock(elapsed(), true)}`;
    const best = bestTime(settings);
    record.textContent = best === null ? '' : `🏆 ${formatClock(best, true)}`;
  }

  function renderScore() {
    tally.hidden = settings.step === 'look';
    tally.textContent = `${score(run)} / ${run.total}${outcome?.learned ? ' ✓' : ''}`;
    tally.classList.toggle('good', score(run) === run.total);
    badge.textContent = t('newBest');
    badge.hidden = !outcome?.newBest;
  }

  function renderActions() {
    actions.replaceChildren(...footButtons());
  }

  function renderChips() {
    const learned = loadLearned();
    const chip = (value, name) => {
      const node = button('chip', `${name}${learned.has(value) ? ' ✓' : ''}`, () => change({ table: value, step: 'look' }));
      node.classList.toggle('whole', value === WHOLE);
      node.classList.toggle('active', value === settings.table);
      node.setAttribute('aria-pressed', String(value === settings.table));
      return node;
    };
    tables.replaceChildren(chip(WHOLE, t('sheetWhole')), ...numbersTo(settings.limit).map((n) => chip(n, `×${n}`)));
    steps.replaceChildren(...STEPS.map((step) => {
      const node = button('chip', t(STEP_NAMES[step]), () => change({ step }));
      node.classList.toggle('active', step === settings.step);
      node.setAttribute('aria-pressed', String(step === settings.step));
      return node;
    }));
  }

  function render() {
    root.dataset.view = settings.table === WHOLE ? 'whole' : 'one';
    back.setAttribute('aria-label', t('topics'));
    heading.textContent = title(settings.table);
    renderChips();
    shuffle.render(settings.shuffle, t('shuffled'));
    shuffle.label.hidden = !canShuffle(settings);
    upToTen.render(settings.limit === LONG_LIMIT, t('upToTen'));
    fromOne.render(settings.fromOne, t('fromOne'));
    fromOne.label.hidden = settings.table !== WHOLE;
    grid.render(run, peeking);
    renderClock();
    renderScore();
    renderActions();
  }

  window.addEventListener('langchange', () => {
    if (run) render();
  });

  return {
    root,
    // Without a picked table the last sheet comes back.
    open(table) {
      change(table === null ? {} : pickedPatch(table, loadSheet().limit));
    },
    close() {
      clearInterval(ticker);
    },
  };
}
