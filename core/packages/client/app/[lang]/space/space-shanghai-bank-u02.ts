import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, length, onFace, panel, removeCollinearCaps, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Middle range east of the main alley. The map has no house number or height.
// https://www.openstreetmap.org/way/1371845610
// Russet roofs, pale eave bands and broken court line on the south side:
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214185/439102
// Two-storey brick and timber row, pale brick and narrow decorated doorways:
// https://blog.sina.com.cn/s/blog_5d1bdf480102w2n8.html
// https://www.shhk.gov.cn/xwzx/002006/20190508/7199b7c0-1af5-4569-b321-b3e6f25eeab3.html
// https://www.sohu.com/a/208203636_556717 (ironwork and timber in the lane)
// Three courts, openings, gable relief, roof pitches and light are estimates.
type Cut = [centre: number, sill: number, width: number, lintel: number];
const pair = [-1, 1] as const;

export const bankU02: ShanghaiSite = {
  key: 'bankU02', ways: [1371845610],
  build(lots, material) {
    const { g, finish, outline, group } = block('Huimin east row', [826, -82], lots, material);
    g.group.position.y = -1.002;
    const [a, b, c, d] = outline(1371845610);
    const span = (length(a, d) + length(b, c)) / 2;
    const run = (length(a, b) + length(c, d)) / 2;
    // The 4 m passage on way 450306851 cuts 0.58 m into the west end.
    // Inset the whole gable, including its sills. Keep both cross lanes clear.
    const westInset = 1.015, southInset = .38;
    const width = span - westInset - .275, depth = run - southInset - .3, bay = width / 3;
    const court = 2.28, ridge = 7.69, eave = 7.05, peak = 9.215;
    const base: Face = (x, y, out = 0) => {
      const u = (x + westInset) / span, v = (southInset - out) / run;
      const coord = (i: number) => (d[i] + u * (a[i] - d[i])) * (1 - v) + (c[i] + u * (b[i] - c[i])) * v;
      return [coord(0), y, coord(1)];
    };
    const front: Face = (x, y, o = 0) => base(x, y, o - court);
    const rear: Face = (x, y, o = 0) => base(width - x, y, -depth - o);
    const end: Face = (x, y, o = 0) => base(o, y, -x);
    const masonry = exteriorFinish(finish('pale brick', 0x9ea9a6, .035, .811, .107), 'brick');
    const red = heritageFinish(finish('red clay headers', 0xac583f, .022, .841, .082), 'brick');
    const stone = heritageFinish(finish('cut stone', 0xd1c8b7, .049, .767, .156), 'granite');
    const tile = exteriorFinish(finish('weathered clay pantiles', 0x684c43, .024, .733, .076), 'tile');
    const wood = heritageFinish(finish('oxblood frames', 0x633c34, .093, .541, .084), 'wood');
    const iron = finish('cast iron', 0x282b2a, .417, .393, .049);
    const paint = heritageFinish(finish('green timber', 0x31514c, .079, .507, .113), 'wood');
    const glass = heritageFinish(finish('shaded glazing', 0x475d67, .235, .203, .068), 'window');
    const warm = heritageFinish(finish('lamplight', 0xc1a57f, .112, .262, .766), 'window');
    const box = (f: Face, mat: THREE.Material, x: number, y: number, z: number, w: number, h: number, t: number) =>
      panel(g, f, [w, h, t], [x, y, z], mat);

    function relief(f: Face, m: THREE.Material, plan: Plan, z: number, t: number, cuts: Cut[] = []) {
      const shape = new THREE.Shape(plan.map(([x, y]) => new THREE.Vector2(x, y)));
      for (const [x, low, w, high] of cuts) {
        if (low <= plan[0][1]) throw Error('Keep Huimin openings above the bottom of the masonry panel');
        const hole = new THREE.Path();
        hole.moveTo(x - w / 2, low);
        hole.lineTo(x - w / 2, high);
        hole.lineTo(x + w / 2, high);
        hole.lineTo(x + w / 2, low);
        hole.closePath();
        shape.holes.push(hole);
      }
      const mesh = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false });
      removeCollinearCaps(mesh);
      onFace(g, f, mesh.translate(0, 0, z), m);
    }

    function casement(f: Face, [x, lo, w, hi]: Cut, lit: boolean, shaded = false) {
      const h = hi - lo, y = (hi + lo) / 2, colour = shaded ? paint : wood;
      box(f, lit ? warm : glass, x, y, -.161, w + .039, h + .042, .034);
      for (const s of pair) {
        box(f, colour, x + s * (w / 2 - .028), y, -.092, .079, h + .009, .129);
        box(f, colour, x, y + s * (h / 2 - .031), -.102, w - .115, .077, .121);
        box(f, colour, x, y + s * h * .166, -.13, w - .091, .039, .056);
      }
      const panes = w > 1.55 ? 4 : w > 1.1 ? 3 : 2;
      for (let k = 1; k < panes; k++) box(f, colour, x + w * (k / panes - .5), y, -.113, .048, h - .091, .093);
      box(f, stone, x, lo - .048, -.012, w + .334, .121, .302);
      box(f, red, x, hi + .098, -.029, w + .388, .201, .17);
      box(f, stone, x, hi + .212, .027, w + .482, .046, .114);
      for (const s of pair) box(f, red, x + s * (w / 2 + .068), hi - .159, -.017, .151, .316, .098);
    }

    // The three gates face the narrow south-east lane. Glazed transoms
    // sit behind the lintel and the door leaves close off each light well.
    function gate(x: number, centre: boolean) {
      const f: Face = (u, y, o = 0) => base(u + x, y, o);
      const h = centre ? .47 : .302;
      for (const s of pair) {
        box(f, stone, s * .768, 1.386, -.042, .224, 2.66, .326);
        box(f, red, s * .952, 1.572, -.029, .169, 2.36, .189);
        box(f, stone, s * .795, .224, -.015, .331, .422, .368);
        box(f, stone, s * .801, 2.625, .017, .402, .158, .301);
        box(f, iron, s * .325, 1.18, -.17, .641, 2.112, .105);
        for (const y of [.675, 1.711]) {
          box(f, paint, s * .328, y, -.107, .519, .912, .039);
          box(f, iron, s * .33, y, -.083, .409, .798, .032);
        }
        const pull = new THREE.TorusGeometry(.074, .014, 5, 10);
        onFace(g, f, pull.translate(s * .133, 1.33, -.067), stone);
        box(f, stone, s * .133, 1.415, -.079, .078, .067, .099);
      }
      box(f, stone, 0, .078, -.023, 1.366, .149, .456);
      box(f, wood, 0, 2.246, -.14, 1.403, .109, .141);
      box(f, centre ? warm : glass, 0, 2.48, -.215, 1.397, .42, .058);
      for (let i = -3; i <= 3; i++) box(f, iron, .171 * i, 2.47, -.153, .036, .452, .091);
      box(f, stone, 0, 2.77, -.032, 2.188, .177, .344);
      box(f, red, 0, 2.888, .007, 2.333, .089, .311);
      relief(f, stone, [[-1.08, 2.92], [-.67, 2.993], [0, 2.985 + h], [.67, 2.993], [1.08, 2.92]], -.156, .234);
      relief(f, red, [[-.665, 2.959], [0, 2.898 + h], [.665, 2.959]], .044, .066);
      relief(f, stone, [[-.125, 3.06], [0, 2.969 + h * .74], [.125, 3.06], [0, 2.969]], .077, .055);
    }

    box(base, masonry, width / 2, .025, -depth / 2, width + .041, .209, depth + .057);
    const portals: Cut[] = [], courtWindows: Cut[] = [], backWindows: Cut[] = [];
    for (let i = 0; i < 3; i++) {
      const x = (i + .5) * bay;
      portals.push([x, .117, 1.32, 2.69]);
      gate(x, i === 1);
      courtWindows.push([x, .223, 2.747, 2.962], [x, 4.013, 2.265, 6.272]);
      backWindows.push([x + .771, 1.031, 1.278, 2.681], [x, 4.26, 1.657, 6.134]);
    }
    const screen = (f: Face, h: number, cuts: Cut[]) =>
      relief(f, masonry, [[.012, .092], [width - .012, .092], [width - .012, h], [.012, h]], -.265, .265, cuts);
    screen(base, 3.031, portals);
    screen(front, eave, courtWindows);
    box(base, tile, width / 2, 3.076, -.145, width + .05, .122, .386);
    box(base, stone, width / 2, 3.145, -.145, width + .024, .052, .307);
    for (let i = 0; i <= 3; i++) {
      const x = i === 0 ? .114 : i === 3 ? width - .114 : i * bay;
      box(base, masonry, x, 1.484, -1.269, .222, 2.833, 2.076);
      box(base, tile, x, 2.938, -1.259, .314, .117, 2.071);
      box(base, stone, x, .302, -.043, .457, .414, .183);
    }
    for (const s of pair) {
      const x = s < 0 ? 0 : width;
      box(base, stone, x, .307, -court / 2, .151, .386, court + .012);
      box(base, red, x, 1.694, -.196, .115, 2.778, .419);
    }
    for (const [i, w] of courtWindows.entries()) casement(front, w, [0, 3, 4].includes(i));
    const doors: Cut[] = [];
    for (let i = 0; i < 3; i++) {
      const x = (i + .5) * bay - .899;
      doors.push([x, .111, 1.035, 2.675]);
      box(rear, paint, x, 1.211, -.148, 1.109, 2.219, .119);
      box(rear, wood, x, 2.312, -.073, 1.134, .086, .14);
      box(rear, i === 0 ? warm : glass, x, 2.498, -.151, 1.059, .404, .062);
      box(rear, stone, x, 2.743, -.045, 1.409, .165, .267);
      box(rear, stone, x, .097, -.047, 1.124, .114, .391);
      for (const s of pair) box(rear, wood, x + s * .492, 1.387, -.085, .097, 2.613, .147);
      for (const y of [.664, 1.691]) box(rear, wood, x, y, -.081, .751, .851, .036);
    }
    screen(rear, eave, [...doors, ...backWindows]);
    for (const [i, w] of backWindows.entries()) casement(rear, w, [1, 2, 5].includes(i), true);

    // Deep side reveals are visible straight up the main passage.
    const outlineEnd: Plan = [[court + .012, .094], [depth - .012, .094], [depth - .012, eave],
      [ridge, peak], [court + .012, eave]];
    for (const side of pair) {
      const west = side < 0;
      const f: Face = (u, y, o = 0) => end(-side * u, y, west ? -o : width + o);
      const cuts: Cut[] = [];
      for (const [i, z] of [4.26, 8.06, 12.217].entries()) {
        const w = i === 1 ? .813 : 1.322;
        cuts.push([-side * z, i === 1 ? 1.432 : .959, w, 2.778], [-side * z, 4.31, w, 6.153]);
      }
      cuts.push([-side * ridge, 7.304, .906, 8.306]);
      relief(f, masonry, outlineEnd.map(([x, y]) => [-side * x, y]), -.277, .277, cuts);
      for (const [i, w] of cuts.entries()) {
        casement(f, w, west ? [0, 3, 5].includes(i) : [1, 4].includes(i), i === 2 || i === 3 || i === 6);
      }
      const mid = -side * (depth + court) / 2, len = depth - court;
      box(f, red, mid, 3.524, -.014, len + .038, .201, .137);
      box(f, stone, mid, 3.647, -.015, len + .093, .074, .2);
      box(f, stone, mid, .283, -.034, len + .071, .372, .186);
      for (const z of [court + .22, depth - .22]) {
        box(f, red, -side * z, 3.587, -.009, .465, 6.828, .086);
        const atFront = z < ridge;
        const face = atFront ? front : rear, x = atFront === west ? .171 : width - .171;
        box(face, red, x, 3.566, -.012, .363, 6.846, .084);
        for (let k = 0; k < 12; k++) {
          const y = .666 + k * .529;
          box(f, red, -side * z, y, .021, .553, .113, .089);
          box(face, red, x, y, .026, .453, .109, .079);
        }
      }
      for (const [z, lip, y] of [[court + .809, court - .361, 6.787], [depth - .79, depth + .146, 6.877]]) {
        const u = -side * z;
        g.beam(f(u, .255, .098), f(u, y - .258, .098), .103, iron, .103, true);
        g.beam(f(u, y - .285, .098), f(-side * lip, y, .098), .099, iron, .099, true);
        g.beam(f(u, .286, .098), f(u, .181, .184), .106, iron, .106, true);
        for (const h of [.517, 3.383, 6.382]) box(f, iron, u, h, .056, .144, .061, .218);
      }
    }

    // Two independent pitches meet at a raised roll. The house divisions
    // carry through as narrow party walls between the three tile fields.
    const start = court - .386, stop = depth + .187;
    const height = (z: number) => peak - (peak - eave) * Math.abs(z - ridge) / (z < ridge ? ridge - court : depth - ridge);
    function cover(x: number, w: number, y: number, h: number, m: THREE.Material, lip = 0) {
      const a = start - lip, b = stop + lip;
      const plan: Plan = [[a, height(a) + y], [ridge, peak + y], [b, height(b) + y],
        [b, height(b) + y + h], [ridge, peak + y + h], [a, height(a) + y + h]];
      relief(end, m, plan, x - w / 2, w);
    }
    cover(width / 2, width - .031, -.109, .147, tile);
    for (let i = 0; i <= 3; i++) {
      const x = i === 0 ? .05 : i === 3 ? width - .05 : i * bay;
      cover(x, .206, -.074, .247, masonry, .017);
      cover(x, .263, .167, .064, i === 0 || i === 3 ? stone : tile, .041);
    }
    for (let i = 0; i < 3; i++) {
      for (let j = 1; j < 17; j++) cover(bay * (i + j / 17), .066, .018, .064, tile, .012);
    }
    box(base, tile, width / 2, peak + .128, -ridge, width + .203, .184, .369);
    for (const f of [front, rear]) {
      const lip = f === front ? .361 : .146, drop = f === front ? 6.787 : 6.877;
      box(f, iron, width / 2, drop, lip, width + .277, .127, .138);
      box(f, stone, width / 2, drop + .046, lip + .054, width + .306, .064, .094);
      box(f, wood, width / 2, 6.784, .033, width + .013, .219, .284);
      box(f, red, width / 2, 3.499, -.028, width + .027, .185, .146);
      box(f, stone, width / 2, 3.591, .013, width + .05, .066, .137);
      for (let j = 0; j < 22; j++) {
        const x = width * (j + .5) / 22;
        g.beam(f(x, 6.497, -.026), f(x, 6.867, f === front ? .343 : .171), .088, wood, .103);
      }
    }
    return group();
  },
};
