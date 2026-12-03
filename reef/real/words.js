// The one-line story of each real object, with Russian number-noun agreement. It names only what the
// question already gives: never a total, a share per place or an asked side.
import { counted } from '../../core/topics/notation.js';

const word = (ru, en) => ({ ru: ru.split(' '), en: en.split(' ') });

const ROWS = word('ряд ряда рядов', 'row rows');

// `each` follows «по»: по 1 ракушке, по 2 ракушки, по 5 ракушек.
const ARRAYS = {
  shells: { head: { ru: 'Ракушки на песке', en: 'Shells on the sand' }, each: word('ракушке ракушки ракушек', 'shell shells') },
  pearls: { head: { ru: 'Жемчуг в ракушках', en: 'Pearls in clams' }, each: word('жемчужине жемчужины жемчужин', 'pearl pearls') },
  garden: { head: { ru: 'Сад актиний', en: 'Anemone garden' }, each: word('актинии актинии актиний', 'anemone anemones') },
  fish: { head: { ru: 'Рыбки строем', en: 'Fish in rows' }, each: word('рыбке рыбки рыбок', 'fish fish') },
  mosaic: { head: { ru: 'Морская мозаика', en: 'Sunken mosaic' }, each: word('плитке плитки плиток', 'tile tiles') },
};

const AREAS = {
  floor: {
    head: { ru: 'Затонувший пол', en: 'A sunken floor' },
    each: word('плитке плитки плиток', 'tile tiles'),
    all: word('плитка плитки плиток', 'tile tiles'),
  },
  bed: {
    head: { ru: 'Коралловая грядка', en: 'A coral bed' },
    each: word('клетке клетки клеток', 'square squares'),
    all: word('клетка клетки клеток', 'square squares'),
  },
};

// Accusative: разложи 21 жемчужину в 2 раковины.
const SHARES = {
  clams: { things: word('жемчужину жемчужины жемчужин', 'pearl pearls'), places: word('раковину раковины раковин', 'clam clams') },
  rings: {
    // «Морская звезда» is two words, so the forms are listed instead of split from one string.
    things: { ru: ['морскую звезду', 'морские звезды', 'морских звёзд'], en: ['starfish', 'starfish'] },
    places: word('кольцо кольца колец', 'ring rings'),
  },
};

export function arrayStory(skin, rows, cols) {
  const { head, each } = ARRAYS[skin];
  const r = counted(rows, ROWS);
  const n = counted(cols, each);
  return { ru: `${head.ru}: ${r.ru} по ${n.ru}.`, en: `${head.en}: ${r.en} of ${n.en}.` };
}

// With `ask` that side is the question, so only the total (given by the problem) and the other side are told.
export function areaStory(skin, rects, ask) {
  const { head, each, all } = AREAS[skin];
  const [first] = rects;
  if (ask) {
    const total = counted(first.w * first.h, all);
    const known = ask === 'h' ? first.w : first.h;
    const where = ask === 'h' ? { ru: 'в ряду', en: 'in a row' } : { ru: 'в столбике', en: 'in a column' };
    return { ru: `${head.ru}: ${total.ru}, ${where.ru} ${known}.`, en: `${head.en}: ${total.en}, ${known} ${where.en}.` };
  }
  // One rectangle names its cells; two of them stay short enough for the card.
  const parts = rects.map((rect) => {
    const rows = counted(rect.h, ROWS);
    const cells = rects.length > 1 ? { ru: rect.w, en: rect.w } : counted(rect.w, each);
    return { ru: `${rows.ru} по ${cells.ru}`, en: `${rows.en} of ${cells.en}` };
  });
  return {
    ru: `${head.ru}: ${parts.map((p) => p.ru).join(' и ')}.`,
    en: `${head.en}: ${parts.map((p) => p.en).join(' and ')}.`,
  };
}

export function shareStory(skin, n, groups) {
  const things = counted(n, SHARES[skin].things);
  const places = counted(groups, SHARES[skin].places);
  return {
    ru: `Разложи ${things.ru} поровну в ${places.ru}.`,
    en: `Share ${things.en} equally into ${places.en}.`,
  };
}
