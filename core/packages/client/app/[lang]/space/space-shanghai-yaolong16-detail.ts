import { between, block, front, length, type Face, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import { fold, solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// The two lawn panels, central path and eastern approach can be located
// in both aerials, between the south wall and service way 751865025.
// https://www.openstreetmap.org/way/700036315
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214316/439039
// https://mt1.google.com/vt/lyrs=s&x=439039&y=214316&z=19
// Paving, drainage and trim sections, interior fitting and tree heights
// are estimated. Retain bankAC02's two roof levels and unmarked entrance.
const way = 700036315;
const anchor: Point = [-3288, 8475];

export const yaolong16Details: ShanghaiSite = {
  key: 'yaolong16Details',
  ways: [],
  requires: [way],
  build(lots, material, _font, roads) {
    const { g, group, outline, finish } = block('Yaolong 16 south court', anchor, lots, material);
    // bankAC02 uses its own base, 352 mm below the usual block datum.
    g.group.position.y = -1.002;
    const ring = outline(way);
    const [a, b, c, , , f, h] = ring;
    if (ring.length !== 7 || Math.abs(length(b, c) - 44.076) > .072 || Math.abs(h[0] + 4.3) > .048)
      throw new Error('Recheck the two wings at 16 Yaolong Road');
    const span = length(b, c), across = front(c, b);
    const south: Face = (u, y, d) => across(u - span / 2, y, d);
    const pitch = (span - 19.328 - 1.038) / 6;
    const centre = span - .519 - pitch / 2, stair = (pitch + .411) / 2;
    const entrance: Face = (u, y, d) => south(u + centre, y, d);
    const tread = .356 / 3, toe = 1.4765;
    const stone = new Members(g, exteriorFinish(finish('Dressed paving', 0xafa89c, .048, .78, .042), 'terrace'));
    const ash = new Members(g, finish('Dark bronze', 0x393f3e, .236, .589, .038));
    const zinc = new Members(g, finish('Folded aluminium', 0xafb8b5, .46, .39, .071));
    const grass = new Members(g, bedding(finish('Front lawns', 0x6c8b4c, .012, .877, .049)));
    const sprays = new Members(g, plantMaterial(finish('Young crowns', 0xb5db9c, .013, .915, .028)));

    // Follow the offset in the original three steps. Close the small notch
    // behind the upper tread and wrap only the edges with anti-slip strips.
    stone.quad(entrance(-stair, .356), entrance(-stair, .356, .0335),
      entrance(stair, .356, .0335), entrance(stair, .356), -stair, 0, stair, .0335);
    for (let i = 0; i < 3; i++) {
      const y = tread * (i + 1), d = toe - i * .481;
      fold(zinc, entrance, .032 - stair, stair - .032, [[y - .038, d - .011],
        [y - .038, d + .008], [y + .007, d + .008], [y + .007, d - .049], [y - .008, d - .049]]);
    }

    // Keep the existing lamp under the canopy and the pull handles behind
    // the returns. The two folded edges sit outside the original roof edges.
    const cap = (pitch + .576) / 2;
    fold(ash, entrance, -cap, cap, [[3.596, 1.899], [3.596, 1.981], [3.801, 1.981], [3.818, 1.82]]);
    for (const s of [-1, 1]) {
      solid(zinc, entrance, [s * (cap + .012), 3.69, .975], [.057, .214, 1.981]);
      solid(ash, entrance, [s * 1.35, 1.98, -.085], [.101, 3.274, .263]);
      solid(zinc, entrance, [s * 1.274, 1.98, -.435], [.044, 3.262, .761]);
      solid(ash, entrance, [s * 1.124, 1.932, -1.304], [.13, 3.212, .207]);
    }
    solid(ash, entrance, [0, 3.533, -.149], [2.627, .126, .355]);
    solid(ash, entrance, [0, .494, -1.229], [2.21, .218, .089]);
    solid(zinc, entrance, [0, 2.917, -1.207], [2.214, .065, .047]);
    for (const s of [-1, 1])
      solid(ash, entrance, [s * .874, 1.651, -1.217], [.046, 2.555, .079]);
    solid(ash, entrance, [0, .361, -.412], [2.229, .034, .591]);

    // The west wing reads as three continuous dark ribbons. Stop the heads
    // at the last wide opening, short of the narrow eastern window pairs.
    for (const y of [3.574, 7.217, 10.825])
      fold(ash, south, .527, 17.286, [[y + .007, -.014], [y + .007, .089], [y + .085, .089], [y + .107, -.014]]);

    // The roof joint widens towards the north. Set each flashing out along
    // its own wall, leaving the throat open to the original lower roof.
    const sw = between(b, c, 17.806 / span), se = between(b, c, 19.328 / span);
    const nw = between(a, h, .991), ne = between(h, f, .315);
    for (const [p, q] of [[nw, sw], [se, ne]]) {
      const w = length(p, q) / 2;
      fold(zinc, front(p, q), .041 - w, w - .108,
        [[10.718, .215], [10.746, .215], [10.791, .039], [11.018, .039], [11.046, -.024]]);
    }

    const lane = roads.find(r => r.id === 751865025);
    if (lane) {
      // Transform the road to the same south facade coordinates as the
      // stairs. The lane is slightly oblique even though it looks parallel.
      const local = ([x, z]: Point, origin: Point = anchor) => {
        const dx = x - origin[0] - b[0], dz = z - origin[1] - b[1];
        const tx = (c[0] - b[0]) / span, tz = (c[1] - b[1]) / span;
        return [dx * tx + dz * tz, dz * tx - dx * tz];
      };
      const [u, d] = local(lane.points[0]), [v, t] = local(lane.points[1]);
      const slope = (t - d) / (v - u);
      const verge = (x: number) => d + slope * (x - u) - lane.width * .5 * Math.hypot(1, slope);
      if (!(Math.abs(verge(0) - 8.055) < .13 && Math.abs(verge(span) - 8.005) < .13))
        throw new Error('Recheck the south lane at 16 Yaolong Road');
      const shoulder = (p: Vec3, q: Vec3) =>
        stone.quad(p, [p[0], -.076, p[2]], [q[0], -.076, q[2]], q);
      // The narrow pale margin turns the south-east corner. Follow the
      // slanted east wall, falling to the yard at its far end.
      const [end, back] = local(ring[3], [0, 0]);
      const returnWidth = 1.283;
      const p0 = south(end, .007, back), p1 = south(span, tread);
      const p2 = south(span + returnWidth, tread), p3 = south(end + returnWidth, .007, back);
      stone.triangle(p0, p1, p2, end, back, span, 0, span + returnWidth, 0);
      stone.triangle(p0, p2, p3, end, back, span + returnWidth, 0, end + returnWidth, back);
      shoulder(p2, p3);
      shoulder(p3, p0);
      for (const [l, r] of [[0, centre - stair], [centre + stair, span + returnWidth]]) {
        const A = south(l, tread), B = south(l, tread, toe), C = south(r, tread, toe), D = south(r, tread);
        stone.quad(A, B, C, D, l, 0, r, toe);
        if (!l) shoulder(A, B);
        else shoulder(C, D);
      }

      // A short link crosses between the lawns at about 20 m. At the
      // entrance the paving tapers from the stair to the service lane.
      const curb = .362;
      const sections = [[0, 0], [18.67, 19.19], [20.45, 21.01], [centre - stair, 40.057], [centre + stair, 43.364], [span + returnWidth, span + returnWidth]];
      for (let i = 1; i < sections.length; i++) {
        const [p, q] = sections[i - 1], [r, s] = sections[i], m = i === 1 || i === 3 ? grass : stone;
        const A = south(p, tread, toe), B = south(q, curb, verge(q));
        const C = south(s, curb, verge(s)), D = south(r, tread, toe);
        m.triangle(A, B, C, p, toe, q, verge(q), s, verge(s));
        m.triangle(A, C, D, p, toe, s, verge(s), r, toe);
        if (i === 1) shoulder(A, B);
        if (i === sections.length - 1) shoulder(C, D);
      }

      // Rainwater shoes discharge over small recessed gratings, leaving
      // the outer half of the walkway clear along both office wings.
      for (const [x, y] of [[.337, 11.728], [17.552, 11.732], [19.814, 11.513]]) {
        zinc.chain([south(x, y, -.031), south(x, y - .245, .159),
          south(x, .493, .159), south(x, .313, .311)], .108, 6);
        for (const level of [.662, 3.69, 7.248, 10.875])
          solid(ash, south, [x, level, .099], [.129, .038, .256]);
        solid(ash, south, [x, .119, .328], [.307, .039, .359]);
        for (let j = -2; j <= 2; j++)
          zinc.strut(south(x + j * .058, .142, .18), south(x + j * .058, .142, .476), .021);
      }

      // The oblique zoom-20 imagery resolves slender individual stems. Keep
      // the young trees clear of the central footpath and the east stair.
      for (const [i, [x, z, height, radius]] of [
        [3.48, 6.169, 4.28, 1.14], [11.91, 5.826, 4.69, 1.25], [16.77, 6.433, 3.73, .864],
        [26.38, 2.788, 3.96, .916], [34.41, 6.137, 4.38, 1.15], [37.933, 5.946, 3.67, .937],
      ].entries()) {
        const base = tread + (curb - tread) * (z - toe) / (verge(x) - toe);
        const fork = south(x + .113 * Math.sin(4 * i), base + 1.974, z - .087 * Math.cos(i));
        ash.strut(south(x, base - .024, z), fork, .109, 5);
        for (let j = 0; j < 4; j++) {
          const angle = j * 2.4 + 3.72 * i, spread = radius * (.465 - .113 * j);
          const xx = x + spread * Math.cos(angle), zz = z + spread * Math.sin(angle);
          const y = base + 2.32 + (height - 2.32) * (.297 + .159 * j);
          ash.strut(fork, south(xx, y, zz), .05, 3);
          for (let k = 0; k < 7; k++) {
            const theta = angle + k * 2.399, cs = Math.cos(theta), sn = Math.sin(theta);
            const roll = 1.387 * theta, tilt = Math.sin(roll);
            const rise = (height + base - y) * (-.318 + .229 * k);
            const reach = radius * (.651 + .112 * Math.sin(i + theta));
            const tip = (w: number, a: number): Vec3 => {
              const radial = reach * a - rise * tilt * w * .312, width = radius * .396 * Math.cos(roll) * w;
              return south(xx + radial * cs - width * sn, y + rise * a + w * reach * tilt * .61, zz + radial * sn + width * cs);
            };
            sprays.quad(tip(-1, -.148), tip(-1, 1), tip(1, 1), tip(1, -.148), .002, .995, .445, .005);
          }
        }
      }
    }
    for (const batch of [stone, ash, zinc, grass, sprays]) batch.flush();
    return group();
  },
};
