// Light, sky, weather, camera and card colours of the blossom isle.

// On an upright screen the card hides the lower half, so the round-end camera tips up to keep sky in view.
const UPRIGHT = window.innerHeight > window.innerWidth;

// A soft spring morning; at round end a violet dusk with a rose horizon, stars and a great moon.
export const SKY = {
  sunDir: [-0.42, 0.55, 0.72],
  discSize: 0.035,
  fog: [165, 440],
  day: {
    zenith: '#4c93e6', band: '#b4d6fa', horizon: '#ffe3ea', glow: '#ffb8c4', disc: '#fff8ec',
    sun: '#fff0df', sunPower: 2.65, sky: '#cfdcff', ground: '#a98a8c', skyPower: 1.3, light: 1, stars: 0,
  },
  evening: {
    zenith: '#161a4a', band: '#55408a', horizon: '#e87fa6', glow: '#ff8a7a', disc: '#ffe8d0',
    sun: '#ffb4c8', sunPower: 1.5, sky: '#9c92ee', ground: '#6e4670', skyPower: 1.15, light: 0.66, stars: 0.85,
  },
  duskAmount: 0.95,
  // A clear sky: the mountain, the cranes and the drifting petals fill it.
  clouds: null,
};

export const AMBIENT = [
  { type: 'petals', rate: 12, size: 0.15, colors: ['#ffb4d4', '#ff94c0', '#ffe4ef'], box: [[-15, 7, -12], [12, 13, 11]] },
  { type: 'fireflies', when: 'evening', rate: 9, box: [[-14, 2.1, -3], [-5, 5, 7]] },
];

export const CAMERA = {
  menu: { center: [-2, UPRIGHT ? 8.4 : 5.2, -2], radius: UPRIGHT ? 14 : 15.5, el: 0.21, az: 0.62, spin: 0.05 },
  play: { az: 0.36, el: 0.4, radius: 9.8, perHeight: 0.24 },
  result: { el: UPRIGHT ? 0.1 : 0.19, frame: 1.14, spin: 0.12 },
};

export const HUD = {
  '--ink': '#4c1c34',
  '--muted': '#93607a',
  '--card': 'rgba(255, 240, 245, 0.9)',
  '--card-edge': 'rgba(255, 196, 218, 0.96)',
  '--card-shadow': '0 6px 0 rgba(140, 40, 80, 0.26), 0 18px 40px rgba(70, 0, 40, 0.26)',
  '--accent': '#d23a62',
  '--accent-ink': '#ffffff',
  '--accent-shade': '#992244',
  '--key': '#fffbfd',
  '--key-ink': '#4c1c34',
  '--key-shade': '#f0bcd0',
  '--good': '#2c8a4a',
  '--bad': '#b8461c',
  '--time': 'linear-gradient(90deg, #ff8fbc, #ffc94a)',
  '--page': '#ffd6e2',
};
