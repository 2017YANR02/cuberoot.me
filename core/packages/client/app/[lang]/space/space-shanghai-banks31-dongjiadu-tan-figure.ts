import { bird, upper, urn } from './space-shanghai-banks31-dongjiadu-tan-garden-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { localFace, type Face } from './space-shanghai-block';
import { box, ellipse, loft, turn } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Side and near-frontal views of the swept wings, raised beak,
// swept-back crest and two projecting stone plates.
// https://img1.soufunimg.com/viewimage/agents2/2012_11/11/10/99/9/sh/houseinfo/000163129100/1400x1050.jpg
// https://img3.soufunimg.com/viewimage/agents/2013_11/21/M00/08/DB/wKgFr1KNfG6IJ1_hAAL-D8l-cNgAAN14gG0XzgAAv4n294/1400x1050.jpg
type Section = [forward: number, y: number, height: number, depth: number];

function casting(m: Members, f: Face, rows: Section[], n = 14) {
  function ring([x, y, r, d]: Section) {
    return Array.from({ length: n }, (_, i) => {
      const a = i * 2 * Math.PI / n;
      return f(x, y + r * Math.cos(a), d * Math.sin(a));
    });
  }
  let p = ring(rows[0]);
  const start = f(rows[0][0], rows[0][1]);
  for (let i = 0; i < n; i++) m.triangle(start, p[(i + 1) % n], p[i]);
  for (let j = 1; j < rows.length; j++) {
    const q = ring(rows[j]);
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      m.quad(p[i], p[next], q[next], q[i]);
    }
    p = q;
  }
  const end = f(rows[rows.length - 1][0], rows[rows.length - 1][1]);
  for (let i = 0; i < n; i++) m.triangle(end, p[i], p[(i + 1) % n]);
}

function wing(k: Landscape, m: Members, f: Face, s: number) {
  const point = (t: number, d: number, outside: boolean): Vec3 => {
    const x = .158 - 1.51 * t + d * (.091 - .274 * t);
    const v = .173 + t * .817 + d * (.044 + .069 * t);
    const y = .798 - .827 * t + d * .298 + .093 * t * (1 - t);
    return f(x, y, s * (v + (outside ? .044 : 0)));
  };
  const face = (a: Vec3, b: Vec3, c: Vec3, d: Vec3) => {
    if (s > 0) m.quad(a, b, c, d);
    else m.quad(d, c, b, a);
  };
  for (let j = 0; j < 7; j++) {
    const a = j / 7, b = (j + 1) / 7;
    face(point(a, 0, true), point(a, 1, true), point(b, 1, true), point(b, 0, true));
    face(point(a, 0, false), point(b, 0, false), point(b, 1, false), point(a, 1, false));
    face(point(a, 0, false), point(a, 0, true), point(b, 0, true), point(b, 0, false));
    face(point(a, 1, true), point(a, 1, false), point(b, 1, false), point(b, 1, true));
    for (let i = 1; i <= 4; i++) k.steel.strut(point(a, i / 5, true), point(b, i / 5, true), .027);
  }
  face(point(0, 1, true), point(0, 0, true), point(0, 0, false), point(0, 1, false));
  face(point(1, 1, false), point(1, 0, false), point(1, 0, true), point(1, 1, true));
}

export function figure(k: Landscape, bronze: Members) {
  const f = localFace(...bird.centre, bird.angle), y = upper + 1.079;
  box(k.granite, 0, upper + .078, 0, bird.w, .167, bird.d, f);
  box(k.paving, 0, upper + .538, 0, .923, 1.057, .512, f);
  for (const s of both) {
    box(k.granite, 0, y - .461, s * .27, .227, .83, .054, f);
    box(k.paving, 0, y - .45, s * .301, .104, .918, .063, f);
  }
  box(k.paving, 0, y, 0, 1.197, .134, .791, f);
  const b: Face = (u, h, v) => f(u, y + h, v);
  for (const s of both) bronze.strut(b(-.115, .055, s * .09), b(-.08, .312, s * .119), .072);
  casting(bronze, b, [
    [-.854, .542, .037, .113], [-.722, .494, .182, .226], [-.533, .464, .315, .301],
    [-.368, .46, .368, .335], [-.206, .503, .404, .336], [.032, .545, .409, .319],
    [.158, .641, .354, .281], [.274, .742, .321, .228], [.345, .873, .249, .171],
    [.408, .963, .201, .154], [.491, 1.067, .179, .141], [.567, 1.134, .18, .133],
    [.668, 1.187, .164, .148], [.739, 1.214, .142, .135], [.821, 1.254, .084, .082],
    [1.191, 1.562, .012, .008],
  ]);
  casting(bronze, b, [[.106, 1.322, .013, .017], [.286, 1.266, .046, .077],
    [.467, 1.257, .063, .074], [.69, 1.291, .027, .056]], 9);
  for (const s of both) {
    wing(k, bronze, b, s);
    k.steel.strut(b(.724, 1.273, s * .092), b(.724, 1.273, s * .149), .054, 8);
    k.steel.chain([b(.273, .899, s * .14), b(.226, .657, s * .254),
      b(.179, .516, s * .261), b(.134, .23, s * .199)], .062);
    for (let j = 0; j < 4; j++)
      bronze.strut(b(.156, .299 + j * .086, s * (.211 + j * .017)),
        b(.264, .267 + j * .086, s * (.229 + j * .016)), .037);
  }
}

// A flared bronze vessel sits on dark river stones. Curve the
// profile back down inside the rim so the mouth stays open from above.
export function vessel(k: Landscape, bronze: Members) {
  const f = localFace(...urn.centre, urn.angle);
  loft(k.granite, f, 0, 0, ellipse(1.886, 1.886, 32), [[.046, 1], [.068, .979]]);
  for (let j = 0; j < 3; j++) {
    const n = 10 + 5 * j;
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n + j * .326;
      const r = .326 + j * .224 + Math.cos(a * 7) * .048;
      const p = turn(f, r * Math.cos(a), r * Math.sin(a), a + .639);
      const h = .103 + .019 * Math.sin(i * 15.4 + j);
      loft(i % 3 ? k.steel : k.granite, p, 0, 0, ellipse(.191, .259, 6),
        [[.063, .863], [h, 1], [h + .022, .652]]);
    }
  }
  loft(bronze, f, 0, 0, ellipse(2, 2, 28), [[.044, .197], [.117, .216], [.151, .198],
    [.432, .237], [.922, .384], [1.049, .437], [1.154, .472], [1.158, .425],
    [1.043, .391], [.763, .311], [.476, .193]]);
  for (let i = 0; i < 8; i++) {
    const p = turn(f, 0, 0, i * Math.PI / 4);
    k.steel.chain([p(-.083, .597, .283), p(0, .427, .241),
      p(.083, .597, .283), p(0, .696, .326)], .019, 4, true);
  }
}
