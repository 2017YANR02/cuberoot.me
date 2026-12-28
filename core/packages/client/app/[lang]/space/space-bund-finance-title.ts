import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';

// Ink on brass or printed laminated glass. Thin flat text avoids an
// extruded bevel that would be deeper than the plate carrying it.
export function financeTitle(font: Font, text: string, width: number, height: number) {
  const geo = new THREE.ShapeGeometry(font.generateShapes(text, 1), 3);
  geo.computeBoundingBox();
  const size = geo.boundingBox!.getSize(new THREE.Vector3());
  const scale = Math.min(width / size.x, height / size.y);
  geo.center().scale(scale, scale, 1);
  // Omit collinear samples in straight runs before the sub-millimetre
  // face is tilted and welded in the authoring exporter.
  const p = geo.getAttribute('position'), ids = geo.index!.array, keep: number[] = [];
  for (let i = 0; i < ids.length; i += 3) {
    const a = ids[i], b = ids[i + 1], c = ids[i + 2];
    const area = (p.getX(b) - p.getX(a)) * (p.getY(c) - p.getY(a))
      - (p.getY(b) - p.getY(a)) * (p.getX(c) - p.getX(a));
    const longest = Math.max(...[a, b, c].map((id, j) => {
      const next = ids[i + (j + 1) % 3];
      return Math.hypot(p.getX(id) - p.getX(next), p.getY(id) - p.getY(next));
    }));
    // A thin triangle can be long enough to pass an absolute area
    // threshold and still invert after welding. Bound the altitude.
    if (area > 1.5e-5 * longest) keep.push(a, b, c);
  }
  geo.setIndex(keep);
  return geo;
}
