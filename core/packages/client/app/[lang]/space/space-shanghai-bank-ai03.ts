import { block, front, length, type Plan, type Point } from './space-shanghai-block';
import { drum } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { box } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Jingbin, plot 10-2. The older avenue on the north side of Yaohua Road
// is taller and denser than the planted edge of the apartment complex.
// https://m.thepaper.cn/newsDetail_forward_20726287 (site plan)
// https://www.shzjy.com/Project/Info/10198 (garden and ground-floor views)
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214327/439048
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214328/439049
// Survey axes are OSM ways 72061887, 72061866 and 169120743, metres
// along the carriageway and signed offset from its centre line.
const anchor: Point = [-2680, 9228];
const local = ([x, z]: Point): Point => [x - anchor[0], z - anchor[1]];
const at = (x: number, y: number, z = 0): Vec3 => [x - anchor[0], y, z - anchor[1]];
const tau = Math.PI * 2;

function station(a: Point, b: Point) {
  const span = length(a, b), dx = (b[0] - a[0]) / span, dz = (b[1] - a[1]) / span;
  return (s: number, d: number): Point => [a[0] + dx * s - dz * d, a[1] + dz * s + dx * d];
}
const north = station([-2800.5, 9265.3], [-2620, 9159.6]);
const south = station([-2796.1, 9280.2], [-2614.2, 9174.8]);
const east = station([-2608.6, 9190.9], [-2574.6, 9289.7]);

export const bankAI03: ShanghaiSite = {
  key: 'bankAI03', ways: [],
  build(lots, material) {
    const { g, finish, group } = block('Yaohua Road and Jiming Road garden', anchor, lots, material);
    const m = {
      low: new Members(g, bedding(finish('Evergreen understorey', 0x244934, .012, .94, .018))),
      mid: new Members(g, bedding(finish('Camphor crowns', 0x486f39, .012, .94, .023))),
      high: new Members(g, bedding(finish('Young growth', 0x88a953, .01, .96, .031))),
      leaf: new Members(g, plantMaterial(finish('Shoots', 0xb0c384, .012, .87, .026))),
      wood: new Members(g, finish('Bark and seat slats', 0x75583a, .03, .8, .036)),
      grass: new Members(g, bedding(finish('Trimmed groundcover', 0x648045, .022, .93, .025))),
      stone: new Members(g, exteriorFinish(finish('Granite paving', 0xbcb7a7, .065, .68, .071), 'terrace')),
      iron: new Members(g, finish('Garden fittings', 0x403e35, .27, .58, .044)),
      lamp: new Members(g, finish('Warm path light', 0xffcf8e, .14, .38, 2.26)),
    };
    let seed = 72061866;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const jitter = () => 2 * rand() - 1;

    function bed(points: Plan, y = .047, material = m.grass) {
      g.extrude({ points: points.map(local) }, -.18, .18 + y, material.material);
    }
    // The northern strip stops short of the field, and the south one
    // turns in behind the crossing. Leave the corner footpath 1315337038
    // and the access steps of buildings 2 and 3 completely open.
    bed([north(31, -10.4), north(146, -10.4), north(133, -23.45), north(37, -24.3)]);
    bed([south(29, 8.61), south(187, 8.61), south(186, 28.6), [-2620.48, 9237.6],
      [-2657.39, 9238.29], [-2660.41, 9252.29], [-2670.38, 9265.34], [-2709.58, 9266.85],
      south(68, 34.83), south(44, 22.6), south(33, 17.3)]);
    bed([east(7.6, 6.1), east(88, 6.1), east(88, 11.97), east(10.1, 12.04)]);
    bed([[-2662.5, 9252], [-2657.4, 9258.6], [-2651.6, 9261.1], [-2649.8, 9269.1],
      [-2662.7, 9276.5], [-2664.4, 9266.2]]);
    bed([[-2635, 9259.25], [-2619.4, 9258.76], [-2611.33, 9266.13], [-2614.42, 9269.19],
      [-2632.15, 9268.97]]);

    function walk(path: Plan, width: number, rise = 0) {
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i], f = front(local(a), local(b));
        const y = .018 + rise + .004 * (i % 2);
        box(m.stone, f, 0, y, 0, length(a, b) + .29, .146, width);
      }
    }
    walk([north(34, -17.35), north(136, -17.35)], 1.93);
    walk([south(34, 17.09), south(75, 17.09), south(97, 18.6), south(152, 18.6),
      south(179, 17.09), south(186, 17.09)], 2.47);
    walk([east(12, 10.06), east(85.5, 10.06)], 1.93);
    walk([[-2686, 9267.4], [-2686, 9256.1], [-2683.71, 9249.15], south(119.3, 18.6)], 2.59, .011);
    walk([[-2656.6, 9263.55], [-2658.62, 9257.6], [-2663.89, 9250.04], [-2665.1, 9240.6],
      [-2662.6, 9232.03], south(143, 18.6)], 2.14, .011);

    // A crown has two or three interlocking lobes. Smooth each lobe
    // independently so the underside keeps its own shade at river scale.
    type Lobe = { centre: Vec3; r: number; h: number; size: number };
    const lobes = new Map<Members, Lobe[]>([[m.low, []], [m.mid, []], [m.high, []]]);
    function cluster(batch: Members, x: number, z: number, y: number, r: number, h: number, count: number) {
      const centre = at(x, y, z), phase = rand() * tau;
      const base = at(x, y - h, z), peak = at(x + .23 * jitter() * r, y + h, z + .24 * jitter() * r);
      const a: Vec3[] = [], b: Vec3[] = [];
      for (let i = 0; i < count; i++) {
        const t = phase + (i + .082 * jitter()) * tau / count;
        const u = r * (.89 + .108 * jitter()), v = r * (.738 + .133 * jitter());
        a.push(at(x + Math.cos(t) * u, y - h * (.273 + .149 * jitter()), z + Math.sin(t) * u));
        b.push(at(x + Math.cos(t + .334) * v, y + h * (.482 + .133 * jitter()), z + Math.sin(t + .334) * v));
      }
      for (let i = 0; i < count; i++) {
        const j = (i + 1) % count;
        batch.triangle(base, a[i], a[j]);
        batch.quad(a[i], b[i], b[j], a[j]);
        batch.triangle(peak, b[j], b[i]);
      }
      lobes.get(batch)!.push({ centre, r, h, size: count * 12 });
    }
    function tree([x, z]: Point, h: number, r: number, mature = false) {
      const phase = tau * rand(), u = .16 * r * jitter(), v = .16 * r * jitter();
      const fork = at(x + .37 * u, .32 * h, z + .37 * v);
      m.wood.strut(at(x, -.21, z), fork, h * .037, 5);
      for (let i = 0; i < (mature ? 3 : 2); i++) {
        const t = phase + i * 2.31, spread = r * (i === 0 ? .116 : .473);
        const px = x + u + spread * Math.cos(t), pz = z + v + spread * Math.sin(t);
        const y = (.73 - .104 * i + .035 * jitter()) * h;
        const shade = i === 0 ? (rand() < .274 ? m.high : m.mid) : i === 1 ? m.low : m.mid;
        m.wood.strut(fork, at(px, y, pz), h * (i === 0 ? .023 : .016), 3);
        cluster(shade, px, pz, y, r * (i === 0 ? .88 : .636), h * (i === 0 ? .277 : .198), mature && i === 0 ? 6 : 5);
      }
      // Outer sprays use the same alpha-tested atlas as park trees.
      for (let i = 0; i < (mature ? 8 : 5); i++) {
        const t = phase + 2.396 * i, c = Math.cos(t), s = Math.sin(t);
        const f = .09 * jitter();
        const spray = (side: number, up: number) => {
          const drift = (.61 + .41 * up) * r, width = .316 * r * side;
          return at(x + u + c * drift - s * width, h * (.548 + f + .324 * up), z + v + s * drift + c * width);
        };
        m.leaf.quad(spray(-1, 0), spray(-1, 1), spray(1, 1), spray(1, 0), .002, .995, .445, .005);
      }
    }
    function bush([x, z]: Point, scale: number) {
      const h = scale * (.38 + rand() * .26);
      cluster(rand() < .29 ? m.mid : m.low, x, z, h * .58, scale, h, 5);
    }
    for (let i = 0; i < 14; i++) {
      const t = 36 + i * 7.64;
      tree(north(t, -13.79 + .41 * jitter()), 8.12 + 3.02 * rand(), 3.13 + .96 * rand(), true);
      if (i < 13) {
        tree(north(t + 4.2, -21.13 + .52 * jitter()), 7.87 + 3.12 * rand(), 3.36 + .71 * rand(), true);
        bush(north(t + 3.62, -13.29), 1.42 + .71 * rand());
      }
    }
    for (let i = 0; i < 20; i++) {
      const t = 34 + i * 7.81;
      tree(south(t, 12.41 + .34 * jitter()), 6.84 + 2.85 * rand(), 2.66 + .83 * rand(), i % 3 === 0);
      bush(south(t + 3.63, 12.71 + .82 * jitter()), 1.83 + .68 * rand());
    }
    for (const t of [53, 63, 72, 85, 91, 99, 111, 128, 136, 151, 163, 172, 179]) {
      tree(south(t, 23.64 + .81 * jitter()), 6.38 + 2.15 * rand(), 2.66 + .38 * jitter());
      bush(south(t === 111 || t === 136 ? t - 2.39 : t + 2.39, 24.47), 1.61);
    }
    for (let i = 0; i < 10; i++) {
      const s = 11.1 + i * 8.08;
      tree(east(s, 7.97), 5.97 + 2.56 * rand(), 2.3 + .41 * rand());
      if (i < 9) bush(east(s + 3.46, 7.88), 1.13);
    }
    for (const p of [[-2655, 9267], [-2661, 9266.6], [-2630.5, 9264.28], [-2619.9, 9262.36],
      [-2673.11, 9251.85], [-2698.55, 9258.9], [-2708.4, 9263.52]] as Plan) {
      tree(p, 6.64 + 1.76 * rand(), 2.714);
      bush([p[0] + 1.35, p[1] + 1.15], 1.86);
    }

    for (const [x, z] of [
      north(50, -15.89), north(82, -15.89), north(113, -15.89),
      south(44, 15.23), south(68, 15.23), south(91, 16.16), south(116, 16.8),
      south(140, 16.8), south(162, 16.04), south(182, 15.24),
      east(18.4, 8.78), east(43.9, 8.78), east(70.7, 8.78),
    ]) {
      drum(m.iron, at, x, z, -.19, 2.89, .126, .069, 5, false, false);
      drum(m.lamp, at, x, z, 2.89, 3.39, .17, .279, 6, true, false);
      drum(m.iron, at, x, z, 3.39, 3.51, .324, .086, 5);
    }
    for (const t of [79, 108, 133, 159]) {
      const f = front(local(south(t + 1, 20.45)), local(south(t - 1, 20.45)));
      for (const u of [-.91, .91]) box(m.iron, f, u, .232, 0, .14, .42, .49);
      for (const v of [-.203, 0, .203]) box(m.wood, f, 0, .485, v, 2.54, .097, .179);
      box(m.lamp, f, 0, .385, -.22, 1.66, .054, .098);
    }
    for (const batch of Object.values(m)) {
      const parts = lobes.get(batch);
      if (!parts) { batch.flush(); continue; }
      batch.flush(geometry => {
        const { position, normal } = geometry.attributes;
        let i = 0;
        for (const { centre, size, h, r } of parts) {
          for (let j = 0; j < size; j++, i++) {
            const x = (position.getX(i) - centre[0]) / r + .22 * normal.getX(i);
            const y = (position.getY(i) - centre[1]) / h + .22 * normal.getY(i);
            const z = (position.getZ(i) - centre[2]) / r + .22 * normal.getZ(i);
            const d = Math.hypot(x, y, z);
            normal.setXYZ(i, x / d, y / d, z / d);
          }
        }
      });
    }
    return group();
  },
};
