import * as THREE from 'three';

// Puffy five-point star, used for collected stars and the dizzy stars.
export function makeStarGeometry(outer = 0.5, inner = 0.24, depth = 0.12) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.6,
    bevelSize: outer * 0.12,
    bevelSegments: 3,
    curveSegments: 4,
  });
  geometry.center();
  return geometry;
}

// Lumpy space rock: an icosphere pushed in and out by a fixed wave pattern, flat shaded.
export function makeRockGeometry(radius) {
  const geometry = new THREE.IcosahedronGeometry(radius, 1);
  const position = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    const k = 1 / radius;
    const bump = 1 + 0.2 * Math.sin(v.x * k * 3.1 + v.y * k * 1.7) * Math.cos(v.z * k * 2.6 - v.y * k * 1.2);
    v.multiplyScalar(bump);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Smooth surface of revolution around y from [radius, y] pairs.
export function makeLathe(points, segments, detail = 24) {
  const curve = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y)));
  return new THREE.LatheGeometry(curve.getPoints(detail), segments);
}
