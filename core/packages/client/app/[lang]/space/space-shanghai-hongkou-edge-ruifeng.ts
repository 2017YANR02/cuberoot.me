import { IcosahedronGeometry } from 'three';
import { between, block, length, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial, tree } from './space-shanghai-planting';

// Ruifeng, Qinhuangdao Road. The overhead photograph 5-240Z2140519 at
// https://www.fanghuitong.net/loupan/1467.html shows a light curved drive,
// trees tight to the north lobe, a clear approach at the waist and a
// second line of planting outside the drive. Widths and trees are estimates
// measured against the 8.54 m east window bay of the existing podium.
const way = 307911305;

export const ruifengEdge: ShanghaiSite = {
  key: 'ruifengEastGarden',
  ways: [],
  requires: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Ruifeng east garden', [1188, 50], lots, material);
    const arc = outline(way).slice(7, 18);
    if (arc.length !== 11 || Math.abs(length(arc[3], arc[4]) - 8.538) > .01) {
      throw new Error('Recheck Ruifeng podium and drive alignment');
    }
    const granite = finish('flamed granite', 0xb6b1a7, .02, .84);
    const kerb = finish('pale edging', 0xd0cac0, .04, .72);
    const joint = finish('dark paving joints', 0x787671, .02, .81);
    const grass = finish('ground cover', 0x5f773c, .01, .93);
    const shade = finish('lower hedge', 0x395633, .01, .87);
    const tips = finish('sunlit shoots', 0x698542, .01, .91);
    const bark = finish('trunks', 0x615344, .01, .86);
    const leaves = plantMaterial(finish('tree crowns', 0x627747, .01, .92));

    // Fractional survey stations interpolate along the mitred offsets.
    const at = (s: number, d: number): Point => {
      const i = Math.min(arc.length - 2, Math.floor(s));
      return between(offsetPoint(arc, i, -d), offsetPoint(arc, i + 1, -d), s - i);
    };
    function run(a: number, b: number, d: number): Plan {
      const points = [at(a, d)];
      for (let s = Math.floor(a) + 1; s < b; s++) points.push(at(s, d));
      points.push(at(b, d));
      return points;
    }
    const strip = (a: number, b: number, lo: number, hi: number) =>
      [...run(a, b, lo), ...run(a, b, hi).reverse()];

    // At world Y -1.002 the city ground lies 352 mm below the tower datum.
    // The continuous apron also closes the old gap under the window stack.
    g.extrude({ points: strip(0, 10, -.093, 13.65) }, -.41, .426, granite);
    for (const [d, width] of [[.94, .158], [5.96, .206], [13.08, .14]]) {
      g.extrude({ points: strip(.01, 9.99, d, d + width) }, -.022, .045, joint);
    }
    for (let i = 1; i < 40; i++) {
      const s = i / 4;
      for (const [lo, hi] of [[1.11, 5.946], [6.18, 13.064]]) {
        g.extrude({ points: strip(s - .0017, s + .0017, lo, hi) }, -.015, .036, joint);
      }
    }

    function garden(a: number, b: number, lo: number, hi: number, count: number) {
      const rim = (inset: number): Plan => {
        const u = a + inset / 8, v = b - inset / 8;
        const l = lo + inset, r = hi - inset;
        return [
          ...run(u + .09, v - .09, l), at(v, l + .67), at(v, r - .67),
          ...run(u + .09, v - .09, r).reverse(), at(u, r - .67), at(u, l + .67),
        ];
      };
      g.extrude({ points: rim(0) }, -.427, .608, kerb);
      g.extrude({ points: rim(.157) }, .129, .079, grass);
      // Keep the inner crowns off the projecting window sills.
      const inner = lo < 2;
      const row = (lo + hi) / 2 + (inner ? .46 : 0);
      for (let j = 0; j < count; j++) {
        const s = a + (b - a) * (j + .5) / count;
        const [x, z] = at(s, row + .26 * Math.sin(7 * s));
        tree(g, [x, .142, z], 5.81 + .83 * Math.cos(9 * s),
          (inner ? 1.53 : 1.89) + .236 * Math.sin(12 * s), bark, leaves);
      }
      const n = Math.ceil((b - a) * 9);
      for (let j = 0; j < n; j++) {
        const s = a + .13 + (b - a - .26) * (j + .5) / n;
        const [x, z] = at(s, lo + 1.14 + .28 * Math.cos(14 * s));
        const h = .414 + .119 * Math.sin(18 * s);
        const crown = new IcosahedronGeometry(1).rotateY(22 * s).scale(.81, h, .826);
        g.add(crown, j % 4 === 1 ? tips : shade, [x, .171 + h * .46, z]);
      }
    }
    garden(.52, 4.14, 1.51, 5.56, 5);
    garden(6.47, 8.93, 1.67, 5.41, 3);
    garden(.16, 2.87, 12.41, 17.76, 4);
    garden(5.47, 9.84, 12.63, 18.58, 4);
    return group();
  },
};
