import { IcosahedronGeometry, type Material } from 'three';
import {
  block, front, length, offsetPoint, panel, planPoint, scaled, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Huishan waterfront, just southeast of the West Basin. The right foreground
// of the first photograph identifies the two-storey wings and full-height hall.
// The second shows the planted scroll, timber walks and glazed roof parapet.
// https://mydesignplus.cn/UploadFile/20209/20200907160714461.jpg
// https://mydesignplus.cn/UploadFile/20209/20200907160715725.jpg
// https://www.openstreetmap.org/way/1322937146
// The map has no measured height or building name. Scale the roof line from
// the 24 m central facet. Entrances, returns and lighting are estimates.
const way = 1322937146;
const anchor: Point = [697, 208];
const deck = 10.18;

export const bankC05: ShanghaiSite = {
  key: 'bankC05', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Huishan waterfront garden pavilion', anchor, lots, material);
    const ring = outline(way);
    if (ring.length !== 8 || Math.abs(length(ring[5], ring[6]) - 24) > .05 || ring[5][1] < 13) {
      throw new Error('Recheck the river facet of Huishan way 1322937146');
    }
    const stone = exteriorFinish(finish('Pale stone returns', 0xded1bb, .065, .64, .076), 'ashlar');
    const metal = finish('Satin caps', 0xbcc2bf, .48, .32, .086);
    const dark = finish('Graphite recesses', 0x303c41, .36, .41, .032);
    const boards = exteriorFinish(finish('Garden walk', 0xa88972, .08, .69, .049), 'timber');
    const light = finish('Recessed warm light', 0xffd5a0, .12, .36, 1.52);
    const turf = finish('Roof planting', 0x849444, 0, .875, .044);
    const red = finish('Plum foliage', 0x773f42, 0, .86, .028);
    const glass = new Members(g, architecturalGlass(finish('Promenade glass', 0x88b4c2, .31, .178, .001)));
    const rooms = new Members(g, curtain(finish('Gallery glazing', 0x4d6574, .34, .218, .001), 'entrance'));
    const mullions = new Members(g, metal);
    const ribs = new Members(g, dark);
    const wrapped = [ring[7], ...ring, ring[0]];
    const inset = (d: number) => ring.map((_, i) => offsetPoint(wrapped, i + 1, d));
    const slab = (points: Plan, lo: number, hi: number, m: Material) =>
      g.extrude({ points }, lo, hi - lo, m);
    const band = (f: Face, w: number, y: number, h: number, d: number, t: number, m: Material) =>
      panel(g, f, [w, h, t], [0, y, d], m);

    // The plinth follows every OSM vertex. Its toe goes through the existing
    // -1.002 m city surface. The upper floor turns back behind the atrium.
    slab(ring, -.438, .227, stone);
    slab(inset(.044), .221, .266, metal);
    const south = front(ring[5], ring[6]);
    const upper = inset(.298);
    upper.splice(6, 0, planPoint(south, 11.29, -6.29), planPoint(south, -11.29, -6.29));
    slab(upper, 4.673, 5.127, dark);
    slab(inset(.016), 9.796, 10.046, stone);
    slab(inset(.078), 10.037, deck, boards);

    // Door pockets sit behind the outer glass line. Keep their landings and
    // all four shallow risers well inside the gap to the cycleway and quay.
    function entrance(f: Face, half: number, river: boolean) {
      const width = 2 * half, landing = river ? 1.03 : .79;
      for (let i = 0; i < 4; ++i) {
        const top = .264 - .154 * i, depth = landing + i * .363;
        const bottom = -.389 - i * .009;
        band(f, width + 2.56 + i * .43, (top + bottom) / 2, top - bottom, depth / 2 - .022, depth + .052, stone);
        band(f, width + 2.52 + i * .43, top - .024, .04, depth + .009, .041, metal);
      }
      band(f, width + .3, 3.422, .21, -.064, 2.44, dark);
      band(f, width + .322, 3.475, .122, 1.149, .108, metal);
      band(f, width - .27, 3.319, .046, .997, .092, light);
      band(f, width, 3.24, .16, -.907, .24, metal);
      for (const sign of [-1, 1]) {
        panel(g, f, [.13, 3.092, .844], [sign * (half - .051), 1.799, -.716], stone);
        const gap = Math.min(1.255, half * .66);
        for (const u of [gap, half - .1]) {
          panel(g, f, [.092, 2.918, .16], [u * sign, 1.72, -.873], metal);
        }
        panel(g, f, [.052, 2.898, .104], [.03 * sign, 1.717, -.875], dark);
        panel(g, f, [gap - .039, .133, .135], [gap * sign / 2, .342, -.876], metal);
        panel(g, f, [.044, 1.19, .046], [.185 * sign, 1.61, -.71], metal);
        for (const h of [1.108, 2.112]) {
          panel(g, f, [.041, .037, .19], [sign * .185, h, -.799], metal);
        }
      }
      sheet(glass, f, .267, 3.177, -half, half, -.91);
      for (let j = -4; j <= 4; ++j) {
        panel(g, f, [.067, .062, 1.62], [j * width / 9, 3.308, .093], boards);
      }
    }

    // The returns have a broad face on each side of the crease. A single
    // folded pier avoids two intersecting boxes at each turn of the facade.
    const corner = .91;
    const bays = [6, 6, 7, 10, 6, 8, 6, 10];
    const back = inset(3.54);
    back[5] = planPoint(south, 10.88, -6.07);
    back[6] = planPoint(south, -10.88, -6.07);
    for (let i = 0; i < ring.length; i++) {
      const next = (i + 1) % ring.length;
      const a = ring[i], b = ring[next], prev = ring[(i + 7) % 8];
      const w = length(a, b), f = front(a, b), before = front(prev, a);
      const l = -length(prev, a) / 2 + corner, r = w / 2 - corner;
      const fold = [planPoint(before, l), a, planPoint(f, r), planPoint(f, r, -.72),
        offsetPoint(wrapped, i + 1, .72), planPoint(before, l, -.72)];
      slab(fold, .214, 9.828, stone);
      const width = 2 * r, count = bays[i], pitch = width / count;
      const hall = i === 5, door = hall || i === 1;
      const inner = front(back[i], back[next]), innerHalf = length(back[i], back[next]) / 2;
      band(inner, 2 * innerHalf, 4.91, .456, .143, .692, dark);
      if (hall) {
        band(inner, 2 * innerHalf - .12, 5.127, .08, .258, .682, metal);
        band(inner, 2 * innerHalf - .23, 4.713, .078, .488, .073, light);
      }
      // Recessed inner bays provide the nighttime glass, with real floor
      // slabs, jambs, ceiling blades and narrow lamp coves in front.
      for (const floor of [0, 1]) {
        const lo = floor ? 5.105 : .254, hi = floor ? 9.82 : 4.704;
        sheet(rooms, inner, lo, hi, -innerHalf, innerHalf, 0, i * 9, floor, i * 9 + count, floor + 1);
        band(inner, 2 * innerHalf, hi - .267, .168, .13, .393, boards);
        const module = 2 * innerHalf / count;
        for (let j = 0; j < count; ++j) {
          const x = (j + .5) * module - innerHalf;
          panel(g, inner, [module * .63, .046, .137], [x, hi - .358, .231], light);
          if ((j + i + floor) % 3 !== 0 || (hall && floor === 0)) continue;
          for (let k = -2; k <= 2; k++) {
            panel(g, inner, [.109, hi - lo - .32, .195], [x + k * .233, (lo + hi - .332) / 2, .391], boards);
          }
        }
      }
      for (const u of [-r, r]) {
        panel(g, f, [.128, 9.626, .366], [u, 5.058, -.278], dark);
        panel(g, f, [.065, 9.62, .105], [u, 5.059, -.065], metal);
      }
      // The unbroken river hall omits the opaque mid-storey spandrel.
      if (!hall) {
        band(f, width + .036, 4.915, .884, -.193, .45, stone);
        for (const y of [4.48, 5.342]) band(f, width, y, .094, -.198, .586, metal);
        band(f, width, 4.41, .064, -.295, .28, dark);
      } else {
        band(f, width, 4.91, .158, -.483, .193, metal);
      }
      const windowTop = hall ? 8.167 : 8.823;
      const bottom = door ? pitch : 0;
      if (door) {
        entrance(f, bottom, hall);
        sheet(glass, f, .266, 3.455, -r, -bottom, -.408);
        sheet(glass, f, .266, 3.455, bottom, r, -.408);
      }
      sheet(glass, f, door ? 3.455 : .266, hall ? windowTop : 4.482, -r, r, -.408);
      if (!hall) sheet(glass, f, 5.322, windowTop, -r, r, -.408);
      for (let j = 1; j < count; ++j) {
        const u = pitch * j - r;
        const bottom = door && j === count / 2 ? 3.506 : .236;
        ribs.strut(f(u, bottom, -.435), f(u, windowTop, -.435), .122, 4, .122);
        mullions.strut(f(u, bottom, -.342), f(u, windowTop, -.342), .068, 4, .068);
      }
      for (const y of [3.471, 8.071]) band(f, width, y, .074, -.391, .157, metal);
      // Dark clerestory and a fine silver drip sit below the roof garden.
      band(f, width, (windowTop + 9.838) / 2, 9.838 - windowTop, -.319, .212, dark);
      for (let j = 0; j < (hall ? 7 : 4); j++) {
        band(f, width, windowTop + .14 + .159 * j, .05, -.164, .175, metal);
      }
      for (let j = 1; j < count; j++) {
        panel(g, f, [.073, 9.814 - windowTop, .324],
          [pitch * j - r, (9.814 + windowTop) / 2, -.19], metal);
      }
      band(f, width, windowTop, .128, -.236, .59, stone);
      band(f, width, 9.69, .254, -.181, .474, stone);
      band(f, width, 9.517, .095, -.189, .576, metal);
      if (hall) band(f, width - .218, 9.455, .038, -.031, .078, light);
    }

    // A low glass guard follows the two different bends of the roof deck.
    const guard = inset(.23);
    guard.forEach((a, i) => {
      const b = guard[(i + 1) % guard.length], f = front(a, b);
      const w = length(a, b), n = Math.ceil(w / 1.7);
      band(f, w, deck + .07, .172, 0, .19, metal);
      band(f, w, deck + 1.114, .071, 0, .126, metal);
      sheet(glass, f, deck + .138, deck + 1.1, -w / 2, w / 2, 0);
      for (let j = 0; j < n; j++) {
        const u = w * (.5 - j / n);
        mullions.strut(f(u, deck + .121), f(u, deck + 1.124), .047);
      }
    });

    // Follow the broad curved west bed and the paths dividing the east
    // lawn. The stair head occupies the narrow space behind the red island.
    const bow = (a: Point, control: Point, b: Point, n = 8): Plan =>
      Array.from({ length: n }, (_, i): Point => {
        const t = i / n, r = 1 - t;
        return [r*r*a[0] + 2*r*t*control[0] + t*t*b[0], r*r*a[1] + 2*r*t*control[1] + t*t*b[1]];
      });
    function bed(shape: Plan, rise: number, planting = turf) {
      const centre: Point = [0, 0];
      for (const [x, z] of shape) {
        centre[0] += x / shape.length;
        centre[1] += z / shape.length;
      }
      slab(scaled(shape, .995, centre), deck - .013, deck + .09, dark);
      slab(shape, deck + .083, deck + rise, planting);
    }
    bed([
      ...bow([-9.4, -6.11], [-17.66, -5.8], [-17.1, 2.6]),
      ...bow([-17.1, 2.6], [-16.39, 9.74], [-2.66, 8.3]),
      [-2.66, 8.3], [-2.87, 6.98],
      ...bow([-4.7, 6.46], [-14.2, 6.14], [-13.13, 1.29]),
      ...bow([-13.13, 1.29], [-12.88, -2.17], [-8.56, -2.54]),
      [-8.56, -2.54],
    ], .381);
    bed([
      ...bow([-12.02, .96], [-12.52, 5.04], [-3.42, 5.51]),
      [-3.42, 5.51], [-1.98, 4.96], [-1.52, 3.65], [-5.94, .36],
    ], .167);
    bed([[-7.81, -3.58], [-2.53, -3.93], [-.51, -.88], [-1.29, 2.31], [-6.17, -.51]], .34, red);
    bed([
      ...bow([.91, -6.83], [9.27, -6.18], [17.82, -8.46]),
      [17.82, -8.46], [18.85, -4.03],
      ...bow([18.85, -4.03], [8.95, -2.17], [.69, -4.27]),
      [.69, -4.27],
    ], .366);
    bed([
      ...bow([.63, -3.08], [5.27, -2.17], [9.2, -2.44]),
      [9.2, -2.44], [14.3, 3.19], [.6, -.18],
    ], .161);
    bed([[.58, 1.04], [14.96, 4.36], [16.88, 7.96], [.62, 8.27]], .203);
    bed([
      ...bow([10.7, -2.41], [15.56, -2.93], [19.24, -2.99]),
      [19.24, -2.99], [21.26, 6.67], [18.12, 7.65],
    ], .308);
    // A shallow, irregular crown on the clipped hedge preserves the
    // silhouette against the deck even at promenade height.
    const clipped = (path: Plan, y: number, radius: number, m: Material) => {
      path.forEach(([x, z], i) => {
        const s = radius * (1 + .066 * Math.cos(i * 5.72));
        g.add(new IcosahedronGeometry(1, 0).scale(s, .135 + .033 * Math.sin(i * 4.7), s * .93)
          .rotateY(i * 2.39), m, [x, deck + y - .033, z]);
      });
    };
    clipped([...bow([-10.33, -4.43], [-16.53, -3.46], [-15.12, 2.37], 13),
      ...bow([-15.12, 2.37], [-14.3, 8.13], [-3.36, 7.53], 17)], .381, .87, turf);
    clipped(bow([1.57, -5.32], [9.65, -4.36], [17.75, -6.22], 19), .366, 1.03, turf);
    clipped(bow([-6.51, -2.81], [-3.03, -3.14], [-1.51, 1.09], 11), .34, .73, red);

    // Roof access, exhaust grille and two compact service housings.
    g.box([4.82, 3.29, 3.93], [-5.28, deck + 1.639, -7.58], metal);
    g.box([4.96, .126, 4.08], [-5.28, deck + 3.322, -7.58], stone);
    g.box([3.48, 2.71, .12], [-5.25, deck + 1.35, -5.597], dark);
    for (let j = 0; j < 15; j++) {
      g.box([3.33, .074, .162], [-5.25, deck + .246 + j * .161, -5.521], metal);
    }
    g.box([.105, 2.29, 1.245], [-2.854, deck + 1.153, -7.78], dark);
    g.box([.074, 2.14, 1.074], [-2.781, deck + 1.101, -7.78], boards);
    g.box([.19, .116, 1.467], [-2.761, deck + 2.325, -7.78], light);
    for (const x of [-9.08, -11.64]) {
      g.box([2.16, .254, 1.79], [x, deck + .116, -8.722], dark);
      g.box([2.053, 1.11, 1.619], [x, deck + .779, -8.722], metal);
      g.box([1.76, .878, .083], [x, deck + .754, -7.896], dark);
      for (let j = 0; j < 6; j++) {
        g.box([1.794, .067, .132], [x, deck + .434 + j * .131, -7.832], metal);
      }
    }
    for (const batch of [glass, rooms, ribs, mullions]) batch.flush();
    return group();
  },
};
