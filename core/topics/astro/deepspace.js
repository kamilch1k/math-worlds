// Far things: rogue planets, the giant star Betelgeuse, searching the Milky Way and an
// imagined alien ocean. Searches and creatures are made up and said to be.
import { PLUS, MINUS, TIMES, DIVIDE, rand, coin } from '../kit.js';
import { SYSTEMS } from './data.js';
import { UNITS, NO_UNIT, ruN, enN, answerUnit } from './words.js';
import { astroProblem, row } from './make.js';

const CM_IN_METRE = 100;
const CRAB_LEGS = 8;

const see = (system, parts) => astroProblem({ ...parts, scene: { kind: 'system', system } });

function rogueSearch() {
  const patches = rand(3, 9);
  const each = rand(5, 12);
  return see('rogue', {
    story: {
      ru: `Планеты-бродяги летают без звезды. Представь: на ${ruN(patches, 'partOn')} неба нашли по ${ruN(each, 'roguePlanet')}.`,
      en: `Rogue planets drift without a star. Imagine ${enN(each, 'roguePlanet')} found in each of ${enN(patches, 'part')} of the sky.`,
    },
    prompt: { ru: 'Сколько всего планет-бродяг нашли?', en: 'How many rogue planets were found altogether?' },
    unit: answerUnit('planet'),
    calc: [patches, TIMES, each],
    say: { ru: `На каждом участке по ${each}: умножаем.`, en: `${each} in every patch: multiply.` },
  });
}

function rogueNames() {
  const total = rand(30, 99);
  const named = rand(5, total - 5);
  return see('rogue', {
    story: {
      ru: `Представь список планет-бродяг: их там ${total}. Планет с именем среди них: ${named}.`,
      en: `Imagine a list of ${total} rogue planets. ${named} of them already have names.`,
    },
    prompt: { ru: 'Сколько планет ещё ждут имени?', en: 'How many planets are still waiting for a name?' },
    unit: answerUnit('planet'),
    calc: [total, MINUS, named],
    say: { ru: 'Из всего списка вычитаем планеты с именами.', en: 'Take the named planets away from the whole list.' },
  });
}

const { sunWidths } = SYSTEMS.betelgeuse;
const widthRow = row(
  { ru: 'Бетельгейзе шире Солнца', en: 'Betelgeuse is wider than the Sun' },
  sunWidths,
  { ru: 'раз', en: 'times' },
);
const GIANT = {
  ru: `Звезда Бетельгейзе примерно в ${sunWidths} раз шире Солнца.`,
  en: `The star Betelgeuse is about ${sunWidths} times wider than the Sun.`,
};

function giantModel() {
  const cm = rand(1, 9);
  return see('betelgeuse', {
    story: {
      ru: `${GIANT.ru} Сделаем модель: Солнце — это шарик шириной ${cm} см.`,
      en: `${GIANT.en} In a model, the Sun is a ball ${cm} cm wide.`,
    },
    prompt: {
      ru: `Какой ширины в метрах будет шар-Бетельгейзе в этой модели, если в метре ${CM_IN_METRE} см?`,
      en: `How many metres wide is the model Betelgeuse, with ${CM_IN_METRE} cm in a metre?`,
    },
    data: [widthRow, row({ ru: 'Солнце в модели', en: 'Sun in the model' }, cm, UNITS.cm)],
    unit: UNITS.metres,
    calc: [cm, TIMES, sunWidths, DIVIDE, CM_IN_METRE],
    say: { ru: 'Сначала ширина в сантиметрах, потом в метрах.', en: 'First the width in centimetres, then in metres.' },
  });
}

function sunsToGo() {
  const laid = rand(10, sunWidths - 10);
  return see('betelgeuse', {
    story: {
      ru: `${GIANT.ru} Ты рисуешь поперёк неё ряд из Солнц, и в нём их уже ${laid}.`,
      en: `${GIANT.en} You draw a row of Suns across it and have drawn ${laid}.`,
    },
    prompt: { ru: 'Сколько Солнц осталось нарисовать?', en: 'How many Suns are left to draw?' },
    data: [widthRow],
    unit: answerUnit('ourSun'),
    calc: [sunWidths, MINUS, laid],
    say: { ru: 'Из всего ряда вычитаем нарисованные.', en: 'Take the ones drawn away from the whole row.' },
  });
}

function halfGiant() {
  return see('betelgeuse', {
    story: GIANT,
    prompt: {
      ru: 'Сколько Солнц поместится в ряд от её середины до края?',
      en: 'How many Suns fit in a row from its middle to its edge?',
    },
    data: [widthRow],
    unit: answerUnit('ourSun'),
    calc: [sunWidths, DIVIDE, 2],
    say: { ru: 'От середины до края — половина ширины.', en: 'From the middle to the edge is half the width.' },
  });
}

const lookedStory = (stars, each) => ({
  ru: `Представь: телескоп проверил ${stars} звёзд и у каждой нашёл по ${ruN(each, 'planet')}.`,
  en: `Imagine a telescope checked ${stars} stars and found ${enN(each, 'planet')} at each one.`,
});

function planetSearch() {
  const stars = rand(2, 9) * 10;
  const each = rand(2, 5);
  const hot = coin() ? rand(5, stars) : 0;
  const base = lookedStory(stars, each);
  const all = {
    story: base,
    prompt: { ru: 'Сколько всего планет нашёл телескоп?', en: 'How many planets did the telescope find?' },
    calc: [stars, TIMES, each],
    say: { ru: `У каждой звезды по ${each}: умножаем.`, en: `${each} at every star: multiply.` },
  };
  const cool = {
    story: { ru: `${base.ru} Раскалённых планет среди них: ${hot}.`, en: `${base.en} Of these planets, ${hot} are red-hot.` },
    prompt: { ru: 'Сколько планет не раскалённые?', en: 'How many planets are not red-hot?' },
    calc: [stars, TIMES, each, MINUS, hot],
    say: { ru: 'Сначала все планеты, потом вычтем раскалённые.', en: 'First all the planets, then take away the hot ones.' },
  };
  return see('milkyway', { unit: answerUnit('planet'), ...(hot ? cool : all) });
}

function starSearch() {
  const each = rand(2, 5);
  const planets = each * rand(2, 9) * 10;
  return see('milkyway', {
    story: {
      ru: `Представь: телескоп нашёл ${planets} планет. У каждой звезды их по ${each}.`,
      en: `Imagine a telescope found ${planets} planets. Every star has ${each} of them.`,
    },
    prompt: { ru: 'Сколько звёзд проверил телескоп?', en: 'How many stars did the telescope check?' },
    unit: answerUnit('star'),
    calc: [planets, DIVIDE, each],
    say: { ru: 'Все планеты делим поровну между звёздами.', en: 'Share all the planets equally among the stars.' },
  });
}

function starGuess() {
  const { starsBillionsMin: low, starsBillionsMax: high } = SYSTEMS.milkyway;
  return see('milkyway', {
    story: {
      ru: `Учёные думают: в Млечном Пути от ${low} до ${high} миллиардов звёзд.`,
      en: `Scientists think the Milky Way has from ${low} to ${high} billion stars.`,
    },
    prompt: {
      ru: 'На сколько миллиардов самое большое число больше самого маленького?',
      en: 'How many billions bigger is the largest guess than the smallest?',
    },
    unit: { ru: 'миллиардов', en: 'billion' },
    calc: [high, MINUS, low],
    say: { ru: 'Из большей оценки вычитаем меньшую.', en: 'Take the smaller guess away from the bigger one.' },
  });
}

// The imagined sea: the first numbers are the ones in data.js, then other catches.
function sea() {
  const { fish, jellyfish, crabs } = SYSTEMS.alienocean;
  return rand(0, 3) === 0 ? { fish, jellyfish, crabs } : { fish: rand(40, 150), jellyfish: rand(21, 60), crabs: rand(5, 20) };
}

const creatureRow = (ru, en, count) => row({ ru, en }, count, NO_UNIT);
const SEA = { ru: 'Представь океан на далёкой планете.', en: 'Imagine an ocean on a far planet.' };

function seaCount() {
  const { fish, jellyfish, crabs } = sea();
  return see('alienocean', {
    story: {
      ru: `${SEA.ru} Там рыбок: ${fish}, медуз: ${jellyfish}, крабов: ${crabs}.`,
      en: `${SEA.en} It has ${enN(fish, 'fish')}, ${enN(jellyfish, 'jellyfish')} and ${enN(crabs, 'crab')}.`,
    },
    prompt: { ru: 'Сколько там всего жителей?', en: 'How many creatures live there altogether?' },
    data: [
      creatureRow('Рыбки', 'Fish', fish),
      creatureRow('Медузы', 'Jellyfish', jellyfish),
      creatureRow('Крабы', 'Crabs', crabs),
    ],
    unit: answerUnit('creature'),
    calc: [fish, PLUS, jellyfish, PLUS, crabs],
    say: { ru: 'Складываем всех жителей океана.', en: 'Add up everyone in the ocean.' },
  });
}

function seaCompare() {
  const { fish, crabs } = sea();
  return see('alienocean', {
    story: {
      ru: `${SEA.ru} Там рыбок: ${fish}, а крабов: ${crabs}.`,
      en: `${SEA.en} It has ${enN(fish, 'fish')} and ${enN(crabs, 'crab')}.`,
    },
    prompt: { ru: 'На сколько рыбок больше, чем крабов?', en: 'How many more fish than crabs are there?' },
    data: [creatureRow('Рыбки', 'Fish', fish), creatureRow('Крабы', 'Crabs', crabs)],
    unit: answerUnit('fish'),
    calc: [fish, MINUS, crabs],
    say: { ru: 'Из числа рыбок вычитаем число крабов.', en: 'Take the number of crabs away from the number of fish.' },
  });
}

function crabLegs() {
  const crabs = rand(3, 20);
  return see('alienocean', {
    story: {
      ru: `${SEA.ru} Там ползают ${ruN(crabs, 'crab')}, и у каждого по ${CRAB_LEGS} ног.`,
      en: `${SEA.en} ${enN(crabs, 'crab')} crawl there, each with ${CRAB_LEGS} legs.`,
    },
    prompt: { ru: 'Сколько ног у всех крабов вместе?', en: 'How many legs do all the crabs have?' },
    data: [creatureRow('Крабы', 'Crabs', crabs)],
    unit: answerUnit('leg'),
    calc: [crabs, TIMES, CRAB_LEGS],
    say: { ru: `У каждого по ${CRAB_LEGS} ног: умножаем.`, en: `${CRAB_LEGS} legs each: multiply.` },
  });
}

export const DEEP_SPACE = {
  rogue: [rogueSearch, rogueNames],
  betelgeuse: [giantModel, sunsToGo, halfGiant],
  milkyway: [planetSearch, planetSearch, starSearch, starGuess],
  alienocean: [seaCount, seaCount, seaCompare, crabLegs],
};
