// The one-line story of each real object, with Russian number-noun agreement. It names only what the
// question already gives: never a total, a share per place or an asked side.
import { counted } from '../../core/topics/notation.js';

const word = (ru, en) => ({ ru: ru.split(' '), en: en.split(' ') });

const ROWS = word('ряд ряда рядов', 'row rows');
const SHELVES = word('полка полки полок', 'shelf shelves');
const TRAYS = word('поднос подноса подносов', 'tray trays');
// After «по»: по 1 котёнку, по 2 котёнка, по 5 котят.
const PO_KITTENS = word('котёнку котёнка котят', 'kitten kittens');
const PO_BALLS = word('клубку клубка клубков', 'ball balls');
const PO_FISH = word('рыбке рыбки рыбок', 'fish fish');
const PO_PANES = word('стёклышку стёклышка стёклышек', 'pane panes');
const PO_TILES = word('плитке плитки плиток', 'tile tiles');
const PO_PATCHES = word('лоскутку лоскутка лоскутков', 'patch patches');
const TILES = word('плитка плитки плиток', 'tile tiles');
const PATCHES = word('лоскуток лоскутка лоскутков', 'patch patches');
const FISH = word('рыбку рыбки рыбок', 'fish fish');
const YARN = word('клубок клубка клубков', 'ball balls');
// Раздай поровну 1 котёнку / 3 котятам.
const TO_KITTENS = word('котёнку котятам котятам', 'kitten kittens');
const BASKETS = word('корзину корзины корзин', 'basket baskets');

const ARRAYS = {
  cushions: { head: { ru: 'Котята спят', en: 'Sleepy kittens' }, rows: ROWS, each: PO_KITTENS },
  shelves: { head: { ru: 'Клубки', en: 'Yarn' }, rows: SHELVES, each: PO_BALLS },
  trays: { head: { ru: 'Угощение', en: 'Fish treats' }, rows: TRAYS, each: PO_FISH },
  window: { head: { ru: 'Окно', en: 'A window' }, rows: ROWS, each: PO_PANES },
};

export function arrayStory(skin, rows, cols) {
  const { head, rows: rowWord, each } = ARRAYS[skin];
  const r = counted(rows, rowWord);
  return {
    ru: `${head.ru}: ${r.ru} по ${counted(cols, each).ru}.`,
    en: `${head.en}: ${r.en} of ${cols}.`,
  };
}

const AREAS = {
  tiles: { head: { ru: 'Пол из плиток', en: 'A tiled floor' }, each: PO_TILES, all: TILES },
  quilt: { head: { ru: 'Лежанка из лоскутков', en: 'A patchwork bed' }, each: PO_PATCHES, all: PATCHES },
};

// rects are filled in order, bottom one first. With `ask` that side is the question, so only the
// total (given by the problem) and the other side are told.
export function areaStory(skin, rects, ask) {
  const { head, each, all } = AREAS[skin];
  const [first] = rects;
  if (ask) {
    const total = counted(first.w * first.h, all);
    const known = ask === 'h' ? first.w : first.h;
    const where = ask === 'h' ? { ru: 'в ряду', en: 'in a row' } : { ru: 'рядов', en: 'rows' };
    return {
      ru: `${head.ru}: ${total.ru}, ${where.ru} ${known}.`,
      en: `${head.en}: ${total.en}, ${known} ${where.en}.`,
    };
  }
  // One rectangle names its cells; two of them stay short enough for the card.
  const parts = rects.map((rect) => {
    const rows = counted(rect.h, ROWS);
    const cells = rects.length > 1 ? rect.w : counted(rect.w, each).ru;
    return { ru: `${rows.ru} по ${cells}`, en: `${rows.en} of ${rect.w}` };
  });
  return {
    ru: `${head.ru}: ${parts.map((p) => p.ru).join(' и ')}.`,
    en: `${head.en}: ${parts.map((p) => p.en).join(' and ')}.`,
  };
}

export function shareStory(skin, n, groups) {
  if (skin === 'fish') {
    const things = counted(n, FISH);
    const kittens = counted(groups, TO_KITTENS);
    return {
      ru: `Раздай ${things.ru} поровну ${kittens.ru}.`,
      en: `Share ${things.en} between ${kittens.en}.`,
    };
  }
  const balls = counted(n, YARN);
  const baskets = counted(groups, BASKETS);
  return {
    ru: `Разложи ${balls.ru} поровну в ${baskets.ru}.`,
    en: `Put ${balls.en} of yarn equally into ${baskets.en}.`,
  };
}
