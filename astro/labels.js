// Name tags that follow things in the 3D scene.
import * as THREE from 'three';
import { TOP_BAR_PX } from './camera.js';

const GAP = 3;

/**
 * set([{ at(out), text(), kind, over, optional }]) replaces the tags. An optional tag is dropped,
 * not moved, when it would cover another or its point is off the screen. at writes a world point into out;
 * text returns the lines (re-read every frame, so language changes and counters just work);
 * over puts the tag above its point instead of below.
 */
export function createLabels(stage) {
  const layer = document.createElement('div');
  layer.className = 'astro-labels';
  document.body.append(layer);
  const point = new THREE.Vector3();
  let tags = [];

  function set(next) {
    layer.replaceChildren();
    tags = next.map((spec) => {
      const node = document.createElement('div');
      node.className = `astro-label ${spec.kind ?? ''}`;
      layer.append(node);
      return { ...spec, node, shown: '' };
    });
  }

  function place(tag) {
    tag.at(point);
    point.project(stage.camera);
    const lines = tag.text().filter(Boolean);
    const text = lines.join('\n');
    if (text !== tag.shown) {
      tag.shown = text;
      tag.node.replaceChildren(...lines.map((line) => {
        const span = document.createElement('span');
        span.textContent = line;
        return span;
      }));
    }
    const outside = tag.optional && (Math.abs(point.x) > 1 || Math.abs(point.y) > 1);
    tag.visible = Boolean(text) && point.z < 1 && !outside;
    tag.node.hidden = !tag.visible;
    if (!tag.visible) return;
    const { width, height, freeWidth, freeHeight } = stage.view;
    tag.w = tag.node.offsetWidth;
    tag.h = tag.node.offsetHeight;
    tag.x = THREE.MathUtils.clamp(((point.x + 1) / 2) * width - tag.w / 2, 6, Math.max(6, freeWidth - tag.w - 6));
    const y = ((1 - point.y) / 2) * height - (tag.over ? tag.h : 0);
    tag.y = THREE.MathUtils.clamp(y, TOP_BAR_PX, Math.max(TOP_BAR_PX, freeHeight - tag.h - 4));
  }

  function update() {
    for (const tag of tags) place(tag);
    // Tags that would cover each other step down.
    const placed = [];
    for (const tag of tags.filter((t) => t.visible).sort((a, b) => a.y - b.y)) {
      let covered = false;
      for (const other of placed) {
        const overlap = tag.x < other.x + other.w + GAP && other.x < tag.x + tag.w + GAP
          && tag.y < other.y + other.h + GAP && other.y < tag.y + tag.h + GAP;
        if (overlap) {
          covered = true;
          tag.y = other.y + other.h + GAP;
        }
      }
      tag.node.hidden = covered && Boolean(tag.optional);
      if (tag.node.hidden) continue;
      placed.push(tag);
      tag.node.style.transform = `translate(${Math.round(tag.x)}px, ${Math.round(tag.y)}px)`;
    }
  }

  return { set, update, clear: () => set([]) };
}
