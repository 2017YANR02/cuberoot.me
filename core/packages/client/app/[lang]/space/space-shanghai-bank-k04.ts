import { block, front, length, offsetPoint, panel, planPoint, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { Members } from './space-shanghai-tower-members';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// International Mingjia City, 89 Hengshui Road. This is the middle slab
// of the three towers in OSM parcel 1175888482, south of way/1175888496.
// The small-apartment building on the southern tip has a different crown.
// https://www.meipian.cn/3zz6b951
// https://www.sinyi.com.cn/neighborhood/detail?id=735
// https://imgmall.tg.com.cn/group1/M00/CA/D7/CgooalZdVCOeWX8DAAB2nP2wzfU724.jpg
// Large-unit listings and the photographed tiers agree on 27 floors,
// despite the 32 storeys in the footprint data.
// https://mob.58.com/esfxq/sh-s329565/jiedu/p3/
// https://www.fang.com/houses/esf_52643_sh/j2200-k2300/
// Pitch, window depths, entrance and equipment dimensions are estimates.
const first = 4.2, pitch = 3.1, storeys = 27;
const level = (i: number) => first + (i - 1) * pitch;
const roof = level(storeys);

type Bay = [left: number, right: number, type: 'room' | 'bow' | 'loggia' | 'slot'];

// Fractions run along the actual fifteen edges, starting at the NW
// corner. The shallow re-entrant court separates the two glazed fronts.
const bays: Bay[][] = [
  [[.08, .29, 'slot'], [.66, .953, 'room']],
  [[.075, .925, 'room']],
  [[.038, .512, 'room'], [.569, .965, 'loggia']],
  [[.048, .454, 'room'], [.583, .954, 'room']],
  [[.027, .287, 'room'], [.33, .522, 'loggia'], [.565, .688, 'slot'], [.794, .959, 'slot']],
  [[.074, .394, 'slot'], [.499, .96, 'loggia']],
  [[.045, .954, 'bow']],
  [[.04, .947, 'bow']],
  [[.054, .3, 'room'], [.762, .903, 'slot']],
  [[.071, .263, 'slot'], [.345, .631, 'loggia'], [.76, .92, 'slot']],
  [[.033, .218, 'room'], [.258, .347, 'slot'], [.422, .503, 'slot'],
    [.579, .737, 'loggia'], [.793, .863, 'slot'], [.902, .97, 'slot']],
  [],
  [[.065, .202, 'slot'], [.43, .57, 'slot'], [.793, .939, 'slot']],
  [],
  [[.059, .214, 'slot'], [.31, .575, 'loggia'], [.664, .935, 'room']],
];

export const bankK04: ShanghaiSite = {
  key: 'bankK04',
  ways: [1175888497],
  build(lots, material) {
    const { g, outline, finish, group } = block('Mingjia middle slab', [-1635, -409], lots, material);
    const plan = outline(1175888497);
    if (plan.length !== bays.length || Math.abs(length(plan[4], plan[5]) - 14.3) > .3) {
      throw Error('Review the south recess of Mingjia middle slab');
    }
    const ivory = new Members(g, finish('ivory render', 0xddd6ca, .043, .763, .049));
    const edge = new Members(g, finish('pale balcony edges', 0xe9e8de, .107, .446, .067));
    const reveal = new Members(g, finish('inset returns', 0x8c877f, .09, .674, .029));
    const stone = new Members(g, exteriorFinish(finish('stone entrance', 0xb09d8b, .077, .593, .078), 'cladding'));
    const rail = new Members(g, finish('silver grey railings', 0x88969b, .502, .339, .062));
    const glass = new Members(g, curtain(finish('living rooms', 0x425660, .344, .258, .006), 'apartment'));
    const jade = new Members(g, curtain(finish('glazed balconies', 0x768f8d, .391, .184, .051), 'apartment'));
    const blind = new Members(g, curtain(finish('warm drawn curtains', 0xaa9a7f, .129, .358, .887), 'apartment'));
    const lamp = new Members(g, finish('lobby lighting', 0xffd599, .052, .367, 1.864));
    const louvre = new Members(g, exteriorFinish(finish('green grey roof screens', 0x627570, .369, .489, .03), 'louvre'));
    const face = (i: number) => front(plan[(i + 1) % plan.length], plan[i]);
    const fit = (f: Face, m: Members, at: Vec3, size: Vec3) => panel(g, f, size, at, m.material);
    const closed = [plan[plan.length - 1], ...plan, plan[0]];
    const corner = (i: number, y: number, out: number): Vec3 => {
      const [x, z] = offsetPoint(closed, i % plan.length + 1, out);
      return [x, y, z];
    };

    function plinth() {
      const f = face(12);
      // The doorway faces the service drive between the two slabs.
      // Cut the vestibule into the north projection, behind the stone cheeks.
      const ground = plan.slice();
      ground.splice(13, 0, planPoint(f, -2.82), planPoint(f, -2.82, -1.24),
        planPoint(f, 2.82, -1.24), planPoint(f, 2.82));
      g.extrude({ points: plan }, -.544, .703, stone.material);
      g.extrude({ points: ground }, .137, first - .128, stone.material);
      for (let i = 0; i < bays.length; i++) {
        const width = length(plan[i], plan[(i + 1) % plan.length]);
        const wall = face(i);
        for (const [l, r, style] of bays[i]) {
          if (i === 12 && l < .5 && r > .5) continue;
          const x = width * (l + r - 1) / 2, w = width * (r - l);
          const a = x - w / 2, b = x + w / 2;
          const below = style === 'slot' ? 1.31 : .91;
          const panes = Math.max(1, Math.round(w / 1.16));
          for (const jamb of [a, b]) {
            rail.strut(wall(jamb, below - .042, .065), wall(jamb, 3.326, .065), .081, 4, .167);
          }
          rail.strut(wall(a - .044, 3.29, .061), wall(b + .044, 3.29, .061), .162, 4, .117);
          glass.quad(wall(a, below, .098), wall(b, below, .098), wall(b, 3.29, .098),
            wall(a, 3.29, .098), 13 * i, 0, 13 * i + panes, 1);
          fit(wall, edge, [x, below - .052, .105], [w + .227, .125, .284]);
        }
      }
      fit(f, jade, [0, 1.968, -1.186], [5.66, 3.666, .135]);
      for (let i = -2; i <= 2; i++) fit(f, rail, [1.375 * i, 1.971, -1.079], [.092, 3.673, .152]);
      for (const y of [.265, 2.99, 3.711]) fit(f, rail, [0, y, -1.061], [5.6, .125, .137]);
      for (const sign of [-1, 1]) {
        fit(f, ivory, [3.145 * sign, 1.97, .115], [.66, 3.69, .624]);
        fit(f, lamp, [3.019 * sign, 2.091, .429], [.062, 2.144, .041]);
        fit(f, rail, [.153 * sign, 1.357, -.995], [.049, 1.081, .28]);
      }
      fit(f, edge, [0, 3.694, 1.037], [7.4, .288, 2.871]);
      fit(f, rail, [0, 3.655, 2.461], [7.437, .144, .12]);
      for (const x of [-2.376, 0, 2.376]) fit(f, lamp, [x, 3.548, 1.421], [1.601, .024, .101]);
      for (let i = 0; i < 3; i++) {
        const h = .142 - i * .151;
        fit(f, stone, [0, (h - .53) * .5, .195 + i * .391], [7.19 + i * .22, h + .53, .41]);
      }
    }

    // Three-floor groups of windows have a deeper ledge and a dark
    // underside. Mitres keep their horizontal shadow across the corners.
    function belts() {
      for (let n = 1; n <= storeys; n++) {
        const y = level(n), deep = n % 3 === 0 || n === 1;
        const out = (i: number) => (i > 0 && i <= 8 ? deep ? .574 : .205 : deep ? .249 : .102);
        for (let i = 0; i < plan.length; i++) {
          const j = (i + 1) % plan.length;
          const lo = y - (deep ? .436 : .355), hi = y + .401;
          const a = corner(i, lo, out(i)), b = corner(j, lo, out(j));
          const c = corner(i, hi, out(i)), d = corner(j, hi, out(j));
          reveal.quad(corner(i, lo, -.72), corner(j, lo, -.72), b, a);
          ivory.quad(c, d, corner(j, hi, -.72), corner(i, hi, -.72));
          if (deep) {
            const e = corner(i, lo + .172, out(i)), h = corner(j, lo + .172, out(j));
            rail.quad(a, b, h, e);
            edge.quad(e, h, d, c);
          } else ivory.quad(a, b, d, c);
        }
      }
    }

    function opening(f: Face, l: number, r: number, style: Bay[2], key: number) {
      const bow = style === 'bow', balcony = style === 'loggia', small = style === 'slot';
      const depth = balcony ? -.59 : bow ? .108 : small ? -.183 : -.083;
      const pieces = bow ? 4 : 1;
      const panes = bow ? 4 : Math.max(1, Math.round((r - l) / 1.193));
      const pos = (u: number, y: number, extra = 0) =>
        f(l + u * (r - l), y, depth + (bow ? 1.69 * u * (1 - u) : 0) + extra);
      for (const x of [l, r]) {
        const left = x === l ? 0 : depth, right = x === l ? depth : 0;
        reveal.quad(f(x, first, left), f(x, first, right), f(x, roof, right), f(x, roof, left));
      }
      for (let j = 1; j < panes; j++) {
        const u = j / panes;
        rail.strut(pos(u, first, .015), pos(u, roof, .015), .061);
      }
      for (let n = 1; n < storeys; n++) {
        const y = level(n), high = level(n + 1);
        // Stable apartment-by-apartment occupancy. Give this row its own
        // UV origin so that the north slab never mirrors the same lights.
        const phase = Math.sin((key + 73) * 12.9898 + n * 38.233) * 43758.5453;
        const sample = phase - Math.floor(phase);
        const window = sample < (small ? .067 : .185) ? blind :
          sample < .394 || (balcony && sample > .613) ? jade : glass;
        const bottom = small ? y + .714 : y;
        for (let i = 0; i < pieces; i++) {
          const u = i / pieces, v = (i + 1) / pieces;
          window.quad(pos(v, bottom), pos(v, high), pos(u, high), pos(u, bottom),
            key * 5 + u * panes, n + 93, key * 5 + v * panes, n + 94);
          if (bow || style === 'room') {
            rail.quad(pos(u, y + 1.156, .018), pos(v, y + 1.156, .018),
              pos(v, y + 1.257, .018), pos(u, y + 1.257, .018));
          }
          if (bow) {
            // The east living rooms project past the primary floor edge.
            edge.quad(pos(u, y - .149, .123), pos(v, y - .149, .123),
              pos(v, y + .318, .123), pos(u, y + .318, .123));
            reveal.quad(pos(u, y - .149, -.162), pos(v, y - .149, -.162),
              pos(v, y - .149, .123), pos(u, y - .149, .123));
            edge.quad(pos(u, y + .318, .123), pos(v, y + .318, .123),
              pos(v, y + .318, -.162), pos(u, y + .318, -.162));
          }
        }
        if (small) {
          ivory.quad(f(l, y + .365), f(r, y + .365), f(r, y + .743), f(l, y + .743));
          edge.quad(f(l, y + .743), f(r, y + .743), f(r, y + .743, depth), f(l, y + .743, depth));
        } else if (balcony) {
          const sill = y + .319, cap = y + 1.394;
          fit(f, edge, [(l + r) / 2, sill, .322], [r - l + .118, .224, 1.163]);
          jade.quad(f(l, sill, .764), f(r, sill, .764), f(r, cap, .764), f(l, cap, .764),
            key * 5, n + 151, key * 5 + 3, n + 152);
          rail.strut(f(l, cap, .764), f(r, cap, .764), .062);
          for (const x of [l, r]) rail.strut(f(x, sill, .764), f(x, cap, .764), .044);
        }
      }
    }

    function elevations() {
      for (let i = 0; i < plan.length; i++) {
        const f = face(i), width = length(plan[i], plan[(i + 1) % plan.length]);
        const wall = (a: number, b: number) => {
          const l = width * (a - .5), r = width * (b - .5);
          ivory.quad(f(l, first), f(r, first), f(r, roof), f(l, roof));
        };
        let previous = 0;
        for (const [index, [a, b, type]] of bays[i].entries()) {
          wall(previous, a);
          opening(f, width * (a - .5), width * (b - .5), type, 103 + i * 9 + index);
          previous = b;
        }
        wall(previous, 1);
      }
      // Paired vertical flutes between the broad south windows, plus
      // the two short projecting fins visible above the parapet.
      for (const [index, fraction] of [[3, .52], [6, .026]]) {
        const f = face(index), x = (fraction - .5) * length(plan[index], plan[index + 1]);
        fit(f, ivory, [x, (first + roof) / 2, .182], [.818, roof - first + .19, .526]);
        for (const u of [-.178, .178]) {
          for (let n = 1; n < storeys; n += 3) {
            const lo = level(n) + .223, hi = level(Math.min(storeys, n + 3)) - .419;
            fit(f, reveal, [x + u, (lo + hi) / 2, .459], [.109, hi - lo, .088]);
          }
        }
        fit(f, edge, [x, roof + 1.019, -.105], [.469, 2.418, 1.28]);
        fit(f, rail, [x, roof + 2.232, -.004], [.603, .134, 2.086]);
      }
    }

    function plantDeck() {
      // Green-grey enclosure and short lateral banks on the oblique
      // photograph. Keep their setbacks distinct from the northern row.
      // https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214180/439064
      g.extrude({ points: plan }, roof - .138, .337, reveal.material);
      for (let i = 0; i < plan.length; i++) {
        const a = corner(i, roof + .529, -.064), b = corner(i + 1, roof + .529, -.064);
        edge.strut(a, b, .379, 4, .545);
      }
      const f = face(12), east = face(10);
      fit(f, ivory, [0, roof + 1.523, -3.52], [10.874, 2.812, 6.56]);
      fit(f, louvre, [0, roof + 3.022, -3.52], [11.227, .356, 6.959]);
      fit(f, louvre, [0, roof + 1.589, -.209], [5.921, 1.746, .203]);
      for (const x of [-4.48, 4.48]) {
        fit(f, edge, [x, roof + 1.491, -.148], [.672, 2.788, .474]);
      }
      fit(east, ivory, [-4.212, roof + 1.354, -3.208], [7.31, 2.461, 5.649]);
      fit(east, louvre, [-4.212, roof + 2.617, -3.208], [7.574, .292, 5.936]);
      for (const x of [2.622, 5.656, 8.69]) {
        fit(east, louvre, [x, roof + .928, -4.287], [2.726, 1.534, 3.269]);
        for (let i = 0; i < 5; i++) {
          fit(east, rail, [x, roof + 1.709, -5.427 + i * .57], [2.633, .098, .194]);
        }
      }
    }

    plinth();
    elevations();
    belts();
    plantDeck();
    for (const batch of [ivory, edge, reveal, stone, rail, glass, jade, blind, lamp, louvre]) batch.flush();
    return group();
  },
};
