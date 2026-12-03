// Word forms for the astronomy problems: number–noun agreement, planet cases and units.

// [Russian: 1, 2–4, 5+], [English: one, many]
const NOUNS = {
  day: [['день', 'дня', 'дней'], ['day', 'days']],
  year: [['год', 'года', 'лет'], ['year', 'years']],
  hour: [['час', 'часа', 'часов'], ['hour', 'hours']],
  minute: [['минута', 'минуты', 'минут'], ['minute', 'minutes']],
  // 'летит 1 минуту': the accusative differs from the nominative only for 1.
  minuteFor: [['минуту', 'минуты', 'минут'], ['minute', 'minutes']],
  time: [['раз', 'раза', 'раз'], ['time', 'times']],
  degree: [['градус', 'градуса', 'градусов'], ['degree', 'degrees']],
  robot: [['робот', 'робота', 'роботов'], ['robot', 'robots']],
  planet: [['планета', 'планеты', 'планет'], ['planet', 'planets']],
  roguePlanet: [['планета-бродяга', 'планеты-бродяги', 'планет-бродяг'], ['rogue planet', 'rogue planets']],
  lap: [['круг', 'круга', 'кругов'], ['lap', 'laps']],
  evening: [['вечер', 'вечера', 'вечеров'], ['evening', 'evenings']],
  star: [['звезда', 'звезды', 'звёзд'], ['star', 'stars']],
  sun: [['солнце', 'солнца', 'солнц'], ['sun', 'suns']],
  // Copies of our Sun, so a proper name.
  ourSun: [['Солнце', 'Солнца', 'Солнц'], ['Sun', 'Suns']],
  sunset: [['закат', 'заката', 'закатов'], ['sunset', 'sunsets']],
  cave: [['пещера', 'пещеры', 'пещер'], ['cave', 'caves']],
  creature: [['существо', 'существа', 'существ'], ['creature', 'creatures']],
  fish: [['рыбка', 'рыбки', 'рыбок'], ['fish', 'fish']],
  jellyfish: [['медуза', 'медузы', 'медуз'], ['jellyfish', 'jellyfish']],
  crab: [['краб', 'краба', 'крабов'], ['crab', 'crabs']],
  leg: [['нога', 'ноги', 'ног'], ['leg', 'legs']],
  part: [['участок', 'участка', 'участков'], ['patch', 'patches']],
  // 'на 1 участке', 'на 4 участках'
  partOn: [['участке', 'участках', 'участках'], ['patch', 'patches']],
};

const pluralIndex = (n) => {
  const ones = n % 10;
  const tens = n % 100;
  if (ones === 1 && tens !== 11) return 0;
  return ones >= 2 && ones <= 4 && (tens < 12 || tens > 14) ? 1 : 2;
};

export const ruWord = (n, noun) => NOUNS[noun][0][pluralIndex(n)];
export const enWord = (n, noun) => NOUNS[noun][1][n === 1 ? 0 : 1];
export const ruN = (n, noun) => `${n} ${ruWord(n, noun)}`;
export const enN = (n, noun) => `${n} ${enWord(n, noun)}`;

// Cases: gen 'шире Марса', dat 'к Марсу', on 'на Марсе', many 'ряд из 3 Марсов'; flew agrees in gender.
export const PLANET = {
  sun: { gen: 'Солнца', dat: 'Солнцу', on: 'на Солнце', en: 'the Sun' },
  mercury: { gen: 'Меркурия', dat: 'Меркурию', on: 'на Меркурии', many: 'Меркуриев', flew: 'облетел', en: 'Mercury', enMany: 'Mercurys' },
  venus: { gen: 'Венеры', dat: 'Венере', on: 'на Венере', many: 'Венер', flew: 'облетела', en: 'Venus', enMany: 'Venuses' },
  earth: { gen: 'Земли', dat: 'Земле', on: 'на Земле', many: 'Земель', flew: 'облетела', en: 'Earth', enMany: 'Earths' },
  moon: { gen: 'Луны', dat: 'Луне', on: 'на Луне', en: 'the Moon' },
  mars: { gen: 'Марса', dat: 'Марсу', on: 'на Марсе', many: 'Марсов', flew: 'облетел', en: 'Mars', enMany: 'Marses' },
  jupiter: { gen: 'Юпитера', dat: 'Юпитеру', on: 'на Юпитере', many: 'Юпитеров', flew: 'облетел', en: 'Jupiter', enMany: 'Jupiters' },
  saturn: { gen: 'Сатурна', dat: 'Сатурну', on: 'на Сатурне', flew: 'облетел', en: 'Saturn' },
  uranus: { gen: 'Урана', dat: 'Урану', on: 'на Уране', flew: 'облетел', en: 'Uranus' },
  neptune: { gen: 'Нептуна', dat: 'Нептуну', on: 'на Нептуне', flew: 'облетел', en: 'Neptune' },
};

// For fact rows that are a bare count: the label already names what is counted.
export const NO_UNIT = { ru: '', en: '' };

export const UNITS = {
  thousandKm: { ru: 'тыс. км', en: 'thousand km' },
  millionKm: { ru: 'млн км', en: 'million km' },
  millionKmDay: { ru: 'млн км в день', en: 'million km a day' },
  km: { ru: 'км', en: 'km' },
  kmMinute: { ru: 'км в минуту', en: 'km a minute' },
  cm: { ru: 'см', en: 'cm' },
  metres: { ru: 'м', en: 'm' },
  kg: { ru: 'кг', en: 'kg' },
  degrees: { ru: '°C', en: '°C' },
};

// A unit that agrees with its number ('88 дней', '33 дня'), for fact rows.
export const countUnit = (n, noun) => ({ ru: ruWord(n, noun), en: enWord(n, noun) });

// The unit beside the answer box: it must not hint at the answer, so it is always the 5+ form.
// `noun` lets the solved line use the form that agrees with the answer.
export const answerUnit = (noun) => ({ ru: NOUNS[noun][0][2], en: NOUNS[noun][1][1], noun });

// '+15', '−65': temperatures as the fact rows show them.
export const signedTemp = (t) => (t > 0 ? `+${t}` : `−${Math.abs(t)}`);
