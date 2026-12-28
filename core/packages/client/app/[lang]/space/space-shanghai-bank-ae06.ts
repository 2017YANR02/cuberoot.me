import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, length, localFace, panel, planPoint, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Qichangzhan rainwater station, 1790 Binjiang Avenue. The existing
// station is west of the new underground storage site. The municipal
// plan shows the north apron, the elbow and the small southern building.
// https://ghzyj.sh.gov.cn/nw2268/20230818/16c13de863c94d5f987eb5f6f6209301.html
// https://sh-gov-open-doc.oss-cn-shanghai.aliyuncs.com/1108QZ/83e0be0f-3b8e-4f91-8b1e-ad38acaf7eb3.pdf#page=21
// The six pale covers and the dark, white-edged roof can be seen at
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214198/439109
// Heights, the service windows and rail spacing are visual estimates.
const way = 959064122;

export const bankAE06: ShanghaiSite = {
  key: 'bankAE06',
  ways: [way],
  build(lots, material) {
    const { g, finish, outline, group } = block('Qichangzhan rainwater station', [1273, 773], lots, material);
    const lot = outline(way);
    if (lot.length !== 6 || Math.abs(length(lot[0], lot[5]) - 28.31) > .18) {
      throw Error('Check the Qichangzhan north platform and road access against the new survey');
    }
    const [x, z] = lot[0];
    const f = localFace(x, z, Math.atan2(lot[5][1] - z, lot[5][0] - x));
    const point = (u: number, v: number) => planPoint(f, u, v);
    const slab = heritageFinish(finish('Worn concrete', 0x999287, .08, .858, .027), 'granite');
    const wall = finish('Light mineral render', 0xc7c2b2, .045, .761, .056);
    const cap = finish('Pale coping', 0xe2e3d8, .136, .519, .089);
    const gravel = finish('Bitumen terraces', 0x625f58, .108, .827, .013);
    const reveal = finish('Dark apertures', 0x273538, .265, .432, .012);
    const zinc = finish('Galvanised covers', 0x909b9c, .552, .373, .046);
    const blue = finish('Blue grey metalwork', 0x48616a, .381, .399, .052);
    const pane = heritageFinish(finish('North glass', 0x45616a, .298, .253, .063), 'window');
    const warm = heritageFinish(finish('Occupied room', 0xac9c79, .198, .272, .804), 'window');
    const rails = new Members(g, zinc), tubes = new Members(g, blue);
    const box = (u: number, v: number, y: number, w: number, d: number, h: number, m: typeof zinc) =>
      panel(g, f, [w, h, d], [u, y, v], m);

    // Keep the full OSM footprint at grade. On the orthophoto the east
    // strip is a paved access lane, well below the southern roof.
    g.extrude({ points: lot }, -.474, .518, slab);
    const deck: Plan = [[.38, .42], [21.76, .42], [21.76, 34.81], [11.55, 34.81],
      [11.55, 12.28], [.38, 12.28]];
    g.extrude({ points: deck.map(([u, v]) => point(u, v)) }, .02, .93, wall);
    const edge: Plan = [[.275, .315], [21.865, .315], [21.865, 34.915], [11.445, 34.915],
      [11.445, 12.385], [.275, 12.385]];
    g.extrude({ points: edge.map(([u, v]) => point(u, v)) }, .897, .188, slab);

    function cover(u: number, v: number, w: number, d: number, split: boolean) {
      box(u, v, 1.146, w, d, .174, reveal);
      box(u, v, 1.237, w - .068, d - .073, .105, zinc);
      for (const s of [-1, 1]) {
        const half = u + s * w * .238;
        box(half, v, 1.293, w * .463, d - .194, .044, split ? cap : slab);
        for (const r of [-1, 1]) {
          box(u + s * w * .453, v + r * d * .339, 1.316, .096, .29, .073, blue);
        }
        const h = u + s * .128;
        tubes.chain([f(h, 1.304, v - .19), f(h, 1.409, v - .19),
          f(h, 1.409, v + .19), f(h, 1.304, v + .19)], .034);
      }
      if (!split) for (let i = -2; i <= 2; i++) {
        rails.strut(f(u - w * .458, 1.326, v + i * .281), f(u + w * .458, 1.326, v + i * .281), .043);
      }
    }
    for (let j = 0; j < 6; j++) cover(4.14 + j * 3.043, 10.423, 2.675, 2.174, true);
    cover(6.747, 4.016, 3.475, 2.113, false);
    cover(12.294, 4.128, 3.026, 3.062, true);
    cover(17.839, 4.172, 3.124, 2.384, false);
    cover(16.228, 15.61, 3.418, 2.867, true);
    cover(16.336, 19.736, 5.423, 2.881, false);

    function guard(a: number, b: number, u: number, v: number) {
      const n = Math.ceil(Math.hypot(u - a, v - b) / 1.66);
      for (let i = 0; i <= n; i++) {
        const x = a + (u - a) * i / n, z = b + (v - b) * i / n;
        box(x, z, 1.096, .141, .141, .098, blue);
        rails.strut(f(x, 1.112, z), f(x, 2.152, z), .062);
      }
      for (const h of [1.278, 1.718, 2.132]) {
        rails.strut(f(a, h, b), f(u, h, v), h > 2 ? .059 : .039);
      }
    }
    guard(.712, .769, 21.403, .769);
    guard(.728, .936, .728, 11.954);
    guard(.891, 11.987, 11.82, 11.987);
    guard(11.833, 12.157, 11.833, 31.664);
    guard(21.431, .943, 21.431, 12.164);
    guard(21.431, 14.397, 21.431, 21.871);
    for (let j = 0; j < 6; j++) {
      const top = 1.073 - j * .172;
      const bottom = .017 + j * .001;
      box(22.014 + j * .343, 13.254, (top + bottom) / 2, .355, 1.926 + j * .008, top - bottom, slab);
    }
    for (const v of [12.411, 14.091]) {
      tubes.chain([f(21.92, .981, v), f(21.92, 2.042, v), f(23.752, 1.123, v),
        f(23.752, .156, v)], .056, 6);
    }

    // South return steps up twice. Only the single-storey end room
    // reaches above the lower flat roofs. The white coping has an open
    // centre and a recessed weathering layer.
    function room(x1: number, z1: number, x2: number, z2: number, top: number) {
      const u = (x1 + x2) / 2, v = (z1 + z2) / 2, w = x2 - x1, d = z2 - z1;
      const bottom = top * .006;
      box(u, v, (top + bottom) / 2, w, d, top - bottom, wall);
      box(u, v, top - .218, w + .105, d + .125, .125, gravel);
      box(u, v, top + .04, w + .291, d + .311, .236, cap);
      box(u, v, top + .162, w - .261, d - .262, .061, gravel);
      for (const side of [-1, 1]) {
        box(u + side * (w / 2 - .038), v, top + .269, .207, d + .11, .268, wall);
        box(u, v + side * (d / 2 - .048), top + .263, w - .25, .212, .279, cap);
      }
    }
    room(11.777, 22.04, 21.395, 28.612, 3.176);
    room(14.081, 26.459, 21.647, 35.536, 4.714);
    const east = front(point(21.647, 26.459), point(21.647, 35.536));
    const west = front(point(14.081, 35.536), point(14.081, 28.612));
    const south = front(point(21.647, 35.536), point(14.081, 35.536));
    const north = front(point(11.777, 22.04), point(21.395, 22.04));
    function screen(face: Face, x: number, y: number, w: number, h: number) {
      panel(g, face, [w + .184, h + .184, .193], [x, y, .066], blue);
      panel(g, face, [w, h, .054], [x, y, .148], reveal);
      const n = Math.round(h / .123);
      for (let i = 0; i < n; i++) {
        const v = y + h * ((i + .48) / n - .5);
        rails.strut(face(x - w / 2 - .03, v, .194), face(x + w / 2 + .03, v, .194), .141, 4, .057);
      }
    }
    function light(face: Face, x: number, w: number, on: boolean) {
      panel(g, face, [w + .223, 1.811, .158], [x, 2.789, .059], reveal);
      panel(g, face, [w, 1.617, .101], [x, 2.814, .136], on ? warm : pane);
      for (let i = 0; i <= 3; i++) {
        panel(g, face, [.064, 1.723, .133], [x + w * (i / 3 - .5), 2.787, .198], blue);
      }
      panel(g, face, [w + .153, .073, .149], [x, 3.213, .186], zinc);
      panel(g, face, [w + .321, .101, .345], [x, 1.923, .144], cap);
      panel(g, face, [w + .425, .142, .485], [x, 3.737, .191], wall);
    }
    for (const x of [-3.118, 0, 3.118]) screen(north, x, 2.166, 2.39, 1.043);
    const elbow = front(point(11.777, 28.612), point(11.777, 22.04));
    screen(elbow, -.912, 2.135, 2.569, 1.184);
    screen(elbow, 1.797, 2.131, 1.392, 1.172);
    // Small breaks along the river wall line up with the grouped
    // covers behind it. Keep the deck low under the handrail.
    const river = front(point(.38, .42), point(21.76, .42));
    for (let j = 0; j < 6; j++) {
      const u = 11.07 - (4.14 + j * 3.043);
      screen(river, u, .478, 1.884, .472);
      panel(g, river, [2.197, .098, .31], [u, .831, .122], cap);
      panel(g, river, [.243, .881, .249], [u + 1.481, .451, .081], slab);
    }
    for (const u of [12.129, 21.011]) {
      for (const v of [22.398, 25.014]) {
        box(u, v, 3.583, .312, .315, .55, blue);
      }
      rails.strut(f(u, 3.818, 22.362), f(u, 3.818, 25.061), .113);
    }
    // Short raised metal hood at the elbow of the L, set back from
    // the rows of flush access covers.
    box(19.928, 14.654, 1.454, 2.454, 2.721, .83, slab);
    box(19.928, 14.654, 2.103, 2.161, 2.529, .517, reveal);
    box(19.928, 14.654, 2.41, 2.521, 2.862, .155, cap);
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const y = 1.936 + j * .111;
        box(19.928, 14.654 + sign * 1.278, y, 2.171, .137, .051, zinc);
        box(19.928 + sign * 1.079, 14.654, y, .12, 2.413, .048, blue);
      }
    }
    // Linear trench alongside the eastern service lane.
    box(25.033, 17.764, .048, .349, 31.165, .045, reveal);
    for (let j = 0; j < 76; j++) {
      const v = 2.361 + j * .411;
      rails.strut(f(24.854, .074, v), f(25.212, .074, v), .05, 4, .033);
    }
    for (const x of [-1.648, 1.648]) light(west, x, 2.302, x < 0);
    light(east, -2.58, 2.738, true);
    screen(east, .518, 2.787, 2.003, 1.505);
    screen(east, 3.074, 2.751, 1.467, 1.562);
    screen(south, -2.433, 2.431, 1.45, 2.115);
    light(south, 2.244, 1.762, true);

    // Street-side service entrance, dark paired doors and a thin lip.
    panel(g, south, [2.218, 3.224, .158], [-.282, 1.624, .043], reveal);
    for (const i of [-1, 1]) {
      panel(g, south, [.943, 2.434, .089], [-.282 + i * .493, 1.337, .136], blue);
      panel(g, south, [.814, .553, .115], [-.282 + i * .493, 2.876, .102], pane);
      const u = -.282 + i * .118;
      rails.chain([south(u, 1.042, .164), south(u, 1.042, .297),
        south(u, 1.63, .297), south(u, 1.63, .164)], .043, 6);
    }
    panel(g, south, [2.933, .154, 1.147], [-.282, 3.388, .524], blue);
    panel(g, south, [2.955, .078, 1.176], [-.282, 3.481, .537], zinc);
    panel(g, south, [1.391, .065, .213], [-.282, 3.289, .914], warm);
    panel(g, south, [2.559, .197, .765], [-.282, .062, .313], slab);
    for (const u of [-1.529, .965]) {
      tubes.strut(south(u, 3.473, .925), south(u, 4.196, -.021), .061, 6);
    }
    for (const u of [-3.517, 3.489]) {
      rails.chain([south(u, .013, .182), south(u, 4.263, .182), south(u, 4.62, -.044)], .098, 8);
      for (const y of [.54, 2.157, 3.958]) tubes.strut(south(u, y, -.014), south(u, y, .236), .081);
    }
    rails.flush();
    tubes.flush();
    return group();
  },
};
