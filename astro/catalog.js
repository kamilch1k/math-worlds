// How each body is shown in 3D. Sizes and orbit radii of the system view are squeezed so that
// everything fits on screen; only the line-up uses true relative diameters (data.js).
export const ORDER = ['sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
export const PLANETS = ORDER.filter((id) => id !== 'sun' && id !== 'moon');

// size: radius in the system view. orbit: distance from the Sun there. tilt: axis, degrees.
// face: the longitude turned to the camera on a close look. spin / pace: radians per second.
export const VIEW = {
  sun: { size: 1.8, orbit: 0, tilt: 7, face: 0, spin: 0.03, pace: 0, colour: '#ffb43a' },
  mercury: { size: 0.24, orbit: 3.0, tilt: 0, face: -30, spin: 0.05, pace: 0.11, colour: '#a79d93' },
  venus: { size: 0.37, orbit: 4.2, tilt: 3, face: 0, spin: -0.04, pace: 0.085, colour: '#e8c98a' },
  earth: { size: 0.4, orbit: 5.6, tilt: 23.4, face: 25, spin: 0.12, pace: 0.07, colour: '#4f93e6' },
  moon: { size: 0.12, orbit: 0.74, tilt: 5, face: 0, spin: 0, pace: 0.45, colour: '#b9b7b2' },
  mars: { size: 0.29, orbit: 7.0, tilt: 25.2, face: -65, spin: 0.11, pace: 0.057, colour: '#d8703c' },
  jupiter: { size: 1.02, orbit: 9.5, tilt: 3, face: 30, spin: 0.15, pace: 0.032, colour: '#d9b48a' },
  saturn: { size: 0.82, orbit: 12.7, tilt: 26.7, face: 0, spin: 0.14, pace: 0.024, colour: '#e6cf9c' },
  uranus: { size: 0.58, orbit: 15.7, tilt: 97.8, face: 0, spin: 0.1, pace: 0.017, colour: '#9fdde0' },
  neptune: { size: 0.56, orbit: 18.2, tilt: 28.3, face: 20, spin: 0.1, pace: 0.013, colour: '#5278e8' },
};

// Where each planet starts on its orbit (0 is nearest the camera), spread so they do not line up.
export const START_ANGLE = {
  mercury: 0.5, venus: -1.0, earth: 1.25, mars: -2.2, jupiter: -0.55, saturn: 2.35, uranus: -1.9, neptune: 0.2,
};
