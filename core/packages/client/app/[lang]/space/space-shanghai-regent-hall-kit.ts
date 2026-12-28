import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { floorY } from './space-bund-regent-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { both, pi, studio } from './space-bund-regent-interiors-kit';
import { removeCollinearCaps, type block } from './space-shanghai-block';
import type { Vec3 } from './space-state';

// Guest tower, one storey below the penthouse. Y is relative to this finish
// until the parts enter the common Regent frame. +Z points to the river.
export const level = floorY(8);
export type GuestLevel = 5 | 13;
export const passage = {
  west: -8.096, east: 11.19,
  north: -5.145, south: -3.485,
  room: -2.9, ceiling: 2.635,
};
export const landing = {
  sill: -2.844, pier: -2.422, wall: .57, window: -11.425,
  middle: -8.335, throat: -5.43, ceiling: 2.774,
};

export type Hall = ReturnType<typeof hallKit>;
type Material = THREE.Material;

export function hallKit(site: ReturnType<typeof block>, font: Font) {
  const k = studio(site);
  const { add, disc, turn, rod, box, place } = k;
  const m = {
    ...k.m,
    umber: regentFinish(site.finish('Patinated door pulls', 0x4b3b31, .47, .36, .245), 'metal'),
    runner: regentFinish(site.finish('Aubergine runner', 0x594f5b, .014, .93, .32), 'rings'),
    exit: regentFinish(site.finish('Exit lights', 0x40e1ae, .04, .29, .68), 'shade'),
    blue: regentFinish(site.finish('Cobalt glass', 0x304784, .18, .29, .4), 'solid'),
    reed: regentFinish(site.finish('Reeded ivory', 0xeadebc, .04, .52, .42), 'frost'),
    gauze: regentFinish(site.finish('Window gauze', 0xdce2e4, .025, .74, .62), 'linen'),
  };

  // Keep hidden faces and small profiles simple. Only large faces that
  // actually receive light need the denser sampling used for the UV bake.
  function bar(mat: Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    add(mat, new THREE.BoxGeometry(w, h, d), x, y, z);
  }
  function plane(mat: Material, x: number, y: number, z: number, w: number, h: number,
    facing: 'up' | 'down' | 'front' | 'back' = 'front', pitch = .227) {
    const surface = new THREE.PlaneGeometry(w, h, Math.ceil(w / pitch), Math.ceil(h / pitch));
    if (facing === 'up' || facing === 'down') surface.rotateX(facing === 'up' ? -pi / 2 : pi / 2);
    else if (facing === 'back') surface.rotateY(pi);
    add(mat, surface, x, y, z);
  }
  function dot(mat: Material, x: number, y: number, z: number, r: number, d: number, n = 12) {
    add(mat, new THREE.CylinderGeometry(r, r, d, n).rotateX(pi / 2), x, y, z);
  }
  function legend(text: string, x: number, y: number, z: number, w: number, h: number, mat = m.gold) {
    // The floor numerals are cast reliefs, not a second label texture.
    for (const ch of text) if (!font.data.glyphs[ch]) throw new Error('Missing lift glyph ' + ch);
    const geo = new THREE.ExtrudeGeometry(font.generateShapes(text, 1),
      { depth: .0035, bevelEnabled: false, curveSegments: 2 });
    removeCollinearCaps(geo);
    geo.computeBoundingBox();
    const span = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.center().scale(Math.min(w / span.x, h / span.y), h / span.y, 1);
    add(mat, geo, x, y, z);
  }
  function pin(x: number, ceiling: number, z: number) {
    disc(m.umber, x, ceiling - .005, z, .031, .01, .031, 1, 10);
    disc(m.wick, x, ceiling - .011, z, .017, .006, .017, 1, 9);
  }
  function vent(x: number, y: number, z: number, run: number, n: number) {
    bar(m.piano, x, y - .004, z, .029 * n + .013, .008, run);
    for (let i = 0; i < n; i++) {
      bar(m.bronze, x + .029 * (i - (n - 1) / 2), y - .011, z, .005, .022, run - .013);
    }
  }
  // Rounded glass lamps on folded metal pedestals. Two bent straps wrap
  // each face, leaving the glowing inner cylinder visible through the lens.
  function lantern(x: number, z: number, yaw: number) {
    place(x, 0, z, yaw, () => {
      bar(m.umber, 0, .37, 0, .301, .739, .251);
      for (const s of both) {
        bar(m.bronze, s * .147, .393, 0, .014, .785, .26);
        bar(m.gold, s * .148, .392, .13, .005, .783, .004);
      }
      bar(m.bronze, 0, .747, 0, .261, .016, .24);
      bar(m.umber, 0, .767, 0, .173, .022, .184);
      disc(m.gold, 0, .79, 0, .033, .023);
      disc(m.bronze, 0, .819, 0, .011, .046);
      disc(m.gold, 0, .843, 0, .055, .011);
      turn(m.glow, 0, .845, 0, [[.029, 0], [.045, .025], [.046, .136], [.033, .158], [.003, .161]], 1, 12);
      disc(m.wick, 0, .91, 0, .047, .016);
      add(m.glass, new RoundedBoxGeometry(.242, .292, .224, 2, .041), 0, .987, 0);
      for (const s of both) {
        const corset = (wide: number, high: number, map: (a: number, b: number) => Vec3) => {
          const points: THREE.Vector3[] = [];
          for (let q = 0; q < 4; q++) for (let i = 0; i < 4; i++) {
            const a = pi * .5 * (q + i / 3);
            points.push(new THREE.Vector3(...map(
              (q === 0 || q === 3 ? 1 : -1) * (wide - .04) + .04 * Math.cos(a),
              (q < 2 ? 1 : -1) * (high - .04) + .04 * Math.sin(a))));
          }
          const path = new THREE.CurvePath<THREE.Vector3>();
          points.forEach((p, i) => path.add(new THREE.LineCurve3(p, points[(i + 1) % points.length])));
          add(m.umber, new THREE.TubeGeometry(path, 28, .0022, 4, true));
        };
        corset(.122, .113, (a, b) => [a, .987 + s * .105, b]);
        corset(.113, .147, (a, b) => [s * .079, .987 + b, a]);
        for (const t of both) {
          rod(m.crystal, [.091 * s, .877, t * .077], [.091 * s, 1.091, t * .077], .009);
        }
      }
      box(m.gold, 0, .856, 0, .089, .008, .092);
    });
  }
  return { ...k, m, bar, plane, dot, legend, pin, vent, lantern };
}
