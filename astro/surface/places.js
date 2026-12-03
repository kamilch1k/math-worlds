// Builds one world to stand on: { group, updates, hangs, labels, fog, bloom, floating }.
import * as THREE from 'three';
import { createGround, scatterRocks } from './terrain.js';
import { ROCKY, lights } from './rocky.js';
import { giant, isGiant } from './giants.js';

// By night there is only starlight (and, on the Moon, the Earth overhead).
function night(id, place, context) {
  if (id === 'moon') {
    ROCKY.moon(place, context);
    for (const light of place.group.children.filter((node) => node.isLight)) light.intensity *= 0.5;
  } else {
    const ground = createGround({
      colours: ['#4a4e66', '#8a8ca6'], hills: 0.8, craters: 120, seed: 9, grain: { seed: 6, speckle: 56, pits: 90 },
    });
    place.group.add(ground.mesh, scatterRocks(ground, { colour: '#5f6280', count: 220, seed: 15 }));
    lights(place.group, ['#c4d2ff', 1.5], ['#5a6ca8', '#262630', 1.1]);
  }
}

/** key: a body id, or '<body>-night'. context: { maps }. */
export function buildPlace(key, context) {
  const [id, dark] = key.split('-');
  const place = { group: new THREE.Group(), updates: [], hangs: [], labels: [], fog: null, bloom: 0.45, floating: false };
  if (dark) night(id, place, context);
  else if (isGiant(id)) giant(id, place, context);
  else ROCKY[id](place, context);
  return place;
}
