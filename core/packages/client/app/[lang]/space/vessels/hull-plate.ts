import * as THREE from 'three';
import { mesh, type XYZ } from './kit';

// Rows run forward to aft. Across a row, run from the centreline up the
// starboard side. Keep shared vertices within a plate for smooth normals.
export function plate(
  group: THREE.Group, paint: THREE.Material, rows: XYZ[][], reverse = false,
) {
  const w = rows[0].length;
  const pos: number[] = [], index: number[] = [];
  for (let i = 0; i < rows.length; i++) for (let j = 0; j < w; j++) {
    pos.push(...rows[i][j]);
    if (!i || !j) continue;
    const d = i * w + j, a = d - w - 1, b = a + 1, c = d - 1;
    if (reverse) index.push(a, c, b, b, c, d);
    else index.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  mesh(group, paint, geo);
}
