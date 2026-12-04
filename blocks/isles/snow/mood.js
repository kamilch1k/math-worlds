// Light, sky, weather, camera and card colours of the snow isle.

// On an upright screen the card hides the lower half, so the round-end camera tips up to keep sky in view.
const UPRIGHT = window.innerHeight > window.innerWidth;

// A low, clear winter sun by day; at round end a deep blue starry night (for the aurora).
export const SKY = {
  sunDir: [-0.55, 0.62, 0.56],
  fog: [200, 460],
  day: {
    zenith: '#3f86e0', band: '#a4d0f8', horizon: '#eaf0fb', glow: '#ffc7a0', disc: '#fff6e0',
    sun: '#ffedd6', sunPower: 3, sky: '#c2dcff', ground: '#a4b4d8', skyPower: 1.45,
  },
  evening: {
    zenith: '#030720', band: '#08143a', horizon: '#1a3560', glow: '#1f5666', disc: '#e4eeff',
    sun: '#a9c4ff', sunPower: 1.35, sky: '#7a92e0', ground: '#2c3a68', skyPower: 1, light: 0.55, stars: 1,
  },
  // The round-end sky goes all the way to night, and stays clear for the northern lights.
  duskAmount: 1,
  clouds: null,
};

export const AMBIENT = [
  { type: 'snow', rate: 19, size: 0.14 },
  { type: 'snow', when: 'evening', rate: 8, size: 0.1, box: [[-14, 8, -10], [14, 13, 12]] },
  // Sparkles that blink on the snow.
  {
    type: 'fireflies', rate: 6, life: 0.8, size: 0.09, boost: 2, colors: ['#ffffff', '#bfeaff'],
    box: [[-10, 2.05, -3], [12, 2.15, 10]], speed: [0, 0, 0], jitter: [0, 0, 0],
  },
];

export const CAMERA = {
  menu: { center: [-0.8, 4, -1], radius: 14.5, el: 0.25, az: 0.75 },
  play: { radius: 10.2, el: 0.42 },
  // Low enough that the sky and its lights are in the shot.
  result: { el: UPRIGHT ? 0.035 : 0.17, frame: 1.12, spin: 0.1 },
};

export const HUD = {
  '--ink': '#14324f',
  '--muted': '#51708f',
  '--card': 'rgba(234, 245, 255, 0.9)',
  '--card-edge': 'rgba(190, 225, 255, 0.96)',
  '--card-shadow': '0 6px 0 rgba(20, 60, 110, 0.28), 0 18px 40px rgba(0, 20, 60, 0.28)',
  '--accent': '#1f7fd0',
  '--accent-shade': '#12568f',
  '--key': '#fbfdff',
  '--key-ink': '#14324f',
  '--key-shade': '#b4d2ee',
  '--good': '#1f8a52',
  '--bad': '#d0483a',
  '--time': 'linear-gradient(90deg, #7de8d0, #4aa8ff)',
  '--page': '#bcd4f0',
};
