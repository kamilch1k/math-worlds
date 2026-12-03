// Gravity: higher jumps and lighter scales on the Moon and Mars.
import { MINUS, TIMES, DIVIDE, rand, pick } from '../kit.js';
import { BODIES } from './data.js';
import { UNITS, ruN } from './words.js';
import { astroProblem, row, makeFrom } from './make.js';

const MOON = BODIES.moon.jumpTimes;
const MARS = BODIES.mars.jumpTimes;
const JUMP = { min: 2, max: 12, unit: 5 };

// Things on the scales, with the Earth weights they can have (multiples of the Moon's 6).
// on: what the scene puts on the plate.
const ITEMS = [
  { on: 'astronaut', weighs: { ru: 'Ты весишь', en: 'You weigh' }, kg: [18, 24, 30, 36, 42, 48] },
  { on: 'astronaut', weighs: { ru: 'Взрослый астронавт весит', en: 'A grown-up astronaut weighs' }, kg: [60, 66, 72, 78, 84, 90] },
  { on: 'backpack', weighs: { ru: 'Рюкзак весит', en: 'A backpack weighs' }, kg: [6, 12, 18] },
  { on: 'dog', weighs: { ru: 'Собака весит', en: 'A dog weighs' }, kg: [12, 18, 24, 30, 36] },
  { on: 'stone', weighs: { ru: 'Камень весит', en: 'A rock weighs' }, kg: [42, 54, 96, 120, 150] },
  { on: 'astronaut', weighs: { ru: 'Лунный скафандр весит', en: 'A Moon spacesuit weighs' }, kg: [90] },
];

const jumpHeight = () => rand(JUMP.min, JUMP.max) * JUMP.unit;
const surface = (body, action) => ({ kind: 'surface', body, action });
const weighing = (item) => ({ ...surface('moon', 'weigh'), item });

// A measured fact also names the world it was taken on, for the 3D scene.
const measuredRow = (body, label, value, unit) => ({ ...row(label, value, unit), body });

const moonRow = row({ ru: 'Луна: прыжок', en: 'Moon jumps' }, MOON, { ru: 'раз выше', en: 'times higher' });
const marsRow = row({ ru: 'Марс: прыжок', en: 'Mars jumps' }, MARS, { ru: 'раза выше', en: 'times higher' });
const earthJumpRow = (cm) => measuredRow('earth', { ru: 'Прыжок на Земле', en: 'Jump on Earth' }, cm, UNITS.cm);
const scaleRow = row({ ru: 'Луна: весы', en: 'Moon scales' }, MOON, { ru: 'раз меньше', en: 'times less' });

const MOON_STORY = {
  ru: `Притяжение Луны слабее в ${MOON} раз, поэтому там прыгают в ${MOON} раз выше.`,
  en: `The Moon pulls ${MOON} times weaker, so you jump ${MOON} times higher there.`,
};
const MARS_STORY = {
  ru: `На Марсе прыгают почти в ${MARS} раза выше. Будем считать, что ровно в ${MARS} раза.`,
  en: `On Mars you jump almost ${MARS} times higher. Let’s count exactly ${MARS}.`,
};

function jumpOn(body, story, factRow) {
  const cm = jumpHeight();
  const times = BODIES[body].jumpTimes;
  const where = body === 'moon' ? { ru: 'на Луне', en: 'on the Moon' } : { ru: 'на Марсе', en: 'on Mars' };
  return astroProblem({
    story,
    prompt: {
      ru: `На Земле ты прыгаешь на ${cm} см, а как высоко прыгнешь ${where.ru}?`,
      en: `You jump ${cm} cm on Earth, so how high will you jump ${where.en}?`,
    },
    data: [earthJumpRow(cm), factRow],
    unit: UNITS.cm,
    calc: [cm, TIMES, times],
    say: { ru: `Прыжок в ${ruN(times, 'time')} выше: умножаем.`, en: `The jump is ${times} times higher: multiply.` },
    scene: surface(body, 'jump'),
  });
}

const moonJump = () => jumpOn('moon', MOON_STORY, moonRow);
const marsJump = () => jumpOn('mars', MARS_STORY, marsRow);

function moonJumpBack() {
  const cm = jumpHeight() * MOON;
  return astroProblem({
    story: MOON_STORY,
    prompt: {
      ru: `Астронавт подпрыгнул на Луне на ${cm} см, а на какую высоту он подпрыгнул бы с той же силой на Земле?`,
      en: `An astronaut jumped ${cm} cm on the Moon, so how high would the same jump be on Earth?`,
    },
    data: [measuredRow('moon', { ru: 'Прыжок на Луне', en: 'Jump on the Moon' }, cm, UNITS.cm), moonRow],
    unit: UNITS.cm,
    calc: [cm, DIVIDE, MOON],
    say: { ru: `На Земле прыжок в ${MOON} раз ниже: делим.`, en: `On Earth the jump is ${MOON} times lower: divide.` },
    scene: surface('moon', 'jump'),
  });
}

function moonExtra() {
  const cm = jumpHeight();
  return astroProblem({
    story: MOON_STORY,
    prompt: {
      ru: `На сколько см твой прыжок в ${cm} см станет выше на Луне?`,
      en: `How many cm higher does your ${cm} cm jump get on the Moon?`,
    },
    data: [earthJumpRow(cm), moonRow],
    unit: UNITS.cm,
    calc: [cm, TIMES, MOON, MINUS, cm],
    say: { ru: 'Сначала прыжок на Луне, потом разница.', en: 'First the Moon jump, then the difference.' },
    scene: surface('moon', 'jump'),
  });
}

function moonOverMars() {
  const cm = jumpHeight();
  return astroProblem({
    story: {
      ru: `На Земле ты прыгаешь на ${cm} см. На Луне прыжок в ${MOON} раз выше, на Марсе в ${MARS} раза.`,
      en: `You jump ${cm} cm on Earth. The Moon makes it ${MOON} times higher, Mars ${MARS} times.`,
    },
    prompt: {
      ru: 'На сколько см прыжок на Луне выше, чем на Марсе?',
      en: 'How many cm higher is the Moon jump than the Mars jump?',
    },
    data: [earthJumpRow(cm), moonRow, marsRow],
    unit: UNITS.cm,
    calc: [cm, TIMES, MOON, MINUS, cm, TIMES, MARS],
    say: { ru: 'Найдём оба прыжка, потом вычтем.', en: 'Find both jumps, then subtract.' },
    scene: surface('moon', 'jump'),
  });
}

const weighStory = {
  ru: `Весы на Луне показывают в ${MOON} раз меньше, чем на Земле.`,
  en: `Scales on the Moon show ${MOON} times less than on Earth.`,
};

function weighOnMoon() {
  const item = pick(ITEMS);
  const kg = pick(item.kg);
  return astroProblem({
    story: weighStory,
    prompt: {
      ru: `${item.weighs.ru} на Земле ${kg} кг, а сколько покажут весы на Луне?`,
      en: `${item.weighs.en} ${kg} kg on Earth, so what will the scales show on the Moon?`,
    },
    data: [measuredRow('earth', { ru: 'На Земле', en: 'On Earth' }, kg, UNITS.kg), scaleRow],
    unit: UNITS.kg,
    calc: [kg, DIVIDE, MOON],
    say: { ru: `На Луне в ${MOON} раз меньше: делим.`, en: `The Moon shows ${MOON} times less: divide.` },
    wrap: () => ({ ru: 'Размер остался прежним: слабее стало только притяжение.', en: 'Nothing got smaller: only the pull did.' }),
    scene: weighing(item.on),
  });
}

function weighBack() {
  const kg = rand(2, 15);
  return astroProblem({
    story: weighStory,
    prompt: {
      ru: `Весы на Луне показали ${kg} кг, а что они показали бы на Земле?`,
      en: `The Moon scales showed ${kg} kg, so what would they show on Earth?`,
    },
    data: [measuredRow('moon', { ru: 'На Луне', en: 'On the Moon' }, kg, UNITS.kg), scaleRow],
    unit: UNITS.kg,
    calc: [kg, TIMES, MOON],
    say: { ru: `На Земле в ${MOON} раз больше: умножаем.`, en: `Earth shows ${MOON} times more: multiply.` },
    scene: weighing('stone'),
  });
}

export const makeGravity = makeFrom([
  moonJump, moonJump, marsJump, moonJumpBack, moonExtra, moonOverMars, weighOnMoon, weighOnMoon, weighBack,
]);
