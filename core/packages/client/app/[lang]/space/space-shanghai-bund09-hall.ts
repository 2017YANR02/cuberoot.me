import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { entranceArcade, southDivider } from './space-shanghai-bund09-arcade';
import { bays, galleryCeiling, service, xs, zs } from './space-shanghai-bund09-ceiling';
import { inlays } from './space-shanghai-bund09-tiles';
import type { Point } from './space-shanghai-block';
import type { Exhibition } from './space-shanghai-bund09-kit';

function windowGallery(k: Exhibition) {
  const { m, place, trim, pane, panel, arch } = k;
  for (const s of both) {
    // Match the exact plane cut from the sandstone shop windows, retaining
    // their original stone reveals, curved fanlights and bronze lattice.
    for (const [u, radius, rise] of [[3.437, 1.041, 1.127], [8.037, 1.541, 1.262]]) {
      const x = s * u;
      pane(x, (.605 + 2.565 + rise) / 2 - .14, -.284, 2 * radius + .094, 2.565 + rise - .605 + .084);
      trim(m.granite, x, .404, -.415, radius * 2 + .28, .115, .212);
      trim(m.walnut, x, .316, -.385, radius * 2 + .211, .088, .109);
      trim(m.gold, x, .352, -.452, radius * 2 + .188, .009, .033);
      for (const t of both) {
        trim(m.walnut, x + (radius + .036) * t, 1.433, -.368, .092, 1.984, .058);
        trim(m.bronze, x + (radius + .082) * t, 1.435, -.399, .017, 1.98, .018);
      }
      arch(m.walnut, x, 2.425, -.417, radius - .011, .097, .092, rise - .008);
      arch(m.gold, x, 2.425, -.422, radius + .056, .012, .022, rise + .059);
    }
    // Inner faces of the leaves revolve about the same pins as the bronze
    // work on the exterior. There is no pane across the walking opening.
    place(s * .687, 0, -1.163, s * 1.557, () => pane(-.339 * s, 1.011, .01, .552, 1.578));
    trim(m.walnut, s * 1.123, 1.233, -1.133, .223, 2.468, .063);
    trim(m.gold, s * 1.205, 1.233, -1.164, .021, 2.472, .027);
    // A solid return between the existing deep entrance and the window.
    panel(m.washed, s * 1.458, 1.839, -.715, .441, 3.69, .884);
    trim(m.shale, s * 1.459, .092, -.714, .476, .203, .929);
  }
  arch(m.walnut, 0, 2.419, -1.173, .996, .217, .082);
  arch(m.gold, 0, 2.419, -1.185, 1.147, .026, .047);
  trim(m.wenge, 0, 2.223, -1.156, 1.976, .368, .014);
  // The fanlight follows the original radial bars. Its semicircular pane
  // ends at the transom, above the opening and well behind the bronze.
  k.add(m.glass, new THREE.CircleGeometry(1.007, 28, 0, pi), 0, 2.419, -1.113);
  trim(m.shale, 0, -.01, -.668, 1.926, .018, .846);
}

function floor(k: Exhibition) {
  const { add, m, trim } = k;
  // The original slab is left untouched, 16 mm below this marble skin.
  const cover = (a: number, b: number, lo: number, hi: number) =>
    add(m.shell, new THREE.PlaneGeometry(b - a, hi - lo, Math.ceil((b - a) * 2), Math.ceil((hi - lo) * 2))
      .rotateX(-pi / 2), (a + b) / 2, 0, (hi + lo) / 2);
  cover(xs[0] - .033, xs[5] + .043, service - .039, -.346);
  cover(xs[0] - .033, xs[3] + .063, zs[0] - .031, service - .039);
  trim(m.shale, 0, -.004, -.268, 1.944, .011, .227);
  const inlay = inlays(k);
  const border = (x: number, z: number, w: number, d: number) => {
    for (const [mat, gap, thickness] of [[m.wenge, 0, .034], [m.bronze, .079, .073], [m.wenge, .197, .034]] as const) {
      const a = w - 2 * gap, b = d - 2 * gap;
      for (const s of both) {
        inlay.floor(mat, x, z + s * (b - thickness) / 2, a, thickness, .0021);
        inlay.floor(mat, x + s * (a - thickness) / 2, z, thickness, b - thickness * 2, .0021);
      }
    }
  };
  bays((x, z, w, d, row) => {
    border(x, row === 3 ? z - .05 : z, w - .61, d - (row === 3 ? .74 : .622));
  });
  for (const s of both) border(s * 5.968, -1.291, 7.743, 1.457);
  inlay.flush();
}

function column(k: Exhibition, x: number, z: number) {
  const { m, slab, trim } = k;
  k.place(x, 0, z, 0, () => {
    const a = .247, b = .187;
    const perimeter: Point[] = [[a, b], [b, a], [-b, a], [-a, b], [-a, -b], [-b, -a], [b, -a], [a, -b]];
    trim(m.granite, 0, .101, 0, .593, .206, .593);
    trim(m.wenge, 0, .214, 0, .474, .024, .474);
    slab(m.granite, perimeter, .224, 3.506);
    slab(m.bronze, perimeter.map(([u, v]) => [u * .983, v * .983] as Point), 3.729, .206);
  });
}

function perimeter(k: Exhibition) {
  const { panel, trim, m } = k;
  southDivider(k);
  const rear = (from: number, to: number, z: number) => {
    const x = (from + to) / 2, w = to - from;
    panel(m.plaster, x, 2.104, z - .089, w, 4.226, .178);
    trim(m.wenge, x, .091, z + .011, w, .191, .046);
  };
  const side = (x: number, left: number, right: number) => {
    const z = (left + right) / 2, d = right - left;
    panel(m.plaster, x + .093, 2.096, z, .186, 4.223, d);
    trim(m.wenge, x - .009, .09, z, .038, .196, d);
  };
  rear(xs[0] - .03, xs[3] + .034, zs[0]);
  side(xs[3], zs[0] - .011, service);
  rear(xs[3], xs[5] + .076, service);
  side(xs[5], service - .022, -.31);
}

export function galleryHall(k: Exhibition) {
  windowGallery(k);
  entranceArcade(k);
  perimeter(k);
  floor(k);
  for (const x of xs.slice(1, 5)) {
    column(k, x, zs[3] - .086);
    column(k, x, zs[2]);
    if (x <= xs[3]) column(k, x, zs[1]);
  }
  galleryCeiling(k);
}
