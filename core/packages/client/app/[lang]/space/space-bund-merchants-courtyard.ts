import { length, ribbon, wordmark, type Face, type Point } from './space-shanghai-block';
import { pair, pi, steps, type MerchantsModel } from './space-bund-merchants-model';

export function merchantsCourtyard(model: MerchantsModel) {
  const { g, m, font, box, turn, edge, beam, plan, street, slab, relief } = model;
  const south = -16.665;
  // Stone planter and iron rail wrap the two street-facing sides. The
  // pavement furniture, trees and the ventilation shaft belong to the road.
  function planter(s: number) {
    // A single sweep carries the curb, rail and hedge round each corner.
    // Measure distance at rail height so the uprights stay evenly spaced.
    const corner = s < 0 ? south + .564 : plan[18][0];
    const bend = s < 0 ? pi / 2 : Math.atan2(-plan[0][1], plan[0][0] - corner);
    const radius = .793;
    const bendAt = (x: number, out: number): Point => {
      const along = s * (x - corner);
      const a = Math.min(bend, Math.max(0, along / radius)), run = along - radius * a;
      return [corner + s * (run * Math.cos(a) + out * Math.sin(a)), out * Math.cos(a) - run * Math.sin(a)];
    };
    const face: Face = (x, y, out = 0) => {
      const [u, z] = bendAt(x, out);
      return street(u, y, z);
    };
    const end = corner + s * (radius * bend + (s < 0 ? 2.782 : 12.954));
    const a = s < 0 ? end : 1.798, b = s < 0 ? -1.797 : end, w = b - a;
    const knots = [a, ...steps(8).map(i => corner + s * radius * bend * (s < 0 ? 7 - i : i) / 7), b];
    const path = (d: number, lip: number) => knots.map(x => bendAt(x === a ? a - lip : x === b ? b + lip : x, d));
    for (const [low, high, inner, outer, lip, mat] of [
      [-.6135, .3295, .1495, .8365, 0, m.grey], [.3295, .375, .112, .878, .011, m.trim],
      [.828, .87, .771, .819, 0, m.iron], [.408, .45, .773, .807, 0, m.iron],
    ] as const) slab([...path(inner, lip), ...path(outer, lip).reverse()], low, high, mat);
    const posts = Math.ceil(w / .127);
    for (const i of steps(posts)) {
      const u = a + (i + .5) * w / posts, r = i % 10 ? .008 : .0155;
      // The cap and foot are embedded in the rails and stone sill.
      const post = (y: number) => [face(u - r, y, .805), face(u + r, y, .805),
        face(u + r, y, .782), face(u - r, y, .782), face(u - r, y, .805)];
      ribbon(g, post(.851), post(.369), m.iron);
    }
    // Break both the silhouette and the surface normals of the clipped
    // privet. Adjacent strips share their edge, including the rear.
    const n = Math.ceil(w / .159);
    const section = (i: number) => {
      const u = a + w * i / n;
      return [[.348, .746], [.856, .741], [.945, .678], [.959, .458], [.925, .249], [.834, .206], [.348, .218]]
        .map(([h, out]): Point => [h < .4 ? h : h + .024 * Math.sin(u * 17.81 + out * 14) + .009 * Math.sin(i * 4.4),
          out + .019 * Math.cos(i * 5.6 + h * 21)]);
    };
    const hedge = steps(n + 1).map(i => section(i).map(([h, z]) => face(a + w * i / n, h, z)));
    const strip = (i: number) => hedge.map(row => row[i]);
    for (let i = 1; i < hedge[0].length; i++) ribbon(g, strip(i), strip(i - 1), m.leaves);
    for (const side of pair) {
      const cap: Face = (u, y, d = 0) => face((side < 0 ? a : b) + side * d, y, -side * u);
      relief(cap, section(side < 0 ? 0 : n).map(([h, z]) => [-side * z, h]), 0, 0, m.leaves);
    }
    for (const i of steps(n)) {
      const u = a + (i + .5) * w / n, h = .949 + .018 * Math.sin(i * 4.17);
      const d = .505 + .19 * Math.sin(i * 6.034);
      const start = [face(u - .075, h, d), face(u + .016, h - .019, d + .056), face(u + .059, h - .027, d + .026)];
      const end = [face(u - .014, h + .051, d - .02), face(u + .035, h + .038, d - .049),
        face(u + .064, h + .026, d - .024)];
      ribbon(g, end, start, m.leaves);
    }
  }
  pair.forEach(planter);
  for (const z of [-2.95, .642]) {
    box(street, south, .345, z, .469, 1.901, .444, m.grey);
    box(street, south, 1.302, z, .54, .086, .505, m.trim);
    box(street, south, 1.382, z, .474, .089, .457, m.stone);
    box(street, south, 1.434, z, .393, .047, .391, m.light);
  }
  box(street, south, 1.129, .872, .343, .243, .026, m.brass);
  box(street, south, 1.129, .888, .319, .22, .013, m.gilt);
  wordmark(g, street, font, '8弄', [south, 1.134, .896], .218, .109, m.bronze, { depth: .004, weight: 0 });

  // Cast-iron rainwater leaders. The shoe beside the entrance turns
  // out from the projecting balcony. The upper pipes sit in the shade.
  function pipe(f: Face, x: number, z: number, bottom: number, top: number) {
    turn(f, x, bottom, z, [[.053, 0], [.053, top - bottom]], m.iron, 8);
    for (let y = bottom + .794; y < top - .06; y += 2.307) {
      turn(f, x, y, z, [[.053, -.04], [.072, .005], [.053, .038]], m.bronze, 6);
    }
  }
  pipe(street, -1.918, .18, .06, 4.335);
  turn(street, -1.918, 4.22, .18, [[.052, .001], [.069, .08], [.111, .158], [.126, .19], [.121, .224]], m.iron);
  const elbow: Point[] = [[-1.918, 4.38], [-1.964, 4.568], [-1.972, 4.671], [-1.942, 4.778], [-1.85, 4.825], [-1.646, 4.826]];
  for (let i = 1; i < elbow.length; i++) {
    const [u, h] = elbow[i - 1], [x, y] = elbow[i];
    g.beam(street(u, h, .383), street(x, y, .383), .117, m.iron, .117, true);
  }
  beam(street, [-1.918, 4.335, .18], [-1.918, 4.404, .39], .112, m.iron);
  for (const x of [-9.94, -5.822, 5.77, 9.94]) {
    pipe(street, x, -2.173, 4.831, 8.74);
    pipe(street, x, -2.173, 9.429, 12.654);
  }
  for (const [i, j] of [[9, 10], [11, 12], [5, 6], [18, 0]]) {
    const f = edge(plan[i], plan[j]);
    const x = i === 18 ? length(plan[i], plan[j]) - .302 : .32;
    pipe(f, x, .165, -.052, 12.641);
  }
  // The 2025 and 2026 river photographs show two crowns of foliage
  // just above the railing on the inset fourth floor.
  for (const s of pair) {
    const x = s * 4.606, z = -1.945, k = s < 0 ? .658 : 1;
    turn(street, x, 13.873, z, [[.219, 0], [.267, .318], [.299, .322], [.299, .371]], m.grey, 8);
    for (const i of steps(19)) {
      const a = 2 * pi * i / 19;
      const spread = k * (.445 + .202 * Math.sin(i * 4.12)), up = .866 * k - spread * .486;
      const frond = (d: number) => [
        street(x + .07 * Math.cos(a), 14.169, z + .07 * Math.sin(a)),
        street(x + spread * .573 * Math.cos(a + d), 14.233 + up * .626, z + spread * .573 * Math.sin(a + d)),
        street(x + spread * Math.cos(a + d * .04), 14.252 + up, z + spread * Math.sin(a + d * .04)),
      ];
      const aPath = frond(.118), bPath = frond(-.118);
      aPath[0] = street(x + .074 * Math.cos(a + .217), 14.184, z + .074 * Math.sin(a + .217));
      ribbon(g, aPath, bPath, m.leaves);
    }
  }
}
