// The look and light of the isle: a soft lilac morning with mint mist, and a deep blue night that glows.

export const STAGE = { exposure: 1, bloom: { strength: 0.42, radius: 0.5, threshold: 0.96 } };

export const HUD = {
  '--ink': '#331a48',
  '--muted': '#77578a',
  '--card': 'rgba(250, 238, 255, 0.9)',
  '--card-edge': 'rgba(222, 190, 250, 0.95)',
  '--card-shadow': '0 6px 0 rgba(74, 30, 104, 0.3), 0 18px 40px rgba(30, 0, 50, 0.35)',
  '--accent': '#d6419a',
  '--accent-ink': '#ffffff',
  '--accent-shade': '#97266a',
  '--key': '#fffaff',
  '--key-ink': '#331a48',
  '--key-shade': '#d4b4ea',
  '--good': '#1f8a62',
  '--bad': '#c4384a',
  '--time': 'linear-gradient(90deg, #35d8c0, #e060c0)',
  '--page': '#b49ae0',
};

export const CAMERA = {
  menu: { center: [-1.5, 5, -3], radius: 14.5, el: 0.34, az: 0.42, spin: 0.04 },
  play: { az: 0.34, el: 0.4, radius: 9.8, perHeight: 0.25 },
  result: { el: 0.4, frame: 1.14, spin: 0.06 },
};

export const SKY = {
  sunDir: [-0.5, 0.52, 0.68],
  discSize: 0.038,
  fog: [165, 390],
  duskAmount: 0.96,
  day: {
    zenith: '#5a56c0', band: '#a892e0', horizon: '#c4f0e0', glow: '#ffa8d0', disc: '#fff0f8',
    sun: '#ffe6d4', sunPower: 2.7, sky: '#d4c8ff', ground: '#8a6aa8', skyPower: 1.45,
  },
  evening: {
    zenith: '#0a0828', band: '#221a5a', horizon: '#235e7a', glow: '#38d0c0', disc: '#d8fff0',
    sun: '#c8a8ff', sunPower: 1.8, sky: '#ac8cf0', ground: '#3a8a88', skyPower: 1.5, light: 0.68, stars: 1,
  },
  clouds: { count: 9, color: '#f4dcff', emissive: '#d89ae0', glow: 0.5, height: [22, 32] },
};

export const AMBIENT = [
  { type: 'spores', rate: 10, colors: ['#7dfff0', '#ff9ae0', '#fff09a'], box: [[-14, 2.2, -12], [13, 6, 9]] },
  { type: 'spores', when: 'evening', rate: 14, boost: 2.4, life: 7, box: [[-17, 3, -14], [15, 12, 10]] },
  { type: 'fireflies', when: 'evening', rate: 7, colors: ['#9affd8', '#ffd0ff'] },
];
