import { load, save } from './store.js';

const STRINGS = {
  ru: {
    worlds: 'Все миры',
    play: 'Играть',
    best: 'рекорд',
    time: 'Время',
    score: 'Очки',
    streak: 'Серия',
    roundOver: 'Раунд окончен!',
    solved: 'Решено',
    bestStreak: 'Лучшая серия',
    newBest: 'Новый рекорд!',
    again: 'Ещё раз',
    topics: 'Темы',
    settings: 'Настройки',
    sound: 'Звук',
    volume: 'Громкость',
    language: 'Язык',
    on: 'Вкл',
    off: 'Выкл',
    tryAgain: 'Попробуй ещё раз',
    answerWas: 'Ответ',
    how: 'Как решать?',
    howTitle: 'Как решать',
    replay: 'Ещё раз',
    gotIt: 'Понятно!',
    tablesTitle: 'Таблица умножения: выбери числа',
    learn: 'Учить',
    learnOne: 'Учить: выбери одно число',
    practice: 'Тренировать',
    yes: ['Верно!', 'Отлично!', 'Супер!', 'Класс!', 'Так держать!', 'Молодец!'],
  },
  en: {
    worlds: 'All worlds',
    play: 'Play',
    best: 'best',
    time: 'Time',
    score: 'Score',
    streak: 'Streak',
    roundOver: 'Round over!',
    solved: 'Solved',
    bestStreak: 'Best streak',
    newBest: 'New record!',
    again: 'Play again',
    topics: 'Topics',
    settings: 'Settings',
    sound: 'Sound',
    volume: 'Volume',
    language: 'Language',
    on: 'On',
    off: 'Off',
    tryAgain: 'Try again',
    answerWas: 'Answer',
    how: 'How?',
    howTitle: 'How to solve it',
    replay: 'Replay',
    gotIt: 'Got it!',
    tablesTitle: 'Times tables: pick numbers',
    learn: 'Learn',
    learnOne: 'Learn: pick one number',
    practice: 'Practise',
    yes: ['Right!', 'Great!', 'Super!', 'Awesome!', 'Keep going!', 'Nice!'],
  },
};

export const LANGS = ['ru', 'en'];

let lang = load('lang', null) ?? (navigator.language?.startsWith('ru') ? 'ru' : 'en');

export function getLang() {
  return lang;
}

export function setLang(next) {
  lang = next;
  save('lang', next);
  document.documentElement.lang = next;
  window.dispatchEvent(new Event('langchange'));
}

// Worlds add their own lines (titles, captions) with the same { ru, en } shape.
export function addStrings(extra) {
  for (const code of LANGS) Object.assign(STRINGS[code], extra[code]);
}

export function t(key) {
  return STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
}

// Picks the string for the current language from a { ru, en } object.
export function local(text) {
  return typeof text === 'string' ? text : text[lang] ?? text.en;
}

document.documentElement.lang = lang;
