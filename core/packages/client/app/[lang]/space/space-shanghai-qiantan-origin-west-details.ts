import { ShapeUtils, Vector2 } from 'three';
import { between, counterclockwise, front, length, localFace, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { fillet, inPlan, mediaSite, move, pi, shift, shop, signs, street, type Port } from './space-shanghai-qiantan-media-kit';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Origin New Bund 08-02. The western aerial distinguishes the planted
// northern deck, inlaid ovals, alternating flights and hedges on Qianyao
// Road and the landing of the footbridge beside the park café.
// https://gcdn.meidianbang.cn/comdata/83439/202511/20251107141311eb010a.jpg
// https://www.kpf.com/project/origin-new-bund
const way = 1375762975;
const deck = street + 11.6;
const grade = -.349;

function finishes({ g, m, finish }: Port) {
  return {
    nickel: new Members(g, m.rail), bronze: new Members(g, m.bronze),
    porcelain: new Members(g, m.edge), stone: new Members(g, m.stone),
    light: new Members(g, m.moss), dark: new Members(g, m.leaf),
    pavers: new Members(g, exteriorFinish(finish('Brown terrace paving', 0x684e44, .048, .74, .072), 'terrace')),
  };
}
type Finishes = ReturnType<typeof finishes>;

// Draw the exposed face and its edge. No lower caps inside the structural
// slab or backing panels behind the planting that is already in the model.
function surface(material: Members, path: Plan, y: number, holes: Plan[] = []) {
  const vectors = (ring: Plan) => ring.map(([x, z]) => new Vector2(x, -z));
  const points = path.concat(...holes).map(([x, z]): Vec3 => [x, y, z]);
  for (const [i, j, l] of ShapeUtils.triangulateShape(vectors(path), holes.map(vectors))) {
    const a = points[i], b = points[j], c = points[l];
    material.triangle(a, b, c, a[0], a[2], b[0], b[2], c[0], c[2]);
  }
}

function curb(material: Members, path: Plan, y: number) {
  const plan = counterclockwise(path);
  plan.forEach(([x, z], i) => {
    const [u, v] = plan[(i + 1) % plan.length];
    material.quad([x, deck, z], [x, y, z], [u, y, v], [u, deck, v]);
  });
}

function garden(k: Port, m: Finishes, f: Face) {
  const { box } = k;
  const oval = (x: number, z: number, a: number, b: number, steps = 24) =>
    Array.from({ length: steps }, (_, i) => {
      const t = i * 2 * pi / steps;
      return planPoint(f, x + a * Math.cos(t), z + b * Math.sin(t));
    });
  // The original two grass islands stand a little higher than the new
  // infill. Cut them out of the new lawn, including the smaller return.
  const north = fillet(inPlan(f, [
    [-42.68, -57], [-41.91, -70.8], [-39.1, -75.34], [-34.17, -75.15],
    [-28.05, -64.18], [-24.37, -54.6], [-14.74, -40.29], [-9.68, -30.35],
    [-13.16, -24.96], [-23.26, -21.39], [-35.7, -17.14], [-42.58, -18.33],
    [-43.17, -32.61],
  ]), 3.53, 3);
  surface(m.light, north, deck + .163, [
    move(oval(-34, -52.8, 6.78, 16.8), -.208), move(oval(-27, -30.8, 5.5, 7.23), -.208),
  ]);
  curb(m.light, north, deck + .163);
  const paving = oval(-36.42, -64.8, 4.73, 10.38, 32);
  surface(m.stone, paving, deck + .214);
  curb(m.stone, paving, deck + .214);
  const bay = Array.from({ length: 19 }, (_, j) =>
    planPoint(f, -43.92 + 4.862 * Math.sin(j * pi / 18), -37.366 - 8.17 * Math.cos(j * pi / 18)));
  surface(m.stone, bay, deck + .209);
  curb(m.stone, bay, deck + .209);

  // Low service covers on the north roof. Their heights and the service
  // grille spacing are estimated from the paving, not a mechanical survey.
  box(f, k.m.stone, [5.27, .239, 3.053], [-29.6, deck + .261, -42.12]);
  for (const [x, z, size] of [[-32.8, -35.97, 1.49], [-29.79, -32.21, 1.13],
    [-33.16, -28.2, 1.58], [-23.59, -33.43, .86]]) {
    box(f, k.m.rail, [size, .212, size], [x, deck + .256, z]);
    const h = deck + .366, r = size * .397;
    m.bronze.quad(f(x - r, h, z + r), f(x + r, h, z + r), f(x + r, h, z - r), f(x - r, h, z - r));
    for (const i of [-1, 0, 1]) {
      const d = z + i * r * .496;
      m.nickel.quad(f(x - r, h, d + .077), f(x + r, h, d + .077),
        f(x + r, h + .086, d - .031), f(x - r, h + .086, d - .031));
    }
  }

  // Retain the original circular planting. Follow the green edge on the
  // west and stop short of the outward-leaning dining pavilion.
  const inset = (run: Plan) => {
    const edge = counterclockwise(run), path = move(edge, -.149), y = deck + .091;
    surface(m.pavers, path, y);
    surface(m.porcelain, edge, y, [path]);
    curb(m.porcelain, edge, y);
  };
  const arc = (outer: boolean) => Array.from({ length: 23 }, (_, i) => {
    const t = i / 22, a = 4.84 * (t - .5), w = Math.sin(pi * t);
    const x = outer ? 4.96 + 1.38 * w : 4.28;
    const z = outer ? 5.03 + w * (2.64 - 1.64 * Math.sin(a)) : 4.19;
    return planPoint(f, -23.5 + x * Math.cos(a), 31 + z * Math.sin(a));
  });
  inset([...arc(true), ...arc(false).reverse()]);
  inset(oval(-9.31, 47.04, 4.89, 6.81));
  inset(fillet(inPlan(f, [[-43.86, 21.44], [-43.13, 21.46], [-42.49, 29.17], [-40.6, 34.12],
    [-40.59, 35.82], [-42.02, 36.29], [-43.57, 35.85], [-43.93, 34.36]]), .69, 3));
}

// The roof photograph resolves a dark horizontal break behind the tall
// bronze ribs. Stay on bankO03's forty actual chords at both levels.
function pavilion(k: Port, m: Finishes, f: Face) {
  const room = shift(f, -29.51, 48.9);
  const point = (i: number, t: number, out = 0): Vec3 => {
    const a = i * pi / 20;
    return room((10.15 + 1.77 * t + out) * Math.cos(a), deck + t * 5.81,
      (12.27 + 1.6 * t + out) * Math.sin(a));
  };
  for (let i = 0; i < 40; i++) {
    const frame = (t: number) => {
      const a = point(i, t), b = point(i + 1, t);
      const across = (q: number, d: number): Vec3 => [
        a[0] + (b[0] - a[0]) * q + (b[2] - a[2]) * d, a[1],
        a[2] + (b[2] - a[2]) * q - (b[0] - a[0]) * d,
      ];
      return [across(.482, 0), across(.5, .035), across(.518, 0)];
    };
    const a = frame(.035), b = frame(1);
    for (let j = 0; j < 2; j++) m.nickel.quad(a[j], b[j], b[j + 1], a[j + 1]);
    for (const [h, y] of [[0, .038], [.425, .448]]) {
      const band = h ? m.nickel : m.bronze;
      band.quad(point(i, h, .034), point(i, y, .066), point(i + 1, y, .066), point(i + 1, h, .034));
    }
  }
  const roof = deck + 5.81 + .739;
  k.box(room, k.m.rail, [1.81, .161, 1.065], [2.79, roof + .074, 4.33]);
  k.box(room, k.m.bronze, [1.593, .061, .879], [2.79, roof + .173, 4.33]);
}

function hedge(k: Port, m: Finishes, line: Face, span: number, seed: number) {
  const width = span - .036, n = Math.ceil(width / 1.056);
  k.box(line, k.m.stone, [span, .361, 1.16], [0, grade + .17, .563]);
  // Low irregular crowns, with the back return against the platform.
  const section = (i: number) => {
    const u = i * width / n - width / 2, v = seed + i * 2.413;
    const y = grade + .779 + Math.sin(v) * .07 + Math.cos(i * .841) * .057;
    return [line(u, grade + .338, .024), line(u, y - .056, .099),
      line(u, y + .058, .484 + Math.sin(v) * .116), line(u, y + .032 * Math.cos(v), .946),
      line(u, grade + .34, 1.058)];
  };
  for (let i = 0; i < n; i++) {
    const a = section(i), b = section(i + 1);
    for (let j = 0; j < 4; j++) {
      const mat = j === 1 && (i + seed) % 4 === 1 ? m.light : m.dark;
      mat.quad(a[j], a[j + 1], b[j + 1], b[j]);
    }
    if (i === 0 || i === n - 1) {
      const end = i === 0 ? a : b.reverse();
      for (let j = 1; j < 4; j++) m.dark.triangle(end[0], end[j + 1], end[j]);
    }
  }
}

// Storefront centres are measured between the original paired brass pulls.
// The three lower doorways open onto the higher stone platform. Interpolate
// the actual OSM curb rather than assuming it is parallel to the storefronts.
function highStreet(k: Port, m: Finishes, f: Face, p: Plan) {
  const project = ([x, z]: Point): Point => {
    const [a, , b] = f(0, 0), [c, , d] = f(1, 0);
    return [(x - a) * (c - a) + (z - b) * (d - b), (z - b) * (c - a) - (x - a) * (d - b)];
  };
  const kerb: Plan = [project(p[7]), [-49.94, -9.21], [-49.96, 9.21], ...p.slice(8, 11).map(project)];
  const at = (z: number) => {
    const i = kerb.findIndex(q => q[1] >= z);
    const a = kerb[i - 1], b = kerb[i];
    return planPoint(f, between(a, b, (z - a[1]) / (b[1] - a[1]))[0], z);
  };
  const low = [-54.988, -14.437, 50.635];
  for (const z of low) {
    const stair = front(at(z + 1.72), at(z - 1.72));
    const step = (street - grade) / 4, w = 1.723;
    for (let j = 0; j < 3; j++) {
      const y = street - (j + 1) * step, a = .396 * j - .016, b = a + .396;
      const base = j === 2 ? grade - .016 : y - step;
      m.stone.quad(stair(-w, y, b), stair(w, y, b), stair(w, y, a), stair(-w, y, a));
      m.stone.quad(stair(-w, base, b), stair(w, base, b), stair(w, y, b), stair(-w, y, b));
      for (const s of signs) {
        const start = s > 0 ? a : b, end = s > 0 ? b : a;
        m.stone.quad(stair(w * s, grade - .016, start), stair(w * s, y, start),
          stair(w * s, y, end), stair(w * s, grade - .016, end));
      }
    }
  }
  const beds = [[-62.73, -56.91], [-53.06, -37.58], [-33.01, -16.38],
    [12.02, 28.51], [32.34, 48.71], [52.55, 62.11]];
  beds.forEach(([a, b], i) => hedge(k, m, front(at(b), at(a)), length(at(a), at(b)), i));
  for (const floor of [street, shop]) {
    const lower = floor === street;
    for (const z of lower ? low : [-56.436, -29.944, 37.266, 66.006]) {
      const door = shift(f, lower ? -46.58 : -43.78, z, pi / 2);
      for (const side of signs) {
        m.nickel.strut(door(1.285 * side, floor, .064), door(1.285 * side, floor + 3.34, .064), .141, 4, .086);
        m.nickel.strut(door(.055 * side, floor + .104, .058), door(1.27 * side, floor + .104, .058), .113, 4, .12);
      }
      const h = floor + 3.324;
      m.bronze.quad(door(-1.33, h), door(1.33, h), door(1.33, h, .789), door(-1.33, h, .789));
      m.nickel.quad(door(-1.33, h, .789), door(1.33, h, .789),
        door(1.33, h + .049, .789), door(-1.33, h + .049, .789));
    }
  }
}

// The park mesh is higher than the plain under the carriageway. At this
// end it covers the lowest two boxes of the existing 34-step flight.
const turf = -.1;
const landing = turf + .016;

function parkStairs(k: Port, m: Finishes, f: Face) {
  const head = -2.22, tread = .373, rise = (shop + .35) / 34;
  const foot = head - 32 * tread;
  k.box(f, k.m.stone, [4.012, .103, 2.214], [0, landing - .0515, foot - 1.104]);
  for (let i = 0; i < 32; i++) {
    const y = shop - (i + 1) * rise, z = head - (i + 1) * tread - .001;
    const edge = (u: number) => [f(u, y - .02, z - .005), f(u, y + .007, z - .005),
      f(u, y + .007, z + .052), f(u, y, z + .073)];
    const a = edge(-2.039), b = edge(2.039);
    for (let j = 0; j < 3; j++) m.nickel.quad(a[j], a[j + 1], b[j + 1], b[j]);
  }
  // The folded soffit terminates inside the lawn. Keep the vertical
  // faces of all treads visible through the rail from the park path.
  const h = (i: number) => shop - i * rise, z = (i: number) => head - i * tread;
  const section = (i: number) => [
    f(-1.968, h(i) - .377, z(i)), f(-1.535, h(i) - .502, z(i)),
    f(1.535, h(i) - .502, z(i)), f(1.968, h(i) - .377, z(i)),
  ];
  const a = section(32), b = section(0);
  for (let j = 0; j < 3; j++) m.porcelain.quad(a[j], a[j + 1], b[j + 1], b[j]);
  for (const s of signs) {
    const at = (i: number, height: number) => f(2.098 * s, h(i) + height, z(i));
    m.porcelain.strut(at(0, .851), at(34, .851), .089, 4, .071);
    for (let i = 1; i < 34; i += 2) m.porcelain.strut(at(i, -.061), at(i, 1.027), .053);
  }
}

export function originLiftTrim(k: Port, m: Pick<Finishes, 'nickel' | 'bronze' | 'porcelain'>, f: Face, lower = -.35) {
  k.box(f, k.m.stone, [3.08, .098, 2.64], [0, landing - .049, -3.329]);
  // Match the original sixteen-sided shaft. Both seams run clear of the
  // door heads on the park level and the elevated landing.
  const point = (i: number, y: number, radius: number) =>
    f(radius * Math.sin(i * pi / 8), y, radius * Math.cos(i * pi / 8));
  for (let i = 0; i < 16; i++) {
    for (const y of [3.24, 9.376]) {
      m.nickel.quad(point(i, y, 2.014), point(i + 1, y, 2.014),
        point(i + 1, y + .036, 2.035), point(i, y + .036, 2.035));
    }
    m.porcelain.quad(point(i, 9.719, 2.014), point(i + 1, 9.719, 2.014),
      point(i + 1, 9.838, 2.092), point(i, 9.838, 2.092));
    m.nickel.quad(point(i, 9.838, 2.092), point(i + 1, 9.838, 2.092),
      point(i + 1, 9.853, 2.014), point(i, 9.853, 2.014));
  }
  for (const y of [lower, shop]) {
    const base = y === shop ? shop : landing;
    for (const s of signs) {
      m.nickel.strut(f(.937 * s, base, -2.077), f(.937 * s, y + 2.683, -2.077), .183, 4, .094);
    }
    m.nickel.strut(f(-.985, y + 2.665, -2.077), f(.985, y + 2.665, -2.077), .19, 4, .108);
    const a = base + .006;
    m.bronze.quad(f(-.923, a, -2.104), f(.923, a, -2.104), f(.923, base, -2.228), f(-.923, base, -2.228));
  }
}

function crossing(k: Port, m: Finishes, f: Face) {
  const start = -77.29, end = -49.005, z = -35.3;
  const turn = shift(f, -79.51, z);
  parkStairs(k, m, turn);
  originLiftTrim(k, m, shift(turn, 0, 8.46));
  for (const s of signs) {
    // Open side at the head of the stairs. Fold a narrow shoe back from
    // each glass rail, keeping the street clearance of bankO03 unchanged.
    const profile = (x: number) => [
      f(x, shop + .121, z + 2.169 * s), f(x, shop + .121, z + 2.076 * s),
      f(x, shop + .021, z + 2.063 * s), f(x, shop + .007, z + 1.939 * s),
      f(x, shop, z + 1.906 * s),
    ];
    const a = profile(s > 0 ? start : end), b = profile(s > 0 ? end : start);
    for (let i = 0; i < 4; i++) {
      const material = i === 2 ? m.nickel : m.porcelain;
      material.quad(a[i], b[i], b[i + 1], a[i + 1]);
    }
    const edge = z + 2.133 * s;
    m.porcelain.strut(f(start, shop + 1.145, edge), f(end, shop + 1.145, edge), .096, 4, .069);
    const lip = (x: number) => [f(x, shop - .493, z + s * 2.22),
      f(x, shop - .448, z + s * 2.279), f(x, shop - .413, z + s * 2.22)];
    const p = lip(s > 0 ? start : end), q = lip(s > 0 ? end : start);
    m.porcelain.quad(p[0], q[0], q[1], p[1]);
    m.nickel.quad(p[1], q[1], q[2], p[2]);
  }
  for (let i = 0; i <= 5; i++) {
    const x = start + .165 + (end - start - .33) * i / 5;
    const seam = (w: number): Vec3[] => [
      f(x - .067, shop, z + w), f(x - .029, shop + .007, z + w),
      f(x + .029, shop + .007, z + w), f(x + .067, shop, z + w),
    ];
    const a = seam(1.907), b = seam(-1.907);
    for (let j = 0; j < 3; j++) m.nickel.quad(a[j], a[j + 1], b[j + 1], b[j]);
  }
}

export const qiantanOriginWestDetails: ShanghaiSite = {
  key: 'qiantanOriginWestDetails', ways: [], requires: [way],
  build(lots, material, font) {
    const k = mediaSite(lots, material, font, 'Origin New Bund western terraces', [-2807, 10213]);
    const p = k.outline(way), middle = between(p[2], p[3], .5);
    const f = localFace(...middle, Math.atan2(p[3][0] - p[2][0], p[2][1] - p[3][1]));
    const m = finishes(k);
    garden(k, m, f);
    pavilion(k, m, f);
    highStreet(k, m, f, p);
    crossing(k, m, f);
    for (const finish of Object.values(m)) finish.flush();
    return k.group();
  },
};
