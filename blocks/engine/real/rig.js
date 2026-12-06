// What every real object shares: one mesh of boxes, one of number boards, the passengers and the
// camera shot. Only one object is up at a time, so nothing is allocated per answer.
import * as THREE from 'three';
import { boxModel } from '../shapes.js';
import { MOTION } from '../particles.js';
import { createPieceMesh } from './mesh.js';
import { createSigns } from './signs.js';
import { placeLayout } from './site.js';

// Camera angles per kind of object: azimuth and elevation in radians.
const VIEWS = {
  flat: { az: 0, el: 1.0 },
  field: { az: -0.22, el: 0.93 },
  water: { az: 0, el: 0.95 },
  upright: { az: 0.17, el: 0.2 },
};
// A wide, short free area (a phone) looks more steeply down, so far rows get more of its height.
const WIDE_ASPECT = 1.35;
const STEEPER = 0.16;
const TOP_BAR = 74;
const PUFFS = 14;
const DUST = new THREE.Color('#fff3d6');

export function createRig({ scene, camera, atlas, terrain, plants, biome, palette, director, particles, area, build, treasure }) {
  const pieces = createPieceMesh(atlas, palette);
  const signs = createSigns();
  const root = new THREE.Group();
  root.add(...pieces.meshes, signs.mesh);
  root.visible = false;
  scene.add(root);

  const models = new Map();
  const spot = new THREE.Vector3();
  let riders = [];
  let current = null;
  let houseDelay = 0;

  // One model per rider seat and kind of animal, made once.
  function model(seat, parts) {
    let seats = models.get(parts);
    if (!seats) models.set(parts, (seats = []));
    if (!seats[seat]) {
      seats[seat] = boxModel(parts);
      root.add(seats[seat]);
    }
    return seats[seat];
  }

  function board(object) {
    for (const rider of riders) rider.node.visible = false;
    riders = (object.layout.animals ?? []).map((animal, seat) => {
      const node = model(seat, animal.parts);
      node.visible = true;
      node.scale.setScalar(animal.scale);
      return { node, animal, seat };
    });
  }

  // World pixels per world unit at a point, for boards that must stay readable.
  function pixelsAt(point) {
    const view = camera.view;
    const focal = view.fullHeight / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    return focal / Math.max(1, camera.position.distanceTo(point));
  }

  // The part of the screen the HUD and the top bar leave free, in pixels.
  function room() {
    const { width, height, offsetX, offsetY } = camera.view;
    return { width: width - offsetX, height: Math.max(1, height - offsetY - TOP_BAR) };
  }

  function draw(object) {
    pieces.begin();
    for (const piece of object.layout.pieces) object.drawPiece(piece);
    pieces.finish();
    for (const { node, animal, seat } of riders) {
      const [x, y, z] = animal.at;
      object.place(x, y, z, node.position);
      node.position.add(animal.group.offset);
      object.hopOffset(animal.group, node.position);
      // Passengers bounce now and then, and each looks its own way.
      node.position.y += Math.max(0, Math.sin(object.time * 3 + seat * 2.2)) ** 6 * 0.18;
      node.rotation.y = (seat % 2 ? -1 : 1) * 0.35;
    }
    signs.begin();
    object.drawSigns(camera, pixelsAt);
    signs.end();
  }

  function release() {
    director.release();
    treasure.tuck(false);
  }

  const rig = {
    atlas,
    palette,
    pieces,
    signs,
    // Where the object's origin goes (a land object gets its terrace here).
    place: (layout) => placeLayout(terrain, biome, palette, layout, layout.add),
    // Glides the camera in until the whole object fills the free part of the screen.
    frame(object) {
      const { box, view } = object.layout;
      const { x, y, z } = object.origin;
      const points = [box.x0, box.x1].flatMap((px) => [box.y0, box.y1].flatMap((py) => [box.z0, box.z1]
        .map((pz) => new THREE.Vector3(x + px, y + py, z + pz))));
      const center = new THREE.Vector3(x + (box.x0 + box.x1) / 2, y + (box.y0 + box.y1) / 2, z + (box.z0 + box.z1) / 2);
      const free = room();
      const wide = free.width / free.height > WIDE_ASPECT;
      const { az, el } = VIEWS[view];
      director.closeUp({ points, center, az, el: el + (wide && view !== 'upright' ? STEEPER : 0) });
      // The treasure block peeking from behind could pass for one more block.
      treasure.tuck(true);
    },
    release,
    room,
    mount(object) {
      current = object;
      root.visible = true;
      board(object);
      // The outlines of the blocks still to build would show through the object.
      build.hideGhost(true);
      const { ground } = object.layout;
      const { x, z } = object.origin;
      plants?.userData.cut(ground && { x0: x + ground.x0 - 0.5, x1: x + ground.x1 + 0.5, z0: z + ground.z0 - 0.5, z1: z + ground.z1 + 0.5 });
      object.update(0);
      draw(object);
    },
    unmount(object) {
      if (current !== object) return;
      current = null;
      root.visible = false;
      release();
      build.hideGhost(false);
      plants?.userData.cut(null);
    },
    // The middle of the top of what the child has built: where used-up things fly.
    houseTop: (out) => out.set(area.x, biome.layout.ground + Math.max(2, build.height), area.z),
    puff(object, flying) {
      const step = Math.max(1, Math.floor(flying.length / PUFFS));
      for (let i = 0; i < flying.length; i += step) {
        const piece = flying[i];
        object.place(piece.x, piece.y + piece.h, piece.z, spot);
        particles.emit(spot.x, spot.y, spot.z, (Math.random() - 0.5) * 2, 1 + Math.random() * 2, (Math.random() - 0.5) * 2,
          DUST, 0.7, 0.18, MOTION.puff);
      }
    },
    delayHouse(seconds) {
      houseDelay = seconds;
    },
    // How long the house should wait for the parts flying to it, once.
    takeDelay() {
      const delay = houseDelay;
      houseDelay = 0;
      return delay;
    },
    update(dt) {
      if (!current) return;
      current.update(dt);
      draw(current);
    },
  };
  return rig;
}
