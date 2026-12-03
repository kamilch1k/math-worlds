// The one-line story of each real object, with Russian number-noun agreement. It names only what the
// question already gives: never a total, a share per place or an asked side.
import { counted } from '../../core/topics/notation.js';

const word = (ru, en) => ({ ru: ru.split(' '), en: en.split(' ') });

const ROWS = word('ряд ряда рядов', 'row rows');
// After «по»: по 1 ящику, по 2 ящика, по 5 ящиков.
const PO_CRATES = word('ящику ящика ящиков', 'crate crates');
const PO_PANELS = word('панели панели панелей', 'panel panels');
const PO_SEATS = word('креслу кресла кресел', 'seat seats');
const PO_SHIPS = word('кораблю корабля кораблей', 'ship ships');
const PO_TILES = word('плитке плитки плиток', 'tile tiles');
const PO_BEDS = word('грядке грядки грядок', 'bed beds');
const TILES = word('плитка плитки плиток', 'tile tiles');
const BEDS = word('грядка грядки грядок', 'bed beds');
const CRYSTALS = word('кристалл кристалла кристаллов', 'crystal crystals');
const ROCKETS = word('ракета ракеты ракет', 'rocket rockets');
const ALIENS = word('инопланетянин инопланетянина инопланетян', 'alien aliens');
const SAUCERS = word('тарелка тарелки тарелок', 'saucer saucers');

const ARRAYS = {
  crates: { head: { ru: 'Трюм', en: 'Cargo hold' }, each: PO_CRATES },
  solar: { head: { ru: 'Солнечные батареи', en: 'Solar array' }, each: PO_PANELS },
  seats: { head: { ru: 'Станция', en: 'Space station' }, each: PO_SEATS },
  fleet: { head: { ru: 'Эскадра', en: 'Space fleet' }, each: PO_SHIPS },
};

const AREAS = {
  pad: { head: { ru: 'Космодром', en: 'Landing pad' }, each: PO_TILES, all: TILES },
  garden: { head: { ru: 'Теплица', en: 'Space garden' }, each: PO_BEDS, all: BEDS },
};

const SHARES = {
  crystals: { head: { ru: 'Раздели поровну', en: 'Share equally' }, things: CRYSTALS, places: ROCKETS },
  aliens: { head: { ru: 'Рассади поровну', en: 'Share equally' }, things: ALIENS, places: SAUCERS },
};

const rowsOf = (rows, cols, each) => {
  const r = counted(rows, ROWS);
  const c = counted(cols, each);
  return { ru: `${r.ru} по ${c.ru}`, en: `${r.en} of ${c.en}` };
};

const line = (head, ru, en) => ({ ru: `${head.ru}: ${ru}.`, en: `${head.en}: ${en}.` });

function arrayStory(skin, { rows, cols }) {
  const { head, each } = ARRAYS[skin];
  const text = rowsOf(rows, cols, each);
  return line(head, text.ru, text.en);
}

// With `ask` that side is the question, so only the total (given by the problem) and the other side are told.
function areaStory(skin, { rects, ask }) {
  const { head, each, all } = AREAS[skin];
  const [first] = rects;
  if (ask) {
    const total = counted(first.w * first.h, all);
    if (ask === 'h') return line(head, `${total.ru}, по ${first.w} в ряду`, `${total.en}, ${first.w} in a row`);
    const rows = counted(first.h, ROWS);
    return line(head, `${total.ru}, ${rows.ru}`, `${total.en}, ${rows.en}`);
  }
  if (rects.length === 1) {
    const text = rowsOf(first.h, first.w, each);
    return line(head, text.ru, text.en);
  }
  const parts = rects.map((rect) => {
    const rows = counted(rect.h, ROWS);
    return { ru: `${rows.ru} по ${rect.w}`, en: `${rows.en} of ${rect.w}` };
  });
  return line(head, parts.map((p) => p.ru).join(' и '), parts.map((p) => p.en).join(' and '));
}

function shareStory(skin, { n, groups }) {
  const { head, things, places } = SHARES[skin];
  const t = counted(n, things);
  const p = counted(groups, places);
  return line(head, `${t.ru}, ${p.ru}`, `${t.en}, ${p.en}`);
}

const STORIES = { array: arrayStory, shape: areaStory, share: shareStory };

export const storyOf = (skin, spec) => STORIES[spec.type](skin, spec);
