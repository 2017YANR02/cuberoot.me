import { ShapeUtils, Vector2 } from 'three';
import { between, front, length, localFace, offsetPoint, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { fillet, mediaSite, pi, shift, shop, signs, street, type Port } from './space-shanghai-qiantan-media-kit';
import { originLiftTrim } from './space-shanghai-qiantan-origin-west-details';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Origin New Bund, 08-02 to 13-01 and 13-01 to Friendship Park. The
// separate 30 m crossing north of the event hall belongs to bankO03.
// Tender spans: https://www.shbtpm.com/info/detail/69086
// Western aerial: https://gcdn.meidianbang.cn/comdata/83439/202511/20251107141311eb010a.jpg
const gallery = 1375762975, hotel = 1064509399;
const left = -48.89, right = -44.45, half = (right - left) / 2;
const junction = 106.04, deckDepth = .537;
const support = 2.15, pier = support + 36.95;
const shaft = pier + 2.65, stairs = shaft + 2.22;
const park = -.1, landing = park + .016;

function finishes({ g, m }: Port) {
  return {
    porcelain: new Members(g, m.edge), nickel: new Members(g, m.rail),
    bronze: new Members(g, m.bronze), stone: new Members(g, m.stone),
    strip: new Members(g, m.strip),
  };
}
type Finishes = ReturnType<typeof finishes>;

// Recreate only the two contact edges. The north end lands on the round
// south tip of the retail gallery. The opposite chord joins the hotel
// terrace between w(9.76,-.77) and n(9.3,15.96) in waldorf-podium.
function abutments(f: Face) {
  const ring = fillet([[-.59, 52.57], [-43.72, 76.93], [-49.01, 75.71], [-49.01, 5.61]],
    [0, 2.8, 4.2, 0], 4).slice(1, -1).reverse();
  const point = (x: number) => {
    const j = ring.findIndex(p => p[0] >= x);
    const a = ring[j - 1], b = ring[j];
    return planPoint(f, x, between(a, b, (x - a[0]) / (b[0] - a[0]))[1]);
  };
  const north = [point(left), ...ring.filter(([x]) => x > left && x < right)
    .map(([x, z]) => planPoint(f, x, z)), point(right)];
  const south = [planPoint(f, right, 112.198389), planPoint(f, left, 112.459335)];
  return { north, south };
}

// A continuous walking surface at world Y 5.26. Leave both terminal
// faces open against the existing deck ends and keep the three paths
// through the junction free from internal walls or guard panels.
function slab(m: Finishes, north: Plan, south: Plan, arm: Face, angle: number) {
  const t = half * Math.tan(angle);
  const corner = [planPoint(arm, t, -half), planPoint(arm, stairs, -half),
    planPoint(arm, stairs, half), planPoint(arm, -t, half)];
  const plan = [...north, ...south, ...corner];
  const at = (i: number, drop: number): Vec3 => [plan[i][0], shop - drop, plan[i][1]];
  for (const [a, b, c] of ShapeUtils.triangulateShape(plan.map(([x, z]) => new Vector2(x, -z)), [])) {
    m.stone.triangle(at(a, 0), at(b, 0), at(c, 0));
    m.porcelain.triangle(at(c, deckDepth), at(b, deckDepth), at(a, deckDepth));
  }
  const cheek = (a: Point, b: Point) => {
    const axis = front(a, b), w = length(a, b) / 2;
    const edge = (x: number) => [
      axis(x, shop - deckDepth), axis(x, shop - .454, .062),
      axis(x, shop - .387, .014), axis(x, shop - .318, .014), axis(x, shop),
    ];
    const p = edge(-w), q = edge(w);
    for (let j = 0; j < 4; j++) {
      const finish = j === 2 ? m.strip : j === 1 ? m.nickel : m.porcelain;
      finish.quad(p[j], q[j], q[j + 1], p[j + 1]);
    }
  };
  cheek(north[north.length - 1], south[0]);
  cheek(south[1], corner[0]);
  cheek(corner[0], corner[1]);
  cheek(corner[2], corner[3]);
  cheek(corner[3], north[0]);
  // The two independently exported floors have sub-millimetre offsets.
  for (const run of [north, south]) {
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1], b = run[i], edge = front(a, b), w = length(a, b) / 2;
      for (const s of signs) {
        const v = s * .087;
        m.nickel.quad(edge(w * s, shop + .008), edge(-w * s, shop + .008),
          edge(-w * s, shop, v), edge(w * s, shop, v));
      }
    }
  }
}

// Share one cross section at each bend and stair landing. This prevents
// overlapping top faces at the elbow or side faces at a change of pitch.
function sweep(material: Members, sections: Vec3[][], openBottom = false) {
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1], b = sections[i];
    for (let j = 0; j < (openBottom ? 3 : 4); j++) {
      const n = (j + 1) % 4;
      material.quad(a[j], b[j], b[n], a[n]);
    }
  }
  const a = sections[0], b = sections[sections.length - 1];
  material.quad(a[0], a[1], a[2], a[3]);
  material.quad(b[3], b[2], b[1], b[0]);
}

function rail(k: Port, m: Finishes, line: Plan, sharedPost = false) {
  k.band(line, shop + .084, 1.013, k.m.clear);
  const at = ([x, z]: Point, h: number): Vec3 => [x, shop + h, z];
  const section = (width: number, low: number, high: number) => line.map((_, i) => {
    const a = offsetPoint(line, i, width / 2), b = offsetPoint(line, i, -width / 2);
    return [at(a, low), at(a, high), at(b, high), at(b, low)];
  });
  sweep(m.porcelain, section(.128, 0, .122), true);
  sweep(m.nickel, section(.091, 1.081, 1.157));
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], steps = Math.ceil(length(a, b) / 2.452);
    for (let j = i === 1 && !sharedPost ? 0 : 1; j <= steps; j++) {
      const p = between(a, b, j / steps);
      m.nickel.strut(at(p, .114), at(p, 1.089), .06);
    }
  }
}

function balustrades(k: Port, m: Finishes, f: Face, arm: Face, angle: number) {
  const v = half - .087;
  const across = (x: number, z: number) => planPoint(arm, x, z);
  const along = (x: number, z: number) => planPoint(f, x, z);
  const turn = (z: number) => across(-z * Math.tan(angle) - .087 / Math.cos(angle), z);
  // The original western rail leaves a narrow passage alongside the
  // glazed lounge. Preserve that opening and meet the rail on its west.
  rail(k, m, [along(-42.05, 75.8), along(-42.58, 76.003), along(-43.81, 76.271),
    along(right - .087, 76.31), along(right - .087, 112.145), along(-44.657, 112.921)], true);
  rail(k, m, [along(left, 71.37), along(left + .087, 73.798), turn(v), across(shaft - 1.033, v)]);
  rail(k, m, [across(shaft + 1.033, v), across(stairs, v)]);
  rail(k, m, [across(stairs, -v), turn(-v), along(left + .087, 112.319), along(left + .087, 113.21)]);
}

function pierAt(k: Port, f: Face, x: number, z: number, base: number) {
  const { spin, box, m } = k, top = shop - deckDepth;
  const h = top - .219 - base;
  spin(f, m.edge, [x, base + h / 2, z], .756, .602, h, 12);
  spin(f, m.rail, [x, base + .087, z], .623, .679, .177, 12);
  box(f, m.edge, [1.557, .227, 3.518], [x, top - .112, z]);
}

function stair(m: Finishes, f: Face) {
  const w = 2.115, rise = (shop - landing) / 34;
  const h = (i: number) => shop - i * rise;
  const u = (i: number) => stairs + i * .373 + (i >= 17 ? 1.152 : 0);
  const under = (i: number) => Math.max(park - .049, h(i) - deckDepth);
  // Close the two exposed shoulders of the wider bridge deck.
  for (const [a, b] of [[half, w], [-w, -half]]) {
    m.porcelain.quad(f(stairs, under(0), a), f(stairs, under(0), b),
      f(stairs, shop, b), f(stairs, shop, a));
  }
  for (let i = 0; i < 34; i++) {
    const x = u(i), y = h(i + 1), edge = i === 33 ? x + 2.26 : u(i + 1);
    const z = i === 33 ? edge : edge - .061;
    m.stone.quad(f(x, y, w), f(x, y, -w), f(x, h(i), -w), f(x, h(i), w));
    m.stone.quad(f(x, y, w), f(z, y, w), f(z, y, -w), f(x, y, -w));
    if (i < 33) {
      m.nickel.quad(f(z, y, w), f(edge, y, w), f(edge, y, -w), f(z, y, -w));
      m.porcelain.quad(f(x, under(i), -w), f(edge, under(i + 1), -w),
        f(edge, under(i + 1), w), f(x, under(i), w));
    }
    for (const s of signs) {
      const a = f(x, under(i), s * w), b = f(edge, under(i + 1), s * w);
      const c = f(edge, y, s * w), d = f(x, y, s * w);
      if (s > 0) m.porcelain.quad(a, b, c, d);
      else m.porcelain.quad(b, a, d, c);
    }
  }
  m.porcelain.quad(f(u(33) + 2.26, park - .049, w), f(u(33) + 2.26, park - .049, -w),
    f(u(33) + 2.26, landing, -w), f(u(33) + 2.26, landing, w));
  // Two flights with a level rest between them. The rail follows the
  // flight pitch and turns level over both landings.
  const runs = [[stairs, shop], [u(16), h(17)], [u(17), h(17)], [u(33), landing]];
  for (const s of signs) {
    const section = (height: number, r: number) => runs.map(([x, base]) => {
      const y = base + height, z = 2.084 * s;
      return [f(x, y - r, z + r), f(x, y + r, z + r), f(x, y + r, z - r), f(x, y - r, z - r)];
    });
    sweep(m.nickel, section(1.119, .0415));
    sweep(m.porcelain, section(.873, .038));
    for (let i = 1; i < runs.length; i++) {
      const [a, base] = runs[i - 1], [b, end] = runs[i], n = i === 2 ? 3 : 16;
      const at = (j: number, y: number) => f(a + (b - a) * j / n,
        Math.max(park, base + (end - base) * j / n + y), s * 2.084);
      for (let j = 1; j <= n; j++) m.porcelain.strut(at(j, -.189), at(j, 1.09), .056);
    }
  }
}

function elevator(k: Port, m: Finishes, f: Face) {
  const { box, spin, m: mat } = k;
  const base = park - .06, top = 9.853;
  spin(f, mat.edge, [0, (base + top) / 2, 0], 2.014, 2.014, top - base, 16);
  for (const y of [landing, shop]) {
    box(f, mat.bronze, [1.96, 2.96, .336], [0, y + 1.478, -1.91]);
    for (const s of signs) box(f, mat.gold, [.874, 2.61, .058], [s * .451, y + 1.3, -2.077]);
    box(f, mat.strip, [1.91, .073, .065], [0, y + 2.846, -2.093]);
  }
  originLiftTrim(k, m, f, landing);
}

export const qiantanOriginParkBridge: ShanghaiSite = {
  key: 'qiantanOriginParkBridge', ways: [], requires: [gallery, hotel],
  build(lots, material, font) {
    const k = mediaSite(lots, material, font, 'Origin New Bund park crossing', [-2807, 10213]);
    const p = k.outline(gallery), centre = between(p[2], p[3], .5);
    const yaw = Math.atan2(p[3][0] - p[2][0], p[2][1] - p[3][1]);
    const f = localFace(...centre, yaw);
    // Parallel to OSM way/744899690 in huangpu.json. The branch clears
    // the north-west corner of the hotel before turning above Qianyao Road.
    const heading = Math.atan2(51.7, -173.7), angle = pi + yaw - heading;
    const arm = localFace(...planPoint(f, left, junction), heading);
    const { north, south } = abutments(f), m = finishes(k);
    slab(m, north, south, arm, angle);
    balustrades(k, m, f, arm, angle);
    // The first span bears on the existing 08-02 beam and the hotel forecourt.
    pierAt(k, shift(f, (left + right) / 2, 75.823 + 34.58, pi / 2), 0, 0, street);
    pierAt(k, arm, support, 0, street);
    pierAt(k, arm, pier, 0, park);
    stair(m, arm);
    elevator(k, m, shift(arm, shaft, 4.222));
    for (const finish of Object.values(m)) finish.flush();
    return k.group();
  },
};
