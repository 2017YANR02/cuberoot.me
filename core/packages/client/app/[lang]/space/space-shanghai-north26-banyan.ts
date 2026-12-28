import { length, planPoint, type Face, type Point } from './space-shanghai-block';
import {
  banyanSite, deck, level, line, radius, roomIndex, signs, type Hotel,
} from './space-shanghai-bund-banyan-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Haiping Road elevation, tower reveals and lit plinths: TOTO, PDF p. 2.
// https://www.toto.com/en/project/pdf/reference28.pdf
// The opening report describes bamboo patterns on the facade and sheers.
// https://style.sina.com.cn/lei/hotels/2012-11-18/2000109720.shtml
// The motif, fittings and setbacks are estimates within the existing bays.
function bambooPrint(k: Hotel, f: Face, x: number, y: number, seed: number) {
  const { quad, m } = k;
  const lean = .145 * Math.sin(2.37 * seed);
  const joint = .82 + .96 * (.5 + .5 * Math.sin(1.137 * seed));
  const tip = 2.13 + .76 * (.5 + .5 * Math.sin(.79 * seed));
  // Between the corridor backing and the clear outer pane at 51 mm.
  // The leaf blades have a separate depth and taper at both ends.
  const stem = (u: number, h: number) => f(x + u, y + h, .024);
  quad(m.brass, stem(-.025, .119), stem(.025, .119),
    stem(lean + .015, joint), stem(lean - .015, joint));
  quad(m.brass, stem(lean - .018, joint), stem(lean + .018, joint),
    stem(lean * .4 + .008, tip), stem(lean * .4 - .008, tip));
  // Vary the bend of the branch and fan the leaves from the same node.
  // A few long, bare culms separate the clusters on the backlit screens.
  const branch = (s: number, t: number, scale: number) => {
    const u = x + lean * (1 - .6 * t), v = y + joint + (tip - joint) * t;
    const rise = scale * (.284 + .12 * Math.cos(seed * 2.18 + t));
    const dx = .164 * s * scale;
    const p = (a: number, b: number) => f(u + a, v + b, .031);
    quad(m.brass, p(-.014, 0), p(.014, 0), p(dx + .008, rise), p(dx - .008, rise));
    const leaf = (a: number, b: number, z: number) => {
      const point = (r: number, w: number) =>
        f(u + dx + scale * (r * a + w * b), v + rise + scale * (r * b - w * a), z);
      quad(m.bronze, point(0, 0), point(.32, .086), point(1, 0), point(.54, -.068));
    };
    leaf(s * .223, .118 + rise * .24, .037);
    leaf(s * .128, -.31 + rise * .31, .039);
    if (seed % 3) leaf(s * .058, .33, .041);
  };
  const s = seed % 2 ? -1 : 1;
  if (seed % 7 !== 1) branch(s, 0, 1);
  if (seed % 4 < 2) branch(-s, .49, .76);
}

function gallery(k: Hotel) {
  // The nine chords continue onto six exposed bays of each straight wing.
  // The lift cores interrupt the screens just beyond those two returns.
  const point = (i: number) => planPoint(k.arc(3 - i / 3), 0, 12.68);
  const screen = (a: Point, b: Point, index: number, panel: number) => {
    const f = line(a, b), span = length(a, b);
    for (let j = 0; j < 9; j++) {
      // Keep the windows opening onto the darker bays unobstructed.
      if ((7 * panel + 3 * j + 13 * index) % 23 === 9 && j !== roomIndex) continue;
      const seed = index * 17 + panel * 29 + j;
      if (Math.sin(seed * 1.27 + Math.cos(seed * .21)) < -.22) continue;
      bambooPrint(k, f, span * (.56 + .055 * Math.cos(seed * 2.61)), level(j), seed);
    }
  };
  for (let i = 0; i < 9; i++) screen(point(i), point(i + 1), i + 4, 0);
  const east = (i: number) => planPoint(k.east, 29 * i / 19, 12.68);
  const west = (i: number) => planPoint(k.west, -38.65 * i / 25, 12.68);
  for (let i = 0; i < 6; i++) {
    screen(east(i + 1), east(i), 3, 18 - i);
    screen(west(i), west(i + 1), 13, i);
  }
}

function river(k: Hotel) {
  const { m, west, east, w, e, arc, quad } = k;
  // Use the exact sawtooth and bow tangents of the existing glass. The
  // folded drip edge seats in the spandrel, below the occupied sightlines.
  const sill = (a: Point, b: Point, bay: number) => {
    const f = line(a, b), span = length(a, b);
    const left = .091, right = span - .091;
    for (let j = 0; j < 9; j++) {
      const y = level(j);
      const section = (height: number, out: number) =>
        [f(left, y + height, out), f(right, y + height, out)] as const;
      const [a0, a1] = section(-.291, .126);
      const [b0, b1] = section(-.187, .229);
      const [c0, c1] = section(-.141, .229);
      const [d0, d1] = section(-.112, .126);
      quad(m.bronze, a0, a1, b1, b0);
      quad(m.brass, b0, b1, c1, c0);
      quad(m.bronze, c0, c1, d1, d0);
      // A narrow frit on selected end lights. Leave both walkable room
      // windows and the three panoramic chords clear from floor to ceiling.
      if (bay >= 0 && bay !== 5 && (j * 11 + bay * 7) % 5 < 2)
        bambooPrint(k, f, span * .1, y, 29 * bay + j);
    }
  };
  for (let i = -7; i < 0; i++)
    sill(planPoint(west, i * w, radius - .49), planPoint(west, (i + 1) * w, radius + .49), i + 7);
  for (let i = 0; i < 3; i++)
    sill(planPoint(arc(i), 0, radius), planPoint(arc(i + 1), 0, radius), -1);
  for (let i = 0; i < 6; i++)
    sill(planPoint(east, i * e, radius - .49), planPoint(east, (i + 1) * e, radius + .49), i + 7);
}

function liftTowers(k: Hotel) {
  const { m, p, quad, wall, top } = k;
  const base = level(0) - .46, cap = deck + 3.35;
  for (const index of [16, 9]) {
    const f = line(p[index], p[index + 1]);
    const width = length(p[index], p[index + 1]), split = width * .694;
    // Individual recessed grazers on the ledge above the two-storey wings.
    // Omit the lift slot and the bronze jambs projecting from the stone.
    for (const [a, b] of [[.22, split - 1.75], [split + 1.75, width - .22]]) {
      wall(f, a, b, base - .024, base + .148, .406, m.bronze);
      top(f, a, b, -.02, .406, base + .148, m.bronze);
      const count = Math.round((b - a) / 1.35);
      for (let i = 0; i < count; i++) {
        const x = a + (i + .5) * (b - a) / count;
        const lens = (u: number, h: number, z: number) => f(x + u, base + h, z);
        quad(m.gold, lens(-.21, .226, .317), lens(.21, .226, .317),
          lens(.21, .151, .111), lens(-.21, .151, .111));
        wall(f, x - .24, x + .24, base + .144, base + .231, .32, m.brass);
      }
    }
    // Fold the reveals into the existing setback. Light comes from the
    // host's amber panes, with the canted hoods shielding their upper edge.
    const step = (cap - 1.19) / 12;
    for (let j = 0; j < 12; j++) {
      const lo = Math.max(base, .43 + step * j), hi = .43 + step * (j + 1) - .333;
      if (hi <= base) continue;
      for (const s of signs) {
        const side = (z: number, y: number) => f(split + s * (.792 + .215 * z), y, z);
        const z0 = s < 0 ? .106 : -.214, z1 = s < 0 ? -.214 : .106;
        quad(m.brass, side(z0, lo), side(z1, lo), side(z1, hi), side(z0, hi));
      }
      quad(m.bronze, f(split - .814, hi - .159, .111), f(split + .814, hi - .159, .111),
        f(split + .749, hi, -.214), f(split - .749, hi, -.214));
    }
  }
}

export const banyan26: ShanghaiSite = {
  key: 'banyanBambooScreens26',
  ways: [],
  requires: [534041279],
  build(lots, material, font) {
    const k = banyanSite(lots, material, font);
    const { g, m } = k;
    const name = 'Banyan Tree screens and architectural metalwork';
    for (const mat of [m.brass, m.bronze, m.gold]) mat.name = mat.name.replace(g.group.name, name);
    g.group.name = name;
    gallery(k);
    river(k);
    liftTowers(k);
    return k.finishHotel();
  },
};
