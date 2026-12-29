import { between, block, counterclockwise, front, length, localFace, panel, planPoint, wall, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

const way = 862246822;
const pitch = 2.82, first = .16, eaves = first + 6 * pitch, rise = 2.53;

// 耀华路579弄71-74号. Four stairwells, with the outside stair windows on
// the north face and pairs of bowed sunrooms under the south pediments.
// https://m.fang.com/xiaoqu/photo/sh/1210019583.html
// https://m.fang.com/esf/sh/8_1022996123.html
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214319/439055
// Estimated floor pitch, roof slopes and balcony sections from estate photos.
export const bankW09: ShanghaiSite = {
  key: 'bankW09', ways: [way],
  build(lots, material) {
    const { g, outline, group, finish } = block('New Century Garden 71-74', [-2247, 8662], lots, material);
    const [a, b, c, d] = outline(way);
    // Set the plaster back inside the surveyed perimeter so that the
    // outer faces of the sunrooms and stair towers follow the mapped edges.
    const heading = Math.atan2(d[1] - a[1], d[0] - a[0]);
    const lot = localFace(...between(a, c, .5), heading);
    const width = length(a, d) - .42, depth = length(a, b) - 2.12;
    const axis = localFace(...planPoint(lot, 0, -.31), heading);
    const p = [
      planPoint(axis, -width / 2, depth / 2), planPoint(axis, -width / 2, -depth / 2),
      planPoint(axis, width / 2, -depth / 2), planPoint(axis, width / 2, depth / 2),
    ];
    const south = front(p[3], p[0]), north = front(p[1], p[2]);
    const stucco = new Members(g, exteriorFinish(finish('Buttercream render', 0xe5d6b9, .023, .81, .053), 'dash'));
    const trim = new Members(g, finish('Chalk cornice', 0xf4f1e7, .069, .59, .073));
    const stone = exteriorFinish(finish('Plinth', 0x86847c, .05, .81, .033), 'cladding');
    const tile = new Members(g, exteriorFinish(finish('Charcoal pantiles', 0x554f50, .048, .69, .014), 'tile'));
    const iron = new Members(g, finish('Vent grilles', 0x52575a, .27, .53, .014));
    const glass = new Members(g, curtain(finish('Living rooms', 0x465461, .22, .27, .001), 'apartment'));
    const occupied = new Members(g, curtain(finish('Curtained rooms', 0x9c8972, .19, .31, .68), 'apartment'));
    const door = new Members(g, curtain(finish('Stair halls', 0x77644f, .22, .32, .34), 'entrance'));
    const casing = exteriorFinish(finish('Condenser cabinets', 0xc6c6bb, .19, .54, .052), 'louvre');
    // Use the same curtain state across every facet of a bow, including
    // when the exported material is viewed without the apartment shader.
    function glazing(unit: number, level: number) {
      const room = (unit + 71) ^ Math.imul(level + 1, 0x27d4eb2d);
      return (Math.imul(room, 0x9e3779b1) >>> 12) % 100 < 19 ? occupied : glass;
    }

    // Slabs supply their own soffits. The plinth only needs the vertical
    // faces, both here and below the projecting ground-floor balconies.
    wall(g, p, -.39, pitch, stone);
    g.extrude({ points: p }, pitch, eaves - pitch, stucco.material);
    panel(g, axis, [width + .15, .13, depth + .15], [0, pitch, 0], trim.material);
    panel(g, axis, [width + .43, .16, depth + .43], [0, eaves - .29, 0], stucco.material);
    panel(g, axis, [width + .73, .21, depth + .73], [0, eaves - .105, 0], trim.material);

    // The long roof has hipped ends. Cross gables run back to the valley
    // on each pitch, stopping short of the main ridge.
    const half = width / 2 + .37, run = depth / 2 + .37;
    const west = axis(4.9 - half, eaves + rise, 0), east = axis(half - 4.9, eaves + rise, 0);
    const sw = axis(-half, eaves, run), se = axis(half, eaves, run);
    const nw = axis(-half, eaves, -run), ne = axis(half, eaves, -run);
    tile.quad(sw, se, east, west);
    tile.quad(ne, nw, west, east);
    tile.triangle(nw, sw, west);
    tile.triangle(se, ne, east);
    tile.strut(west, east, .21, 6);
    for (const [corner, ridge] of [[sw, west], [nw, west], [se, east], [ne, east]]) {
      tile.strut(corner, ridge, .14, 6);
    }

    function pediment(f: Face, x: number, r: number, out: number, h: number) {
      const crown = f(x, eaves + h, out);
      const valley = f(x, eaves + h, .37 - run * h / rise);
      const a = f(x - r, eaves, out), b = f(x + r, eaves, out);
      tile.quad(a, crown, valley, f(x - r, eaves, .37));
      tile.quad(crown, b, f(x + r, eaves, .37), valley);
      tile.strut(crown, valley, .15, 6);
      panel(g, f, [2 * r, .28, out + .03], [x, eaves - .137, out / 2 - .03], trim.material);
      stucco.triangle(f(x - r, eaves, out - .08), f(x + r, eaves, out - .08), f(x, eaves + h, out - .08));
      trim.chain([a, crown, b], .16, 4, false, .21);
      for (let j = -1; j <= 1; j++) {
        const u = x + j * .41, lo = eaves + h * .19, hi = eaves + h * .53;
        iron.quad(f(u + .115, lo, out - .052), f(u + .115, hi, out - .052),
          f(u - .115, hi, out - .052), f(u - .115, lo, out - .052));
      }
    }

    function opening(f: Face, x: number, y: number, w: number, h: number, u: number, v: number, out = 0) {
      const l = x - w / 2, r = x + w / 2, t = y + h;
      const at = (s: number, level: number, step: number) => f(s, level, out + step);
      // Splayed heads and jambs catch sunlight on the recessed glazing.
      trim.quad(at(l, y, .047), at(l, t, .047), at(l - .13, t + .13, .14), at(l - .13, y, .14));
      trim.quad(at(r + .13, y, .14), at(r + .13, t + .13, .14), at(r, t, .047), at(r, y, .047));
      trim.quad(at(r, t, .047), at(r + .13, t + .13, .14), at(l - .13, t + .13, .14), at(l, t, .047));
      glazing(u, v).quad(at(r, y, .047), at(r, t, .047), at(l, t, .047), at(l, y, .047), u + 2, v, u, v + 1);
      trim.quad(at(x + .039, y, .092), at(x + .039, t, .092), at(x - .039, t, .092), at(x - .039, y, .092));
      trim.quad(at(r, t - .42, .091), at(r, t - .356, .091), at(l, t - .356, .091), at(l, t - .42, .091));
      const sill = (s: number, z: number, h: number) => at(x + s * (w / 2 + .195), y + h, z);
      const a = sill(-1, .265, .01), b = sill(1, .265, .01);
      const c = sill(-1, .265, -.11), d = sill(1, .265, -.11);
      trim.quad(c, d, b, a);
      trim.quad(a, b, sill(1, 0, .01), sill(-1, 0, .01));
      trim.quad(d, c, sill(-1, 0, -.11), sill(1, 0, -.11));
      trim.quad(a, sill(-1, 0, .01), sill(-1, 0, -.11), c);
      trim.quad(b, d, sill(1, 0, -.11), sill(1, 0, .01));
    }

    // A few balconies are still open. A recessed sliding door and rail
    // share the same projecting slab as the glazed-in apartments nearby.
    const curve: Plan = [[-1.98, -.06], [-1.8, .91], [-1.12, 1.32], [1.12, 1.32], [1.8, .91], [1.98, -.06]];
    function sunroom(x: number, level: number, home: number) {
      const y = first + level * pitch;
      const open = (home * 7 + level * 3) % 11 < 2;
      const slab = curve.map(([s, d]) => planPoint(south, x + s, d + .043));
      if (!level) wall(g, counterclockwise(slab), -.39, y - .16, stone);
      g.extrude({ points: slab }, y - .16, .2, trim.material);
      const suite = 5 * home + 310;
      if (open) opening(south, x, y + .09, 3.25, 2.32, suite, level);
      for (let i = 0; i + 1 < curve.length; i++) {
        const segment = (start: number, end: number, offset: number, m: Members, u = 0) => {
          const at = (index: number, h: number) => south(x + curve[index][0], y + h, curve[index][1] + offset);
          m.quad(at(i + 1, start), at(i + 1, end), at(i, end), at(i, start), u + 1, level, u, level + 1);
        };
        segment(.04, .76, .045, stucco);
        segment(.76, .86, .065, trim);
        if (open) {
          segment(.76, .04, .016, stucco);
          segment(1.01, 1.074, .025, iron);
        } else {
          segment(.855, pitch - .16, 0, glazing(suite, level), suite + i);
          segment(2.31, 2.374, .022, trim);
        }
      }
      if (open) {
        for (let k = -3; k <= 3; k++) {
          const u = x + k * .296;
          iron.quad(south(u + .024, y + .85, 1.36), south(u + .024, y + 1.05, 1.36),
            south(u - .024, y + 1.05, 1.36), south(u - .024, y + .85, 1.36));
        }
      } else {
        trim.quad(south(x + .035, y + .86, 1.36), south(x + .035, y + pitch - .16, 1.36),
          south(x - .035, y + pitch - .16, 1.36), south(x - .035, y + .86, 1.36));
      }
      for (const [s, d] of curve.slice(1, -1)) {
        const h = open ? 1.073 : pitch - .16;
        trim.strut(south(x + s, y + .86, d), south(x + s, y + h, d), .067);
      }
    }

    function stair(x: number, core: number) {
      panel(g, north, [3.3, eaves + .39, .77], [x, (eaves - .39) / 2, .36], stucco.material);
      for (let j = 0; j < 3; j++) {
        const stepHeight = .56 - .17 * (2 - j);
        panel(g, north, [3.12, stepHeight, 1.63 - .34 * j], [x, stepHeight / 2 - .4, 1.52 - .17 * j], stone);
      }
      panel(g, north, [2.36, 2.52, .12], [x, first + 1.23, .76], iron.material);
      door.quad(north(x + .93, first, .85), north(x + .93, 2.56, .85),
        north(x - .93, 2.56, .85), north(x - .93, first, .85), 2 * core, 0, 2 * core + 2, 1);
      panel(g, north, [.08, 2.35, .15], [x, first + 1.17, .844], iron.material);
      panel(g, north, [3.56, .21, 1.81], [x, 2.85, 1.57], trim.material);
      for (const side of [-1, 1]) {
        panel(g, north, [.25, 2.6, .25], [x + side * 1.35, 1.46, 1.58], stone);
      }
      for (let i = 0; i < 5; i++) opening(north, x, first + pitch * (i + 1) + .18, 1.43, 1.91, 114 + 2 * core, i, .747);
    }

    for (let i = 0; i < 4; i++) {
      const x = width * (i - 1.5) / 4;
      pediment(south, x, 4.93, 1.73, 1.64);
      pediment(north, -x, 2.72, 1.12, 1.29);
      stair(-x, i);
      panel(g, south, [1.1, eaves + .39, .64], [x, (eaves - .39) / 2, .3], stucco.material);
      for (const side of [-1, 1]) {
        const home = 2 * i + Number(side > 0);
        const bay = x + side * 2.57;
        const room = x + side * 6.74;
        panel(g, south, [.22, eaves + .39, .87], [bay + side * 1.98, (eaves - .39) / 2, .421], trim.material);
        for (let j = 0; j < 6; j++) {
          const y = first + pitch * j;
          sunroom(bay, j, home);
          opening(south, room, y + .77, 2.66, j === 5 ? 1.53 : 1.69, 64 + 2 * home, j);
          opening(north, -room, y + .87, 2.15, 1.52, 80 + 2 * home, j);
          opening(north, -x - side * 3.27, y + 1.12, 1.74, 1.27, 96 + 2 * home, j);
          if ((home * 3 + j) % 5 !== 1) {
            const unit = room - .71 * side;
            panel(g, south, [.89, .51, .42], [unit, y + .308, .21], casing);
            iron.quad(south(unit + .38, y + .125, .44), south(unit + .38, y + .47, .44),
              south(unit - .27, y + .47, .44), south(unit - .27, y + .125, .44));
          }
        }
        panel(g, axis, [.49, 1.67, .58], [room - side * .71, eaves + 2.23, -1.86], stucco.material);
        panel(g, axis, [.69, .123, .74], [room - side * .71, eaves + 3.08, -1.86], iron.material);
      }
    }
    for (const [i, end] of [front(p[0], p[1]), front(p[2], p[3])].entries()) {
      for (let j = 0; j < 6; j++) opening(end, -.13, first + pitch * j + .79, 1.46, j === 5 ? 1.5 : 1.65, 126 + i * 5, j);
      for (const x of [-4.68, 4.68]) {
        trim.chain([end(x, -.33, .28), end(x, .07, .09), end(x, eaves - .15, .09)], .115, 6);
      }
    }
    for (const m of [stucco, trim, tile, iron, glass, occupied, door]) m.flush();
    return group();
  },
};
