// How big are the planets? Diameters in thousand km.
import { PLUS, MINUS, TIMES, DIVIDE, rand, pick } from '../kit.js';
import { BODIES } from './data.js';
import { PLANET, UNITS, ruN, answerUnit } from './words.js';
import { astroProblem, bodyRow, pickBigSmall, makeFrom } from './make.js';

const PLANETS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const ROCKY = ['mercury', 'venus', 'earth', 'mars'];
const GIANTS = ['jupiter', 'saturn', 'uranus', 'neptune'];

const width = (id) => BODIES[id].diameterK;
const widthRow = (id) => bodyRow(id, width(id), UNITS.thousandKm);
const lineup = (...bodies) => ({ kind: 'lineup', bodies });

// Pairs whose rounded widths divide exactly: 28 Mercurys across Jupiter.
const FITS = PLANETS.flatMap((big) => ['mercury', 'mars']
  .filter((small) => width(big) > width(small) && width(big) % width(small) === 0)
  .map((small) => [big, small]));

function wider() {
  const [big, small] = pickBigSmall(PLANETS, 'diameterK');
  return astroProblem({
    prompt: {
      ru: `На сколько тысяч км ${BODIES[big].name.ru} шире ${PLANET[small].gen}?`,
      en: `How many thousand km wider is ${PLANET[big].en} than ${PLANET[small].en}?`,
    },
    data: [widthRow(big), widthRow(small)],
    unit: UNITS.thousandKm,
    calc: [width(big), MINUS, width(small)],
    say: { ru: 'Из большей ширины вычитаем меньшую.', en: 'Take the smaller width away from the bigger one.' },
    scene: lineup(big, small),
  });
}

function fits() {
  const [big, small] = pick(FITS);
  return astroProblem({
    prompt: {
      ru: `Сколько ${PLANET[small].many} поместится в ряд поперёк ${PLANET[big].gen}?`,
      en: `How many ${PLANET[small].enMany} fit in a row across ${PLANET[big].en}?`,
    },
    data: [widthRow(big), widthRow(small)],
    unit: answerUnit('time'),
    calc: [width(big), DIVIDE, width(small)],
    say: { ru: 'Узнаем, сколько раз маленькая ширина входит в большую.', en: 'See how many times the small width goes into the big one.' },
    scene: lineup(big, small),
  });
}

function together() {
  const rest = [...PLANETS];
  const three = Array.from({ length: 3 }, () => rest.splice(rand(0, rest.length - 1), 1)[0]);
  const [a, b, c] = three;
  return astroProblem({
    story: { ru: 'Три планеты встали в ряд, бок к боку.', en: 'Three planets stand in a row, side by side.' },
    prompt: {
      ru: `Какой ширины ряд из ${PLANET[a].gen}, ${PLANET[b].gen} и ${PLANET[c].gen}?`,
      en: `How wide is the row of ${PLANET[a].en}, ${PLANET[b].en} and ${PLANET[c].en}?`,
    },
    data: three.map(widthRow),
    unit: UNITS.thousandKm,
    calc: [width(a), PLUS, width(b), PLUS, width(c)],
    say: { ru: 'Складываем три ширины.', en: 'Add the three widths.' },
    scene: lineup(...three),
  });
}

function inARow() {
  const id = pick(ROCKY);
  const count = rand(2, 9);
  return astroProblem({
    story: {
      ru: `Представь ряд из ${count} ${PLANET[id].many}.`,
      en: `Imagine ${count} ${PLANET[id].enMany} in a row.`,
    },
    prompt: { ru: 'Какой ширины этот ряд?', en: 'How wide is the row?' },
    data: [widthRow(id)],
    unit: UNITS.thousandKm,
    calc: [width(id), TIMES, count],
    say: { ru: `Берём ширину ${ruN(count, 'time')}.`, en: `Take the width ${count} times.` },
    scene: lineup(id),
  });
}

function giantAndRow() {
  const big = pick(GIANTS);
  const small = pick(ROCKY);
  const count = rand(2, Math.min(6, Math.floor((width(big) - 1) / width(small))));
  return astroProblem({
    story: {
      ru: `Рядом с планетой ${BODIES[big].name.ru} выстроили ряд из ${count} ${PLANET[small].many}.`,
      en: `A row of ${count} ${PLANET[small].enMany} is next to ${PLANET[big].en}.`,
    },
    prompt: {
      ru: `На сколько тысяч км ${BODIES[big].name.ru} шире этого ряда?`,
      en: `How many thousand km wider than the row is ${PLANET[big].en}?`,
    },
    data: [widthRow(big), widthRow(small)],
    unit: UNITS.thousandKm,
    calc: [width(big), MINUS, count, TIMES, width(small)],
    say: { ru: 'Сначала найдём ширину ряда, потом разницу.', en: 'First find the width of the row, then the difference.' },
    scene: lineup(big, small),
  });
}

function sunAndRow() {
  const count = rand(2, 9);
  return astroProblem({
    story: {
      ru: `Поперёк Солнца положили в ряд ${count} ${count < 5 ? 'Юпитера' : 'Юпитеров'}.`,
      en: `We put ${count} Jupiters in a row across the Sun.`,
    },
    prompt: { ru: 'Сколько тысяч км Солнца осталось не закрыто?', en: 'How many thousand km of the Sun are still not covered?' },
    data: [widthRow('sun'), widthRow('jupiter')],
    unit: UNITS.thousandKm,
    calc: [width('sun'), MINUS, count, TIMES, width('jupiter')],
    say: { ru: 'Из ширины Солнца вычитаем ширину ряда.', en: 'Take the width of the row away from the width of the Sun.' },
    scene: lineup('sun', 'jupiter'),
  });
}

export const makeSizes = makeFrom([wider, wider, fits, together, inARow, giantAndRow, sunAndRow]);
