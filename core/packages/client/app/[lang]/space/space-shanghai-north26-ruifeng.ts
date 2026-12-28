import { DoubleSide } from 'three';
import {
  between, block, front, length, offsetPoint, panel, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { CityGeometry } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Ruifeng International Building, 248 Yangshupu Road. The two aerials and
// dusk view show the stepped podium and narrow lines around the main tower.
// https://www.fanghuitong.net/loupan/1467.html
// https://www.shhk.gov.cn/xwzx/002008/002008040/20240927/dc8435b6-e012-497c-9bf6-cd16c5c84fca.html
const way = 307911305, anchor: Point = [1157.8, 64.4985];
const podium = 23.8, offices = 27.4, crown = 96.07;
type Parts = {
  dark: Members; alloy: Members; warm: Members; blue: Members;
  glass: Members; lobby: Members; leaves: Members;
};

function pane(f: Face, m: Members, left: number, right: number, low: number, high: number, d: number) {
  m.quad(f(left, low, d), f(right, low, d), f(right, high, d), f(left, high, d));
}

// The baked arc uses points 13 through 27. bankN06 already models the nine
// southern chords starting at 18, including the square end caps. Continue
// to the east over five chords and reuse that exact end section at 18.
function eastTurn(p: Plan, { dark, alloy, warm, blue, glass }: Parts) {
  const side = p.slice(13, 19), seam = p.slice(18, 20);
  const normals = side.map((_, i) => i === 5 ? offsetPoint(seam, 0, -1) : offsetPoint(side, i, -1));
  const start = front(side[0], side[1]), end = front(seam[0], seam[1]);
  const fold = (lo: number, hi: number, depth: number, material: Members, inset = 0) => {
    const row = (out: number, y: number) => {
      const line = side.map((q, i): Vec3 => {
        const [x, z] = between(q, normals[i], out);
        return [x, y, z];
      });
      if (inset) {
        // Stop behind the first louvre to keep its end plate exposed.
        line[0] = start(length(side[0], side[1]) * (.5 - inset), y, out);
        line.push(end(length(seam[0], seam[1]) * (.5 - inset), y, out));
      }
      return line;
    };
    const a = row(-.024, lo), b = row(depth, lo + .014);
    const c = row(depth, hi), d = row(-.024, hi);
    for (let i = 0; i < a.length - 1; i++) {
      dark.quad(a[i], b[i], b[i + 1], a[i + 1]);
      material.quad(b[i], c[i], c[i + 1], b[i + 1]);
      alloy.quad(c[i], d[i], d[i + 1], c[i + 1]);
    }
    dark.quad(a[0], d[0], c[0], b[0]);
  };
  const pitch = (crown - offices) / 21;
  for (let j = 0; j < 21; j++) {
    const y = offices + j * pitch;
    fold(y - .149, y + .044, .511, dark);
    fold(y + .827, y + .947, .524, alloy);
    // Even rows already have an illuminated HK_L_Ruifeng_Eave or balcony.
    if (j % 2) fold(y + .382, y + .779, .479, warm);
  }
  // The blue backing is also folded. Its outer lip is 14 mm above
  // its base and the baked panel ends 1% short of the corner.
  fold(crown + .755, crown + 2.822, .153, blue, .01);
  for (let i = 0; i < 3; i++) fold(crown + .923 + i * .852, crown + 1.024 + i * .852, .387, dark);
  for (let i = 0; i < 6; i++) fold(podium + .276 + i * .512, podium + .382 + i * .512, .424, alloy);
  for (let i = 0; i < side.length - 1; i++) {
    const a = side[i], b = side[i + 1], w = length(a, b), f = front(a, b);
    // The blades sit in the old jambs. Retain the existing window lighting
    // and the existing black glazing bars at a projection of 107 mm.
    const bays = Math.max(1, Math.round(w / 1.662));
    for (let k = 0; k < bays; k++) {
      const x = w * (k / bays - .5) + .104;
      const blade = (y: number) => [f(x - .09, y, .073), f(x - .047, y, .409),
        f(x + .047, y, .409), f(x + .09, y, .073)];
      for (const [bottom, top] of [[podium + .099, offices - .235], [crown + .733, crown + 2.852]]) {
        const lo = blade(bottom), hi = blade(top);
        for (let n = 0; n < 3; n++) {
          (n === 1 ? alloy : dark).quad(lo[n], lo[n + 1], hi[n + 1], hi[n]);
        }
      }
      const thin = (y: number) => {
        const u = x + w / (2 * bays) - .03;
        return [f(u - .055, y, .103), f(u - .032, y, .367), f(u + .032, y, .367), f(u + .055, y, .103)];
      };
      const lo = thin(crown + .753), hi = thin(crown + 2.843);
      for (let n = 0; n < 3; n++) dark.quad(lo[n], lo[n + 1], hi[n + 1], hi[n]);
    }
    for (let j = 0; j < 21; j++) {
      const y = offices + j * pitch;
      pane(f, glass, -.5 * w + .015, .5 * w - .015, y + .955, y + pitch - (j === 20 ? .69 : .158), .087);
    }
  }
}

function streetGlass(p: Plan, glass: Members) {
  for (let i = 7; i < 17; i++) {
    const a = p[i], b = p[i + 1], f = front(a, b), w = length(a, b);
    if (i === 10) {
      // The original six inset windows are in a metal cassette. Stay
      // behind the projecting sash and on the outside of its backing.
      const x = w / 2 - 1.385, pitch = (podium - 5.1) / 5;
      for (let j = 0; j < 6; j++) {
        const y = j ? 5.1 + (j - 1) * pitch + .858 : 1.175;
        pane(f, glass, x - .645, x + .645, y + .067, 5.1 + j * pitch - .396, .556);
      }
      continue;
    }
    const n = Math.max(1, Math.round(w / 4.85)), bay = w / n;
    for (let j = 0; j < n; j++) {
      const x = j * bay - w * .5;
      pane(f, glass, x + .422, x + bay - .222, 1.002, 4.198, .092);
    }
    for (let j = 0; j < 5; j++) {
      const y = 5.1 + j * 3.74;
      pane(f, glass, -.5 * w + .021, .5 * w - .021, y + .858, y + (j === 4 ? 2.931 : 3.73), .087);
    }
  }
}

// The entrance photo shows two revolving doors, a dark metal canopy and
// planters. Fit the assembly to the clear drive between the existing tree
// beds. The position, dimensions, leaf angles and edge details are estimates.
// https://www.quanhuaoffice.com/images/hkq/ruifengguoji02.jpg
function revolvingDoor(f: Face, x: number, side: number, { dark, alloy, glass, lobby }: Parts) {
  const at = (a: number, r: number, y: number) => f(x + r * Math.sin(a), y, 1.65 + r * Math.cos(a));
  const band = (a: number, b: number, r: number, s: number, lo: number, hi: number, m: Members) =>
    m.quad(at(a, r, lo), at(b, r, lo), at(b, s, hi), at(a, s, hi));
  // The old 190 mm stone sill still runs across both openings. Set a
  // floor-height vestibule pane on its outside, behind the three leaves.
  const rear = (u: number, y: number) => f(x + u * 1.044, y, .229);
  lobby.quad(rear(1, .017), rear(1, 2.866), rear(-1, 2.866), rear(-1, .017), 0, 0, 2, 1);
  for (let k = 0; k < 24; k++) {
    const a = k * Math.PI / 12, b = (k + 1) * Math.PI / 12;
    dark.triangle(at(a, 0, .041), at(a, 1.331, .041), at(b, 1.331, .041));
    band(a, b, 1.401, 1.331, .016, .041, alloy);
    dark.triangle(at(a, 0, 2.712), at(b, 1.365, 2.712), at(a, 1.365, 2.712));
    band(a, b, 1.365, 1.431, 2.712, 2.746, alloy);
    band(a, b, 1.431, 1.431, 2.746, 2.986, dark);
    band(a, b, 1.431, 1.387, 2.986, 3.029, alloy);
    dark.triangle(at(a, 0, 3.029), at(a, 1.387, 3.029), at(b, 1.387, 3.029));
  }
  for (const sign of [-1, 1]) {
    const point = (k: number) => sign * (.713 + k * (Math.PI - 1.426) / 8);
    for (let k = 0; k < 8; k++) {
      const a = point(sign > 0 ? k : k + 1), b = point(sign > 0 ? k + 1 : k);
      band(a, b, 1.385, 1.385, .016, .123, dark);
      band(a, b, 1.362, 1.362, .119, 2.716, glass);
      band(a, b, 1.379, 1.379, .974, 1.012, alloy);
    }
    for (const k of [0, 4, 8]) alloy.strut(at(point(k), 1.363, .082), at(point(k), 1.363, 2.724), .065, 6);
    const jamb = (y: number) => f(x + sign * 1.044, y, .232);
    glass.quad(jamb(.051), at(point(8), 1.362, .051), at(point(8), 1.362, 2.711), jamb(2.711));
    alloy.strut(jamb(.016), jamb(2.76), .079);
  }
  dark.strut(at(0, 0, .016), at(0, 0, 2.724), .142, 8);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + side * .324;
    const leaf = (r: number, y: number) => at(a, r, y);
    glass.quad(leaf(.057, .096), leaf(1.283, .096), leaf(1.283, 2.662), leaf(.057, 2.662));
    dark.strut(leaf(1.286, .054), leaf(1.286, 2.69), .046);
    for (const y of [.088, .994, 2.661]) alloy.strut(leaf(.04, y), leaf(1.288, y), .048);
  }
}

function planters(f: Face, half: number, { dark, alloy, leaves }: Parts) {
  for (const side of [-1, 1]) {
    const x = side * (half + .35);
    const at = (a: number, r: number, y: number) => f(x + Math.sin(a) * r, y, 1.523 + Math.cos(a) * r);
    for (let j = 0; j < 12; j++) {
      const a = j * Math.PI / 6, b = (j + 1) * Math.PI / 6;
      dark.quad(at(a, .259, .016), at(b, .259, .016), at(b, .351, .596), at(a, .351, .596));
      alloy.quad(at(a, .351, .596), at(b, .351, .596), at(b, .329, .62), at(a, .329, .62));
      dark.triangle(at(a, 0, .62), at(a, .329, .62), at(b, .329, .62));
      for (const tier of [0, 1]) {
        const t = a + tier * .39 + side * .169;
        const d = .251 - tier * .084 + .047 * Math.cos(7 * t);
        const y = .925 + .102 * Math.sin(5 * t) + tier * .29;
        const root = at(t, .068, .597), rib = at(t, d, y), tip = at(t, d * 2.04, y + .117 + tier * .146);
        for (const sign of [-1, 1]) {
          const edge = at(t + sign * .297, d + .048, y - .042);
          leaves.triangle(root, edge, rib);
          leaves.triangle(rib, edge, tip);
        }
      }
    }
  }
}

function arrival(g: CityGeometry, f: Face, width: number, m: Parts) {
  const half = width / 2, axis = .159;
  for (const side of [-1, 1]) revolvingDoor(f, axis + side * half / 2, side, m);
  const box = (part: Members, size: Vec3, at: Vec3) => panel(g, f, size, at, part.material);
  // The underside of the existing warm strip is at 4.535 m.
  const span = width + 1.216;
  box(m.dark, [span, .198, 4.93], [axis, 4.066, 2.449]);
  box(m.alloy, [span + .048, .053, .159], [axis, 4.172, 4.866]);
  box(m.dark, [span + .112, .268, .183], [axis, 3.951, 4.921]);
  box(m.alloy, [span + .044, .031, .162], [axis, 3.817, 4.955]);
  for (let i = -4; i <= 4; i++) {
    const x = axis + i * half / 4;
    box(m.dark, [.105, .179, 4.874], [x, 3.905, 2.413]);
    box(m.alloy, [.052, .026, 4.28], [x, 3.814, 2.591]);
  }
  for (const i of [-1, 0, 1]) {
    const x = axis + i * half;
    box(m.dark, [.252, 3.88, .312], [x, 1.942, .266]);
    box(m.alloy, [.203, 3.78, .077], [x, 1.922, .415]);
  }
  box(m.dark, [width, .179, .489], [axis, 2.93, .208]);
  planters(f, half, m);
}

export const ruifeng26: ShanghaiSite = {
  key: 'ruifengEastReturn26',
  ways: [],
  requires: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Ruifeng east turn', anchor, lots, material);
    const p = outline(way);
    // Check the directed jamb and seam edges. Equal lengths with a reversed
    // normal would put the entrance inside or disconnect the baked end cap.
    const moved = (i: number, x: number, z: number) => length(p[i], [x - anchor[0], z - anchor[1]]) > .01;
    if (p.length !== 36 || moved(12, 1187.1, 61.5) || moved(13, 1183.5, 69.3) ||
        moved(18, 1178.8, 101.6) || moved(19, 1172.5, 106.8)) {
      throw Error('Review Ruifeng east entrance and junction with bankN06');
    }
    const parts = {
      dark: new Members(g, finish('Anodised frame', 0x253642, .42, .32, .053)),
      alloy: new Members(g, finish('Folded alloy', 0x9ba6aa, .52, .33, .117)),
      warm: new Members(g, finish('Amber returns', 0xffc783, .1, .38, 1.13)),
      blue: new Members(g, finish('Grille backing', 0x729edd, .12, .41, .32)),
      glass: new Members(g, architecturalGlass(finish('Outer glass', 0x7194a8, .34, .2, .001))),
      lobby: new Members(g, curtain(finish('Vestibule', 0x50707c, .34, .226, .001), 'entrance')),
      leaves: new Members(g, finish('Entry planting', 0x42683c, .02, .77, .078)),
    };
    parts.leaves.material.side = DoubleSide;
    eastTurn(p, parts);
    streetGlass(p, parts.glass);
    arrival(g, front(p[12], p[13]), length(p[12], p[13]), parts);
    for (const part of Object.values(parts)) part.flush();
    return group();
  },
};
