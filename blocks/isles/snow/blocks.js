// Block kinds added to the engine's common ones (planks, door, lantern, post, path…).
const solid = (all, tint, extra = {}) => ({ all, tint, ...extra });

const LAND = {
  snow: { top: 'snowTop', side: 'snowSide', bottom: 'frozenEarth', tint: '#dde8f6' },
  frozenEarth: solid('frozenEarth', '#6d6470'),
  slate: solid('slate', '#5f6f8c'),
  slateSnow: { top: 'snowTop', side: 'slateSnow', bottom: 'slate', tint: '#dde8f6' },
  glacier: { top: 'floeTop', side: 'glacier', bottom: 'glacier', tint: '#8bcdef' },
  iceFall: { top: 'floeTop', side: 'iceFall', bottom: 'glacier', tint: '#cdefff' },
  pond: { top: 'pondIce', side: 'glacier', bottom: 'glacier', tint: '#9bd9ee' },
  deepWater: { top: 'deepWater', side: 'glacier', bottom: 'glacier', tint: '#12456b' },
  spruce: solid('spruce', '#256e58', { sway: 0.2 }),
  spruceSnow: { top: 'snowTop', side: 'spruceSnow', bottom: 'spruce', tint: '#dde8f6', sway: 0.2 },
  spruceLog: { side: 'spruceBark', top: 'logTop', tint: '#5b3a2a' },
  iceSpire: solid('iceSpire', '#85ecf0'),
  frostOre: solid('frostOre', '#8bcdef'),
};

const CABIN = {
  logWall: { side: 'logWall', top: 'cabinFloor', tint: '#ac7040' },
  logEnd: solid('logEnd', '#bd8650'),
  cabinFloor: solid('cabinFloor', '#b98250'),
  roofRed: solid('roofRed', '#c9423f'),
  cabinWindow: { side: 'cabinWindow', top: 'cabinFloor', tint: '#ffd36b' },
  chimneyStone: solid('chimneyStone', '#7e8798'),
  chimneyRim: solid('snowTop', '#dde8f6', { size: [1.2, 0.22, 1.2] }),
  roofSnow: solid('snowTop', '#dde8f6', { size: [1, 0.26, 1.04] }),
  icicle: solid('icicle', '#bfeaff', { size: [0.14, 0.46, 0.14] }),
};

const IGLOO_AND_SNOWMAN = {
  iglooBrick: solid('iglooBrick', '#d3e6fa'),
  iglooCap: { side: 'iglooBrick', top: 'snowTop', tint: '#d3e6fa', size: [1.9, 0.4, 1.9] },
  iglooPorch: { side: 'iglooBrick', top: 'snowTop', tint: '#d3e6fa', size: [1.3, 0.95, 0.9] },
  iglooHole: solid('iglooHole', '#15233f', { size: [0.72, 0.68, 0.06] }),
  snowBase: solid('snowBall', '#e9f2fd', { size: [1.25, 0.95, 1.25] }),
  snowBelly: solid('snowBall', '#e9f2fd', { size: [0.95, 0.8, 0.95] }),
  snowHead: solid('snowBall', '#e9f2fd', { size: [0.72, 0.66, 0.72] }),
  coalDot: solid('coal', '#232630', { size: [0.13, 0.13, 0.08] }),
  carrotNose: solid('carrot', '#ff8a1e', { size: [0.15, 0.14, 0.46] }),
  scarfRing: solid('scarf', '#e0383c', { size: [0.86, 0.16, 0.86] }),
  hatBrim: solid('coal', '#232630', { size: [0.88, 0.1, 0.88] }),
  hatTop: { side: 'scarf', top: 'coal', tint: '#232630', size: [0.54, 0.46, 0.54] },
  stickArm: solid('stick', '#6e4a2a', { size: [0.8, 0.11, 0.11] }),
};

export const BLOCKS = { ...LAND, ...CABIN, ...IGLOO_AND_SNOWMAN };
