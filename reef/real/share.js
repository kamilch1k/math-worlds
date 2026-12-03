// Division on the sand: a countable pile (pearls or starfish) and the places they are shared into
// (open clams or pebble rings). Dealing goes round: one to each place, again and again.
import * as THREE from 'three';
import { clamp01, smooth } from '../util.js';
import { starGeometry } from '../seabed.js';
import { Thing } from './thing.js';
import { unit, createUnits } from './units.js';
import { dishGeometry, ribTexture, lidGeometry, poseLid } from './dish.js';

const SPACING = 0.34;
// A place always has room for a table's worth, so its size does not give the share away.
const ROOM = 10;
const PLACE_GAP = { x: 0.22, z: 0.56 };
const PILE_GAP = 0.62;
const TEN_GAP = 0.2;
const FLY = 0.45;
const MAX_TURN_GAP = 0.18;
const SIGN_HEIGHT = 0.52;
const JOY_TIME = 1.2;

const paint = (options) => new THREE.MeshStandardMaterial({ roughness: 0.5, fog: false, ...options });
const dishMaterial = paint({ map: ribTexture() });
const ringMaterial = paint({});
const lidMaterial = paint({ flatShading: true, side: THREE.DoubleSide });
const thingMaterial = paint({ roughness: 0.25, emissive: '#3a2418' });
const pearlGeometry = new THREE.SphereGeometry(0.14, 14, 10);
const starfish = starGeometry().scale(0.43, 1, 0.43);
const ringStone = new THREE.IcosahedronGeometry(0.1, 0);

const LOOKS = {
  clams: { thing: pearlGeometry, rest: '#ffffff', dish: '#8a5ad8', lit: '#e6a21c', bed: 'sand' },
  rings: { thing: starfish, rest: ['#ff6a2b', '#ff3f6e'], dish: '#2f93ad', lit: '#d8a11e', bed: 'lagoon' },
};

const dummy = new THREE.Object3D();
const color = new THREE.Color();

// Rows of ten (twenty for a big pile, with a gap in the middle) from the far side towards the camera.
function pileSpots(n) {
  const perRow = n <= 20 ? Math.min(n, 10) : 20;
  const width = (perRow - 1) * SPACING + (perRow > 10 ? TEN_GAP : 0);
  const spots = Array.from({ length: n }, (_, i) => {
    const col = i % perRow;
    return { x: col * SPACING + (col >= 10 ? TEN_GAP : 0) - width / 2, z: Math.floor(i / perRow) * SPACING };
  });
  return { spots, width, depth: (Math.ceil(n / perRow) - 1) * SPACING };
}

// One or two rows of places, centred on x = 0, the first row at z = 0 (its middle).
function placeSpots(groups, width, depth) {
  const perRow = groups <= 5 ? groups : Math.ceil(groups / 2);
  const rows = Math.ceil(groups / perRow);
  return Array.from({ length: groups }, (_, g) => {
    const row = Math.floor(g / perRow);
    const inRow = row === rows - 1 ? groups - row * perRow : perRow;
    return { x: ((g % perRow) - (inRow - 1) / 2) * (width + PLACE_GAP.x), z: row * (depth + PLACE_GAP.z) };
  });
}

export class ShareThing extends Thing {
  constructor(deps, kind, spec) {
    super(deps);
    this.look = LOOKS[kind];
    this.n = spec.n;
    this.groups = spec.groups;
    this.per = spec.n / spec.groups;
    this.dealt = 0;
    this.lit = -1;

    const cols = Math.ceil(Math.sqrt(Math.max(ROOM, this.per)));
    const lines = Math.ceil(Math.max(ROOM, this.per) / cols);
    this.size = { x: cols * SPACING + 0.16, z: lines * SPACING + 0.16 };
    const places = placeSpots(this.groups, this.size.x, this.size.z);
    const pile = pileSpots(this.n);
    const placesDepth = places[places.length - 1].z + this.size.z;
    const total = placesDepth + PILE_GAP + pile.depth;
    // Places lie at the far side, the pile near the camera.
    const placeTop = -total / 2 + this.size.z / 2;
    const pileTop = -total / 2 + placesDepth + PILE_GAP;
    const halfWidth = Math.max(...places.map((p) => Math.abs(p.x) + this.size.x / 2), pile.width / 2 + 0.9);
    this.place({ minX: -halfWidth - 0.1, maxX: halfWidth + 0.1, minZ: -total / 2 - 0.35, maxZ: total / 2 + 0.25 }, this.look.bed);

    this.places = places.map((p) => ({ x: p.x, z: p.z + placeTop, sign: this.sign(SIGN_HEIGHT) }));
    this.buildPlaces(kind);

    this.things = pile.spots.map((spot, i) => {
      const slot = Math.floor(i / this.groups);
      const home = this.places[i % this.groups];
      const one = unit(spot.x, spot.z + pileTop, (i % 20) * 0.015, (i % this.groups) * 0.08);
      one.from = { x: one.x, z: one.z };
      one.to = {
        x: home.x + ((slot % cols) - (Math.min(cols, Math.max(this.per, 1)) - 1) / 2) * SPACING,
        z: home.z + (Math.floor(slot / cols) - (Math.ceil(this.per / cols) - 1) / 2) * SPACING,
      };
      one.goAt = Infinity;
      return one;
    });
    this.units = createUnits(this, {
      lift: 0.2,
      parts: [{ geometry: () => this.look.thing, material: thingMaterial, rest: this.look.rest, lit: '#ffe34a' }],
      pose(o, part, s) {
        o.position.y += Math.sin(Math.PI * clamp01(s.joy / 0.6)) * 0.5;
        o.rotation.y = s.phase;
        o.scale.setScalar(s.grow);
      },
    }, this.things);

    this.left = this.sign(SIGN_HEIGHT, 0);
    this.left.position.set(pile.width / 2 + 0.28, 0.4, pileTop + pile.depth / 2);
  }

  buildPlaces(kind) {
    const { x: w, z: d } = this.size;
    this.dishes = this.instances(dishGeometry(w, d), kind === 'clams' ? dishMaterial : ringMaterial, this.groups);
    this.dishes.userData.ownGeometry = true;
    this.dishes.receiveShadow = true;
    if (kind === 'clams') {
      // The other half of each clam, lying open behind it.
      this.rims = this.instances(lidGeometry, lidMaterial, this.groups);
      this.places.forEach((p, g) => {
        poseLid(dummy, p.x, p.z - d / 2, w);
        this.rims.setMatrixAt(g, dummy.matrix);
        this.rims.setColorAt(g, color.set('#c9a2ff'));
      });
      return;
    }
    const ring = 18;
    this.rims = this.instances(ringStone, lidMaterial, this.groups * ring);
    this.places.forEach((p, g) => {
      for (let i = 0; i < ring; i++) {
        const a = (i / ring) * Math.PI * 2;
        dummy.position.set(p.x + Math.cos(a) * (w / 2 + 0.04), 0.07, p.z + Math.sin(a) * (d / 2 + 0.06));
        dummy.rotation.set(a, a * 3, 0);
        dummy.scale.setScalar(0.85);
        dummy.updateMatrix();
        this.rims.setMatrixAt(g * ring + i, dummy.matrix);
        this.rims.setColorAt(g * ring + i, color.set(i % 2 ? '#fff0e4' : '#ffab94'));
      }
    });
  }

  /** The first `count` turns fly to their places, spread over about `seconds`; the rest wait in the pile. */
  deal(count, seconds) {
    const fresh = this.things.slice(0, count).filter((one) => one.goAt === Infinity);
    const gap = Math.min(MAX_TURN_GAP, seconds / Math.max(1, fresh.length));
    fresh.forEach((one, i) => {
      one.goAt = this.time + i * gap;
    });
    for (const one of this.things.slice(count)) one.goAt = Infinity;
    this.dealt = count;
    return fresh.length ? (fresh.length - 1) * gap + FLY : 0;
  }

  clearSigns() {
    this.left.hide();
    for (const place of this.places) place.sign.hide();
  }

  writePlace(g, text, style) {
    const place = this.places[g];
    place.sign.position.set(place.x, 0.2, place.z + this.size.z / 2 + 0.2);
    place.sign.show(text, style);
  }

  // One more round, one to each place; the last round is left for the kid to work out.
  hint() {
    this.cancel();
    this.clearSigns();
    this.lit = 0;
    const next = Math.max(this.dealt, Math.min(this.dealt + this.groups, this.n - this.groups));
    const dealing = this.deal(next, 0.2 * this.groups);
    this.writePlace(0, '?', 'ask');
    this.deps.sounds.count(next / this.groups);
    if (next > 0) this.after(dealing, () => this.left.show(this.n - next, 'more'));
  }

  explain(spec, last) {
    this.cancel();
    this.clearSigns();
    if (spec.pick === undefined) {
      this.lit = -1;
      this.deal(0, 0);
      return;
    }
    const dealing = this.deal(this.n, 1.4);
    this.lit = spec.pick;
    this.after(dealing, () => this.writePlace(spec.pick, last ? this.per : '?', last ? 'answer' : 'ask'));
  }

  finish(slow) {
    this.cancel();
    this.clearSigns();
    const dealing = this.deal(this.n, slow ? 1.8 : 0.7);
    this.joyAt = this.time + dealing;
    this.after(dealing, () => {
      this.lit = 'all';
      this.deps.sounds.joy();
      this.places.forEach((_, g) => this.writePlace(g, this.per, g === 0 ? 'answer' : 'total'));
      const spots = this.places.map((p) => new THREE.Vector3(p.x, 0.5, p.z));
      this.burst(spots, 9, { sparkle: true, color: '#ffe58a', speed: 1.4, size: 0.16 });
      this.burst(spots, 5, { speed: 1, size: 0.11 });
    });
    return dealing + JOY_TIME;
  }

  pose() {
    for (const one of this.things) {
      const k = clamp01((this.time - one.goAt) / FLY);
      const move = smooth(k);
      one.x = one.from.x + (one.to.x - one.from.x) * move;
      one.z = one.from.z + (one.to.z - one.from.z) * move;
      one.y = Math.sin(Math.PI * k) * 0.8;
    }
    this.units.update(this.time, this.joy);
    this.places.forEach((p, g) => {
      const hop = Math.sin(Math.PI * clamp01((this.joy - g * 0.08) / 0.45)) * 0.12;
      dummy.position.set(p.x, 0.05 + hop, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      this.dishes.setMatrixAt(g, dummy.matrix);
      this.dishes.setColorAt(g, color.set(this.lit === 'all' || this.lit === g ? this.look.lit : this.look.dish));
    });
    this.dishes.instanceMatrix.needsUpdate = true;
    this.dishes.instanceColor.needsUpdate = true;
  }
}
