// The one-line story of each real object, in Russian (with number-noun agreement) and English.

// Russian picks one of three noun forms by the number: 1, 2–4, 5 and up.
function form(n, [one, few, many]) {
  const tens = n % 100;
  const ones = n % 10;
  if (ones === 1 && tens !== 11) return one;
  if (ones >= 2 && ones <= 4 && (tens < 12 || tens > 14)) return few;
  return many;
}

const ru = (n, forms) => `${n} ${form(n, forms)}`;
const en = (n, word, plural = `${word}s`) => `${n} ${n === 1 ? word : plural}`;

const ROWS = ['ряд', 'ряда', 'рядов'];

// Arrays: `by` are the forms after «по» (по 1 блоку, по 2 блока, по 5 блоков).
const ARRAYS = {
  wall: { ru: 'Строим стену', en: 'Building a wall', by: ['блоку', 'блока', 'блоков'], unit: 'block' },
  window: { ru: 'Вставляем окна', en: 'Glass windows', by: ['стеклу', 'стекла', 'стёкол'], unit: 'pane' },
  crates: { ru: 'Склад', en: 'Stacked crates', by: ['ящику', 'ящика', 'ящиков'], unit: 'crate' },
  field: { ru: 'Поле пшеницы', en: 'A wheat field', by: ['кустику', 'кустика', 'кустиков'], unit: 'clump', rows: ROWS },
  garden: { ru: 'Огород', en: 'A garden', by: ['ростку', 'ростка', 'ростков'], unit: 'sprout', rows: ['грядка', 'грядки', 'грядок'], row: 'bed' },
  flowers: { ru: 'Клумба', en: 'A flower bed', by: ['цветку', 'цветка', 'цветков'], unit: 'flower' },
  floor: { ru: 'Кладём пол', en: 'Laying a floor', by: ['плитке', 'плитки', 'плиток'], unit: 'tile' },
  path: { ru: 'Мостим дорожку', en: 'Paving a path', by: ['плитке', 'плитки', 'плиток'], unit: 'tile' },
  raft: { ru: 'Плот', en: 'A raft', by: ['доске', 'доски', 'досок'], unit: 'plank' },
};

export function arrayStory(id, rows, cols) {
  const words = ARRAYS[id];
  return {
    ru: `${words.ru}: ${ru(rows, words.rows ?? ROWS)} по ${ru(cols, words.by)}.`,
    en: `${words.en}: ${en(rows, words.row ?? 'row')} of ${en(cols, words.unit)}.`,
  };
}

// Sharing: `things` are the forms of what is shared, `places` the forms after «на» (на 2 грядки).
const SHARES = {
  seeds: { ru: 'Сеем поровну', en: 'Sowing equally', things: ['семя', 'семени', 'семян'], unit: 'seed', places: ['грядку', 'грядки', 'грядок'], place: ['row'] },
  flowers: { ru: 'Сажаем поровну', en: 'Planting equally', things: ['цветок', 'цветка', 'цветков'], unit: 'flower', places: ['клумбу', 'клумбы', 'клумб'], place: ['flower bed'] },
  planks: { ru: 'Строим плоты', en: 'Building rafts', things: ['доска', 'доски', 'досок'], unit: 'plank', places: ['плот', 'плота', 'плотов'], place: ['raft'] },
};

export function shareStory(id, n, groups) {
  const words = SHARES[id];
  return {
    ru: `${words.ru}: ${ru(n, words.things)} на ${ru(groups, words.places)}.`,
    en: `${words.en}: ${en(n, words.unit)} into ${en(groups, ...words.place)}.`,
  };
}

export function areaStory(parts, ask) {
  if (ask) return { ru: 'Участок: одна сторона — «?».', en: 'A plot with one side “?”.' };
  if (parts > 1) return { ru: 'Участок из двух частей: сколько клеток?', en: 'A plot of two parts: how many squares?' };
  return { ru: 'Участок на острове: сколько клеток?', en: 'A plot on the island: how many squares?' };
}
