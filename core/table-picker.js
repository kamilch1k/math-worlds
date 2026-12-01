import { el, button } from './dom.js';
import { t } from './i18n.js';
import { TABLE_NUMBERS } from './topics/tables.js';
import { load, save } from './store.js';

/**
 * Times tables one by one, as in Math Rush: tap numbers, then learn one (in order, no clock)
 * or practise the chosen ones (the usual timed rush).
 */
export function createTablePicker(onStart) {
  const root = el('div', 'table-picker');
  const title = el('h3', 'table-title');
  const chips = el('div', 'table-chips');
  const actions = el('div', 'table-actions');
  root.append(title, chips, actions);

  const selected = new Set(load('tables', [2]).filter((n) => TABLE_NUMBERS.includes(n)));
  const sorted = () => [...selected].sort((a, b) => a - b);

  const chipButtons = TABLE_NUMBERS.map((n) => button('table-chip', `×${n}`, () => {
    if (selected.has(n)) selected.delete(n);
    else selected.add(n);
    save('tables', sorted());
    render();
  }));
  chips.append(...chipButtons);

  const learn = button('big-button learn', '', () => onStart(`learn-${sorted()[0]}`));
  const practice = button('ghost-button practice', '', () => onStart(`table-${sorted().join('-')}`));
  actions.append(learn, practice);

  function render() {
    const numbers = sorted();
    title.textContent = t('tablesTitle');
    chipButtons.forEach((node, i) => node.classList.toggle('active', selected.has(TABLE_NUMBERS[i])));
    learn.disabled = numbers.length !== 1;
    learn.textContent = numbers.length === 1 ? `📖 ${t('learn')} ×${numbers[0]}` : `📖 ${t('learnOne')}`;
    practice.disabled = numbers.length === 0;
    practice.textContent = `⚡ ${t('practice')}`;
  }

  render();
  return { root, render };
}
