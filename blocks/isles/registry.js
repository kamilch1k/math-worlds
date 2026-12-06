// Every island of Cube Isle, in switcher order. A listed island appears once isles/<id>/index.js exists.
// icon: 8 rows of 8 pixels, letters looked up in `colors` ('.' is clear).
export const ISLES = [
  {
    id: 'meadow',
    name: { ru: 'Луг', en: 'Meadow' },
    colors: { g: '#5fb13c', d: '#3f8228', y: '#ffd447', w: '#ffffff', b: '#8b5a34' },
    icon: ['...ww...', '..wyyw..', '...ww...', '....d...', 'gggggggg', 'gdgggdgg', 'bbbbbbbb', 'bbbbbbbb'],
  },
  {
    id: 'harvest',
    name: { ru: 'Урожай', en: 'Harvest' },
    colors: { w: '#fff2c5', b: '#795437', y: '#ffcf60', d: '#ca8739', g: '#72a64d', r: '#617f6c' },
    icon: ['.w...w..', '.ww.w...', '..wbw...', '.wbrw...', 'w.br.ww.', '..brr.y.', '.ydyyyd.', 'gggggggg'],
  },
  {
    id: 'lava',
    name: { ru: 'Лава', en: 'Lava' },
    colors: { r: '#ff4d1a', o: '#ffa21a', y: '#ffe14d', k: '#3a2a30', s: '#5d4a52' },
    icon: ['..y..o..', '...o....', '...rr...', '..srrs..', '..skos..', '.skkosk.', 'skkkokks', 'oorrrroo'],
  },
  {
    id: 'desert',
    name: { ru: 'Пустыня', en: 'Desert' },
    colors: { g: '#3f9a4c', l: '#6cc456', y: '#f2dca2', s: '#d4b574', o: '#ffa21a' },
    icon: ['...gg.o.', '.g.gl...', '.g.gl.g.', '.ggglgg.', '...gl...', 'yyygl.yy', 'yyyyyyyy', 'sysssyss'],
  },
  {
    id: 'snow',
    name: { ru: 'Снег', en: 'Snow' },
    colors: { w: '#ffffff', b: '#7fc4f0', d: '#3f86c8' },
    icon: ['...bb...', '.b.bb.b.', '..bddb..', 'bbdwwdbb', 'bbdwwdbb', '..bddb..', '.b.bb.b.', '...bb...'],
  },
  {
    id: 'jungle',
    name: { ru: 'Джунгли', en: 'Jungle' },
    colors: { g: '#2f9a3c', l: '#7fd35a', b: '#8a5a32', y: '#ffd447' },
    icon: ['.gg..gg.', 'gllggllg', 'g.lggl.g', '...yb...', '....b...', '...b....', '...bb...', 'llbbbbll'],
  },
  {
    id: 'cherry',
    name: { ru: 'Сакура', en: 'Blossom' },
    colors: { p: '#ff9ec7', l: '#ffd1e6', y: '#ffd447', d: '#e0609a' },
    icon: ['...ll...', '..lppl..', 'll.pp.ll', 'lppyyppl', '.dpyypd.', '..p..p..', '.pp..pp.', '.d....d.'],
  },
  {
    id: 'mushroom',
    name: { ru: 'Грибы', en: 'Mushroom' },
    colors: { r: '#d9453b', w: '#ffffff', s: '#f4e2bb', d: '#c9a97a' },
    icon: ['..rrrr..', '.rwwrrr.', 'rrwwrrwr', 'rrrrrrrr', '..ssss..', '..ssds..', '..ssds..', '.ssssdd.'],
  },
  {
    id: 'sky',
    name: { ru: 'Небо', en: 'Sky' },
    colors: { w: '#ffffff', b: '#a9d4ff', g: '#5fb13c', d: '#8b5a34' },
    icon: ['..gggg..', '.gggggg.', '..dddd..', '...dd...', '.ww.....', 'wwww.ww.', 'wwbwwwww', '.bbb.bb.'],
  },
];
