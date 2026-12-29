import { between, front, length, localFace, planPoint, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { capsule, deck, mediaSite, pi, shift, signs, street, type Port } from './space-shanghai-qiantan-media-kit';
import { mediaPlanting } from './space-shanghai-qiantan-media-river-details';
import { contour, office, profile, type Office } from './space-shanghai-qiantan-media-tower';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// TJAD, Origin New Bund 08-02, northeast office. Use the bones, floor
// heights, bridge edges and passages of bankO01. Local trim dimensions
// follow the related T2/T3 halls on the other side of the street.
// https://www.sohu.com/a/1087700548_121123902
// https://www.kpf.com/project/origin-new-bund
const origin: Point = [-2738.075, 10134.825];
const way = 1375762974;
const soffit = street + 9.249;

function finishes({ g, m }: Port) {
  return {
    white: new Members(g, m.edge), nickel: new Members(g, m.rail),
    bronze: new Members(g, m.bronze), oak: new Members(g, m.veneer), strip: new Members(g, m.strip),
    light: new Members(g, m.moss), dark: new Members(g, m.leaf),
  };
}
type Finishes = ReturnType<typeof finishes>;

function portal(m: Finishes, f: Face) {
  // Close the 40 mm gap behind the existing light along the two exposed
  // quadrants of the canopy and the straight run between them.
  const rim = capsule(f, 0, 26.25, 27.34, 7.52, 1.84, 6);
  const nose = capsule(f, 0, 26.25, 27.421, 7.601, 1.88, 6);
  const at = (p: Point, h: number): Vec3 => [p[0], soffit + h, p[1]];
  const fold = (j: number) => [
    at(rim[j], .023), at(nose[j], .146), at(nose[j], .238), at(rim[j], .349),
  ];
  for (let i = 13; i <= 27; i++) {
    const a = fold(i), b = fold((i + 1) % rim.length);
    m.white.quad(a[0], a[1], b[1], b[0]);
    m.nickel.quad(a[2], a[3], b[3], b[2]);
  }
  // Curved returns between the rectangular end piers and the soffit.
  for (const s of signs) {
    const x = 13.2325, r = 1.74;
    const p = (u: number, h: number, d: number) => f(s * u, h, d);
    const arc = (i: number, d: number) => {
      const a = i * pi / 16;
      return p(x - r + r * Math.cos(a), soffit - r + r * Math.sin(a), d);
    };
    const a = s > 0 ? 28.48 : 24.66, b = s > 0 ? 24.66 : 28.48;
    for (let i = 0; i < 8; i++) {
      m.white.triangle(p(x, soffit, a), arc(i + 1, a), arc(i, a));
      m.white.triangle(p(x, soffit, b), arc(i, b), arc(i + 1, b));
      m.white.quad(arc(i, a), arc(i + 1, a), arc(i + 1, b), arc(i, b));
    }
  }
  // Match the original eight-sided shafts at the top of each rolled base.
  for (const x of [-9, 0, 9]) {
    const [u, , v] = f(x, street, 27.67);
    const ring = (i: number) => {
      const a = i * pi / 8;
      const p = (r: number, y: number): Vec3 => [u + r * Math.cos(a), street + y, v + r * Math.sin(a)];
      return [p(.917, 0), p(.889, .186), p(.87, .228), p(i % 2 ? .7625 * Math.cos(pi / 8) : .7625, .25)];
    };
    for (let i = 0; i < 16; i++) {
      const a = ring(i), b = ring(i + 1);
      for (let j = 0; j < 3; j++) {
        const trim = j === 1 ? m.bronze : m.nickel;
        trim.quad(a[j], a[j + 1], b[j + 1], b[j]);
      }
    }
  }
}

function entrance(k: Port, m: Finishes, f: Face) {
  for (const side of signs) {
    const gate = shift(f, side * 4.5, 23.86);
    // Keep both paired doors open, framing the retracted leaves and the
    // second seal behind the existing side pier. Central clear width 2.84 m.
    for (const d of [0, -2.52]) {
      for (const s of signs) {
        const x = s * 1.453;
        m.nickel.strut(gate(x, street, d + .047), gate(x, street + 3.23, d + .047), .066);
        k.band([planPoint(gate, x, d + .047), planPoint(gate, 1.72 * s, d + .047)], street, 3.22, k.m.clear);
        m.bronze.strut(gate(s * 1.505, street + .825, d + .15), gate(s * 1.505, street + 1.723, d + .15), .047);
        for (const h of [.848, 1.7]) {
          m.bronze.strut(gate(s * 1.505, street + h, d + .047), gate(s * 1.505, street + h, d + .15), .039);
        }
        if (d) m.nickel.strut(gate(s * 1.74, street, d), gate(s * 1.74, street + 3.296, d), .115);
      }
      m.bronze.strut(gate(-1.794, street + 3.233, d), gate(1.794, street + 3.233, d), .226, 4, .114);
      const y = street + .007;
      m.nickel.quad(gate(-1.66, y, d + .091), gate(1.66, y, d + .091),
        gate(1.66, y, d - .091), gate(-1.66, y, d - .091));
    }
    k.band([planPoint(gate, -side * 1.74, 0), planPoint(gate, -side * 1.74, -2.52)], street, 3.25, k.m.clear);
    for (let j = 0; j < 6; j++) {
      const z = -2.57 + j * .431, back = z + .421, y = street + 3.28;
      m.oak.quad(gate(-1.74, y, z), gate(1.74, y, z), gate(1.74, y, back), gate(-1.74, y, back));
    }
    // Non-slip nosings on the existing split steps. Stop at the ramp.
    for (let i = 0; i < 3; i++) {
      const h = street - .14 * (i + 1), z = 32.1555 + .452 * i;
      const a = side * 8.55 - 7.055, b = a + 14.11;
      const edge = (x: number) => [f(x, h - .03, z + .006), f(x, h + .006, z + .006),
        f(x, h + .006, z - .077), f(x, h, z - .094)];
      const p = edge(a), q = edge(b);
      for (let j = 0; j < 3; j++) m.nickel.quad(p[j], q[j], q[j + 1], p[j + 1]);
    }
  }
}

// The water motif continues inside the office halls. Return the oak
// reveals to the existing lift portals, retaining the original door lights.
function lobby(m: Finishes, f: Face) {
  const wall = shift(f, 0, 8.125);
  const panel = (left: number, right: number) => {
    const p = (x: number, z: number) => [wall(x, street, z), wall(x, street + 3.545, z)];
    const a = p(left, 0), b = p(left, .158), c = p(right, .158), d = p(right, 0);
    m.oak.quad(a[0], b[0], b[1], a[1]);
    m.oak.quad(b[0], c[0], c[1], b[1]);
    m.oak.quad(c[0], d[0], d[1], c[1]);
  };
  panel(-1.72, 1.72);
  for (const s of signs) {
    for (const x of [4.1365, 6.7835]) panel(x * s - .231, x * s + .231);
    panel(10.06 * s - .86, 10.06 * s + .86);
    m.nickel.strut(wall(1.59 * s, street + 3.535, .13), wall(9.32 * s, street + 3.535, .13), .269, 4, .103);
    const left = 5.455 * s - 3.755, right = left + 7.51, h = street + 3.479;
    m.strip.quad(wall(left, h, .16), wall(right, h, .16), wall(right, h, .214), wall(left, h, .214));
  }
  // A small number of folded blades reveal the wave in silhouette. Keep
  // the clear floor through to the lifts and below the original canopy.
  for (let i = -18; i <= 18; i++) {
    const x = i * .531, bottom = street + 4.128 + .432 * Math.sin(.53 * x);
    const top = deck - 1.51 - .697 * Math.sin(.42 * x) - .407 * Math.cos(.756 * x);
    const depth = .217 + .08 * Math.sin(i * .37);
    const a = wall(x - .087, bottom), b = wall(x, bottom, depth), c = wall(x + .087, bottom);
    const d = wall(x - .087, top), e = wall(x, top, depth), g = wall(x + .087, top);
    m.oak.quad(a, b, e, d);
    const face = i % 5 === 0 ? m.strip : m.nickel;
    face.quad(b, c, g, e);
    m.bronze.triangle(a, c, b);
  }
}

function link(m: Finishes, t: Office) {
  const a: Point = [-2771.48 - origin[0], 10148.82 - origin[1]];
  const joint: Vec3[][] = [];
  for (const s of signs) {
    const start: Point = [a[0] - s * .85152, a[1] - s * 3.90836];
    const end = planPoint(t.axes, -24.85, 6 - s * 4);
    const f = localFace(...between(start, end, .5), Math.atan2(end[1] - start[1], end[0] - start[0]));
    // A flush cover across the seam between the two independently
    // anchored meshes. Only the east half descends with the bridge.
    const lip = (r: number, h: number): Vec3 => {
      const [x, z] = between(start, end, r);
      return [x + s * .011, deck + .6 - .372 * Math.max(0, r) + h, z + s * .052];
    };
    joint.push([lip(-.011, 0), lip(-.008, .009), lip(-.002, .009),
      lip(.002, .009), lip(.008, .009), lip(.011, 0)]);
    // Five descending beds on each edge of the bridge. Anchor each crown
    // on its own existing soil plane instead of following the deck slope.
    for (let j = -2; j <= 2; j++) {
      const y = deck + .414 - .054 * j, bed = shift(f, 1.54 * j, s * .571);
      mediaPlanting(m, bed, y + .5685, 1.53, .895, 5.4 * j + s);
      for (const edge of signs) {
        const z = edge * .468;
        m.bronze.strut(bed(-.77, y + .379, z), bed(.77, y + .379, z), .047);
      }
    }
  }
  const [p, q] = joint;
  for (let j = 0; j < p.length - 1; j++) {
    const finish = j === 2 ? m.bronze : m.nickel;
    finish.quad(p[j], p[j + 1], q[j + 1], q[j]);
  }
  const gate = shift(t.axes, -25.231, 6, pi / 2);
  for (const s of signs) {
    const y = deck + .228;
    for (const edge of signs) {
      const x = 1.52 * s + .783 * edge;
      m.oak.strut(gate(x, y, -10.086), gate(x, deck + 3.315, -10.086), .207, 4, .085);
    }
    m.bronze.strut(gate(1.52 * s, y, -10.015), gate(1.52 * s, deck + 3.245, -10.015), .035);
    for (const h of [y + .077, deck + 3.083]) {
      m.nickel.strut(gate(1.748 * s, h, .04), gate(3.052 * s, h, .04), .099, 4, .084);
    }
  }
}

function terraces(m: Finishes, t: Office) {
  for (const row of [6, 7]) {
    const y = deck + row * t.rise, sill = y + (row === 6 ? .22 : .025);
    const rail = contour(t, .123, row === 6 ? 0 : 6.66);
    const cut = row === 6 ? 8.357 : 12.33;
    for (let i = 44; i < 61; i++) {
      const a = rail[i], b = rail[i + 1];
      const parts = Math.ceil(length(a, b) / 1.63);
      for (let j = 0; j < parts + Number(i === 60); j++) {
        // Inset both end posts so the full section bears on the curved shelf.
        const u = i === 44 && j === 0 ? .022 : j === parts ? .978 : j / parts;
        const [x, z] = between(a, b, u);
        m.nickel.strut([x, sill, z], [x, sill + 1.124, z], .043);
      }
      const p = profile(t, i, 0, cut), q = profile(t, i + 1, 0, cut);
      if (length(p, q) < 2.34) continue;
      const mullion = front(p, q), bottom = sill, top = y + t.rise - (row === 6 ? .261 : .318);
      const u = mullion(0, bottom, .064), v = mullion(0, top, .064);
      m.nickel.quad(mullion(-.026, bottom), u, v, mullion(-.026, top));
      m.nickel.quad(u, mullion(.026, bottom), mullion(.026, top), v);
    }
  }
}

export const qiantanOriginT1Details: ShanghaiSite = {
  key: 'qiantanOriginT1Details', ways: [], requires: [way],
  build(lots, material, font) {
    const k = mediaSite(lots, material, font, 'Origin New Bund T1 detailing', origin);
    const [a, b, c, d] = k.outline(way);
    const yaw = Math.atan2(b[1] - a[1] + c[1] - d[1] - d[0] + a[0] - c[0] + b[0],
      b[0] - a[0] + c[0] - d[0] + d[1] - a[1] + c[1] - b[1]);
    const t = office(localFace(0, 0, yaw), 1, 0, 0, 0);
    const m = finishes(k);
    portal(m, t.axes);
    entrance(k, m, t.axes);
    lobby(m, t.axes);
    link(m, t);
    terraces(m, t);
    for (const finish of Object.values(m)) finish.flush();
    return k.group();
  },
};
