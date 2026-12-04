// The look and light of the jungle: a humid bright morning, and a teal night full of fireflies.

export const STAGE = { exposure: 1, bloom: { strength: 0.42, radius: 0.5, threshold: 0.98 } };

export const HUD = {
  '--ink': '#17361c',
  '--muted': '#55704c',
  '--card': 'rgba(244, 251, 224, 0.9)',
  '--card-edge': 'rgba(206, 236, 150, 0.95)',
  '--card-shadow': '0 6px 0 rgba(30, 90, 40, 0.3), 0 18px 40px rgba(0, 40, 20, 0.3)',
  '--accent': '#e8611c',
  '--accent-ink': '#ffffff',
  '--accent-shade': '#a83c0a',
  '--key': '#fdfff2',
  '--key-ink': '#17361c',
  '--key-shade': '#b8d68a',
  '--good': '#25882c',
  '--bad': '#c8402c',
  '--time': 'linear-gradient(90deg, #4cc83a, #ffc41a)',
  '--page': '#bfe8c8',
};

export const CAMERA = {
  menu: { center: [-2, 5, -3], radius: 15, el: 0.4, az: 0.4, spin: 0.022 },
  play: { az: 0.3, el: 0.38, radius: 10, perHeight: 0.24 },
  result: { el: 0.34, frame: 1.12, spin: 0.07 },
};

export const SKY = {
  sunDir: [-0.4, 0.62, 0.62],
  discSize: 0.035,
  // A phone camera stands over 100 blocks away: nearer fog would wash the island out.
  fog: [175, 390],
  duskAmount: 0.92,
  day: {
    zenith: '#2f9ad8', band: '#9adcd4', horizon: '#e4f4c4', glow: '#ffe27a', disc: '#fffbe0',
    sun: '#ffeabc', sunPower: 3, sky: '#c4ecff', ground: '#6a8a34', skyPower: 1.35,
  },
  evening: {
    zenith: '#0a1438', band: '#14486a', horizon: '#3c8a8a', glow: '#ff9a6a', disc: '#f4fff0',
    sun: '#ffc49a', sunPower: 1.7, sky: '#7a9cf0', ground: '#6a6a48', skyPower: 1.6, light: 0.66, stars: 1,
  },
  clouds: { count: 12, color: '#ffffff', emissive: '#c8f0e0', glow: 0.55, height: [24, 36] },
};

export const AMBIENT = [
  { type: 'leaves', when: 'day', rate: 3, colors: ['#68c43c', '#b4e04a', '#ff7ab8'], box: [[-14, 8, -14], [10, 13, 6]] },
  // Pollen hanging in the damp air.
  { type: 'spores', when: 'day', rate: 5, boost: 1.4, colors: ['#fff6a8', '#d8ffb0'], box: [[-12, 2.5, -8], [10, 7, 9]] },
];
