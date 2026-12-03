import { el } from './dom.js';
import { local } from './i18n.js';

/** The words of a problem on a card: a story line, its fact rows and, if given, the question. */
export function createStory() {
  const root = el('div', 'story');
  const line = el('p', 'story-line');
  const facts = el('dl', 'story-facts');
  const question = el('p', 'story-question');
  root.append(line, facts, question);
  let words = {};

  const factNodes = ({ label, value, unit }) => [el('dt', '', local(label)), el('dd', '', `${value} ${local(unit)}`.trim())];

  function render() {
    const { story, data, ask } = words;
    root.hidden = !story && !data && !ask;
    line.hidden = !story;
    line.textContent = story ? local(story) : '';
    facts.hidden = !data;
    facts.replaceChildren(...(data ?? []).flatMap(factNodes));
    question.hidden = !ask;
    question.textContent = ask ? local(ask) : '';
  }

  window.addEventListener('langchange', render);
  render();

  return {
    root,
    set(next) {
      words = next;
      render();
    },
  };
}
