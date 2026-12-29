import { between, block, front, length, offsetPoint, panel, wall, type Face, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// 济阳二村西区，三栋丁字形住宅中间一栋。按原轮廓保留横翼、向南凸出的
// 双开间和东侧入口凹角。南面双联窗、白檐及单老虎窗参考片区同型楼航拍。
// https://www.openstreetmap.org/way/862247063
// https://i.ifeng.com/c/8WMU9AtDG52
// https://m.fang.com/xiaoqu/sh/1210756368.html
// 层高和坡顶标高参考邻近 35 号加梯公示的现状图，不推定本栋加梯或门牌。
// 开间、外机位置和窗内光色依街区实景估计。
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/44/351356/1edfc7deac894b218ff37b1061ed62ce.pdf
const way = 862247063;
const level = (n: number) => .38 + 2.8 * n;
const eave = 17.5, ridge = 19.47;

export const bankY07: ShanghaiSite = {
  key: 'bankY07', ways: [way],
  build(lots, material) {
    const { g, finish, group, outline } = block('Jiyang central T house', [-2183, 9047], lots, material);
    const plan = outline(way);
    const face = plan.map((p, i) => front(p, plan[(i + 1) % plan.length]));
    const [, westEnd, north, eastEnd, , east, south, west] = face;
    const lime = new Members(g, exteriorFinish(finish('Cream render', 0xe4dfd0, .036, .817, .037), 'dash'));
    const ochre = exteriorFinish(finish('Russet render', 0xa65945, .034, .773, .034), 'dash');
    const tiles = new Members(g, exteriorFinish(finish('Clay tiles', 0x963d2d, .047, .72, .019), 'tile'));
    const cement = new Members(g, finish('Cement', 0x878582, .072, .76, .027));
    const frame = new Members(g, finish('Aluminium', 0xc7c7bd, .366, .481, .034));
    const shade = new Members(g, finish('Shadow and ironwork', 0x394247, .28, .503, .012));
    const glass = new Members(g, curtain(finish('Apartment windows', 0x526374, .305, .197), 'apartment'));
    const honey = new Members(g, finish('Warm sheers', 0xffd59c, .025, .581, .526));
    const pearl = new Members(g, finish('Lit frosted glass', 0xcfdee9, .077, .495, .368));

    const box = (m: Members, f: Face, u: number, y: number, d: number, w: number, h: number, t: number) =>
      panel(g, f, [w, h, t], [u, y, d], m.material);
    function sheet(m: Members, f: Face, l: number, r: number, b: number, t: number, d: number,
      cell = 0, n = 0, count = 1) {
      m.quad(f(r, b, d), f(r, t, d), f(l, t, d), f(l, b, d), cell + count, n, cell, n + 1);
    }

    // The surveyed southern edge is the balcony line. Set back its room wall
    // and close the returns on every floor inside the original perimeter.
    const core = plan.slice();
    core[6] = between(plan[6], plan[5], 1.26 / length(plan[6], plan[5]));
    core[7] = between(plan[7], plan[0], 1.26 / length(plan[7], plan[0]));
    g.extrude({ points: plan }, -.55, level(0) + .55, cement.material);
    wall(g, core, level(0), level(2), ochre);
    wall(g, core, level(2), eave - .18, lime.material);
    const width = length(plan[6], plan[7]);
    const stair = 3.38;
    box(cement, east, stair, 8.81, .045, 2.46, 16.86, .118);
    for (const side of [-1, 1]) box(lime, east, stair + side * 1.23, 8.81, .116, .113, 16.86, .131);

    // A pair of rooms can share a slab while having different sliding
    // frames and blinds. Keep all panes of a flat on the same UV grid.
    function window(f: Face, u: number, w: number, b: number, h: number, d: number, n: number, bay: number, count: number) {
      const l = u - w / 2, r = u + w / 2, top = b + h;
      const k = Math.floor(Math.abs(Math.sin(bay * 43 + n * 149) * 4387)) % 43;
      const sash = k % 8 === 2 ? shade : frame;
      sheet(shade, f, l - .063, r + .063, b - .04, top + .076, d);
      sheet(glass, f, l, r, b, top, d + .019, bay * 6, n, count);
      if (k < 11) {
        const start = k % 2 ? l : r - w * (.36 + .025 * k);
        const end = k % 2 ? l + w * (.43 + .033 * k) : r;
        sheet(k % 4 ? honey : pearl, f, start, end, b + .06, top - .13, d + .031);
        for (let j = 1; j < 5; j++) {
          const x = start + j * (end - start) / 5;
          sheet(cement, f, x - .008, x + .008, b + .061, top - .131, d + .039);
        }
      } else if (k % 3 === 1) {
        sheet(cement, f, l, r, top - h * .062 * (k % 6 + 2), top, d + .034);
      }
      for (let j = 0; j <= count; j++) {
        const x = l + j * w / count;
        sash.strut(f(x, b, d + .06), f(x, top, d + .06), j && j < count ? .046 : .069);
      }
      for (const y of [b, top]) sash.strut(f(l - .04, y, d + .06), f(r + .04, y, d + .06), .066);
      if (h > 1.3 && k % 5 !== 0) sheet(sash, f, l, r, top - .327, top - .28, d + .092);
      box(lime, f, u, b - .067, d + .052, w + .195, .095, .226);
      if (n === 0) {
        for (let j = 1; j < count * 4; j++) {
          const x = l + j * w / (count * 4);
          sheet(shade, f, x - .012, x + .012, b, top, d + .149);
        }
        for (const y of [b + .11, top - .11]) shade.strut(f(l, y, d + .148), f(r, y, d + .148), .036);
      }
    }

    function condenser(f: Face, u: number, y: number) {
      box(frame, f, u, y, .203, .794, .529, .305);
      sheet(shade, f, u - .331, u + .128, y - .214, y + .214, .362);
      for (let j = -3; j <= 3; j++) sheet(cement, f, u - .33, u + .128, y + j * .057, y + j * .057 + .021, .37);
      for (const s of [-.27, .27]) {
        shade.chain([f(u + s, y + .09), f(u + s, y - .284), f(u + s, y - .284, .37)], .041);
      }
      frame.chain([f(u + .39, y - .09, .18), f(u + .54, y - .09, .18), f(u + .54, y + .13)], .044);
    }

    function dryingRack(f: Face, u: number, y: number, w: number, reach: number) {
      for (const x of [u - w / 2, u + w / 2]) {
        shade.chain([f(x, y - .43), f(x, y, reach * .73), f(x, y, reach), f(x, y)], .031);
      }
      for (const d of [.45, .69, .93]) frame.strut(f(u - w / 2, y, reach * d), f(u + w / 2, y, reach * d), .029);
    }

    for (let n = 0; n < 6; n++) {
      const y = level(n);
      for (const side of [-1, 1]) {
        const right = side > 0;
        window(north, 5.41 * side, 2.01, y + .94, 1.4, .028, n, right ? 1 : 2, 3);
        window(north, 2.91 * side, 1.31, y + 1.04, 1.3, .028, n, right ? 3 : 4, 2);
        window(north, 1.03 * side, .81, y + 1.42, .92, .028, n, right ? 5 : 6, 2);
        const ear = right ? face[4] : face[0];
        window(ear, side * .075, right ? 2.29 : 2.19, y + .87, 1.54, .043, n, right ? 7 : 8, 3);
        if ((n + side) % 3) condenser(north, 5.42 * side, y + .481);
        if (n === (right ? 4 : 2)) dryingRack(ear, 0, y + .859, 1.84, .94);
      }
      // Nearly blind end walls and one row of service windows adjoining
      // the elbow, with the stair windows half a level below the flats.
      window(west, -3.57, 1.29, y + 1.16, 1.19, .028, n, 9, 2);
      window(east, .68, 1.19, y + 1.27, 1.08, .028, n, 10, 2);
      window(east, -1.64, 1.52, y + .92, 1.43, .028, n, 11, 2);
      if (n) window(east, stair, 1.45, y - .142, 1.47, .126, n, 12, 3);
      if (n !== 2) condenser(west, -2.286, y + 1.329);
      if (n === 1 || n === 2 || n === 5) condenser(east, -2.98, y + .88);

      const parapet = n < 2 ? cement : lime;
      box(lime, south, 0, y + .012, -.609, width + .114, .173, 1.383);
      box(parapet, south, 0, y + .469, -.10, width, .747, .194);
      box(lime, south, 0, y + 1.69, -.617, .28, 1.715, 1.283);
      for (const side of [-1, 1]) {
        const x = side * (width / 2 - .123);
        const mid = side * (width / 4 + .009);
        const wrap: Face = (u, h, d = 0) => south(x + side * d, h, -.66 - u * side);
        const frameWidth = width / 2 - .326;
        const bay = side > 0 ? 13 : 14;
        const panes = (n === 2 && side < 0) || (n === 5 && side > 0) ? 4 : 5;
        box(parapet, wrap, 0, y + .469, .025, 1.14, .747, .18);
        box(frame, south, x + side * .02, y + 1.692, -.077, .105, 1.715, .144);
        window(south, mid, frameWidth, y + .893, 1.617, -.099, n, bay, panes);
        window(wrap, 0, 1.058, y + .893, 1.617, .013, n, bay, 1);
        if (n > 0 && (n + side) % 3 !== 0) dryingRack(south, mid, y + .846, 2.83, n === 4 ? 1.21 : .91);
      }
      const soffit = n === 5 ? eave - .18 : level(n + 1) - .0745;
      const lintel = y + 2.52;
      box(lime, south, 0, (soffit + lintel) / 2, -.625, width, soffit - lintel, 1.293);
    }

    // Eastern entrance under the short cross wing.
    for (let step = 0; step < 3; step++) {
      const top = level(0) * (step + 1) / 3;
      box(cement, east, stair, (top - .11) / 2, .964 - step * .156, 2.271, top + .11, 1.928 - step * .312);
    }
    box(shade, east, stair, 1.518, .147, 1.752, 2.276, .107);
    for (const s of [-1, 1]) {
      const u = stair + s * .417;
      sheet(glass, east, u - .374, u + .374, .829, 2.161, .212, 137, 0);
      sheet(honey, east, u - .374, u + .374, 2.232, 2.479, .212);
      for (const offset of [-.22, 0, .22]) shade.strut(east(u + offset, .825, .235), east(u + offset, 2.483, .235), .023);
      for (const y of [1.028, 1.898]) shade.strut(east(u - .39, y, .235), east(u + .39, y, .235), .031);
      box(frame, east, u - s * .299, 1.436, .279, .032, .418, .039);
      box(lime, east, stair + s * .984, 1.568, .244, .202, 2.375, .379);
      shade.strut(east(stair + s, 3.397, .126), east(stair + s, 2.788, 1.421), .044);
    }
    box(lime, east, stair, 2.739, .861, 2.52, .163, 1.722);
    box(honey, east, stair, 2.627, .871, .81, .05, .146);

    const closed = [plan[7], ...plan, plan[0]];
    const ring = plan.map((_p, i) => offsetPoint(closed, i + 1, -.28));
    g.extrude({ points: ring }, eave - .18, .18, lime.material);
    for (const [f, u] of [[westEnd, 2.36], [eastEnd, -2.35], [west, 3.52], [east, -3.43]] as const) {
      frame.chain([f(u, .091, .201), f(u, .286, .105), f(u, 16.99, .105), f(u, eave - .068, .292)], .119, 6);
      for (let n = 0; n < 6; n++) box(cement, f, u, level(n) + .261, .072, .162, .062, .204);
    }

    // Hip the crossbar at both ends. The two valleys meet above the
    // inside corners and feed a separate ridge over the southern rooms.
    const lift = ([x, z]: Point, y: number): Vec3 => [x, y, z];
    const edge = ring.map(p => lift(p, eave));
    const a = between(ring[1], ring[2], .5), b = between(ring[4], ring[3], .5);
    const left = lift(between(a, b, .184), ridge), right = lift(between(a, b, .816), ridge);
    const joint = lift(between(a, b, .5), ridge);
    const end = between(ring[6], ring[7], .5);
    const tip = lift(between(end, between(ring[0], ring[5], .5), .331), ridge);
    const ridges = [joint, left, left, right, right, joint, tip, tip];
    for (let i = 0; i < edge.length; i++) {
      const j = (i + 1) % edge.length;
      const p = edge[i], q = edge[j], u = ridges[i], v = ridges[j];
      if (u === v) tiles.triangle(p, u, q);
      else tiles.quad(p, u, v, q);
      // Follow each triangle of the slightly skewed roof so the physical
      // tile overlaps still sit on the pitch outside the WebGL renderer.
      for (let row = 1; row < 9; row++) {
        const t = row / 9;
        const course = (lo: Vec3, hi: Vec3): Vec3 => [
          lo[0] + (hi[0] - lo[0]) * t, eave + (ridge - eave) * t + .003, lo[2] + (hi[2] - lo[2]) * t,
        ];
        if (u !== v) tiles.strut(course(p, u), course(p, v), .025);
        tiles.strut(course(p, v), course(q, v), .025);
      }
    }
    tiles.chain(edge, .116, 4, true);
    tiles.chain([edge[1], left, right, edge[4]], .176, 8);
    tiles.chain([edge[6], tip, edge[7]], .153, 8);
    tiles.strut(tip, joint, .178, 8);
    tiles.strut(left, edge[2], .153, 8);
    tiles.strut(right, edge[3], .153, 8);
    cement.chain([edge[0], joint, edge[5]], .094, 6);

    // The single gabled dormer is bedded in the southern hip.
    const dormer = front(ring[6], ring[7]);
    const jamb = eave + 1.038, apex = jamb + .491;
    box(lime, dormer, 0, eave + .625, -1.117, 1.742, .851, 1.483);
    lime.triangle(dormer(-.871, jamb, -.373), dormer(.871, jamb, -.373), dormer(0, apex, -.373));
    sheet(shade, dormer, -.52, .52, eave + .338, jamb - .065, -.356);
    for (let j = 0; j < 5; j++) box(frame, dormer, 0, eave + .392 + j * .125, -.338, .991, .04, .074);
    const peak = dormer(0, apex, -.227), back = dormer(0, apex, -2.84);
    for (const s of [-1, 1]) {
      const p = dormer(s * .948, jamb - .028, -.227), q = dormer(s * .948, jamb - .028, -1.926);
      const under = ([x, y, z]: Vec3): Vec3 => [x, y - .041, z];
      if (s > 0) {
        tiles.quad(peak, p, q, back);
        lime.quad(under(back), under(q), under(p), under(peak));
      } else {
        tiles.quad(back, q, p, peak);
        lime.quad(under(peak), under(p), under(q), under(back));
      }
      lime.strut(peak, p, .102);
      lime.strut(p, q, .079);
    }
    tiles.strut(peak, back, .11, 6);

    for (const m of [lime, tiles, cement, frame, shade, glass, honey, pearl]) m.flush();
    return group();
  },
};
