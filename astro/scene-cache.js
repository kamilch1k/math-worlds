// Keeps the last few places that were visited and frees the GPU memory of older ones.
// Only textures marked userData.owned are freed: baked planet maps are shared by every scene.
function disposeMaterial(material) {
  const textures = [material.map, material.bumpMap, ...Object.values(material.uniforms ?? {}).map((u) => u.value)];
  for (const texture of textures) if (texture?.userData?.owned) texture.dispose();
  material.dispose();
}

function disposeTree(root) {
  root.traverse((node) => {
    node.geometry?.dispose();
    node.shadow?.dispose();
    if (node.material) [node.material].flat().forEach(disposeMaterial);
    if (node.isInstancedMesh) node.dispose();
  });
}

/** get(key) returns the built scene ({ group, ... }), building it with build(key) when needed. */
export function createSceneCache(parent, build, limit = 2) {
  const kept = new Map();
  return {
    get(key) {
      const item = kept.get(key) ?? build(key);
      if (!kept.has(key)) parent.add(item.group);
      // The one asked for last goes to the end, so the first is the stalest.
      kept.delete(key);
      kept.set(key, item);
      while (kept.size > limit) {
        const [oldKey, old] = kept.entries().next().value;
        kept.delete(oldKey);
        parent.remove(old.group);
        disposeTree(old.group);
      }
      for (const other of kept.values()) other.group.visible = other === item;
      return item;
    },
  };
}
