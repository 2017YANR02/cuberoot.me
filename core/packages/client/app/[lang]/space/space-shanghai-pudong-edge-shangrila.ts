import { block, localFace, panel, planPoint, wall, type Plan } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { hotelDatum, hotelSite } from './space-shanghai-river-wing';
import { riverDoors, riverHeading } from './space-shanghai-shangri-lobby-plan';

// Glass revolving doors between polished stone piers in the arrival photo:
// https://www.shangri-la.com/shanghai/pudongshangrila/about/map-directions/
// The three heads and two fixed rotor frames are in hotelEntrances().
// The central breakout and its glass returns are already in arrival().
// Estimate the glazing beads and transom depths from the existing 2.62 m hoods.
export const shangrilaEdge: ShanghaiSite = {
  key: 'shangrilaEdge', ways: [], requires: [964446762],
  build(lots, material) {
    const { g, finish, group } = block('Shangri-La arrival door wings', hotelDatum, lots, material);
    const bronze = finish('bronze head channels', 0x755342, .53, .31, .17);
    const gold = finish('satin brass rails', 0xd5ac68, .55, .27, .38);
    const seal = finish('dark glazing shoes', 0x413433, .22, .43, .088);
    const glass = regentGlass(finish('revolving clear leaves', 0xcbd7d5, .11, .19, .001));
    const light = finish('diffused fascia wash', 0xffe1ac, .09, .41, .81);
    const axis = 22.52 + .45;
    const face = localFace(...planPoint(hotelSite, axis, riverDoors.v), riverHeading - Math.PI / 2);

    for (const centre of [-4.6, 0, 4.6]) {
      // Follow the front six facets of the original 24-sided hood. The
      // collar seats on the hood at 3.5785 and returns to the sign rail.
      const arc = (r: number, inset: number): Plan => Array.from({ length: 7 }, (_, i) => {
        // Recess the ends of adjoining bands to separate their cut faces.
        const a = (i - 3) * (Math.PI / 12 - inset / 3);
        return planPoint(face, centre + r * Math.sin(a), r * Math.cos(a));
      });
      const band = (inner: number, outer: number, y: number, h: number, mat: typeof bronze, inset = 0) =>
        g.extrude({ points: [...arc(outer, inset), ...arc(inner, inset).reverse()] }, y, h, mat);
      band(1.119, 1.291, 3.57, .071, bronze);
      band(1.142, 1.27, 3.635, .024, gold, .004);
      band(1.178, 1.222, 3.652, .209, seal, .008);
      band(1.218, 1.237, 3.691, .087, light, .012);
      band(1.132, 1.258, 3.856, .036, gold, .004);
      band(1.105, 1.206, 3.889, .045, bronze);
      for (let i = -3; i <= 3; i++) {
        const a = i * Math.PI / 12;
        const post = localFace(...planPoint(face, centre + 1.213 * Math.sin(a), 1.213 * Math.cos(a)),
          riverHeading - Math.PI / 2 - a);
        panel(g, post, [.042, .212, .064], [0, 3.757, 0], bronze);
      }
      if (!centre) continue;

      // The outer drum has fixed curved glass and three radial steel
      // rails. Fit a single leaf to each rail, trimming the rear leaf at
      // the existing lobby screen and the inner leaf at the stone pier.
      for (let i = 0; i < 3; i++) {
        const a = i * Math.PI * 2 / 3 + .174;
        const leaf = localFace(...planPoint(face, centre, 0), riverHeading - Math.PI / 2 + a);
        const rear = (axis - riverDoors.u - .035) / -Math.sin(a);
        const end = i === 2 ? rear : centre < 0 && i === 0 ? .945 : 1.16;
        const start = .099, span = end - start, mid = (end + start) / 2;
        wall(g, [planPoint(leaf, start), planPoint(leaf, end)], .472, 3.181, glass, undefined, false);
        panel(g, leaf, [span, .096, .049], [mid, .443, 0], bronze);
        panel(g, leaf, [span - .008, .041, .053], [mid, .487, 0], gold);
        panel(g, leaf, [span, .082, .046], [mid, 3.201, 0], bronze);
        panel(g, leaf, [.032, 2.738, .037], [end - .012, 1.831, 0], seal);
        for (const sign of [-1, 1]) {
          panel(g, leaf, [span, .026, .018], [mid, 1.41, sign * .033], gold);
        }
      }

      // Segmented brass waist rails follow the sixteen chords of the
      // fixed front pane, ending at the existing quadrant stiles.
      for (let i = 4; i < 12; i++) {
        const at = (j: number, r: number, y: number) =>
          face(centre + r * Math.cos(j * Math.PI / 16), y, r * Math.sin(j * Math.PI / 16));
        for (const [r, y, size, mat] of [[1.21, 1.145, .056, bronze], [1.24, 1.153, .031, gold]] as const) {
          g.beam(at(i, r, y), at(i + 1, r, y), size, mat);
        }
      }
    }
    return group();
  },
};
