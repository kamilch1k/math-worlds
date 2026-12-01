import { el, button } from './dom.js';
import { t, local } from './i18n.js';
import { GROUPS, TOPICS, topicById } from './math.js';
import { bestScore } from './round.js';
import { load, save } from './store.js';

const groupOf = (topicId) => GROUPS.find((group) => group.id === topicById(topicId).group) ?? GROUPS[0];
const topicsOf = (group) => TOPICS.filter((topic) => topic.group === group.id);

/** The topic card: world title, one tab per topic group, the active group's topics with best scores. */
export function createMenu(meta, onStart) {
  const root = el('section', 'card menu');
  const title = el('h1', 'title');
  const subtitle = el('p', 'subtitle');
  const tabs = el('div', 'tabs');
  tabs.setAttribute('role', 'tablist');
  const grid = el('div', 'topics');
  root.append(title, subtitle, tabs, grid);

  let lastTopic = topicById(load('lastTopic', TOPICS[0].id)).id;
  let activeGroup = GROUPS.find((group) => group.id === load('menuTab', null)) ?? groupOf(lastTopic);

  const tabButtons = GROUPS.map((group) => {
    const node = button('tab', '', () => {
      activeGroup = group;
      save('menuTab', group.id);
      render();
    });
    node.setAttribute('role', 'tab');
    node.append(el('span', 'tab-sign', group.sign), el('span', 'tab-name'));
    return node;
  });
  tabs.append(...tabButtons);

  function topicButton(topic) {
    const node = button('topic', '', () => onStart(topic.id));
    const best = bestScore(topic.id);
    node.append(
      el('span', 'topic-sign', topic.sign),
      el('span', 'topic-name', local(topic.name)),
      el('span', 'topic-best', best ? `${t('best')} ${best}` : ''),
    );
    node.classList.toggle('last', topic.id === lastTopic);
    return node;
  }

  function render() {
    title.textContent = local(meta.title);
    subtitle.textContent = local(meta.subtitle);
    GROUPS.forEach((group, i) => {
      const node = tabButtons[i];
      node.querySelector('.tab-name').textContent = local(group.name);
      node.classList.toggle('active', group === activeGroup);
      node.setAttribute('aria-selected', String(group === activeGroup));
    });
    grid.replaceChildren(...topicsOf(activeGroup).map(topicButton));
  }

  window.addEventListener('langchange', render);
  render();

  return {
    root,
    render,
    lastTopic: () => lastTopic,
    setLastTopic(topicId) {
      lastTopic = topicId;
      save('lastTopic', topicId);
    },
  };
}
