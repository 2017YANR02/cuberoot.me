import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';

// Procedural customsHouse only. The Blender building already contains
// the four fluted shafts from refine_bund_frontages.py. In this frame
// the river is in the negative Z direction.
export function customsColumns(g: CityGeometry, stone: THREE.Material, trim: THREE.Material) {
  const sides = 20, samples = 6;
  const levels = [0, .015, .04, .12, .32, .65, .90, .97, .99, 1];
  const vertices: number[] = [], uv: number[] = [], indices: number[] = [];
  // Separate the channels at the arrises to keep a crisp edge between
  // the smoothly shaded concave cuts.
  for (let k = 0; k < sides; k++) {
    for (const t of levels) {
      const bulge = .025 * Math.sin(t * Math.PI);
      const depth = .058 * Math.min(1, t / .035, (1 - t) / .035);
      for (let j = 0; j <= samples; j++) {
        const u = (k + j / samples) / sides, a = u * Math.PI * 2;
        const valley = (.5 - .5 * Math.cos(j * 2 * Math.PI / samples)) ** .6;
        const r = .59 - .07 * t + bulge - depth * valley;
        const n = vertices.length / 3;
        vertices.push(Math.sin(a) * r, .38 + 5.37 * t, Math.cos(a) * r);
        uv.push(u, t);
        if (j && t) {
          const prev = n - samples - 1;
          indices.push(prev - 1, prev, n, prev - 1, n, n - 1);
        }
      }
    }
  }
  const shaft = new THREE.BufferGeometry();
  shaft.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  shaft.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  shaft.setIndex(indices);
  shaft.computeVertexNormals();
  const turned = (profile: number[][]) => new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)), 64);
  for (const x of [-6, -2, 2, 6]) {
    g.add(shaft.clone(), trim, [x, 0, -.94]);
    g.add(turned([[.69, .25], [.69, .39], [.59, .45], [.51, .451]]), trim, [x, 0, -.94]);
    g.add(turned([[.512, 5.69], [.59, 5.82], [.74, 5.96]]), trim, [x, 0, -.94]);
    g.box([1.55, .17, 1.55], [x, 6.04, -.94], trim);
  }
  shaft.dispose();
  g.box([20.9, .355, 1.5], [0, 6.285, -.92], stone);
}
