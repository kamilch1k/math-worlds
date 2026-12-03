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
    simplifyMore: 'можно сократить ещё!',
    answerWas: 'Ответ',
    how: 'Как решать?',
    howTitle: 'Как решать',
    replay: 'Ещё раз',
    gotIt: 'Понятно!',
    tablesTitle: 'Таблица умножения: выбери числа',
    learn: 'Учить',
    learnOne: 'Учить: выбери одно число',
    practice: 'Тренировать',
    kindProduct: 'Произведение',
    kindMissing: 'Пропущенный множитель',
    kindDivide: 'Деление',
    kindMix: 'Вперемешку',
    sheetOpen: 'Заполни таблицу',
    sheetWhole: 'Вся таблица',
    stepLook: '1. Смотри',
    stepGaps: '2. Пропуски',
    stepMemory: '3. По памяти',
    shuffled: 'Вразброс, не по порядку',
    upToTen: 'До 10',
    fromOne: 'С ×1',
    check: 'Проверить',
    peek: 'Подсмотреть',
    hide: 'Спрятать',
    nextStep: 'Дальше →',
    timer: 'Таймер',
    modeCountdown: 'На время',
    modeSolve: 'Реши',
    modeEndless: 'Без таймера',
    perExample: 'Секунд на пример',
    perExampleShort: 'с на пример',
    custom: 'Своё',
    less: 'Меньше',
    more: 'Больше',
    examples: 'примеров',
    paused: 'Пауза',
    resume: 'Дальше',
    finish: 'Закончить',
    timeUp: 'Время вышло!',
    record: 'Рекорд',
    unranked: 'С подсказкой рекорд не считается',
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
    simplifyMore: 'can be simplified more!',
    answerWas: 'Answer',
    how: 'How?',
    howTitle: 'How to solve it',
    replay: 'Replay',
    gotIt: 'Got it!',
    tablesTitle: 'Times tables: pick numbers',
    learn: 'Learn',
    learnOne: 'Learn: pick one number',
    practice: 'Practise',
    kindProduct: 'Product',
    kindMissing: 'Missing factor',
    kindDivide: 'Dividing',
    kindMix: 'Mixed',
    sheetOpen: 'Fill the table',
    sheetWhole: 'Whole table',
    stepLook: '1. Look',
    stepGaps: '2. Gaps',
    stepMemory: '3. From memory',
    shuffled: 'Shuffled, not in order',
    upToTen: 'Up to 10',
    fromOne: 'Start at ×1',
    check: 'Check',
    peek: 'Peek',
    hide: 'Hide',
    nextStep: 'Next →',
    timer: 'Timer',
    modeCountdown: 'Countdown',
    modeSolve: 'Solve',
    modeEndless: 'No timer',
    perExample: 'Seconds per example',
    perExampleShort: 's per example',
    custom: 'Custom',
    less: 'Less',
    more: 'More',
    examples: 'examples',
    paused: 'Pause',
    resume: 'Continue',
    finish: 'Finish',
    timeUp: 'Time’s up!',
    record: 'Record',
    unranked: 'An answer was shown: no record this time',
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
