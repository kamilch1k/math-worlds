// The sheet itself: a column per table with a row per fact, its answer boxes, and the scrolling
// that keeps the box being typed in on screen.
import { el } from '../dom.js';
import { isRight } from './model.js';

const MARGIN = 8;

/**
 * onType(index, text) returns { right }; onEnter(index) is the Enter key in a box; onFocus(index) a box in use.
 * render(run, peeking) draws the run as it stands; focus(index) moves to a box, show(index) scrolls to a row.
 */
export function createGrid({ onType, onEnter, onFocus }) {
  const root = el('div', 'sheet-grid');
  // Boxes and rows by cell index.
  let inputs = [];
  let rows = [];

  // Scrolls the grid only: scrollIntoView would also drag the page under a phone keyboard.
  function reveal(row) {
    const view = root.getBoundingClientRect();
    const box = row.getBoundingClientRect();
    const heading = row.parentElement.firstElementChild.offsetHeight;
    const above = box.top - (view.top + heading + MARGIN);
    const below = box.bottom - (view.bottom - MARGIN);
    if (above < 0) root.scrollTop += above;
    else if (below > 0) root.scrollTop += below;
    const before = box.left - (view.left + MARGIN);
    const after = box.right - (view.right - MARGIN);
    if (before < 0) root.scrollLeft += before;
    else if (after > 0) root.scrollLeft += after;
  }

  // The keyboard coming up shrinks the grid.
  new ResizeObserver(() => {
    if (root.contains(document.activeElement)) reveal(document.activeElement.parentElement);
  }).observe(root);

  function answerBox(cell) {
    const input = el('input', 'sheet-input');
    input.type = 'text';
    input.inputMode = 'numeric';
    input.autocomplete = 'off';
    input.maxLength = 3;
    input.enterKeyHint = 'next';
    input.value = cell.typed;
    // A right box locks: with no empty box left the focus stays, and more digits must not spoil it.
    const mark = (right) => {
      input.classList.toggle('right', right);
      input.readOnly = right;
    };
    mark(isRight(cell));
    input.setAttribute('aria-label', `${cell.a} × ${cell.b}`);
    input.addEventListener('input', () => {
      input.value = input.value.replace(/\D/g, '');
      mark(onType(cell.index, input.value).right);
    });
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      onEnter(cell.index);
    });
    input.addEventListener('focus', () => {
      reveal(input.parentElement);
      onFocus(cell.index);
    });
    inputs[cell.index] = input;
    return input;
  }

  function row(cell, run, peeking) {
    const node = el('div', 'sheet-cell');
    rows[cell.index] = node;
    node.append(el('span', '', `${cell.a} × ${cell.b} =`));
    if (cell.hidden && !run.checked && !peeking) {
      node.append(answerBox(cell));
      return node;
    }
    const answer = el('b', 'sheet-answer', cell.answer);
    if (cell.hidden && run.checked) {
      const right = isRight(cell);
      node.classList.add(right ? 'ok' : 'bad');
      if (!right && cell.typed) answer.append(el('s', '', cell.typed));
    }
    node.classList.toggle('peek', cell.hidden && peeking);
    node.append(answer);
    return node;
  }

  return {
    root,
    render(run, peeking) {
      inputs = [];
      rows = [];
      root.replaceChildren(...run.columns.map(({ table, cells }) => {
        const column = el('div', 'sheet-col');
        column.append(el('h3', '', table), ...cells.map((cell) => row(cell, run, peeking)));
        return column;
      }));
    },
    toStart() {
      root.scrollTo(0, 0);
    },
    focus(index) {
      inputs[index]?.focus({ preventScroll: true });
    },
    show(index) {
      reveal(rows[index]);
    },
  };
}
