import { canopyFinish } from './space-bund-esplanade-lights-finish';
import type { Plan, Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { reflectivePool } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { at, blend, ground, lerp, plus, rise, sportsVenue, type V } from './space-shanghai-oriental-sports-kit';

// Moon Bay, Shanghai Oriental Sports Center. The two OSM outlines describe
// the cantilever and the changing pavilion on the opposite side of the deck.
// https://www.sbp.de/zh-hans/project/上海东方体育中心/
// https://www.taiyokogyo.com.cn/index.php/2024/10/12/shanghai-oriental-sports-center/
// https://sghexport.shobserver.com/html/baijiahao/2024/04/29/1309979.html
const roofWay = 447994704, pavilionWay = 447994714;
const origin: Point = [-2777.6, 10550];
const theta = Math.atan2(25.7, 79.5);
const deck = ground + 1.12;
const bays = 18, tau = 2 * Math.PI;
const signs = [-1, 1] as const;
const ring = (radius: number): Plan => Array.from({ length: 88 }, (_, i) => {
  const a = tau * i / 88;
  return [-.5 + radius * Math.cos(a), 1.5 + radius * Math.sin(a)];
});

// The inner opening is offset west. Rays start at its centre, meet the
// 130 m support circle and fan out more broadly above the main stand.
function station(index: number) {
  const q = 2 * index / bays - 1;
  const angle = 1.729 * (q + .098 * Math.sin(Math.PI * q));
  const c = Math.cos(angle), s = Math.sin(angle);
  const shift = 22, distance = shift * c + Math.sqrt(65 ** 2 - (shift * s) ** 2);
  const arch = Math.max(0, Math.cos(q * Math.PI / 2)) ** 1.27;
  const point = (r: number, y: number, tangent = 0): V =>
    [-22.5 + c * r - s * tangent, y, 1.5 + s * r + c * tangent];
  const normal: V = [c, 0, s];
  return { distance, point, arch, normal };
}

function sail(index: number, depth: number, below = false): V {
  const { point, distance, arch } = station(index);
  const rib = Math.sin(Math.PI * index) ** 2;
  const h = deck + 5.95 + 12.52 * arch + (1.8 + arch) * depth
    - .61 * rib * (1 - .86 * depth) + .44 * Math.sin(Math.PI * depth);
  const buildUp = .48 + .74 * Math.sin(Math.PI * depth) + .28 * arch;
  return point(lerp(distance, 45, depth), h - (below ? buildUp : 0));
}

export const bankO10: ShanghaiSite = {
  key: 'bankO10', ways: [roofWay, pavilionWay],
  build(lots, material, font) {
    const k = sportsVenue('Moon Bay outdoor pools', origin, theta, lots, material, font);
    const { g, surface, box, stick, quad, wall, plate } = k;
    const sheet = canopyFinish(surface('PTFE sail', 0xf5f4ed, .028, .66, .087), 'sail');
    const arch = surface('Ivory aluminium shells', 0xe4ebec, .24, .363, .24);
    const silver = surface('Seam extrusions', 0x8b9da4, .48, .24, .126);
    const deckStone = surface('Limestone deck', 0xc5c4bc, .059, .67, .098);
    const shade = surface('Dark blue seats and rails', 0x234457, .28, .45, .083);
    const blue = surface('Sea blue seats', 0x428494, .086, .46, .112);
    const water = reflectivePool(surface('Competition pool water', 0x39b8d5, .047, .19, .216));
    const windowPane = curtain(surface('Pavilion windows', 0x48616e, .31, .19, .001), 'entrance');
    const lamp = surface('Recessed floodlights', 0xffedcd, .057, .31, 1.44);
    const cove = surface('Aquamarine rim', 0x86c9ec, .11, .28, 1.23);
    const line = (m: typeof silver, a: V, b: V, w: number, h = w) => stick(m, a, b, w, h, false);

    // Six concentric treads climb from the lake path to the pool surround.
    // Use only the exposed annuli, with holes for the two basins.
    const toe = -1.04 - g.group.position.y;
    const basins: Plan[] = [[[-20, -40.6], [5, -40.6], [5, 9.4], [-20, 9.4]],
      [[-22.5, 19.9], [7.5, 19.9], [7.5, 44.9], [-22.5, 44.9]]];
    for (let i = 0; i <= 6; i++) {
      const y = ground + (deck - ground) * i / 6;
      const r = 68.6 - .49 * i;
      const loop = ring(r);
      wall(deckStone, loop, i === 0 ? toe : y - (deck - ground) / 6, y);
      plate(deckStone, loop, y, i === 6 ? basins : [ring(r - .49)]);
    }
    basins.forEach((plan, i) => {
      const [[x0, z0], , [x1, z1]] = plan;
      const y = deck - .103;
      wall(arch, plan, y - .02, deck);
      quad(water, at(plan[0], y), at(plan[3], y), at(plan[2], y), at(plan[1], y));
      for (const s of signs) {
        box(arch, [(s < 0 ? x0 : x1) + s * .194, deck + .028, (z0 + z1) / 2], .388, .075, z1 - z0);
        box(arch, [(x0 + x1) / 2, deck + .028, (s < 0 ? z0 : z1) + s * .194], x1 - x0 + .776, .075, .388);
      }
      if (i !== 0) return;
      for (let j = 0; j <= 10; j++) {
        const x = x0 + 2.5 * j;
        if (j > 0 && j < 10) {
          for (const [lo, hi, m] of [[0, 5, blue], [5, 45, arch], [45, 50, blue]] as const) {
            line(m, [x, y + .056, z0 + lo], [x, y + .056, z0 + hi], .113);
          }
        }
        if (j === 10) continue;
        const u = x + 1.25;
        quad(blue, [u - .085, y + .011, z0 + 2], [u + .085, y + .011, z0 + 2],
          [u + .085, y + .011, z1 - 2], [u - .085, y + .011, z1 - 2]);
        box(silver, [u, deck + .306, z1 + .563], .32, .61, .46);
        box(arch, [u, deck + .623, z1 + .45], .72, .108, .781);
        box(blue, [u, deck + .691, z1 + .45], .687, .031, .734);
      }
    });

    // Doubly curved tension panels, separate lower membrane, hem, exposed
    // ribs and luminous inner lip. UVs follow individual fabric panels.
    // Use an even count so each support centre also lands on a roof vertex.
    const radial = 4, along = 4;
    for (let j = 0; j < bays; j++) {
      for (let s = 0; s < along; s++) {
        const a = j + s / along, b = j + (s + 1) / along;
        for (let r = 0; r < radial; r++) {
          const u = r / radial, v = (r + 1) / radial;
          for (const below of [false, true]) {
            const p = sail(a, u, below), q = sail(b, u, below), t = sail(b, v, below), w = sail(a, v, below);
            const x = s / along, z = (s + 1) / along;
            if (below) quad(r === 0 || r === 3 ? arch : sheet, p, q, t, w, [[x, u], [z, u], [z, v], [x, v]]);
            else quad(r === 0 ? arch : sheet, w, t, q, p, [[x, v], [z, v], [z, u], [x, u]]);
          }
          if (a === 0 || b === bays) {
            const h = a === 0 ? a : b;
            quad(arch, sail(h, u), sail(h, v), sail(h, v, true), sail(h, u, true));
          }
        }
        for (const d of [0, 1]) {
          quad(arch, sail(a, d), sail(b, d), sail(b, d, true), sail(a, d, true));
        }
        line(cove, sail(a, 1, true), sail(b, 1, true), .197, .147);
      }
    }
    for (let j = 0; j <= bays; j++) {
      for (let r = 0; r < radial; r++) {
        const u = r / radial, v = (r + 1) / radial;
        line(silver, sail(j, u), sail(j, v), .11, .16);
        line(arch, sail(j, u, true), sail(j, v, true), .23, .19);
      }
      if (j % 2 === 1) {
        const atRib = sail(j, .75, true);
        box(shade, rise(atRib, -.118), 1.25, .31, .49);
        for (const x of [-.4, 0, .4]) box(lamp, plus(atRib, [x, -.289, 0]), .297, .076, .38);
      }
    }

    // The legs flare towards the membrane. A crease on each cheek and
    // the deep return under the roof keep the arch openings legible across
    // the river. All four points of each foot land on the same tread.
    for (let j = 0; j < bays; j++) {
      const center = station(j + .5);
      const reveal: V = [.016 * center.normal[0], 0, .016 * center.normal[2]];
      const foot = (side: number, inside: boolean) => center.point(center.distance - (inside ? 5.4 : 2.03), deck, side * 1.12);
      const sidePoint = (side: number, t: number, inside = false): V => {
        const lip = sail(j + .5 + .5 * side, inside ? .25 : 0, true);
        const p = blend(foot(side, inside), lip, t ** 1.91);
        p[1] = lerp(deck, lip[1], t);
        return p;
      };
      for (let row = 0; row < 6; row++) {
        const lo = row / 6, hi = (row + 1) / 6;
        for (const side of signs) {
          const a = sidePoint(side, lo), b = sidePoint(side, hi);
          const c = sidePoint(0, hi), d = sidePoint(0, lo);
          const e = sidePoint(side, lo, true), f = sidePoint(side, hi, true);
          quad(arch, a, b, c, d);
          quad(arch, a, e, f, b);
          quad(silver, e, sidePoint(0, lo, true), sidePoint(0, hi, true), f);
          if (row > 0) {
            quad(silver, plus(a, reveal), plus(blend(a, b, .014), reveal),
              plus(blend(d, c, .014), reveal), plus(d, reveal));
          }
        }
      }
      const footLight = center.point(center.distance - 1.43, deck + .066);
      box(shade, footLight, .84, .133, .73);
      box(cove, rise(footLight, .084), .69, .042, .57);
    }

    // Permanent shaded seating behind the long pool, divided by six aisles.
    const rows = 14, fronts = 12.7, step = .83, lift = .422;
    const blocks = 6, blockSpan = 10.5;
    const back = fronts + step * rows, high = deck + .47 + rows * lift;
    for (let row = 0; row < rows; row++) {
      const x = fronts + row * step, y = deck + .47 + row * lift;
      quad(deckStone, [x, y, -31.5], [x, y, 31.5], [x + step, y, 31.5], [x + step, y, -31.5]);
      quad(deckStone, [x, y, -31.5], [x, y - (row ? lift : .47), -31.5],
        [x, y - (row ? lift : .47), 31.5], [x, y, 31.5]);
      for (const s of signs) {
        const z = s * 31.5;
        quad(deckStone, [x, y, z], [x, deck, z], [x + step, deck, z], [x + step, y, z]);
      }
      for (let col = 0; col < blocks; col++) {
        const z = -31.5 + col * blockSpan;
        const left = z + .73, right = z + blockSpan - .73;
        line(shade, [x + .51, y + .15, left], [x + .51, y + .15, right], .35, .305);
        for (let seat = 0; seat < 16; seat++) {
          const p = left + seat * (right - left) / 16;
          const q = p + .522;
          const pattern = (seat * 71 + col * 53 + row * 17 + seat * row) % 29;
          const colour = pattern < 7 ? shade : pattern < 16 ? blue : arch;
          quad(colour, [x + .584, y + .278, p], [x + .67, y + .73, p + .026],
            [x + .67, y + .73, q - .026], [x + .584, y + .278, q]);
        }
      }
    }
    quad(deckStone, [back, deck, -31.5], [back, high, -31.5], [back, high, 31.5], [back, deck, 31.5]);
    for (let j = 0; j <= blocks; j++) {
      const z = -31.5 + j * blockSpan;
      for (const n of [0, 4, 8, 13]) {
        const y = deck + .47 + n * lift;
        line(silver, [fronts + n * step + .2, y, z], [fronts + n * step + .2, y + .89, z], .076);
      }
      stick(arch, [fronts + .2, deck + 1.36, z], [back - .63, high + .89 - lift, z], .095);
    }
    for (const s of signs) {
      const z = s * 31.5;
      quad(deckStone, [back, high, z], [back, deck, z], [39.5, deck, z], [39.5, high, z]);
      line(silver, [back, high + 1.07, z], [39.5, high + 1.07, z], .073);
      for (let j = 0; j <= 6; j++) {
        const x = lerp(back, 39.5, j / 6);
        line(silver, [x, high, z], [x, high + 1.07, z], .073);
      }
    }
    box(deckStone, [(back + 39.5) / 2, high - .16, 0], 39.5 - back, .32, 63);
    box(deckStone, [39.44, (high + deck) / 2, 0], .12, high - deck, 62.98);
    quad(windowPane, [39.522, deck + .24, -30.8], [39.522, high - .72, -30.8],
      [39.522, high - .72, 30.8], [39.522, deck + .24, 30.8], [[0, 0], [0, 1], [38, 1], [38, 0]]);
    line(arch, [39.5, high + 1.07, -31.5], [39.5, high + 1.07, 31.5], .085);
    for (let j = 0; j < 19; j++) {
      const z = (j - 9) * 3.27;
      box(silver, [39.62, (high + deck) / 2, z], .33, high - deck, .27);
      line(silver, [39.5, high, z], [39.5, high + 1.07, z], .083);
      if (j < 18) {
        box(silver, [39.68, deck + 3.72, z + 1.635], .43, .38, 3.27);
        box(lamp, [39.833, deck + 3.52, z + 1.635], .092, .081, 2.7);
      }
    }

    // Surveyed western arc. A cut-out in the centre retains the entrance
    // terrace with its independent pale canopy, visible from the river.
    const path = lots.get('way/' + pavilionWay)!.points.slice(0, -1).map(([x, z]): Point => {
      const dx = x - origin[0], dz = z - origin[1];
      return [dx * Math.cos(theta) - dz * Math.sin(theta), dx * Math.sin(theta) + dz * Math.cos(theta)];
    });
    g.extrude({ points: path }, deck - .013, 3.15, deckStone);
    path.forEach((p, j) => {
      const q = path[(j + 1) % path.length], a = at(p, deck + 3.13), b = at(q, deck + 3.13);
      line(arch, a, b, .23, .24);
      const span = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (j === 0) {
        // A low guard on the long straight edge overlooks both basins.
        for (const dy of [.36, .86]) line(silver, rise(a, dy), rise(b, dy), .069);
        for (let i = 0; i <= 32; i++) {
          const post = blend(a, b, i / 32);
          line(arch, post, rise(post, .86), .088);
        }
        return;
      }
      const n = Math.ceil(span / .81);
      const normal: V = [(q[1] - p[1]) / span * .041, 0, (p[0] - q[0]) / span * .041];
      const l = plus(at(p, deck + .04), normal), r = plus(at(q, deck + .04), normal);
      quad(windowPane, l, rise(l, 2.95), rise(r, 2.95), r, [[0, 0], [0, 1], [n, 1], [n, 0]]);
      for (let i = 0; i < n; i++) {
        const post = blend(l, r, i / n);
        line(silver, post, rise(post, 3.1), .113, .216);
      }
    });
    box(arch, [-47.2, deck + 3.29, 4.45], 10.67, .32, 23.94);
    for (const s of signs) {
      for (const z of [-6.67, 4.44, 15.55]) box(silver, [-47.18 + s * 4.49, deck + 1.58, z], .175, 3.17, .175);
      box(lamp, [-47.18 + s * 3.16, deck + 3.109, 4.45], .11, .066, 22.24);
      for (let j = 1; j <= 5; j++) {
        const x0 = -52.52 - j * .46;
        const y0 = deck + 3.12, z0 = 4.44 + s * j * 1.95;
        box(silver, [-47.19, y0 - .045, z0], 10.58, .131, .142);
        box(deckStone, [x0, deck + .35, z0], .208, .7, .208);
        box(lamp, [x0, deck + .72, z0], .223, .084, .223);
      }
      // The pair of western lighting masts stand clear of the low canopy.
      const x = -51.8, z = 2.4 + 25.4 * s;
      box(deckStone, [x, deck + .31, z], 1.28, .62, 1.28);
      box(silver, [x, deck + .97, z], .67, 1.88, .67);
      line(silver, [x, deck + 1.8, z], [x, 25, z], .333);
      for (const y of [23.72, 24.56]) {
        box(shade, [x, y, z], .38, .21, 4.53);
        for (let j = -2; j <= 2; j++) {
          const a = z + j * .947;
          const lampPosition: V = [x + .54, y - .258, a];
          line(silver, [x, y, a], lampPosition, .597, .51);
          stick(lamp, lampPosition, [x + .62, y - .296, a], .55, .43);
        }
      }
      // Low vertical battens run from the western building to the tips of
      // the roof, leaving the middle entrance open between the two masts.
      const end = station(s === -1 ? .5 : bays - .5);
      const to = end.point(end.distance - 3.74, deck);
      const from = at(path[s < 0 ? 0 : 1], deck);
      const fit = (t: number, h: number) => rise(blend(from, to, t), h);
      for (const y of [.21, 2.34]) line(silver, fit(0, y), fit(1, y), .104);
      for (let j = 0; j < 27; j++) {
        line(arch, fit(j / 27, 0), fit(j / 27, 2.47), .118, .18);
      }
    }
    return k.complete();
  },
};
