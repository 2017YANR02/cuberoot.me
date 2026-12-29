import { CylinderGeometry, ShapeGeometry } from 'three';
import { between, block, front, length, offsetPoint, panel, type Face, type Plan } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Zhonghuang Plaza, east of the shared wall with way/612135831. Both
// buildings are in residential way/1029955508, north of the newer phase.
// https://www.openstreetmap.org/way/612134071  29 storeys, 87 m
// https://kaigai.starts.co.jp/shanghai/detail/31147  south courtyard
// https://www.sinyi.com.cn/neighborhood/detail?id=543  base and portico
// https://sh.esf.fang.com/loupan/1210863208.htm  returns and sun shades
// Heights within the envelope, window divisions, plant and occupancy are
// estimates. Keep the south pair separate from the stepped west wing.
const way = 612134071;
const lobby = 3.9, pitch = 2.9, floors = 28;
const roof = lobby + floors * pitch;
const brickLine = lobby + pitch * 2;
type Opening = [centre: number, width: number, lights: number, projection?: number];

export const bankK02: ShanghaiSite = {
  key: 'bankK02',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Zhonghuang east residences', [-881, -370], lots, material);
    const plan = outline(way);
    if (plan.length !== 13 || Math.abs(length(plan[0], plan[1]) - 21.359) > .01 ||
      Math.abs(length(plan[7], plan[8]) - 11.911) > .01 || lots.get('way/' + way)?.height !== 87) {
      throw new Error('Review the east and west Zhonghuang wings at the shared wall');
    }
    const honey = finish('ochre tile', 0xd6a776, .04, .76);
    const clay = finish('clay flank', 0xb7845d, .04, .78);
    const plinth = finish('mauve brick', 0x856f6b, .035, .74);
    const ivory = finish('pearl balcony fronts', 0xd8d4c6, .09, .64);
    const alloy = finish('anodised frames', 0xa5a9a7, .46, .47);
    const shade = finish('deep reveals', 0x262e32, .16, .6);
    const glass = finish('shaded casements', 0x364451, .33, .27);
    const sky = finish('reflected sky', 0x788b94, .36, .32);
    const warm = finish('amber rooms', 0xb29878, .15, .43, 1.98);
    const cool = finish('cool rooms', 0x93a8af, .13, .41, 1.033);
    type Finish = typeof honey;
    const surfaces = new Map<Finish, Members>();
    function surface(m: Finish) {
      let batch = surfaces.get(m);
      if (!batch) {
        batch = new Members(g, m);
        surfaces.set(m, batch);
      }
      return batch;
    }
    const span = (i: number) => length(plan[i], plan[(i + 1) % plan.length]);
    const side = (i: number) => front(plan[(i + 1) % plan.length], plan[i]);
    const box = (f: Face, x: number, y: number, d: number, w: number, h: number, depth: number, m: Finish) =>
      panel(g, f, [w, h, depth], [x, y, d], m);
    function face(f: Face, a: number, b: number, y: number, top: number, d: number, m: Finish) {
      surface(m).quad(f(a, y, d), f(b, y, d), f(b, top, d), f(a, top, d));
    }
    function shelf(f: Face, a: number, b: number, y: number, inner: number, outer: number, m: Finish) {
      surface(m).quad(f(a, y, inner), f(a, y, outer), f(b, y, outer), f(b, y, inner));
    }
    function cheeks(f: Face, a: number, b: number, y: number, top: number, d: number, m: Finish, back = 0) {
      surface(m).quad(f(a, y, back), f(a, y, d), f(a, top, d), f(a, top, back));
      surface(m).quad(f(b, y, d), f(b, y, back), f(b, top, back), f(b, top, d));
    }

    // Cut the masonry around each window rather than stacking thin faces
    // over a solid block. At long range this keeps the room colours stable.
    function room(row: number, unit: number, pane: number, count: number): Finish {
      // A large loggia can span a bedroom and a living room. Keep the
      // panes in one room together without diagonal bands across floors.
      const split = count > 3 && pane >= count / 2 ? 1 : 0;
      const seed = Math.sin((unit + 1) * 79.63 + (row + 1) * 7.347 + split * 29.163) * 11285.293;
      const light = seed - Math.floor(seed);
      if (light < .157) return warm;
      if (light < .274) return cool;
      return (row * 7 + unit * 5 + pane * 13) % 19 < 6 ? sky : glass;
    }

    // The projecting white spandrels wrap both ends of the enclosed bays.
    // The glazing steps back from their drip edges. The soffit and inner
    // cheeks stay in shadow even when several adjacent rooms are occupied.
    function loggia(f: Face, a: number, b: number, row: number, unit: number, n: number, d: number) {
      const y = lobby + row * pitch, sill = y + .966, top = y + pitch;
      const pane = d - .297, bay = (b - a) / n;
      face(f, a, b, y, sill, d, ivory);
      cheeks(f, a, b, y, sill, d, ivory);
      shelf(f, a, b, y, d, row ? pane : 0, shade);
      shelf(f, a, b, sill, pane, d, alloy);
      cheeks(f, a, b, sill, top, pane, glass);
      if (row === floors - 1) shelf(f, a, b, top, 0, pane, shade);
      const head = top - .224;
      face(f, a, b, head, top, pane, shade);
      for (let i = 0; i < n; i++) {
        const x = a + i * bay;
        const frame = i === n / 2 ? .118 : .069;
        face(f, x, x + frame, sill, head, pane, alloy);
        const m = room(row, unit, i, n);
        const blind = (unit + row * 3 + i * 7) % 17;
        if (blind < 3) {
          const cut = head - .307 - .153 * blind;
          face(f, x + frame, x + bay, sill, cut, pane, m);
          face(f, x + frame, x + bay, cut, head, pane, m === warm ? cool : sky);
        } else face(f, x + frame, x + bay, sill, head, pane, m);
      }
    }

    // Narrow stairs and bedroom windows sit inside the ochre end walls.
    function casement(f: Face, a: number, b: number, row: number, unit: number, n: number, tile: Finish) {
      const y = lobby + row * pitch, top = y + pitch;
      const sill = y + .858, head = top - .316, recess = -.23;
      face(f, a, b, y, sill, 0, tile);
      face(f, a, b, head, top, 0, tile);
      cheeks(f, a, b, sill, head, recess, shade);
      shelf(f, a, b, sill, recess, 0, ivory);
      shelf(f, a, b, head, 0, recess, shade);
      const bay = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const x = a + i * bay;
        face(f, x, x + .094, sill, head, recess, ivory);
        face(f, x + .094, x + bay, sill, head, recess, room(row, unit, i, n));
      }
    }

    function elevation(i: number, tile: Finish, openings: Opening[]) {
      const f = side(i), end = span(i) / 2;
      let left = -end;
      function pier(right: number) {
        if (right - left < .02) throw new Error('Overlapping Zhonghuang bays on side ' + i);
        if ((i === 0 || i === 6) && left < 0 && right > 0) {
          face(f, left, right, lobby, roof, 0, shade);
          return;
        }
        face(f, left, right, lobby, brickLine, 0, plinth);
        face(f, left, right, brickLine, roof, 0, tile);
      }
      for (const [j, [x, width, lights, depth]] of openings.entries()) {
        const a = x - width / 2, b = x + width / 2;
        pier(a);
        const unit = i * 11 + j;
        for (let floor = 0; floor < floors; floor++) {
          if (depth) loggia(f, a, b, floor, unit, lights, depth);
          else casement(f, a, b, floor, unit, lights, floor < 2 ? plinth : tile);
        }
        if (depth) {
          // The white caps trace each projecting bay, not a single
          // rectangle across the stepped roof.
          box(f, x, roof - .051, depth / 2, width + .18, .228, depth + .22, ivory);
          box(f, x, roof + .086, depth / 2 + .012, width + .244, .083, depth + .297, alloy);
        }
        left = b;
      }
      pier(end);
      face(f, -end, end, -.421, lobby, 0, plinth);
      box(f, 0, brickLine, .05, end * 2 - .13, .199, .159, ivory);
      box(f, 0, .174, .044, end * 2 - .117, .652, .142, shade);
    }

    // Ordered survey edges, looking in from the courtyard. The two wide
    // south stacks stand proud of the shorter, receding wings on both sides.
    elevation(0, clay, [[-5.464, 9.345, 7, .932], [5.46, 9.342, 7, .932]]);
    elevation(1, honey, []);
    elevation(2, honey, [[0, 6.867, 5, .827]]);
    elevation(3, clay, [[-8.24, 1.743, 2], [-4.735, 1.73, 2], [.318, 4.315, 3, .774], [7.636, 2.107, 2]]);
    elevation(4, honey, [[.129, 1.332, 1]]);
    elevation(5, honey, [[-5.739, 1.832, 2], [-.31, 2.42, 2], [4.974, 1.457, 1]]);
    elevation(6, honey, [
      [-13.22, 1.281, 1], [-9.441, 2.02, 2], [-3.272, 4.895, 4, .88],
      [3.272, 4.895, 4, .88], [9.441, 2.02, 2], [13.22, 1.281, 1],
    ]);
    // Edge 7 is the common 11.91 m party wall. K03 owns the wall itself.
    elevation(8, clay, [[.936, 1.208, 1]]);
    elevation(9, honey, [[.088, 4.935, 3, .719]]);
    elevation(10, clay, [[-5.836, 1.29, 1], [4.971, 2.027, 2]]);
    elevation(11, honey, [[.075, 7.42, 6, .855]]);
    elevation(12, honey, []);

    // One-sided caps meet the common edge without adding a second wall.
    g.add(new ShapeGeometry(shanghaiShape({ points: plan })).rotateX(-Math.PI / 2), plinth, [0, roof, 0]);
    const bottom: Plan = plan.map(([x, z]) => [x, -z]);
    g.add(new ShapeGeometry(shanghaiShape({ points: bottom })).rotateX(Math.PI / 2), shade, [0, -.421, 0]);
    const parapetLine = [...plan.slice(8), ...plan.slice(0, 8)];
    parapetLine[0] = between(plan[8], plan[9], .073);
    parapetLine[parapetLine.length - 1] = between(plan[7], plan[6], .021);
    const rim = (d: number) => parapetLine.map((_, i) => offsetPoint(parapetLine, i, d));
    g.extrude({ points: [...rim(.156), ...rim(-.264).reverse()] }, roof - .123, .894, honey);
    g.extrude({ points: [...rim(.233), ...rim(-.297).reverse()] }, roof + .711, .163, ivory);

    const south = side(0), north = side(6);
    // Floor returns across the narrow service slots.
    for (const f of [south, north]) {
      const a = f === north ? -.8245 : -.7915, b = f === north ? .8245 : .789;
      for (let j = 0; j < floors; j++) {
        const y = lobby + pitch * j;
        face(f, a, b, y, y + .337, .397, plinth);
        shelf(f, a, b, y, .397, 0, shade);
        shelf(f, a, b, y + .337, 0, .397, alloy);
      }
    }

    // Compressor cabinets sit at the ends of the white spandrels. Form
    // the grille and motor cover in one plane, with no overlapping decal.
    function compressor(f: Face, x: number, y: number, d: number) {
      const a = x - .46, b = x + .46, t = y + .572, out = d + .336;
      cheeks(f, a, b, y, t, out, alloy, d);
      shelf(f, a, b, y, out, d, shade);
      shelf(f, a, b, t, d, out, ivory);
      face(f, a, a + .078, y, t, out, alloy);
      face(f, a + .078, a + .641, y, t, out, glass);
      face(f, a + .641, b, y, t, out, alloy);
    }
    for (let floor = 0; floor < floors; floor++) {
      const y = lobby + floor * pitch + .192;
      if (floor % 5 < 3) compressor(south, floor % 2 ? -1.445 : 1.366, y, .932);
      if (floor % 2) compressor(north, floor % 6 === 1 ? -5.114 : 5.082, y, .88);
      if (floor % 4 === 1) compressor(side(11), -2.881, y, .855);
      if (floor % 3 === 2) compressor(side(2), 2.819, y, .827);
    }
    // Flush entry paired with the north stair and projecting glazed bays.
    box(north, 0, 1.927, .042, 6.274, 3.627, .194, shade);
    for (const hand of [-1, 1]) {
      box(north, hand * .841, 1.831, .154, 1.593, 2.641, .106, cool);
      box(north, hand * 2.388, 1.834, .141, 1.359, 2.657, .073, glass);
      box(north, hand * .122, 1.674, .232, .057, .98, .099, alloy);
      g.add(new CylinderGeometry(.211, .26, 3.074, 12), ivory, north(hand * 3.771, 1.947, 2.487));
    }
    for (let j = 0; j < 3; j++) {
      const top = .157 * (3 - j), foot = -.41 - .0055 * j;
      box(north, 0, (top + foot) / 2, 1.876 + j * .167, 9.165 + j * .052, top - foot, 3.862 + j * .327, plinth);
    }
    box(north, 0, 3.572, 1.421, 9.37, .33, 3.147, ivory);
    box(north, 0, 3.737, 1.436, 9.505, .092, 3.202, alloy);
    surface(ivory).triangle(north(-4.56, 3.76, 2.916), north(4.56, 3.76, 2.916), north(0, 4.37, 2.916));
    for (const hand of [-1, 1]) {
      g.beam(north(hand * 4.59, 3.758, 2.935), north(0, 4.369, 2.935), .112, ivory, .184);
    }
    // The courtyard panes meet the jambs and sit behind the frame.
    const end = 9.933, outer = .241, inner = .158;
    cheeks(south, -end, end, .448, 3.561, outer, shade);
    shelf(south, -end, end, .448, outer, 0, shade);
    face(south, -end, end, .448, .508, outer, shade);
    face(south, -end, end, 3.211, 3.561, outer, shade);
    let left = -end;
    for (let i = -5; i <= 5; i++) {
      const a = i * 1.806 - .813, b = a + 1.626;
      face(south, left, a, .508, 3.211, outer, shade);
      cheeks(south, a, b, .508, 3.211, inner, shade, outer);
      shelf(south, a, b, .508, inner, outer, alloy);
      shelf(south, a, b, 3.211, outer, inner, shade);
      face(south, a, b, .508, 3.211, inner, i % 4 === 0 ? cool : glass);
      left = b;
    }
    face(south, left, end, .508, 3.211, outer, shade);
    box(south, 0, 3.65, .392, 21.24, .314, .877, plinth);

    // Low service penthouse behind the parapet, within the surveyed 87 m.
    const equipment = (u: number, setBack: number, w: number) => {
      const y = roof + .824;
      box(south, u, y, -setBack, w, 1.762, 5.456, plinth);
      box(south, u, 86.866, -setBack, w + .328, .268, 5.718, ivory);
      for (let j = 0; j < 4; j++) {
        box(south, u, roof + .342 + j * .298, -setBack + 2.746, w - .68, .146, .167, shade);
      }
    };
    equipment(-4.385, 23.15, 11.417);
    equipment(6.56, 14.76, 5.502);
    for (const batch of surfaces.values()) batch.flush();
    return group();
  },
};
