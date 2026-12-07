// The home page: a ring of world dioramas. The front one is described below it and opens on Play;
// without WebGL the world list underneath works as plain links.
import { el, button } from '../core/dom.js';
import { LANGS, getLang, setLang, local } from '../core/i18n.js';
import { load, save } from '../core/store.js';
import { cubeIsle, catCafe, deepReef, starHop } from './diorama/scenes-a.js';
import { observatory, neonCircuit, clockworkFair } from './diorama/scenes-b.js';
import { createRing } from './diorama/ring.js';

const COPY = {
  tagline: { ru: 'Решай примеры, чтобы мир ожил', en: 'Solve maths problems to bring each world to life' },
  play: { ru: 'Играть', en: 'Play' },
  previous: { ru: 'Предыдущий мир', en: 'Previous world' },
  next: { ru: 'Следующий мир', en: 'Next world' },
  hint: { ru: 'Крути круг или нажми на мир', en: 'Spin the ring or tap a world' },
};

const WORLDS = [
  {
    id: 'blocks', build: cubeIsle,
    title: { ru: 'Кубоостров', en: 'Cube Isle' },
    text: { ru: 'Девять островов из блоков: строй дом, считая стены, плоты и поля пшеницы.', en: 'Nine block islands: build a home by counting walls, rafts and wheat fields.' },
  },
  {
    id: 'racing', build: neonCircuit,
    title: { ru: 'Неоновый трек', en: 'Neon Circuit' },
    text: { ru: 'Верный ответ — нитро. Обгоняй соперников и приезжай первым.', en: 'Right answers are nitro. Overtake the other cars and finish first.' },
  },
  {
    id: 'cats', build: catCafe,
    title: { ru: 'Котокафе', en: 'Cat Café' },
    text: { ru: 'Решай примеры, и в кафе приходят новые котята.', en: 'Solve problems and new kittens move in.' },
  },
  {
    id: 'reef', build: deepReef,
    title: { ru: 'Подводный мир', en: 'Deep Reef' },
    text: { ru: 'Из жемчужин появляются рыбки для твоей стаи.', en: 'Pearls hatch new fish for your school.' },
  },
  {
    id: 'space', build: starHop,
    title: { ru: 'Звёздный рейс', en: 'Star Hop' },
    text: { ru: 'Лети на ракете от планеты к планете.', en: 'Fly your rocket from planet to planet.' },
  },
  {
    id: 'astro', build: observatory,
    title: { ru: 'Обсерватория', en: 'Observatory' },
    text: { ru: 'Задачки про настоящие планеты и звёзды.', en: 'Puzzles about real planets and stars.' },
  },
  {
    id: 'fair', build: clockworkFair,
    title: { ru: 'Часовая ярмарка', en: 'Clockwork Fair' },
    text: { ru: 'Зажигай колесо обозрения и запускай фейерверки.', en: 'Light up the Ferris wheel and launch fireworks.' },
  },
];

const canvas = document.querySelector('.ring');
const title = document.querySelector('.world-title');
const text = document.querySelector('.world-text');
const play = document.querySelector('.play');
const list = document.querySelector('.world-list');
const langRow = document.querySelector('.lang-row');

let current = Math.min(load('homeWorld', 0), WORLDS.length - 1);
const links = WORLDS.map((world, index) => {
  const link = el('a', 'world-chip');
  link.href = `${world.id}/`;
  link.addEventListener('click', (event) => {
    if (!ring || index === current) return;
    event.preventDefault();
    ring.choose(index);
  });
  list.append(link);
  return link;
});

function show(index) {
  current = index;
  save('homeWorld', index);
  const world = WORLDS[index];
  title.textContent = local(world.title);
  text.textContent = local(world.text);
  play.href = `${world.id}/`;
  links.forEach((link, i) => link.setAttribute('aria-current', i === index));
}

let ring = null;
try {
  ring = createRing(canvas, WORLDS.map((world) => world.build), {
    onFocus: show,
    onOpen: (index) => { window.location.href = `${WORLDS[index].id}/`; },
  });
  ring.choose(current, { snap: true });
} catch {
  // No WebGL: the list of worlds below is the menu.
  document.body.classList.add('no-3d');
}

const previous = button('turn previous', '‹', () => ring?.previous());
const next = button('turn next', '›', () => ring?.next());
document.querySelector('.world-card').prepend(previous);
document.querySelector('.world-card').append(next);
window.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') ring?.previous();
  if (event.key === 'ArrowRight') ring?.next();
});

const langButtons = LANGS.map((code) => button('lang', code.toUpperCase(), () => setLang(code)));
langRow.append(...langButtons);

function render() {
  document.querySelector('.tagline').textContent = local(COPY.tagline);
  document.querySelector('.hint').textContent = local(COPY.hint);
  document.querySelector('.play-label').textContent = local(COPY.play);
  previous.setAttribute('aria-label', local(COPY.previous));
  next.setAttribute('aria-label', local(COPY.next));
  links.forEach((link, i) => { link.textContent = local(WORLDS[i].title); });
  langButtons.forEach((node, i) => node.setAttribute('aria-pressed', LANGS[i] === getLang()));
  show(current);
}

window.addEventListener('langchange', render);
render();
