import { el, button } from '../core/dom.js';
import { LANGS, getLang, setLang, local } from '../core/i18n.js';

const TAGLINE = {
  ru: 'Решай примеры — и твой мир оживает',
  en: 'Solve problems and watch your world come alive',
};

const WORLDS = [
  {
    id: 'blocks',
    title: { ru: 'Кубоостров', en: 'Cube Isle' },
    text: { ru: 'Восемь островов: строй из блоков на лаве, снегу, в джунглях', en: 'Eight islands: build with blocks on lava, snow, in the jungle' },
  },
  {
    id: 'cats',
    title: { ru: 'Котокафе', en: 'Cat Café' },
    text: { ru: 'Решай — и в кафе приходят новые котята', en: 'Solve problems and new kittens move in' },
  },
  {
    id: 'reef',
    title: { ru: 'Подводный мир', en: 'Deep Reef' },
    text: { ru: 'Из жемчужин появляются рыбки для твоей стаи', en: 'Pearls hatch new fish for your school' },
  },
  {
    id: 'space',
    title: { ru: 'Звёздный рейс', en: 'Star Hop' },
    text: { ru: 'Лети на ракете от планеты к планете', en: 'Fly your rocket from planet to planet' },
  },
  {
    id: 'astro',
    title: { ru: 'Обсерватория', en: 'Observatory' },
    text: { ru: 'Задачки про настоящие планеты и звёзды', en: 'Puzzles about real planets and stars' },
  },
];

const tagline = document.querySelector('.tagline');
const list = document.querySelector('.worlds');
const langRow = document.querySelector('.lang-row');

const cards = WORLDS.map((world) => {
  const card = el('a', `world world-${world.id}`);
  card.href = `${world.id}/`;
  const picture = el('div', 'world-picture');
  picture.style.backgroundImage = `url(assets/thumbs/${world.id}.jpg)`;
  const body = el('div', 'world-body');
  body.append(el('h2', 'world-title'), el('p', 'world-text'), el('span', 'world-go', '▶'));
  card.append(picture, body);
  list.append(card);
  return card;
});

const langButtons = LANGS.map((code) => button('lang', code.toUpperCase(), () => setLang(code)));
langRow.append(...langButtons);

function render() {
  tagline.textContent = local(TAGLINE);
  WORLDS.forEach((world, i) => {
    cards[i].querySelector('.world-title').textContent = local(world.title);
    cards[i].querySelector('.world-text').textContent = local(world.text);
  });
  langButtons.forEach((node, i) => node.classList.toggle('active', LANGS[i] === getLang()));
}

// Cards lean toward the pointer a little.
for (const card of cards) {
  card.addEventListener('pointermove', (event) => {
    const box = card.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    card.style.transform = `perspective(800px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
  });
  card.addEventListener('pointerleave', () => {
    card.style.transform = '';
  });
}

window.addEventListener('langchange', render);
render();
