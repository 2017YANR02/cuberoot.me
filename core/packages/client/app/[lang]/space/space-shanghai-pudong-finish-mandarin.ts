import * as THREE from 'three';
import { block, onFace, panel, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { lobby, north, project, soffit } from './space-shanghai-mandarin-entry-frame';
import hotels from './space-shanghai-north-hotels.json';

// The suspended porch, its five ties and the glazing grid are already in
// mandarinEntry. See https://cdn.jakartapotato.com/MandarinOrientalPudong/A_Entrance2.jpg
// for the structure. Connection sizes are estimates from its 83 mm pins,
// 246 mm front beam and 47 mm intermediate rails.
export const mandarinFinish: ShanghaiSite = {
  key: 'mandarinFinish',
  ways: [],
  requires: hotels.mandarin.ways,
  build(lots, material) {
    const { g, finish, group } = block('Mandarin north porch connections',
      hotels.mandarin.anchor as Point, lots, material);
    const steel = finish('folded steel shoes', 0x505b62, .49, .36, .062);
    const nickel = finish('satin nickel fasteners', 0xbfc4c3, .58, .28, .089);
    const washer = finish('black retaining rings', 0x28272b, .29, .43, .031);
    const edge = 8.46;
    const bolt = () => new THREE.CylinderGeometry(.027, .027, .022, 6);
    for (let i = 10; i <= 26; i++) {
      const [x, back] = project(north, lobby[i]);
      if (i % 4 === 2) {
        // The upper and lower forks are on different axes in plan.
        const [u, d] = project(north, soffit[i]);
        for (const side of [-1, 1]) {
          for (const [s, h, v] of [[u, 9.736, d + .21], [x, 4.839, edge - .195]]) {
            const ring = new THREE.CylinderGeometry(.066, .066, .03, 10);
            onFace(g, north, ring.rotateZ(Math.PI / 2).translate(s + side * .113, h, v), washer);
            const nut = new THREE.CylinderGeometry(.05, .05, .03, 6);
            onFace(g, north, nut.rotateZ(Math.PI / 2).translate(s + side * .14, h, v), nickel);
          }
          // Paired straps turn under the beam and stop short of its central seam.
          const a = x + side * .116;
          panel(g, north, [.088, .03, .279], [a, 4.711, edge + .012], steel);
          panel(g, north, [.088, .349, .026], [a, 4.544, edge + .134], steel);
          panel(g, north, [.088, .028, .28], [a, 4.37, edge + .009], steel);
          onFace(g, north, bolt().rotateX(Math.PI / 2).translate(a, 4.551, edge + .156), nickel);
          onFace(g, north, bolt().translate(a, 4.347, edge - .044), nickel);
        }
      } else {
        // Saddle the secondary bars below each transverse glazing joint.
        // Keep the deeper primary bars and their recessed lights unobstructed.
        for (const t of [.25, .5, .75]) {
          const y = 4.449 + .072 * t, v = back * (1 - t) + edge * t;
          const shape = new THREE.Shape([
            [-.089, -.07], [.089, -.07], [.089, .045], [.064, .045],
            [.064, -.042], [-.064, -.042], [-.064, .045], [-.089, .045],
          ].map(([a, b]) => new THREE.Vector2(a, b)));
          const shoe = new THREE.ExtrudeGeometry(shape, { depth: .05, bevelEnabled: false });
          onFace(g, north, shoe.translate(x, y, v - .025), steel);
          onFace(g, north, bolt().translate(x, y - .079, v), nickel);
        }
      }
    }
    return group();
  },
};
