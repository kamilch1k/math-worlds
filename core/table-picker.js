import { el, button } from './dom.js';
import { t } from './i18n.js';
import { TABLE_NUMBERS, QUESTION_KINDS, practiceId } from './topics/tables.js';
import { loadLearned } from './sheet/model.js';
import { load, save } from './store.js';

// The question types as their own examples: no words for a child to read.
const KIND_SIGNS = { product: '3×4=?', missing: '3×?=12', divide: '12:3=?', mix: '🔀' };
const KIND_NAMES = { product: 'kindProduct', missing: 'kindMissing', divide: 'kindDivide', mix: 'kindMix' };

export function loadKind() {
  const kind = load('tableKind', QUESTION_KINDS[0]);
  return QUESTION_KINDS.includes(kind) ? kind : QUESTION_KINDS[0];
}

/**
 * Times tables one by one, as in Math Rush: tap numbers, then learn one (in order, no clock),
 * practise the chosen ones (the usual timed rush, with the chosen question type) or fill in the table.
 * onStart(topicId) starts a round; onSheet(table | null) opens the fill-in sheet.
 */
export function createTablePicker(onStart, onSheet) {
  const root = el('div', 'table-picker');
  const title = el('h3', 'table-title');
  const chips = el('div', 'table-chips');
  const kinds = el('div', 'chips table-kinds');
  const actions = el('div', 'table-actions');
  root.append(title, chips, kinds, actions);

  const selected = new Set(load('tables', [2]).filter((n) => TABLE_NUMBERS.includes(n)));
  const sorted = () => [...selected].sort((a, b) => a - b);

  const chipButtons = TABLE_NUMBERS.map((n) => button('table-chip', '', () => {
    if (selected.has(n)) selected.delete(n);
    else selected.add(n);
    save('tables', sorted());
    render();
  }));
  chips.append(...chipButtons);

  const kindButtons = QUESTION_KINDS.map((kind) => button('chip', KIND_SIGNS[kind], () => {
    save('tableKind', kind);
    render();
  }));
  kinds.append(...kindButtons);

  const learn = button('big-button learn', '', () => onStart(`learn-${sorted()[0]}`));
  const practice = button('ghost-button practice', '', () => onStart(practiceId(sorted(), loadKind())));
  const sheet = button('ghost-button open-sheet', '', () => onSheet(selected.size === 1 ? sorted()[0] : null));
  actions.append(learn, practice, sheet);

  function render() {
    const numbers = sorted();
    const learned = loadLearned();
    const kind = loadKind();
    title.textContent = t('tablesTitle');
    chipButtons.forEach((node, i) => {
      const n = TABLE_NUMBERS[i];
      node.textContent = `×${n}${learned.has(n) ? ' ✓' : ''}`;
      node.classList.toggle('active', selected.has(n));
    });
    kindButtons.forEach((node, i) => {
      const each = QUESTION_KINDS[i];
      node.title = t(KIND_NAMES[each]);
      node.setAttribute('aria-label', t(KIND_NAMES[each]));
      node.classList.toggle('active', each === kind);
      node.setAttribute('aria-pressed', String(each === kind));
    });
    learn.disabled = numbers.length !== 1;
    learn.textContent = numbers.length === 1 ? `📖 ${t('learn')} ×${numbers[0]}` : `📖 ${t('learnOne')}`;
    practice.disabled = numbers.length === 0;
    practice.textContent = `⚡ ${t('practice')}`;
    sheet.textContent = `📝 ${t('sheetOpen')}`;
  }

  render();
  return { root, render };
}
