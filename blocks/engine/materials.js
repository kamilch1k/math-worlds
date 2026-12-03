// Shared clock for every shader that moves (leaves, plants, liquids, flag, stars).
export const uTime = { value: 0 };

function inject(source, after) {
  let out = source;
  for (const [chunk, code] of Object.entries(after)) {
    out = out.replace(`#include <${chunk}>`, `#include <${chunk}>\n${code}`);
  }
  return out;
}

/**
 * Adds GLSL to a built-in three.js material without copying its shaders.
 * vertex / fragment map a chunk name to code that runs right after that chunk.
 */
export function patchShader(material, key, { vertexHead = '', vertex = {}, fragmentHead = '', fragment = {}, uniforms = {} }) {
  material.customProgramCacheKey = () => key;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `${vertexHead}\n${inject(shader.vertexShader, vertex)}`;
    shader.fragmentShader = `${fragmentHead}\n${inject(shader.fragmentShader, fragment)}`;
  };
  return material;
}

// Instance colours also glow, so gems and sparks light up through the bloom.
export function glowByInstanceColor(material, key, strength) {
  return patchShader(material, key, {
    fragment: { emissivemap_fragment: `totalEmissiveRadiance += vColor * ${strength.toFixed(2)};` },
  });
}
