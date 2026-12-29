import { DoubleSide, ShapeGeometry, type Material } from 'three';
import { block, localFace, planPoint, ribbon, type Plan } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import { reflectivePool } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { angle, grade, origin, roof, rounded, signs } from './space-shanghai-qiantan-center-kit';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// High by Light & Salt occupies the office crown. The garden's linear pool
// and ferns are described in the opening coverage and a later site visit.
// https://www.neosspace.com/high
// https://www.sohu.com/a/516625288_121119309
// https://www.sohu.com/a/675502661_121124628
export const southCenterDetail: ShanghaiSite = {
  key: 'qiantanCenterSkyRill',
  ways: [],
  requires: [1540167631],
  build(lots, material) {
    const { g, finish, group } = block('Qiantan Center sky garden rill', origin, lots, material);
    const stone = finish('ivory coping', 0xe8e5d8, .09, .41, .128);
    const light = finish('recessed toe light', 0xffdba5, .025, .36, .78);
    const water = reflectivePool(finish('reflecting pool', 0x305c60, .18, .174, .012));
    const loam = finish('planting pockets', 0x443a29, .01, .9, .028);
    const leaf = finish('fern fronds', 0x5c843c, .015, .77, .114);
    leaf.side = DoubleSide;

    // Fit a single estimated trough between the two existing north planters.
    // Keep the full 1.547 m pot radii and 175 mm clearance at each end.
    // The outer walk and the crescent sedge bed run farther north.
    const west = .204, east = 10.785;
    const width = east - west - 2 * (1.547 + .175);
    const frame = localFace(0, 0, angle);
    const [x, z] = planPoint(frame, (west + east) / 2, -17.31);
    const face = localFace(x, z, angle);
    const floor = roof + grade;
    const point = (u: number, h: number, d: number) => face(u, floor + h, d);
    const contour = (u: number, w: number, d: number, r: number): Plan =>
      rounded(u, 0, w, d, r, 4).map(([a, b]) => planPoint(face, a, b));
    const ring = (path: Plan, h: number): Vec3[] =>
      [...path, path[0]].map(([a, b]) => [a, floor + h, b]);
    function cap(m: Material, path: Plan, h: number, holes: Plan[] = []) {
      const shape = shanghaiShape({ points: path, holes });
      g.add(new ShapeGeometry(shape).rotateX(-Math.PI / 2), m, [0, floor + h, 0]);
    }

    // A tucked-in plinth, a sloped shoulder and a chamfered rim. The water
    // and planting occupy actual recesses, 57 and 39 mm below the coping.
    const base = contour(0, width - .18, 1.45, .206);
    const side = contour(0, width, 1.63, .296);
    const rim = contour(0, width - .042, 1.588, .275);
    const pool = contour(0, width - 1.56, 1.326, .188);
    const pockets = signs.map(s => contour(s * (width / 2 - .422), .486, 1.161, .202));
    ribbon(g, ring(base, 0), ring(base, .064), stone);
    ribbon(g, ring(base, .064), ring(base, .087), light);
    ribbon(g, ring(base, .087), ring(side, .131), stone);
    ribbon(g, ring(side, .131), ring(side, .297), stone);
    ribbon(g, ring(side, .297), ring(rim, .318), stone);
    cap(stone, rim, .318, [pool, ...pockets]);
    ribbon(g, ring(pool, .318), ring(pool, .261), stone);
    cap(water, pool, .261);

    const ferns = new Members(g, leaf);
    for (const [i, pocket] of pockets.entries()) {
      ribbon(g, ring(pocket, .318), ring(pocket, .279), stone);
      cap(loam, pocket, .279);
      const u = signs[i] * (width / 2 - .422);
      for (const d of [-.34, 0, .34]) for (let j = 0; j < 6; j++) {
        const a = j * Math.PI / 3 + 1.28 * d + i;
        const c = Math.cos(a), s = Math.sin(a);
        const reach = .31 + .091 * Math.cos(j * 2.61 + d);
        const rise = .49 + .14 * Math.sin(j * 1.73 + i + d);
        const blade = (t: number, offset: number) => point(
          u + c * reach * t - s * offset,
          .279 + rise * t * (2.07 - 1.39 * t),
          d + s * reach * t + c * offset,
        );
        // Separate pinnae along a bowed central strip taper at the tip.
        for (let k = 0; k < 5; k++) {
          const t = k / 5, next = t + .2;
          ferns.quad(blade(t, -.007), blade(t, .007), blade(next, .007), blade(next, -.007));
          const span = .071 * Math.sin((t + .14) * Math.PI);
          for (const sign of signs)
            ferns.triangle(blade(t, sign * .007), blade(t + .154, sign * .007), blade(next, sign * span));
        }
      }
    }
    ferns.flush();
    return group();
  },
};
