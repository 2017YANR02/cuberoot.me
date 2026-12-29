import { block, length, localFace, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// West tower only. Match the pivot, stepped glass lines and floor grid of
// authored/hongkou/raffles-west (design/space/scripts/hongkou_towers.py, twin).
const west = 'relation/19215204';
const pivot: Point = [297.7520752, -114.4817734];
const tiers = [[0, 9, .927], [9, 18, .946], [18, 29, .968], [29, 40, .986], [40, 46, 1]] as const;
const slab = (i: number) => 27 + i * (239.5 - 27) / 46;

// RFR's exterior frame has 880 mm horizontal and 500 mm vertical projections.
// The tapered sections and rolled edges are estimates within those envelopes.
// https://www.sohu.com/a/380266834_120246127
// https://www.archiposition.com/items/20211021032302
const shelf = .88, fin = .5;

// The original flat 131 mm glazing bars remain as the gaskets behind the fins.
// Stop at the recessed plant level, where exhaust is through the soffit.
function uprights(path: Plan, bottom: number, top: number, web: Members, nose: Members) {
  for (let side = 0; side < path.length - 1; side++) {
    const a = path[side], b = path[side + 1], span = length(a, b);
    const face = localFace(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
    const count = Math.round(span / 1.58);
    // Keep the tower's wide solid jambs at the two breaks in each long face.
    const split = side === 2 ? [.265, .735] : span > 30 ? [.427, .609] : undefined;
    for (let j = 1; j < count; j++) {
      const x = j * span / count + .0655;
      if (split && (Math.abs(x - (span * split[0] - .247)) < .254 ||
          Math.abs(x - (span * split[1] + .247)) < .254)) continue;
      const section = (y: number) => [
        face(x - .054, y, .052), face(x - .031, y, fin),
        face(x + .031, y, fin), face(x + .054, y, .052),
      ];
      const [l, p, q, r] = section(bottom + .07);
      const [u, s, t, v] = section(top - 3.024);
      web.quad(l, p, s, u);
      web.quad(q, r, v, t);
      web.quad(r, l, u, v);
      nose.quad(p, q, t, s);
      web.quad(r, q, p, l);
      web.quad(u, s, t, v);
    }
  }
}

// A mitred blade below the existing luminous rail. Its underside slopes
// back to the spandrel. Even the deepest lit end panel starts at +.136 m.
function blades(path: Plan, lo: number, hi: number, web: Members, nose: Members, soffit: Members) {
  const section = [[.048, .121], [.79, .121], [shelf, .096], [shelf, .042], [.048, .014]];
  const finishes = [web, nose, nose, soffit, web];
  const sections = path.map((_, i) => section.map(([d, dy]) => {
    const [x, z] = offsetPoint(path, i, d);
    return (y: number): Vec3 => [x, y + dy, z];
  }));
  for (let floor = lo; floor < hi; floor++) {
    const y = slab(floor);
    const rows = sections.map(row => row.map(point => point(y)));
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i];
      finishes.forEach((metal, j) => {
        const k = (j + 1) % section.length;
        metal.quad(a[j], a[k], b[k], b[j]);
      });
    }
    const start = rows[0], end = rows[rows.length - 1];
    for (let j = 1; j < section.length - 1; j++) {
      web.triangle(start[0], start[j + 1], start[j]);
      web.triangle(end[0], end[j], end[j + 1]);
    }
  }
}

export const rafflesDetail: ShanghaiSite = {
  key: 'bundRafflesWestShades',
  ways: [],
  requires: [west],
  build(lots, material) {
    const p = lots.get(west)?.points;
    if (!p || p.length !== 10 || p[7][0] !== 268.3 || p[0][0] !== 258.1 ||
        p[1][1] !== -87.5 || p[2][0] !== 338.4) throw Error('Review Raffles West curtain wall returns');
    const { g, finish, group } = block('Raffles West river sunshades', pivot, lots, material);
    const web = new Members(g, finish('Satin aluminium', 0x72818a, .51, .39));
    const nose = new Members(g, finish('Brushed edge', 0xb6bdbe, .55, .32));
    const soffit = new Members(g, finish('Shadow reveal', 0x46535d, .39, .48));
    // Run from the northwest corner through the kink in the west return,
    // across the river elevation and up the east face of this same tower.
    for (const [lo, hi, scale] of tiers) {
      const path: Plan = [7, 8, 0, 1, 2].map(i => [
        (p[i][0] - pivot[0]) * scale, (p[i][1] - pivot[1]) * scale,
      ]);
      uprights(path, slab(lo), slab(hi), web, nose);
      blades(path, lo, hi, web, nose, soffit);
    }
    web.flush();
    nose.flush();
    soffit.flush();
    return group();
  },
};
