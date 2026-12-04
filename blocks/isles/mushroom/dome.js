// The cells of a mushroom cap: stacked discs, hollowed where nothing could ever be seen.

/**
 * layers: [[rx, rz], …] from the rim upward, around the centre (cx, cz) in cell coordinates.
 * Returns [{ x, y, z }] with y = the layer index.
 */
export function capShell(layers, cx, cz) {
  const inside = (y, x, z) => {
    if (y >= layers.length) return false;
    const [rx, rz] = layers[y];
    return ((x + 0.5 - cx) / rx) ** 2 + ((z + 0.5 - cz) / rz) ** 2 <= 1;
  };
  const cells = [];
  layers.forEach(([rx, rz], y) => {
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      for (let z = Math.floor(cz - rz); z <= cz + rz; z++) {
        if (!inside(y, x, z)) continue;
        const buried = inside(y + 1, x, z) && inside(y, x - 1, z) && inside(y, x + 1, z) && inside(y, x, z - 1) && inside(y, x, z + 1);
        if (!buried) cells.push({ x, y, z });
      }
    }
  });
  return cells;
}
