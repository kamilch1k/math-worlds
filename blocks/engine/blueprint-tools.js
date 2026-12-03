// Helpers for writing a structure: cells are local to layout.origin, y 0 sits on the ground.

export const block = (x, y, z, type, off) => ({ x, y, z, type, off });

export function range(from, to) {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

export function chunk(list, size) {
  return range(0, Math.ceil(list.length / size) - 1).map((i) => list.slice(i * size, i * size + size));
}

// Ring of cells [x, z] around a rectangle, front row first so each layer starts on the side facing the camera.
export function ring({ x0, x1, z0, z1 }) {
  const cells = range(x0, x1).map((x) => [x, z1]);
  for (let z = z1 - 1; z >= z0; z--) cells.push([x1, z]);
  for (let x = x1 - 1; x >= x0; x--) cells.push([x, z0]);
  for (let z = z0 + 1; z < z1; z++) cells.push([x0, z]);
  return cells;
}

/**
 * Collects a structure in build order. add(tag, blocks, size) cuts the blocks into placements of
 * at most `size`; list holds [{ tag, blocks }].
 */
export function placementsOf(defaultSize = 5) {
  const list = [];
  return {
    list,
    add(tag, blocks, size = defaultSize) {
      for (const part of chunk(blocks, size)) list.push({ tag, blocks: part });
    },
  };
}
