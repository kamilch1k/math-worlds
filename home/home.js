import { el, button } from '../core/dom.js';
import { LANGS, getLang, setLang, local } from '../core/i18n.js';

const COPY = {
  feature: { ru: 'Остров урожая', en: 'Harvest Isle' },
  featureText: {
    ru: 'Считай ряды пшеницы и помоги ферме вырасти на острове с водопадами.',
    en: 'Count rows of wheat and grow a farm on an island of terraces and waterfalls.',
  },
  featurePlay: { ru: 'Играть на острове', en: 'Play Harvest Isle' },
  catalog: { ru: 'Выбери мир', en: 'Choose a world' },
  tagline: { ru: 'Решай примеры, чтобы мир ожил.', en: 'Solve maths problems to bring each world to life.' },
  language: { ru: 'Язык', en: 'Language' },
};

const WORLDS = [
  {
    id: 'racing', accent: '#74eaff',
    title: { ru: 'Неоновый трек', en: 'Neon Circuit' },
    text: { ru: 'Отвечай верно, чтобы разгоняться и проходить контрольные точки.', en: 'Get answers right to boost your car and clear checkpoints.' },
  },
  {
    id: 'blocks', accent: '#b9ed8a',
    title: { ru: 'Кубоостров', en: 'Cube Isle' },
    text: { ru: 'Строй на заснеженных вершинах, среди джунглей и на парящих островах.', en: 'Build across snowy peaks, jungles and floating islands.' },
  },
  {
    id: 'fair', accent: '#ffd091',
    title: { ru: 'Часовая ярмарка', en: 'Clockwork Fair' },
    text: { ru: 'Зажигай колесо обозрения и запускай фейерверки.', en: 'Light up a Ferris wheel and launch fireworks.' },
  },
  {
    id: 'cats', accent: '#ffbda2',
    title: { ru: 'Котокафе', en: 'Cat Café' },
    text: { ru: 'Решай примеры, чтобы в кафе пришли новые котята.', en: 'Solve problems and new kittens move in.' },
  },
  {
    id: 'reef', accent: '#7af2d7',
    title: { ru: 'Подводный мир', en: 'Deep Reef' },
    text: { ru: 'Из жемчужин появляются рыбки для твоей стаи.', en: 'Pearls hatch new fish for your school.' },
  },
  {
    id: 'space', accent: '#cbb2ff',
    title: { ru: 'Звёздный рейс', en: 'Star Hop' },
    text: { ru: 'Лети на ракете от планеты к планете.', en: 'Fly your rocket from planet to planet.' },
  },
  {
    id: 'astro', accent: '#ffc881',
    title: { ru: 'Обсерватория', en: 'Observatory' },
    text: { ru: 'Решай задачи про настоящие планеты и звёзды.', en: 'Solve puzzles about real planets and stars.' },
  },
];

const langRow = document.querySelector('.lang-row');
const list = document.querySelector('.worlds');
const labels = {
  feature: document.querySelector('#feature-title'),
  featureText: document.querySelector('.feature-text'),
  featurePlay: document.querySelector('.feature-label'),
  catalog: document.querySelector('#catalog-title'),
  tagline: document.querySelector('.tagline'),
};

const cards = WORLDS.map((world, index) => {
  const card = el('a', `world world-${world.id}`);
  card.href = `${world.id}/`;
  card.style.setProperty('--world-accent', world.accent);
  const picture = el('img', 'world-picture');
  picture.alt = '';
  picture.src = `assets/thumbs/${world.id}.jpg`;
  picture.decoding = 'async';
  if (index >= 3) picture.loading = 'lazy';

  const title = el('h3', 'world-title');
  const description = el('p', 'world-text');
  const arrow = el('span', 'world-go');
  arrow.setAttribute('aria-hidden', 'true');
  const body = el('div', 'world-body');
  body.append(title, description, arrow);
  card.append(picture, body);
  list.append(card);
  return { title, description };
});

const langButtons = LANGS.map((code) => button('lang', code.toUpperCase(), () => setLang(code)));
langRow.append(...langButtons);

function render() {
  for (const [key, node] of Object.entries(labels)) node.textContent = local(COPY[key]);
  langRow.setAttribute('aria-label', local(COPY.language));
  WORLDS.forEach((world, index) => {
    cards[index].title.textContent = local(world.title);
    cards[index].description.textContent = local(world.text);
  });
  langButtons.forEach((node, index) => {
    node.setAttribute('aria-pressed', LANGS[index] === getLang());
  });
}

window.addEventListener('langchange', render);
render();
