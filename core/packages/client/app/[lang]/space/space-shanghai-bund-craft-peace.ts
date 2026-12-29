import { heritageFinish } from './space-bund-heritage-finish';
import { block, localFace, ribbon } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Bund 20, upper east frontage of root/147/4. Corner scrolls under the
// copper folds are visible beside the Bank of China in the oblique views.
// Fold heights follow design/space/references/peace-crown.md. The night
// view from Pudong guides the lit courses, with relief and intensity estimated.
// https://img.pconline.com.cn/images/upload/upc/tx/itbbs/2206/07/c2/316675927_1654564938019.jpg
export const peaceHotelCraft: ShanghaiSite = {
  key: 'peaceHotelCraft', ways: [], requires: ['relation/2376366'],
  build(lots, material) {
    const { g, finish, group } = block('Sassoon House upper cornices', [-1328, 1367], lots, material);
    g.group.position.y = 0;
    const stone = heritageFinish(finish('recessed stone', 0xb09e82, .03, .81, .072), 'granite');
    const lip = heritageFinish(finish('carved edges', 0xd5c1a0, .037, .74, .12), 'trim');
    const lens = finish('warm recessed lenses', 0xffcf89, .06, .39, 1.64);

    // The original 23.052 m square apron has a copper post at 10.60 m,
    // a stone half-round reaching 10.80 m and a folded edge at Y=59.72.
    // Estimate the carved returns inside that gap, with one mitred corner
    // per hip. Both ends of the profile run back into the copper skin.
    for (let side = 0; side < 4; side++) {
      const face = localFace(0, 0, side * Math.PI / 2);
      const corner = (y: number, r: number) => [
        face(10.85, y, 11.42), face(10.85, y, r - .045), face(10.895, y, r),
        face(r - .088, y, r), face(r, y, r - .088),
        face(r, y, 10.895), face(r - .045, y, 10.85), face(11.42, y, 10.85),
      ];
      let course = corner(58.25, 11.51);
      for (const [y, r, surface] of [
        [58.316, 11.954, stone], [58.417, 11.954, lip], [58.472, 11.873, lip],
        [59.35, 11.873, stone], [59.417, 11.925, lip], [59.48, 11.925, lip],
        [59.563, 11.51, stone],
      ] as const) {
        const next = corner(y, r);
        ribbon(g, next, course, surface);
        course = next;
      }

      // A tapered ridge on each cheek. Reverse the sample order on the
      // opposite hand so both reliefs face outwards in the exported mesh.
      for (const hand of [-1, 1]) {
        const scroll = (edge: number) => Array.from({ length: 29 }, (_, i) => {
          const t = hand > 0 ? i / 28 : 1 - i / 28;
          const angle = Math.PI * (.25 + 3.25 * t);
          const radius = .384 - .332 * t + edge * (.054 - .031 * t);
          const depth = edge === 0 && i > 0 && i < 28 ? 11.964 : 11.865;
          return face(hand * (11.32 + radius * Math.cos(angle)), 58.923 + radius * Math.sin(angle), depth);
        });
        const ridge = scroll(0);
        ribbon(g, scroll(-1), ridge, lip);
        ribbon(g, ridge, scroll(1), lip);
      }
    }

    // Follow the actual mouldings in refine_bund_frontages.py. The two
    // shoulder courses stop at either side of the recessed arched window.
    // Only the small reveal catches the night light. Keep all six spots.
    const east = localFace(0, 0, -Math.PI / 2);
    function moulding(left: number, right: number, y: number, front: number, halfHeight: number) {
      const path = (v: number, out: number) => [
        east(left + .034, y + v, front - .225),
        east(left - out, y + v, front - .185), east(left - out, y + v, front + out),
        east(right + out, y + v, front + out), east(right + out, y + v, front - .185),
        east(right - .034, y + v, front - .225),
      ];
      let course = path(-halfHeight, -.018);
      for (const [v, out, surface] of [
        [-halfHeight + .018, .073, lip], [-halfHeight + .036, .073, lip],
        [-halfHeight + .049, .04, stone], [halfHeight - .049, .04, lens],
        [halfHeight - .036, .092, stone], [halfHeight - .012, .092, lip],
        [halfHeight, -.018, lip],
      ] as const) {
        const next = path(v, out);
        ribbon(g, next, course, surface);
        course = next;
      }
    }
    for (const [left, right] of [[-12.81, -3.29], [3.29, 12.81]]) {
      moulding(left, right, 50.55, 13.55, .077);
      moulding(left, right, 53.13, 13.85, .12);
    }
    moulding(-11.75, 11.75, 57.3, 12.4, .115);
    return group();
  },
};

// East elevation below the copper roof. The arch, solid parapet and five
// support axes follow refine_bund_frontages.py and shanghai-landmarks.md §6.
// Moulding sections are estimates from the stepped outline, not survey data.
// https://4travel.jp/travelogue/10030731
export const peace26: ShanghaiSite = {
  key: 'peace26', ways: [], requires: ['relation/2376366'],
  build(lots, material) {
    const { g, finish, group } = block('Sassoon House east balcony', [-1328, 1367], lots, material);
    g.group.position.y = 0;
    const east = localFace(0, 0, -Math.PI / 2);
    const stone = heritageFinish(finish('granite hollows', 0xa19076, .03, .82, .052), 'granite');
    const lip = heritageFinish(finish('dressed sandstone', 0xcab79a, .03, .74, .11), 'trim');

    // Match the 32 sectors of the 3.90 m opening. Return the soffit into
    // the glass bed at 11.20 m to close the slivers behind the old lining.
    const arch = (r: number, d: number) => [
      east(r, 47.86, d),
      ...Array.from({ length: 33 }, (_, i) => {
        const a = Math.PI * i / 32;
        return east(r * Math.cos(a), 50.45 + r * Math.sin(a), d);
      }),
      east(-r, 47.86, d),
    ];
    let inner = arch(1.926, 11.19);
    for (const [radius, front, surface] of [
      [1.926, 11.901, stone], [1.964, 11.949, lip], [2.05, 11.949, lip],
      [2.092, 12.013, lip], [2.162, 12.013, lip],
      [2.194, 11.938, stone], [2.287, 11.938, stone], [2.331, 12.074, lip],
      [2.412, 12.074, lip], [2.45, 12.026, lip], [2.45, 11.44, stone],
    ] as const) {
      const outer = arch(radius, front);
      ribbon(g, inner, outer, surface);
      inner = outer;
    }

    function course(u: number, half: number, y: number, front: number, back: number) {
      return [east(u - half, y, back), east(u - half, y, front),
        east(u + half, y, front), east(u + half, y, back), east(u - half, y, back)];
    }

    // Continue the original 45 x 80 mm metal sections into the stone.
    // Keep the centre mullion and the deeper pair of transoms untouched.
    const metal = finish('dark upper window frames', 0x333935, .45, .36, .015);
    for (const u of [-1, 1]) {
      const upright = (y: number) => course(u, .0225, y, 11.34, 11.26);
      ribbon(g, upright(52.12), upright(50.965), metal);
      ribbon(g, upright(48.115), upright(48.01), metal);
    }
    for (const y of [48.95, 49.9, 50.4]) {
      const rail = (u: number) => [
        east(u, y + .0225, 11.27), east(u, y + .0225, 11.35),
        east(u, y - .0225, 11.35), east(u, y - .0225, 11.27), east(u, y + .0225, 11.27),
      ];
      ribbon(g, rail(-1.85), rail(-1.94), metal);
      ribbon(g, rail(1.94), rail(1.85), metal);
    }

    // The original supports stop 1.10 m short of the slab edge. Wrap each
    // core in a concave console, starting inside the terrace at Y=46.58.
    // Return the fascia to the wall and leave all 11 panels exposed.
    for (const u of [-2.5, -1.25, 0, 1.25, 2.5]) {
      let base = course(u, .19, 46.54, 14.82, 12.95);
      // The simpler procedural tower lacks the projecting terrace below.
      ribbon(g, [base[1], base[2]], [base[0], base[3]], stone);
      for (const [half, y, front, surface] of [
        [.19, 46.67, 14.82, lip], [.15, 46.71, 14.768, stone],
        [.15, 46.967, 14.796, stone], [.15, 47.19, 14.893, stone],
        [.15, 47.368, 15.068, stone], [.15, 47.497, 15.296, stone],
        [.15, 47.555, 15.53, stone], [.19, 47.602, 15.604, lip],
        [.19, 47.727, 15.604, lip],
      ] as const) {
        const top = course(u, half, y, front, 12.95);
        ribbon(g, top, base, surface);
        base = top;
      }
    }
    let bottom = course(0, 3.385, 47.646, 15.714, 12.91);
    ribbon(g, [bottom[1], bottom[2]], [bottom[0], bottom[3]], stone);
    for (const [half, y, front, surface] of [
      [3.487, 47.739, 15.851, lip], [3.487, 47.799, 15.851, lip],
      [3.466, 47.82, 15.826, stone], [3.466, 47.88, 15.826, stone],
      [3.517, 47.91, 15.891, lip], [3.517, 47.967, 15.891, lip],
      [3.4, 47.993, 15.741, lip],
    ] as const) {
      const top = course(0, half, y, front, 12.91);
      ribbon(g, top, bottom, surface);
      bottom = top;
    }
    ribbon(g, [bottom[0], bottom[3]], [bottom[1], bottom[2]], stone);
    return group();
  },
};
