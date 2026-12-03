import { el, button } from './dom.js';
import { t, local } from './i18n.js';
import { GROUPS, TOPICS, topicById } from './math.js';
import { bestRecord } from './round.js';
import { loadTiming } from './timing.js';
import { createTimerMenu, recordText } from './timer-menu.js';
import { load, save } from './store.js';
import { createTablePicker } from './table-picker.js';

const LETTER = /^[a-z]$/;
const TABLES_GROUP = 'muldiv';
const groupOf = (topicId) => GROUPS.find((group) => group.id === topicById(topicId).group) ?? GROUPS[0];
const topicsOf = (group) => TOPICS.filter((topic) => topic.group === group.id);

/** The topic card: world title, timer control, one sign tab per topic group, and the group's topics with records. */
export function createMenu(meta, onStart, onSheet) {
  const root = el('section', 'card menu');
  const title = el('h1', 'title');
  const subtitle = el('p', 'subtitle');
  const tabs = el('div', 'tabs');
  tabs.setAttribute('role', 'tablist');
  const groupName = el('h2', 'group-name');
  const grid = el('div', 'topics');
  // The times-tables picker sits under the topics of the × tab.
  const tables = createTablePicker(onStart, onSheet);
  const timer = createTimerMenu(renderRecords);
  root.append(title, subtitle, timer.root, tabs, groupName, tables.root, grid);
  // [topic, node] of the record line on every topic button shown.
  let records = [];

  let lastTopic = topicById(load('lastTopic', TOPICS[0].id)).id;
  let activeGroup = GROUPS.find((group) => group.id === load('menuTab', null)) ?? groupOf(lastTopic);

  const tabButtons = GROUPS.map((group) => {
    const node = button('tab', group.sign, () => {
      activeGroup = group;
      save('menuTab', group.id);
      render();
    });
    node.setAttribute('role', 'tab');
    // A letter sign is an unknown: drawn like x in the examples, so it never reads as '×'.
    node.classList.toggle('var', LETTER.test(group.sign));
    return node;
  });
  tabs.append(...tabButtons);

  function topicButton(topic) {
    const node = button('topic', '', () => onStart(topic.id));
    const record = el('span', 'topic-best');
    records.push([topic, record]);
    node.append(el('span', 'topic-sign', topic.sign), el('span', 'topic-name', local(topic.name)), record);
    node.classList.toggle('last', topic.id === lastTopic);
    return node;
  }

  // Records follow the timer settings. Updated in place: rebuilding the buttons would lose a tap
  // that lands while a typed timer value is being committed.
  function renderRecords() {
    const timing = loadTiming();
    for (const [topic, node] of records) {
      const best = bestRecord(topic.id, timing);
      node.textContent = best === null ? '' : `${t('best')} ${recordText(best, timing)}`;
    }
  }

  function render() {
    title.textContent = local(meta.title);
    subtitle.textContent = local(meta.subtitle);
    GROUPS.forEach((group, i) => {
      const node = tabButtons[i];
      node.title = local(group.name);
      node.setAttribute('aria-label', local(group.name));
      node.classList.toggle('active', group === activeGroup);
      node.setAttribute('aria-selected', String(group === activeGroup));
    });
    groupName.textContent = local(activeGroup.name);
    records = [];
    grid.replaceChildren(...topicsOf(activeGroup).map(topicButton));
    renderRecords();
    timer.render();
    tables.root.hidden = activeGroup.id !== TABLES_GROUP;
    tables.render();
  }

  window.addEventListener('langchange', render);
  render();

  return {
    root,
    render,
    lastTopic: () => lastTopic,
    closeTimer: timer.close,
    setLastTopic(topicId) {
      lastTopic = topicId;
      save('lastTopic', topicId);
    },
  };
}
