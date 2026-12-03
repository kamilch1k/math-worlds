// Astronomy facts shared by the problem generators and the 3D scenes.
// Source: NASA's planetary fact sheet and NASA Science pages. Numbers are rounded for children.
// diameterK: mean diameter, thousand km. distanceM: from the Sun, million km. yearDays: Earth days.
// yearEarthYears: the long years of the outer planets in Earth years. lightMinutes: sunlight's trip.
// tempC: average (clouds for the giants, surface for the Sun); dayC / nightC: sunny and dark side.
// jumpTimes: how many times higher a jump goes than on Earth (Mars is 2.6, counted as 3).

export const BODIES = {
  sun: {
    name: { ru: 'Солнце', en: 'Sun' },
    diameterK: 1390,
    tempC: 5500,
    fact: { ru: 'Внутри Солнца поместилось бы больше миллиона Земель.', en: 'More than a million Earths could fit inside the Sun.' },
  },
  mercury: {
    name: { ru: 'Меркурий', en: 'Mercury' },
    diameterK: 5,
    distanceM: 58,
    yearDays: 88,
    lightMinutes: 3,
    tempC: 167,
    dayC: 430,
    nightC: -180,
    fact: { ru: 'От восхода до восхода на Меркурии проходит целых два его года.', en: 'From one sunrise to the next on Mercury takes two of its years.' },
  },
  venus: {
    name: { ru: 'Венера', en: 'Venus' },
    diameterK: 12,
    distanceM: 108,
    yearDays: 225,
    lightMinutes: 6,
    tempC: 465,
    fact: { ru: 'Венера крутится в обратную сторону, и Солнце там встаёт на западе.', en: 'Venus spins backwards, so the Sun rises in the west there.' },
  },
  earth: {
    name: { ru: 'Земля', en: 'Earth' },
    diameterK: 13,
    distanceM: 150,
    yearDays: 365,
    lightMinutes: 8,
    tempC: 15,
    fact: { ru: 'Земля — единственная известная нам планета, где есть жизнь.', en: 'Earth is the only planet we know that has life.' },
  },
  moon: {
    name: { ru: 'Луна', en: 'Moon' },
    diameterK: 3,
    tempC: -20,
    dayC: 127,
    nightC: -173,
    jumpTimes: 6,
    fact: { ru: 'На Луне нет ветра, поэтому следы там сохраняются миллионы лет.', en: 'The Moon has no wind, so footprints there can last for millions of years.' },
  },
  mars: {
    name: { ru: 'Марс', en: 'Mars' },
    diameterK: 7,
    distanceM: 228,
    yearDays: 687,
    lightMinutes: 13,
    tempC: -65,
    jumpTimes: 3,
    fact: { ru: 'Самый высокий вулкан Марса больше чем вдвое выше Эвереста.', en: 'The tallest volcano on Mars is more than twice as high as Everest.' },
  },
  jupiter: {
    name: { ru: 'Юпитер', en: 'Jupiter' },
    diameterK: 140,
    distanceM: 778,
    yearDays: 4331,
    yearEarthYears: 12,
    lightMinutes: 43,
    tempC: -110,
    fact: { ru: 'Большое красное пятно на Юпитере — это буря шире всей Земли.', en: 'Jupiter’s Great Red Spot is a storm wider than the whole Earth.' },
  },
  saturn: {
    name: { ru: 'Сатурн', en: 'Saturn' },
    diameterK: 116,
    distanceM: 1432,
    yearDays: 10747,
    yearEarthYears: 29,
    lightMinutes: 80,
    tempC: -140,
    fact: { ru: 'Сатурн такой лёгкий для своего размера, что плавал бы в огромной ванне.', en: 'Saturn is so light for its size that it would float in a giant bathtub.' },
  },
  uranus: {
    name: { ru: 'Уран', en: 'Uranus' },
    diameterK: 51,
    distanceM: 2867,
    yearDays: 30589,
    yearEarthYears: 84,
    lightMinutes: 159,
    tempC: -195,
    fact: { ru: 'Уран лежит на боку и катится вокруг Солнца, как мяч.', en: 'Uranus is tipped over and goes round the Sun like a rolling ball.' },
  },
  neptune: {
    name: { ru: 'Нептун', en: 'Neptune' },
    diameterK: 49,
    distanceM: 4515,
    yearDays: 59800,
    yearEarthYears: 165,
    lightMinutes: 250,
    tempC: -200,
    fact: { ru: 'На Нептуне дуют самые быстрые ветры: больше 2000 км в час.', en: 'Neptune has the fastest winds: more than 2000 km an hour.' },
  },
};

export const SYSTEMS = {
  trappist1: {
    name: { ru: 'TRAPPIST-1', en: 'TRAPPIST-1' },
    planets: 7,
    lightYears: 40,
    fact: { ru: 'Семь планет размером примерно с Землю кружат у одной маленькой красной звезды.', en: 'Seven planets, each about Earth’s size, circle one small red star.' },
  },
  proxima: {
    name: { ru: 'Проксима Центавра', en: 'Proxima Centauri' },
    lightYears: 4.2,
    yearDays: 11,
    fact: { ru: 'Это самая близкая к Солнцу звезда, и у неё есть планеты.', en: 'It is the closest star to the Sun, and it has planets.' },
  },
  kepler16: {
    name: { ru: 'Kepler-16b', en: 'Kepler-16b' },
    suns: 2,
    yearDays: 229,
    fact: { ru: 'У этой планеты два солнца.', en: 'This planet has two suns.' },
  },
  cancri55e: {
    name: { ru: '55 Рака e', en: '55 Cancri e' },
    yearHours: 18,
    lightYears: 41,
    fact: { ru: 'Эта раскалённая планета, возможно, покрыта океаном лавы.', en: 'This red-hot planet may be covered by an ocean of lava.' },
  },
  k218b: {
    name: { ru: 'K2-18b', en: 'K2-18b' },
    lightYears: 120,
    yearDays: 33,
    fact: { ru: 'Учёные думают, что там может быть океан, но точно никто не знает.', en: 'Scientists think it may have an ocean, but nobody knows yet.' },
  },
  kepler186f: {
    name: { ru: 'Kepler-186f', en: 'Kepler-186f' },
    yearDays: 130,
    fact: { ru: 'Это первая найденная планета размером с Землю там, где не слишком жарко и не слишком холодно.', en: 'It was the first Earth-size planet found where it is not too hot and not too cold.' },
  },
  hd189733b: {
    name: { ru: 'HD 189733b', en: 'HD 189733b' },
    windKmMin: 140,
    fact: { ru: 'Там дуют страшные ветры, и, возможно, идёт дождь из стекла.', en: 'It has wild winds, and it may rain glass there.' },
  },
  rogue: {
    name: { ru: 'Планеты-бродяги', en: 'Rogue planets' },
    fact: { ru: 'Некоторые планеты летят по космосу без всякой звезды.', en: 'Some planets drift through space without any star.' },
  },
  betelgeuse: {
    name: { ru: 'Бетельгейзе', en: 'Betelgeuse' },
    sunWidths: 700,
    fact: { ru: 'Эта красная звезда в созвездии Ориона примерно в 700 раз шире Солнца.', en: 'This red star in Orion is about 700 times wider than the Sun.' },
  },
  milkyway: {
    name: { ru: 'Млечный Путь', en: 'Milky Way' },
    starsBillionsMin: 100,
    starsBillionsMax: 400,
    fact: { ru: 'В нашей галактике больше 100 миллиардов звёзд.', en: 'Our galaxy has more than 100 billion stars.' },
  },
  alienocean: {
    name: { ru: 'Воображаемый океан', en: 'Imagined alien ocean' },
    fish: 120,
    jellyfish: 45,
    crabs: 36,
    fact: { ru: 'Этот океан мы придумали: жизнь на других планетах пока не нашли.', en: 'We made this ocean up: no life has been found on other planets yet.' },
  },
};
