// The speed of light: how many minutes sunlight needs to reach each planet.
import { PLUS, MINUS, TIMES, DIVIDE, rand, pick } from '../kit.js';
import { BODIES } from './data.js';
import { PLANET, ruN, enN, countUnit, answerUnit } from './words.js';
import { astroProblem, row, pickBigSmall, makeFrom } from './make.js';

const PLANETS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const OVER_AN_HOUR = ['saturn', 'uranus', 'neptune'];
const NEAR = ['earth', 'mars', 'jupiter', 'saturn', 'uranus'];
const HOUR = 60;

const minutes = (id) => BODIES[id].lightMinutes;
const lightRow = (id) => row(
  { ru: `Свет до ${PLANET[id].gen}`, en: `Light to ${PLANET[id].en}` },
  minutes(id),
  countUnit(minutes(id), 'minute'),
);
const pulse = (to) => ({ kind: 'light', to });

const LIGHT_STORY = { ru: 'Свет — самый быстрый путешественник.', en: 'Light is the fastest traveller there is.' };

// Light trips that fit a whole number of times into a longer one.
const FITS = PLANETS.flatMap((long) => PLANETS
  .filter((short) => minutes(long) > minutes(short) && minutes(long) % minutes(short) === 0)
  .map((short) => [long, short]));

function longer() {
  const [farId, nearId] = pickBigSmall(PLANETS, 'lightMinutes');
  return astroProblem({
    story: LIGHT_STORY,
    prompt: {
      ru: `На сколько минут дольше свет Солнца летит до ${PLANET[farId].gen}, чем до ${PLANET[nearId].gen}?`,
      en: `How many minutes longer does sunlight take to ${PLANET[farId].en} than to ${PLANET[nearId].en}?`,
    },
    data: [lightRow(farId), lightRow(nearId)],
    unit: answerUnit('minute'),
    calc: [minutes(farId), MINUS, minutes(nearId)],
    say: { ru: 'Из долгого пути вычитаем короткий.', en: 'Take the short trip away from the long one.' },
    scene: pulse(farId),
  });
}

function mirror() {
  const id = pick(PLANETS);
  return astroProblem({
    story: {
      ru: `Представь зеркало рядом с планетой ${BODIES[id].name.ru}. Свет Солнца летит до него и обратно.`,
      en: `Imagine a mirror next to ${PLANET[id].en}. Sunlight flies to it and back.`,
    },
    prompt: { ru: 'Сколько минут займёт весь путь?', en: 'How many minutes will the whole trip take?' },
    data: [lightRow(id)],
    unit: answerUnit('minute'),
    calc: [minutes(id), TIMES, 2],
    say: { ru: 'Туда и обратно — это два одинаковых пути.', en: 'There and back is the same way twice.' },
    scene: pulse(id),
  });
}

function minutesOver() {
  const id = pick(OVER_AN_HOUR);
  const total = minutes(id);
  const hours = Math.floor(total / HOUR);
  return astroProblem({
    story: {
      ru: `Свет Солнца летит до ${PLANET[id].gen} ${ruN(total, 'minuteFor')}. В одном часе ${HOUR} минут.`,
      en: `Sunlight takes ${total} minutes to reach ${PLANET[id].en}. One hour is ${HOUR} minutes.`,
    },
    prompt: {
      ru: `Это ${ruN(hours, 'hour')} и сколько минут?`,
      en: `That is ${enN(hours, 'hour')} and how many minutes?`,
    },
    data: [lightRow(id)],
    unit: answerUnit('minute'),
    calc: [total, MINUS, hours, TIMES, HOUR],
    say: { ru: 'Переведём часы в минуты и вычтем.', en: 'Turn the hours into minutes and take them away.' },
    wrap: (rest) => ({
      ru: `Получается ${ruN(hours, 'hour')} ${ruN(rest, 'minute')}.`,
      en: `That makes ${enN(hours, 'hour')} ${enN(rest, 'minute')}.`,
    }),
    scene: pulse(id),
  });
}

function inMinutes() {
  const id = pick(OVER_AN_HOUR);
  const hours = Math.floor(minutes(id) / HOUR);
  const rest = minutes(id) % HOUR;
  return astroProblem({
    story: {
      ru: `Свет Солнца летит до ${PLANET[id].gen} ${ruN(hours, 'hour')} ${ruN(rest, 'minuteFor')}. В одном часе ${HOUR} минут.`,
      en: `Sunlight takes ${enN(hours, 'hour')} ${enN(rest, 'minute')} to reach ${PLANET[id].en}. One hour is ${HOUR} minutes.`,
    },
    prompt: { ru: 'Сколько это всего минут?', en: 'How many minutes is that altogether?' },
    data: [row({ ru: 'Часы', en: 'Hours' }, hours, countUnit(hours, 'hour')), row({ ru: 'Ещё', en: 'And' }, rest, countUnit(rest, 'minute'))],
    unit: answerUnit('minute'),
    calc: [hours, TIMES, HOUR, PLUS, rest],
    say: { ru: 'Часы переведём в минуты и прибавим остальные.', en: 'Turn the hours into minutes and add the rest.' },
    scene: pulse(id),
  });
}

function onTheWay() {
  const id = pick(NEAR);
  const gone = rand(2, minutes(id) - 2);
  return astroProblem({
    story: {
      ru: `Луч вылетел от Солнца к ${PLANET[id].dat} ${ruN(gone, 'minuteFor')} назад.`,
      en: `A ray left the Sun for ${PLANET[id].en} ${enN(gone, 'minute')} ago.`,
    },
    prompt: { ru: 'Сколько минут ему ещё лететь?', en: 'How many more minutes must it fly?' },
    data: [lightRow(id)],
    unit: answerUnit('minute'),
    calc: [minutes(id), MINUS, gone],
    say: { ru: 'Из всего пути вычитаем то, что уже пролетели.', en: 'Take the part already flown away from the whole trip.' },
    scene: pulse(id),
  });
}

function tripsInside() {
  const [long, short] = pick(FITS);
  return astroProblem({
    story: LIGHT_STORY,
    prompt: {
      ru: `Сколько раз свет успел бы долететь до ${PLANET[short].gen}, пока летит до ${PLANET[long].gen}?`,
      en: `How many trips to ${PLANET[short].en} fit into one light trip to ${PLANET[long].en}?`,
    },
    data: [lightRow(long), lightRow(short)],
    unit: answerUnit('time'),
    calc: [minutes(long), DIVIDE, minutes(short)],
    say: { ru: 'Узнаем, сколько раз короткий путь входит в длинный.', en: 'See how many times the short trip goes into the long one.' },
    scene: pulse(long),
  });
}

export const makeLight = makeFrom([longer, longer, mirror, minutesOver, inMinutes, onTheWay, tripsInside]);
