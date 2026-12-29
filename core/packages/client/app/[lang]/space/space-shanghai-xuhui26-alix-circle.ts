import { ShapeUtils, Vector2 } from 'three';
import { between, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import { aliDeck, aliGrade } from './space-shanghai-xuhui26-grade';
import type { Vec3 } from './space-state';
import { leaf, Plants, type Species } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// Art Tower's south garden, lower left in the east aerial.
// https://m.10100.com/article/24086825 (705d6a3a-9f10-4e2e-ab6e-22434d4b9f71)
// The pale circle fits a radius of about 5.8 m. Its centre is adjusted
// within the photo registration error to clear the original 112 x 106 m
// podium. The smaller ochre patch is partly obscured by trees.
const { west, east, halfDepth: north, shoulder, south } = aliDeck;
const tau = 2 * Math.PI, left = 36.2, right = 39.4, radius = 5.77;
const circle: Point = [35.6, 61.5], ochre: Point = [34.1, 74.35];
const polar = ([x, z]: Point, r: number, angle: number): Point =>
  [x + r * Math.cos(angle), z + r * Math.sin(angle)];
const level = ([x, z]: Point): Vec3 => [x, aliGrade(x, z), z];

function fill(m: Members, edge: Plan, cuts: Plan[] = []) {
  const path = (ring: Plan) => ring.map(([x, z]) => new Vector2(x, z));
  const points = edge.concat(...cuts);
  for (const [i, j, k] of ShapeUtils.triangulateShape(path(edge), cuts.map(path))) {
    const a = points[i], b = points[k], c = points[j];
    m.triangle(level(a), level(b), level(c), ...a, ...b, ...c);
  }
}

function band(m: Members, inside: Plan, outside: Plan) {
  for (let i = 1; i < inside.length; i++)
    m.quad(level(inside[i - 1]), level(inside[i]), level(outside[i]), level(outside[i - 1]));
}

// The two margins taper towards the crest of the bank. The centre
// stays circular. Both ends of each margin meet the same 3.2 m throat.
function apron(r: number, reach: number) {
  const a = -Math.acos((right - circle[0]) / r);
  const b = tau - Math.acos((left - circle[0]) / r);
  return Array.from({ length: 65 }, (_, i): Point => {
    const angle = a + (b - a) * i / 64;
    const [x, z] = polar(circle, r, angle);
    return [x, z - Math.max(0, Math.sin(angle)) * (r - reach)];
  });
}

function crossing(turf: Members, path: Members, lo: number, hi: number, toe: number) {
  const dx = ochre[0] - circle[0], dz = ochre[1] - circle[1];
  const heading = Math.atan2(dz, dx);
  const nw: Point = [west, south], ne: Point = [east, south];
  const sw: Point = [lo, toe], se: Point = [hi, toe];
  const row = (i: number, offset: number): [Point, Point] => {
    const z = south + shoulder * (i + .5) / 6;
    const middle: Point = [circle[0] + (z - circle[1]) * dx / dz, z];
    const centre = polar(middle, offset, heading), across = heading + Math.PI / 2;
    return [polar(centre, .72, across), polar(centre, -.72, across)];
  };
  // Fan from the two upper corners. Cutting six aligned holes in the
  // grass would triangulate nearly collinear points between the stones.
  let [l, r] = row(0, -.17);
  fill(turf, [nw, ne, r, l]);
  const strip = (m: Members, [a, b]: [Point, Point]) => {
    m.quad(level(l), level(a), level(b), level(r));
    turf.triangle(level(nw), level(a), level(l));
    turf.triangle(level(ne), level(r), level(b));
    l = a;
    r = b;
  };
  for (let i = 0; i < 6; i++) {
    if (i) strip(turf, row(i, -.17));
    strip(path, row(i, .17));
  }
  turf.triangle(level(nw), level(sw), level(l));
  turf.triangle(level(ne), level(r), level(se));
  fill(turf, [sw, se, r, l]);
}

function slopes(turf: Members, path: Members, verge: Members, small: Members) {
  const toe = south + shoulder, lo = west - shoulder, hi = east + shoulder;
  // Split exactly on the changes of gradient in aliGrade. The little
  // triangles at the building end share their diagonal with the banks.
  for (const [inside, outside] of [[west, lo], [east, hi]]) {
    const a: Point = [inside, north], b: Point = [outside, north + shoulder];
    fill(turf, [a, [outside, north], b]);
    fill(turf, [a, b, [outside, toe], [inside, south]]);
  }
  crossing(turf, path, lo, hi, toe);

  const red = Array.from({ length: 40 }, (_, i) => polar(ochre, 2.08, tau * i / 40));
  const rim = Array.from({ length: 40 }, (_, i) => polar(ochre, 2.33, tau * i / 40));
  fill(small, red);
  band(verge, red.slice(0, 21), rim.slice(0, 21));
  band(path, [...red.slice(20), red[0]], [...rim.slice(20), rim[0]]);
  const edge: Plan = [
    [hi, toe], [48.55, 73.57], [47.1, 75.24], [44.9, 76.55], [42, 77],
    [23, 77], [20.2, 76.56], [17.9, 75.24], [16.45, 73.57], [lo, toe],
  ];
  fill(turf, edge, [rim]);

  // Only the exposed perimeter needs a return down to the old ground.
  // The northern 4 m of each bank joins the adjacent podium slopes.
  const border: Plan = [[hi, north + shoulder], ...edge, [lo, north + shoulder]];
  for (let i = 1; i < border.length; i++) {
    const a = level(border[i - 1]), b = level(border[i]);
    verge.quad(a, b, [b[0], -1.04, b[2]], [a[0], -1.04, a[2]]);
  }
}

// Use Plot's local batches so the ground and planting share one frame
// without allocating the materials for a full campus.
class Garden extends Plot {
  layer(...args: Parameters<Plot['surface']>) {
    this.surface(...args);
    return this.batch(args[0]);
  }
}

function planting(plot: Plot) {
  const plants = new Plants(plot);
  plot.surface('bark-ridge', 'bark', 0x5b4d3c, 0, .93, .002);
  // Scattered canopy on the two flanks, with a higher group behind the
  // small circle. Species are estimates taken from alibabaGardens.
  const clump = (species: Species, x: number, z: number, h: number, r: number) => {
    const u = aliDeck.x + x, v = aliDeck.z + z;
    plants.tree(species, u, aliGrade(x, z), v, h, r);
    for (let i = 0; i < 5; i++) {
      const angle = 2.4 * i + x, reach = .46 + plot.random() * .87;
      const dx = Math.cos(angle) * reach, dz = Math.sin(angle) * reach;
      const width = .44 + .35 * plot.random(), height = .45 + .32 * plot.random();
      // A clump can straddle the edge of the shelf. Seat its sprays
      // on the lower side of their spread to avoid a floating outer lip.
      const a = x + dx, b = z + dz, span = width * 1.16;
      const low = Math.min(aliGrade(a - span, b + span), aliGrade(a + span, b + span));
      plants.bush(u + dx, low, v + dz, width, height, i === 2);
    }
  };
  clump('camphor', 22.1, 62.3, 8.1, 2.52);
  clump('plane', 23.7, 66.9, 6.5, 2.19);
  clump('camphor', 27.4, 57.4, 6.9, 2.12);
  clump('camphor', 44.3, 57.5, 5.9, 1.87);
  clump('plane', 29.8, 73.1, 6.83, 2.31);
  clump('camphor', 45.82, 70.16, 6.32, 2.02);

  // Broken low plantings soften the banks, leaving both circles clear.
  // Anchor each crossed spray by the lower of its two actual corners.
  const fringe = (start: Point, bend: Point, end: Point, count: number) => {
    for (let i = 0; i < count; i++) {
      const t = (i + plot.random()) / count;
      const a = between(start, bend, t), b = between(bend, end, t);
      const [u, v] = between(a, b, t);
      const x = u + plot.random() - .5, z = v + plot.random() - .5;
      const colour = plot.random() > .78 ? leaf.spiraea : leaf.privet;
      const h = .23 + .52 * plot.random() * Math.sin(Math.PI * t);
      const heading = Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (let j = -1; j <= 1; j++) {
        const angle = heading + j * 1.04 + plot.random() * .34;
        const r = .36 + .29 * plot.random();
        const dx = r * Math.cos(angle), dz = r * Math.sin(angle);
        const y = Math.min(aliGrade(x - dx, z - dz), aliGrade(x + dx, z + dz)) - .024;
        plants.spray(colour, 'shrub', aliDeck.x + x, y, aliDeck.z + z, 2 * r, h, angle, .18, .06);
      }
    }
  };
  fringe([25.1, 55.1], [21.9, 56.6], [20.5, 62.2], 17);
  fringe([18.4, 64.3], [19.1, 72.5], [27.8, 73.6], 23);
  fringe([46.4, 56.9], [43.8, 60.8], [46.3, 66.6], 24);
  fringe([46.7, 68.1], [46.5, 73.5], [41.6, 75.2], 17);
  plants.flush();
}

export const xuhuiAliCircle: ShanghaiSite = {
  key: 'xuhuiAliCircle', ways: [], requires: [863990764],
  build(_lots, material, font) {
    const plot = new Garden(material, font, aliDeck.x, aliDeck.z, 'Art Tower south garden');
    const paving = plot.layer('pale concrete', 'concrete', 0xc5d0d1, .025, .78, .008);
    const path = plot.layer('pavers', 'pavers', 0xb8b4a9, .09, .69, .009);
    const small = plot.layer('red paving', 'concrete', 0x984f41, .024, .81, .006);
    const turf = plot.layer('lawn', 'turf', 0x76924d, 0, .95, .002);
    const verge = plot.layer('verge', 'verge', 0x597738, 0, .98, .002);

    // Keep the mouth clear between the host's last two planters.
    const lip = apron(radius, radius), inner = apron(6.48, 6.13), outer = apron(7.03, 6.47);
    const a: Point = [left, north], b: Point = [right, north];
    const start = -Math.acos((left - circle[0]) / radius);
    const end = -Math.acos((right - circle[0]) / radius);
    const arc = Array.from({ length: 8 }, (_, i) =>
      polar(circle, radius, start + (end - start) * (i + 1) / 9));
    fill(paving, [...lip, ...arc]);
    fill(path, [a, b, outer[0], inner[0], lip[0], ...arc.reverse(),
      lip[lip.length - 1], inner[inner.length - 1], outer[outer.length - 1]]);
    band(verge, lip, inner);
    band(path, inner, outer);

    fill(turf, [[west, north], a, ...outer.reverse(), b, [east, north], [east, south], [west, south]]);
    slopes(turf, path, verge, small);
    planting(plot);
    return plot.finish();
  },
};
