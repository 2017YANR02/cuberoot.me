import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { fanStart, leaves, sweep } from './space-shanghai-shanghai-grand-opera-fan';
import { operaSite, ray } from './space-shanghai-shanghai-grand-opera-kit';

// The interior designers describe the same radii and concentric divisions
// continuing from the stair into the foyer. The contractor identifies the
// paving as cast terrazzo. Inlay width, metal finish and pitch are estimates.
// https://www.thepaper.cn/newsDetail_forward_33406720
// https://news.10jqka.com.cn/field/20261017/680803570.shtml

// Face of the curved glazing, Harmony Hall counter and ticket readers.
// Leave room for the steel feet of the fins and the hall's red skirting.
const foyer: Plan = [
  [-85.8, 54.1], [-82.44, 48.62], [-70.63, 38.06], [-56.66, 28.49], [-42.1, 21.46],
  [-35.22, 27.83], [-26.12, 33.35], [-17.08, 35.38], [-10, 35.55], [-10, 63.2],
  [-32.34, 63.2], [-32.34, 58.6], [-33.97, 54.08], [-37.2, 51.03], [-43, 48.53],
  [-49, 47.42], [-51.96, 47.31], [-51.96, 45.28], [-58.04, 45.28], [-58.04, 47.57],
  [-62.16, 48.21], [-67.65, 50.5], [-67.65, 48.19], [-71.26, 48.19], [-71.26, 52.75],
  [-74.55, 55.26], [-76.26, 57.82], [-77.16, 61.5], [-77.16, 66.5], [-85.8, 66.5],
];

function column(x: number, z: number, half: number): Plan {
  return [[x - half, z - half], [x + half, z - half], [x + half, z + half], [x - half, z + half]];
}

const borders = [foyer, column(-50, 38, .873), column(-28, 39, .79)];

// Pair crossings on the whole line before trimming to the chord. The gaps
// for the limestone columns then work on both radial and circular joints.
function clipped(a: Point, b: Point, draw: (u: Point, v: Point) => void) {
  const dx = b[0] - a[0], dz = b[1] - a[1], hits: number[] = [];
  const side = ([x, z]: Point) => (x - a[0]) * dz - (z - a[1]) * dx;
  for (const ring of borders) {
    let p = ring[ring.length - 1];
    for (const q of ring) {
      const s = side(p), t = side(q);
      if ((s > 0) !== (t > 0)) {
        const [x, z] = between(p, q, s / (s - t));
        hits.push(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz));
      }
      p = q;
    }
  }
  hits.sort((u, v) => u - v);
  for (let i = 1; i < hits.length; i += 2) {
    const u = Math.max(0, hits[i - 1]), v = Math.min(1, hits[i]);
    if ((v - u) * length(a, b) > .055) draw(between(a, b, u), between(a, b, v));
  }
}

export const expoRoomsOpera: ShanghaiSite = {
  key: 'shanghaiGrandOperaFoyerInlays',
  ways: [],
  requires: [1316877742],
  build(lots, material) {
    const { g, group, bar, m } = operaSite(lots, material);
    g.group.name = 'Harmony Hall foyer terrazzo';
    m.silver.name = 'Opera foyer radial divider strips';
    m.seam.name = 'Opera foyer concentric joints';
    m.garnet.name = 'Opera foyer desk and ticket reader plinths';
    const pitch = sweep / (3 * leaves);
    const angle = (i: number) => fanStart + sweep - i * pitch;
    const width = (i: number) => i % 3 ? .016 : .034;
    // Match the foyer slab's +23 mm level. Seat every strip 4 mm into it.
    for (let i = 0; i <= 24; i++) {
      clipped([0, 0], ray(angle(i), 110), (a, b) => bar(a, b, .0225, .007, width(i), m.silver));
      if (!i) continue;
      for (let r = 36; r <= 98; r += 2) {
        const a = ray(angle(i - 1), r), b = ray(angle(i), r);
        const end = (j: number) => (width(j) / 2 + .002) / length(a, b);
        clipped(between(a, b, end(i - 1)), between(b, a, end(i)),
          (p, q) => bar(p, q, .0225, .007, r % 6 ? .014 : .024, m.seam));
      }
    }
    // The original counter and west ticket readers start at +34 and
    // +40.5 mm. Close those gaps with a recessed foot inside each body.
    g.box([5.59, .021, .93], [-55, .0285, 45.92], m.garnet);
    for (const x of [-70.8, -68.1]) g.box([.59, .027, .59], [x, .032, 48.64], m.garnet);
    return group();
  },
};
