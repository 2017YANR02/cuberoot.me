import { block, front, length, localFace, offsetPoint, planPoint, type Face, type Plan } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel } from './space-shanghai-raffles-one-kit';
import { Members } from './space-shanghai-tower-members';

// Northern of the two stepped office blocks between Yuhang and Hanyang.
// The nine mapped edges include the north wing and the polygonal glass bend.
// https://www.openstreetmap.org/way/1376922978
// https://www.yaojiangguoji.cn/  (street and court photographs, 28 levels, 3.6 m)
// https://www.quanhuaoffice.com/office/631.html  (typical split floor and crown)
// The five-storey arcade, setbacks, tower position and plant are estimates
// from the elevations. The neighbouring southern tower owns a separate lot.
const lot = 1376922978;
const roof = 19.72;
const slab = (floor: number) => roof + floor * 3.6;

type Finish = Record<'stone' | 'granite' | 'iron' | 'silver' | 'blue' | 'sky' | 'blind' | 'lamp' | 'clear', Members>;

// Projected sheet with two folded returns. The back sits in the substrate.
function blade(m: Members, f: Face, l: number, r: number, y: number, h: number, d: number, back = -.022) {
  const a = f(l, y, d), b = f(r, y, d), c = f(r, y + h, d), e = f(l, y + h, d);
  m.quad(a, b, c, e);
  m.quad(e, c, f(r, y + h, back), f(l, y + h, back));
  m.quad(b, a, f(l, y, back), f(r, y, back));
}

function fin(m: Members, f: Face, x: number, lo: number, hi: number, w: number, d: number, back = -.027) {
  const l = x - w / 2, r = x + w / 2;
  const a = f(l, lo, d), b = f(r, lo, d), c = f(r, hi, d), e = f(l, hi, d);
  m.quad(a, b, c, e);
  m.quad(f(l, lo, back), a, e, f(l, hi, back));
  m.quad(b, f(r, lo, back), f(r, hi, back), c);
}

// Office curtains sit behind continuous external mullions. The side returns
// carry a bright shelf every second storey, unlike the tighter west grid.
function offices(m: Finish, f: Face, width: number, first: number, end: number, side: number) {
  const n = Math.max(2, Math.round(width / 1.51)), bay = width / n;
  const alongStreet = side === 5 || side === 11;
  const bottom = slab(first), top = slab(end);
  for (let i = 0; i <= n; i++) {
    const x = i * bay - width / 2;
    const jamb = i === 0 || i === n;
    fin(jamb ? m.silver : m.iron, f, x, bottom, top, jamb ? .129 : .072, jamb ? .239 : .145);
  }
  for (let floor = first; floor < end; floor++) {
    const y = slab(floor), stripe = !alongStreet && floor % 2 === 0;
    panel(m.iron, 0, y + .404, .015, width, .79, f);
    blade(stripe ? m.silver : m.sky, f, -width / 2, width / 2, y + .018, stripe ? .281 : .112, stripe ? .263 : .116);
    panel(m.iron, 0, y + 2.751, .073, width, .058, f);
    for (let i = 0; i < n; i++) {
      // Neighbouring desks share the state of an office suite.
      const room = (Math.floor((i + floor % 2) / 3) * 17 + floor * 11 + side * 7 + floor * floor) % 31;
      const x = (i + .5) * bay - width / 2;
      if (room < 8) {
        const sill = y + .91, head = y + 3.44 - ((i + floor) % 3) * .27;
        panel(m.blind, x, (sill + head) / 2, .04, bay - .054, head - sill, f);
        if (room < 3) panel(m.lamp, x, head - .079, .054, bay - .061, .092, f);
      } else if (room < 11) {
        panel(m.sky, x, y + 2.17, .029, bay - .071, 2.696, f);
      }
      if ((i + floor * 5 + side) % 22 === 0) {
        // A top-hung vent with a dark underside.
        const a = f(x - bay * .44, y + 2.76, .219), b = f(x + bay * .44, y + 2.76, .219);
        m.sky.quad(a, b, f(x + bay * .44, y + 3.55, .055), f(x - bay * .44, y + 3.55, .055));
        m.iron.quad(b, a, f(x - bay * .44, y + 2.76, .018), f(x + bay * .44, y + 2.76, .018));
      }
    }
  }
  blade(m.silver, f, -width / 2, width / 2, top - .187, .184, .264);
}

// The stone piers surround real recessed windows. On the long elevation the
// middle two lights are paired, with a narrow ribbon just under the coping.
function arcade(m: Finish, f: Face, span: number, edge: number, entry: number | null) {
  const width = span / Math.max(1, Math.round(span / (edge === 0 ? 4.37 : 4.02)));
  const count = Math.round(span / width);
  const service = edge === 0, street = edge === 4;
  const rows = [[.35, 5.18], [5.18, 8.36], [8.36, 12.26], [12.26, 16.14], [16.14, 19.48]];
  const gap = 4.08;
  // The inward faces have continuous granite pilasters separating the
  // recessed lights. Their heads and sills run through the whole arcade.
  const rear = edge < 4;
  if (rear) {
    const l = -span / 2, r = span / 2;
    const pier = service ? width - 1.16 : width * .415;
    panel(m.blue, 0, 12.34, -.245, span, 14.48, f);
    for (let i = 0; i <= count; i++) {
      const end = i === 0 || i === count;
      fin(m.stone, f, l + i * width + (i === 0 ? pier / 4 : i === count ? -pier / 4 : 0),
        5.16, 19.45, end ? pier / 2 : pier, .012, -.262);
    }
    for (const [j, [lo, hi]] of rows.entries()) {
      if (!j) continue;
      const sill = lo + (service ? 1.33 : .665), head = service ? sill + .974 : hi - .38;
      blade(m.stone, f, l, r, lo, sill - lo, 0, -.26);
      blade(m.stone, f, l, r, head, hi - head - .008, 0, -.26);
      if (!service) panel(m.silver, 0, head - .69, -.186, span, .073, f);
      for (let i = 0; i < count; i++) {
        const x = l + (i + .5) * width;
        if ((i * 13 + j * 7 + edge) % 17 < 5) {
          panel(m.blind, x, (head + sill) / 2, -.217, width - pier + .04, head - sill, f);
        }
        if (!service) panel(m.silver, x, (head + sill) / 2, -.105, .089, head - sill + .034, f);
      }
    }
  }
  for (let i = 0; i < count; i++) {
    const l = i * width - span / 2, r = l + width, x = (l + r) / 2;
    for (const [j, [lo, hi]] of rows.entries()) {
      if (rear && j) continue;
      if (entry !== null && !j && r > entry - gap && l < entry + gap) {
        if (l < entry - gap) panel(m.stone, (l + entry - gap) / 2, (lo + hi) / 2, 0, entry - gap - l, hi - lo, f);
        if (r > entry + gap) panel(m.stone, (r + entry + gap) / 2, (lo + hi) / 2, 0, r - entry - gap, hi - lo, f);
        continue;
      }
      const narrow = service || (i % 5 === 0 && j === 2);
      const window = narrow ? 1.16 : width * (j === 4 ? .73 : .59);
      const sill = lo + (narrow ? 1.47 : j === 0 ? .31 : .665);
      const head = narrow ? sill + .974 : hi - (j === 4 ? .953 : .38);
      const left = x - window / 2, right = x + window / 2;
      const pier = street && i % 4 === 3 ? m.granite : m.stone;
      panel(pier, x, (lo + sill) / 2, 0, width, sill - lo, f);
      panel(pier, x, (hi + head) / 2, 0, width, hi - head, f);
      panel(pier, (l + left) / 2, (sill + head) / 2, 0, left - l, head - sill, f);
      panel(pier, (right + r) / 2, (sill + head) / 2, 0, r - right, head - sill, f);
      const a = f(left, sill), b = f(right, sill), c = f(right, head), d = f(left, head);
      const u = f(left, sill, -.25), v = f(right, sill, -.25), w = f(right, head, -.25), t = f(left, head, -.25);
      m.granite.quad(a, b, v, u);
      m.granite.quad(d, t, w, c);
      m.granite.quad(a, u, t, d);
      m.granite.quad(b, c, w, v);
      // Broad intake panels beside the glass hoods on the car court.
      if (edge === 2 && j === 0 && [1, 5, 10, 13].includes(i)) {
        m.iron.quad(u, v, w, t);
        for (let n = 0; n < 14; n++) {
          const y = sill + (n + .5) * (head - sill) / 14;
          m.silver.quad(f(left - .017, y - .077, -.036), f(right + .017, y - .077, -.036),
            f(right + .017, y + .077, -.154), f(left - .017, y + .077, -.154));
        }
        continue;
      }
      const lit = (i * 13 + j * 7 + edge * 4) % 19 < (j ? 5 : 10);
      (lit ? m.blind : j % 2 ? m.blue : m.sky).quad(u, v, w, t);
      if (!narrow) {
        panel(m.silver, x, (sill + head) / 2, -.18, .081, head - sill, f);
        panel(m.iron, x, head - .71, -.168, window + .032, .087, f);
        if (street || j === 0) blade(m.granite, f, left - .04, right + .04, sill - .075, .077, .084, -.261);
      }
    }
    if (street && i % 4 !== 3) {
      fin(m.granite, f, l + .24, 5.06, 19.42, .427, .32);
      // Paired stainless outriggers above the granite piers.
      for (const dx of [.107, .373]) box(m.silver, l + dx, 17.26, .378, .13, 3.36, .255, f);
      box(m.silver, l + .24, 18.36, .577, 1.095, .129, .396, f);
    }
  }
  blade(m.granite, f, -span / 2, span / 2, 5.147, .24, .133);
  blade(m.silver, f, -span / 2, span / 2, roof - .248, .134, .166);
}

// The curved Yuhang corner uses the three survey facets at their native
// angles. They share a single splayed return and an open grille at the top.
function bend(m: Finish, path: Plan) {
  const profiles = [[.35, .055], [5.2, .055], [8.36, .055], [9.14, .64],
    [12.26, .64], [16.14, .64], [18.61, .64], [19.47, .16]];
  for (let k = 1; k < path.length; k++) {
    const a = path[k - 1], b = path[k], span = length(a, b);
    const f = localFace(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
    const at = (i: number, h: number, out: number) => {
      const [x, z] = offsetPoint(path, i, out);
      return [x, h, z] as [number, number, number];
    };
    for (let i = 1; i < profiles.length; i++) {
      const [lo, d] = profiles[i - 1], [hi, e] = profiles[i];
      const l = at(k - 1, lo, d), r = at(k, lo, d), u = at(k - 1, hi, e), v = at(k, hi, e);
      (d !== e ? m.iron : i % 2 ? m.sky : m.blue).quad(l, r, v, u);
      m.silver.strut(l, u, .175);
      m.silver.strut(u, v, .114);
      if (k === 1) m.granite.quad(l, u, at(0, hi, -.03), at(0, lo, -.03));
      if (k === path.length - 1) {
        m.silver.strut(r, v, .175);
        m.granite.quad(r, at(k, lo, -.03), at(k, hi, -.03), v);
      }
      const n = Math.round(span / 1.42);
      for (let j = 1; j < n; j++) {
        const x = span * j / n;
        m.iron.strut(f(x, lo, d + .036), f(x, hi, e + .036), .106);
      }
      if (d === e) {
        panel(m.iron, span / 2, hi - .69, d + .049, span, .083, f);
        if (i === 1 || i === 5) panel(m.blind, span / 2, hi - .381, d + .022, span - .12, .418, f);
      }
    }
    m.granite.quad(at(k - 1, 19.47, .16), at(k, 19.47, .16), at(k, 19.47, -.022), at(k - 1, 19.47, -.022));
    m.granite.quad(at(k - 1, .35, -.025), at(k, .35, -.025), at(k, .35, .055), at(k - 1, .35, .055));
    m.iron.strut(at(k, 18.5, .635), at(k, 19.434, .66), .096);
    for (let j = 0; j < 5; j++) {
      const y = 18.67 + j * .178;
      m.silver.strut(at(k - 1, y, .66), at(k, y, .66), .079);
    }
  }
}

// Three double doors, the central pair folded back into the passage.
// The first structural bay is left open in the podium shell on both sides.
function portal(m: Finish, wall: Face, x: number) {
  const f: Face = (s, y, d) => wall(x + s, y, d);
  for (let i = 0; i < 5; i++) {
    const level = .38 - i * .153;
    box(m.granite, 0, (level - .449) / 2, 1.08 + i * .39, 8.28 - i * .008, level + .449, .418, f);
    box(m.stone, 0, level - .032, 1.289 + i * .39, 8.262 - i * .008, .061, .057, f);
  }
  box(m.stone, 0, -.034, .44, 8.345, .838, .928, f);
  for (const s of [-1, 1]) {
    box(m.granite, s * 3.644, 2.757, -.39, .91, 4.81, 1.27, f);
    box(m.silver, s * 3.125, 2.551, -.22, .172, 4.345, .348, f);
  }
  box(m.granite, 0, 4.923, -.16, 7.439, .519, 1.051, f);
  for (let j = -1; j <= 1; j++) {
    const u = 2.048 * j;
    panel(m.clear, u, 4.086, -.172, 2.049, 1.145, f);
    if (j !== 0) {
      panel(m.clear, u, 1.943, -.172, 2.049, 3.047, f);
      box(m.silver, u, 1.94, -.132, .085, 3.066, .151, f);
      for (const s of [-1, 1]) {
        const l = u + s * .136;
        box(m.silver, l, 1.887, .048, .036, 1.186, .042, f);
        for (const y of [1.32, 2.45]) box(m.silver, l, y, -.059, .034, .035, .239, f);
      }
    }
    for (const y of [.436, 3.496, 4.645]) box(m.silver, u, y, -.134, 2.046, .112, .164, f);
  }
  for (const s of [-1, 1]) {
    box(m.silver, s * 1.024, 2.553, -.218, .178, 4.317, .374, f);
    box(m.silver, s * .936, 1.935, -1.206, .06, 3.05, .076, f);
    box(m.clear, s * .936, 1.941, -.729, .018, 3.053, .935, f);
  }
  box(m.clear, 0, 4.851, 1.875, 8.457, .073, 3.911, f);
  for (let i = -4; i <= 4; i++) {
    box(m.iron, i * 1.012, 4.717, 1.793, .106, .244, 4.057, f);
    const x = i * 1.012;
    m.lamp.quad(f(x - .038, 4.603, .383), f(x + .038, 4.603, .383),
      f(x + .038, 4.573, 3.247), f(x - .038, 4.573, 3.247));
  }
  for (const z of [1.36, 2.615, 3.798]) box(m.silver, 0, 4.761, z, 8.488, .163, .089, f);
}

function lobby(m: Finish, f: Face, axis: number, depth: number) {
  box(m.granite, axis, .386, -depth / 2, 8.368, .063, depth, f);
  box(m.iron, axis, .423, -depth / 2, 1.856, .022, depth - .116, f);
  box(m.stone, axis, 4.804, -depth / 2, 8.356, .213, depth, f);
  for (const side of [-1, 1]) {
    const x = axis + side * 4.148;
    box(m.stone, x, 2.561, -depth / 2, .288, 4.388, depth - .178, f);
    for (let j = 0; j < 7; j++) {
      const z = -(j + .5) * depth / 7;
      box(m.iron, x - side * .152, 2.263, z, .094, 3.78, 2.411, f);
      box(m.lamp, x - side * 1.751, 4.688, z, .248, .036, .417, f);
    }
    box(m.silver, axis + side * 1.334, 4.595, -depth / 2, .079, .241, depth - .83, f);
  }
  for (let i = 0; i < 16; i++) {
    const z = -(i + .5) * depth / 16;
    box(m.blind, axis, 4.66, z, 2.618, .112, 1.573, f);
  }
}

function plant(m: Finish, f: Face) {
  for (const x of [7, 12, 17, 22, 27]) {
    box(m.iron, x, roof + .186, -15.24, 4.17, .422, 6.513, f);
    box(m.granite, x, roof + 1.196, -15.24, 3.838, 1.654, 6.184, f);
    for (const z of [-13.877, -16.668]) {
      box(m.iron, x, roof + 2.05, z, 2.596, .163, 2.518, f);
      for (let i = -4; i <= 4; i++) {
        const a = x + i * .265;
        m.silver.quad(f(a, roof + 2.124, z + 1.219), f(a + .076, roof + 2.178, z + 1.219),
          f(a + .076, roof + 2.178, z - 1.219), f(a, roof + 2.124, z - 1.219));
      }
    }
  }
  box(m.granite, 17, roof + .343, -10.53, 23.252, .778, 1.651, f);
  for (const x of [7, 12, 17, 22, 27]) box(m.silver, x, roof + .704, -11.65, 1.03, .762, 2.256, f);
}

export const bankA05: ShanghaiSite = {
  key: 'bankA05',
  ways: [lot],
  build(lots, material) {
    const { g, finish, group, outline } = block('Wusong and Yuhang stepped offices', [-1330.5, 147.8], lots, material);
    const p = outline(lot);
    if (p.length !== 9 || Math.hypot(...p[5]) > .01 || Math.abs(length(p[5], p[4]) - 76.339) > .01) {
      throw Error('Review Wusong Road north office frontage');
    }
    const m: Finish = {
      stone: new Members(g, finish('Brown granite', 0xa69b8d, .087, .61, .083)),
      granite: new Members(g, finish('Flamed base', 0x736e69, .079, .69, .048)),
      iron: new Members(g, finish('Dark steel', 0x2b3945, .435, .38, .026)),
      silver: new Members(g, finish('Steel fins', 0xb7c3c6, .586, .302, .201)),
      blue: new Members(g, finish('Dusk blue glass', 0x34536c, .492, .231, .034)),
      sky: new Members(g, finish('Pale grey glazing', 0x648599, .411, .244, .059)),
      blind: new Members(g, finish('Office blinds', 0xb7a689, .129, .423, .98)),
      lamp: new Members(g, finish('Ceiling light', 0xffe1aa, .08, .345, 2.12)),
      clear: new Members(g, architecturalGlass(finish('Entrance glass', 0xa7bcc5, .16, .139))),
    };
    const street = localFace(0, 0, Math.atan2(p[4][1], p[4][0]));
    const axis = 55.8, centre = -13.595;
    const back = length(p[2], p[3]), ratio = (axis + 2.099) / (76.549 + 2.099);
    const depth = 25.219 + 2.795 * ratio;
    const doors = new Map([[4, axis - length(p[4], p[5]) / 2], [2, back * (.5 - ratio)]]);
    g.extrude({ points: p }, -.465, .845, m.granite.material);
    g.extrude({ points: p }, roof - .327, .327, m.granite.material);
    for (const i of [0, 1, 2, 3, 4, 8]) {
      const a = p[i], b = p[(i + 1) % p.length], wall = front(a, b);
      const door = doors.get(i);
      arcade(m, wall, length(a, b), i, door ?? null);
      if (door !== undefined) portal(m, wall, door);
    }
    bend(m, [p[8], p[7], p[6], p[5]]);
    lobby(m, street, axis, depth);
    plant(m, street);

    // Broad, nearly square floor plate with the end wings set in from the
    // street curtain and a pair of tall narrow corner notches. Four distinct
    // terrace lines, kept inside the long surveyed wing on every level.
    const tiers = [[0, 17, 14.56, 13.18], [17, 20, 13.23, 12.76],
      [20, 22, 11.86, 12.24], [22, 23, 10.454, 11.774]];
    for (const [first, end, w, d] of tiers) {
      const u = w - 1.98, v = d - 3.11;
      const ring: Plan = [[-u, d], [-u, v], [-w, v], [-w, -v], [-u, -v], [-u, -d],
        [u, -d], [u, -v], [w, -v], [w, v], [u, v], [u, d]];
      const layer = ring.map(([x, z]) => planPoint(street, axis + x, centre + z));
      g.extrude({ points: layer }, slab(first) - .042, slab(end) - slab(first) + .042, m.blue.material);
      for (let i = 0; i < layer.length; i++) {
        const a = layer[i], b = layer[(i + 1) % layer.length];
        const f = front(a, b), span = length(a, b);
        if (span > 4) offices(m, f, span, first, end, i);
        else {
          fin(m.iron, f, 0, slab(first), slab(end), .103, .154);
          for (let j = first; j < end; j++) {
            panel(j % 2 ? m.iron : m.silver, 0, slab(j) + .138, .039, span, .231, f);
          }
          blade(m.silver, f, -span / 2, span / 2, slab(end) - .169, .164, .143);
        }
      }
    }
    const cap = slab(23);
    box(m.iron, axis, cap + 1.474, centre, 13.175, 3.052, 10.27, street);
    for (let i = 0; i < 8; i++) {
      box(m.silver, axis, cap + .228 + i * .364, centre, 13.55, .116, 10.617, street);
    }
    for (const side of [-1, 1]) {
      const x = axis + side * 5.318;
      for (const z of [-3.974, 3.974]) {
        m.silver.strut(street(x, cap - .08, centre + z * 1.96), street(x, cap + 3.8, centre + z), .414);
      }
      box(m.silver, x, cap + 3.704, centre, .442, .321, 8.209, street);
      box(m.lamp, x, cap + 3.808, centre, .452, .116, 8.211, street);
      const pole = street(x, cap + 10.38, centre);
      m.silver.strut(street(x, cap + 2.928, centre), pole, .194, 8);
      box(m.lamp, x, cap + 10.395, centre, .214, .171, .214, street);
    }
    for (const part of Object.values(m)) part.flush();
    return group();
  },
};
