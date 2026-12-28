import { DoubleSide } from 'three';
import { front, length, type Face, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { laneFrame } from './space-shanghai-qiantan-media-court';
import { bearing, deck, mediaSite, pi, shift, shop, signs, street, type Port } from './space-shanghai-qiantan-media-kit';
import { office, profile, type Office } from './space-shanghai-qiantan-media-tower';
import { Members } from './space-shanghai-tower-members';

function finishes({ g, m }: Port) {
  m.bronze.side = m.veneer.side = DoubleSide;
  return {
    nickel: new Members(g, m.rail), silver: new Members(g, m.intrados),
    bronze: new Members(g, m.bronze), oak: new Members(g, m.veneer),
    dark: new Members(g, m.leaf), light: new Members(g, m.moss),
  };
}
type Finishes = ReturnType<typeof finishes>;

// KPF shows landscaped terraces. Keep low, uneven crowns on the original
// sky planters and in the small troughs above the retail lane.
export function mediaPlanting(m: Pick<Finishes, 'light' | 'dark'>, f: Face, y: number, width: number, depth: number, seed: number) {
  const count = Math.round(width / .163), step = width / count;
  let prev: Vec3[] = [];
  for (let i = 0; i <= count; i++) {
    const phase = seed + i * 2.41, end = i === 0 || i === count;
    const x = step * i - width / 2, z = depth * .105 * Math.cos(phase);
    const high = end ? y - .016 : y + .151 + .034 * Math.sin(phase) + .052 * Math.cos(i * .84);
    const section = [
      f(x, y - .03, -depth * .452),
      f(x, high - .061 - .037 * Math.cos(phase), -depth * .33),
      f(x, high, z),
      f(x, high - .048 + .036 * Math.sin(phase), depth * .35),
      f(x, y - .031, depth * .452),
    ];
    if (i) for (let j = 0; j < 4; j++) {
      const colour = j === 0 || j === 3 || (i + 3 * j) % 7 === 2 ? m.dark : m.light;
      colour.quad(prev[j], prev[j + 1], section[j + 1], section[j]);
    }
    prev = section;
    if (end || i % 2 === 0) continue;
    // A few folded leaves break the skyline of the continuous planting.
    for (let j = 0; j < 3; j++) {
      const a = phase + j * 2.1, dx = .129 * Math.cos(a), dz = .133 * Math.sin(a);
      const base = f(x, high - .034, z), tip = f(x + dx, high + .054 + .034 * Math.sin(a), z + dz);
      const wing = (s: number) => f(x + dx * .55 + s * dz * .27, high + .011, z + dz * .55 - s * dx * .27);
      m.dark.triangle(base, tip, wing(1));
      m.light.triangle(base, wing(-1), tip);
    }
  }
}

// The two turns of the glass are set back 6.1 and 9 m in skyTerrace().
// Fold the lower edge of its suspended charcoal fascia back to the glazing,
// without columns at the open river corner. Follow the built chords exactly.
function sky(m: Finishes, t: Office) {
  const high = t.vent - t.rise, low = high - t.rise;
  const at = (p: Point, y: number): Vec3 => [p[0], y, p[1]];
  for (let i = -8; i < 11; i++) {
    const a = profile(t, i, .21, 9 * .54), b = profile(t, i + 1, .21, 9 * .54);
    const c = profile(t, i + 1, 0, 6.1), d = profile(t, i, 0, 6.1);
    const y = high - .838;
    m.nickel.quad(at(a, high - .79), at(b, high - .79), at(b, y), at(a, y));
    m.silver.quad(at(a, y), at(b, y), at(c, y), at(d, y));
    for (const upper of [false, true]) {
      const p = upper ? profile(t, i, 0, 9) : d;
      const q = upper ? profile(t, i + 1, 0, 9) : c;
      if (length(p, q) < 2.38) continue;
      const mullion = front(p, q), foot = (upper ? high : low) + .009;
      const head = upper ? t.vent - .512 : y;
      const v = mullion(0, foot, .047), w = mullion(0, head, .047);
      m.nickel.quad(mullion(-.023, foot), v, w, mullion(-.023, head));
      m.nickel.quad(v, mullion(.023, foot), mullion(.023, head), w);
    }
  }
  for (const upper of [false, true]) {
    const side = t.half - (upper ? 8.4 : 4.28);
    const planter = shift(t.axes, -side, -side, -pi / 4);
    mediaPlanting(m, shift(planter, 0, .043), (upper ? high : low) + .713, 2.9, .67, t.index + side);
  }
}

// Seat the glass edge on a folded metal shoe and recessed drainage strip.
// The stair landing interrupts the west rail on the higher bridge.
function edging(m: Finishes, f: Face, y: number, end: number, upper: boolean) {
  const rail = (upper ? 3.71 : 3.51) / 2 - .063;
  for (const s of signs) {
    const runs = upper && s < 0 ? [[-end, 2.97], [6.789, end]] : [[-end, end]];
    for (const [a, b] of runs) {
      const at = (z: number) => [
        f(s * rail, y + .089, z), f(s * (rail - .058), y + .067, z),
        f(s * (rail - .071), y + .006, z), f(s * (rail - .152), y + .006, z),
        f(s * (rail - .193), y + .001, z),
      ];
      const from = at(s > 0 ? a : b), to = at(s > 0 ? b : a);
      for (let j = 0; j < 4; j++) {
        const finish = j === 2 ? m.bronze : m.nickel;
        finish.quad(from[j], from[j + 1], to[j + 1], to[j]);
      }
    }
  }
  const w = rail - .194;
  for (const z of [-5.36, 0, 5.36]) {
    const a = f(-w, y + .009, z), b = f(w, y + .009, z);
    m.nickel.quad(f(-w, y + .001, z + .029), f(w, y + .001, z + .029), b, a);
    m.nickel.quad(a, b, f(w, y + .001, z - .029), f(-w, y + .001, z - .029));
  }
}

// The existing transverse lights continue uninterrupted at three stations.
// Span only between the steel beams, leaving the two outer coves exposed.
function bridge(m: Finishes, f: Face, y: number, end: number) {
  edging(m, f, y, end, y === deck);
  const stations = [-end, -5.36, 0, 5.36, end];
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i], panels = Math.round((b - a) / 1.34);
    const step = (b - a) / panels;
    for (let j = 0; j < panels; j++) {
      const z = a + step * j + (j === 0 ? .068 : .012);
      const far = a + step * (j + 1) - (j === panels - 1 ? .068 : .012);
      const edge = (d: number) => [
        f(-1.107, y - .598, d), f(-.87, y - .556, d), f(.87, y - .556, d), f(1.107, y - .598, d),
      ];
      const u = edge(z), v = edge(far);
      for (let n = 0; n < 3; n++) m.silver.quad(u[n], u[n + 1], v[n + 1], v[n]);
    }
  }
}

// Street-side tables are inset between the existing pairs of shop doors.
// The layout and finishes are estimates from the upper terrace furniture.
function table(m: Finishes, f: Face) {
  const top = street + .746, bottom = top - .049;
  m.bronze.strut(f(0, street), f(0, bottom), .084, 6);
  const rim = Array.from({ length: 10 }, (_, j) => {
    const x = .412 * Math.cos(j * pi / 5), z = .412 * Math.sin(j * pi / 5);
    return [f(x, bottom, z), f(x, top, z)];
  });
  for (let j = 0; j < rim.length; j++) {
    const [a, b] = rim[j], [c, d] = rim[(j + 1) % rim.length];
    m.oak.quad(a, b, d, c);
    if (j > 0 && j < rim.length - 1) {
      m.oak.triangle(rim[0][1], d, b);
      m.bronze.triangle(rim[0][0], a, c);
    }
  }
  for (const s of signs) {
    const chair = shift(f, s * .802, 0, s * pi / 2);
    const seat = street + .437;
    const a = chair(-.232, seat, .215), b = chair(.232, seat, .215);
    const c = chair(.232, seat, -.21), d = chair(-.232, seat, -.21);
    m.oak.quad(a, b, c, d);
    m.oak.quad(d, c, chair(.242, seat + .376, -.284), chair(-.242, seat + .376, -.284));
    for (const edge of signs) {
      const x = edge * .186;
      for (const foot of signs) {
        m.bronze.quad(chair(x - .024, street, foot * .229), chair(x + .024, street, foot * .194),
          chair(x + .021, seat, foot * .153), chair(x - .021, seat, foot * .18));
      }
    }
  }
}

function streetFront(m: Finishes, lane: Face) {
  bridge(m, shift(lane, 14.854, 0), shop, 7.74);
  bridge(m, shift(lane, 6.31, 0), deck, 10.34);
  for (const s of signs) {
    for (let j = 0; j < 3; j++) {
      const x = -5.11 + (j + .5) * 6.007;
      if (j || s < 0) table(m, shift(lane, x, s * (7.23 + j * .12), s * (.21 - j * .16)));
      const bed = shift(lane, x, s * 8.25);
      const w = 1.13 + .23 * Math.sin(j + s), h = shop + .446;
      for (const r of signs) {
        m.bronze.quad(bed(-w, shop, r * .215), bed(w, shop, r * .215),
          bed(w, h, r * .269), bed(-w, h, r * .269));
        m.bronze.quad(bed(w * r, shop, -.215), bed(w * r, h, -.269),
          bed(w * r, h, .269), bed(w * r, shop, .215));
      }
      m.dark.quad(bed(-w, h, .269), bed(w, h, .269), bed(w, h, -.269), bed(-w, h, -.269));
      mediaPlanting(m, bed, h, 2 * w - .135, .495, x + s);
    }
  }
}

export const qiantanMediaRiverDetails: ShanghaiSite = {
  key: 'qiantanMediaRiverDetails',
  ways: [],
  requires: [1375762972, 1375762973],
  build(lots, material, font) {
    const k = mediaSite(lots, material, font, 'Origin New Bund terrace gardens and lane');
    const m = finishes(k);
    // Same survey lines, levels and axes as qiantanMedia. Each office has
    // its own orientation on the two sides of the diagonal shopping street.
    for (const [id, index, x, z] of [[1375762972, 2, 44, -39.2], [1375762973, 3, -9.37, 37.22]] as const) {
      const [a, b] = k.outline(id);
      const heading = Math.atan2(b[1] - a[1], b[0] - a[0]);
      sky(m, office(k.f, index, x, z, heading - bearing));
    }
    streetFront(m, laneFrame(k.f));
    for (const batch of Object.values(m)) batch.flush();
    return k.group();
  },
};
