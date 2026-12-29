import { between, block, length, localFace, panel, planPoint, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Jiyang Third Village, western compound (OSM 1431116176). The map label for
// entrances 60–63 is 2.4 m from the middle of the second red-roofed slab.
// https://m.fang.com/xiaoqu/strategy/sh/1210756796.html
// https://m.fang.com/esf/sh/8_1021588769.html
// https://m.fang.com/xiaoqu/photo/sh/1210756796.html
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214328/439057
// Six floors per estate listings. Plans show 2.96–3.07 m wide loggias,
// 1.11–1.36 m deep. Storey, ridge and individual window details estimated.
const way = 862247349;
const pitch = 2.815, first = .335, eaves = first + 6 * pitch;

function sheet(m: Members, f: Face, x: number, y: number, z: number, w: number, h: number,
  house = 0, floor = 0, panes = 1) {
  const l = x - w / 2, r = x + w / 2;
  m.quad(f(l, y + h, z), f(l, y, z), f(r, y, z), f(r, y + h, z),
    house * 5, floor + 1, house * 5 + panes, floor);
}

export const bankAF07: ShanghaiSite = {
  key: 'bankAF07',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Shanghai Jiyang west 60-63', [-2108, 9267], lots, material);
    g.group.position.y = -1;
    const [sw, nw, ne, se] = outline(way);
    const angle = Math.atan2(se[1] + ne[1] - sw[1] - nw[1], se[0] + ne[0] - sw[0] - nw[0]);
    const axis = localFace(...between(between(sw, ne, .5), between(nw, se, .5), .5), angle);
    const span = (length(sw, se) + length(nw, ne)) / 2;
    const depth = (length(sw, nw) + length(se, ne)) / 2;
    const unit = span / 4, width = span / 2;
    const front = depth / 2 - 1.24, back = -depth / 2 + .32, center = (front + back) / 2;
    const south = localFace(...planPoint(axis, 0, front), angle);
    const north = localFace(...planPoint(axis, 0, back), angle + Math.PI);
    const plaster = new Members(g, exteriorFinish(finish('honey render', 0xe0c699, .018, .846, .039), 'dash'));
    const grey = new Members(g, finish('grey lower floors', 0xa3a59e, .03, .82, .034));
    const white = new Members(g, finish('chalk trims', 0xf0e9d9, .05, .725, .058));
    const tile = new Members(g, exteriorFinish(finish('red clay roof', 0xaf5038, .014, .79, .026), 'tile'));
    const iron = new Members(g, finish('recess shadow', 0x38414a, .17, .58, .018));
    const zinc = new Members(g, finish('grey aluminium', 0xb8bebc, .39, .525, .046));
    const glass = new Members(g, curtain(finish('apartment glass', 0x516779, .19, .28), 'apartment'));
    const light = new Members(g, finish('stair lights', 0xffd097, .04, .58, .85));
    const shade = new Members(g, finish('awning fabric', 0x668391, .055, .78, .024));
    const box = (m: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [x, y, z], m.material);

    const line = first + pitch * 2;
    box(grey, axis, 0, (line - .04) / 2, center, span + .074, line + .04, front - back + .074);
    box(plaster, axis, 0, (line + eaves) / 2 - .01, center, span, eaves - line + .02, front - back);
    box(grey, axis, 0, .171, center, span + .2, .397, front - back + .2);
    box(white, axis, 0, eaves, -.012, span + .63, .194, depth + .328);
    // The long ridge is continuous above all four stair doors. Its light
    // verge boards follow the gable at each end without burying the tiles.
    const rim = depth / 2 + .156, top = eaves + 1.855, cap = width + .28;
    const ridge = (x: number) => axis(x, top, -.012);
    const edge = (x: number, s: number) => axis(x, eaves + .091, s * rim - .012);
    tile.quad(edge(-cap, -1), ridge(-cap), ridge(cap), edge(cap, -1));
    tile.quad(ridge(-cap), edge(-cap, 1), edge(cap, 1), ridge(cap));
    box(tile, axis, 0, top, -.012, 2 * cap + .041, .143, .208);

    function opening(f: Face, x: number, y: number, d: number, w: number, h: number, id: number, row: number) {
      sheet(iron, f, x, y - .07, d + .01, w + .156, h + .14);
      sheet(glass, f, x, y, d + .031, w, h, id, row, w > 1.8 ? 3 : 2);
      sheet(zinc, f, x, y, d + .047, .064, h);
      white.strut(f(x - w / 2 - .09, y - .059, d + .091), f(x + w / 2 + .09, y - .059, d + .091),
        .223, 4, .097);
      for (const s of [-1, 1]) {
        const u = x + s * (w / 2 + .07);
        iron.quad(f(u, y + h, d + .047 + s * .051), f(u, y, d + .047 + s * .051),
          f(u, y, d + .047 - s * .051), f(u, y + h, d + .047 - s * .051));
      }
    }
    function air(f: Face, x: number, y: number) {
      box(zinc, f, x, y, .188, .815, .563, .435);
      sheet(iron, f, x - .095, y - .212, .413, .481, .422);
      for (const dy of [-.127, -.018, .091]) sheet(grey, f, x - .095, y + dy, .425, .493, .029);
    }
    // Estate side photograph: one off-centre service stack, two drainpipes,
    // a grey lower band and fine continuous joints across the blind end.
    for (const s of [-1, 1]) {
      const f = localFace(...planPoint(axis, s * width), angle - s * Math.PI / 2);
      const apex = f(.012 * s, top, .273);
      const left = f(.012 * s - rim, eaves + .09, .273), right = f(.012 * s + rim, eaves + .09, .273);
      plaster.triangle(left, right, apex);
      white.chain([f(.012 * s - rim, eaves + .108, .298), apex, f(.012 * s + rim, eaves + .108, .298)], .114);
      for (const z of [back + .49, front - .48]) {
        box(white, f, -s * z, eaves / 2, .07, .111, eaves + .036, .158);
      }
      const u = -s * (back + 2.014);
      for (let row = 0; row < 6; row++) {
        const y = first + row * pitch, d = row < 2 ? .037 : 0;
        for (const a of [0, .5]) {
          sheet(row < 2 ? zinc : grey, f, -s * center, y + a * pitch, d + .012, front - back, .035);
        }
        opening(f, u, y + .904, d, .973, 1.593, 110 + s, row);
        if ((row + 3 * s + 6) % 4 !== 1) air(f, u - s * .165, y + .485);
        if (row < 2) {
          for (const h of [.897, 2.508]) {
            zinc.chain([f(u - .568, y + h), f(u - .568, y + h, .333),
              f(u + .568, y + h, .333), f(u + .568, y + h)], .036);
          }
          for (let p = -4; p <= 4; p++) sheet(zinc, f, u + p * .142, y + .876, .333, .028, 1.643);
        }
      }
    }

    function balcony(x: number, row: number, id: number) {
      const y = first + row * pitch, w = 3.075, d = 1.205;
      const enclosed = (id * 7 + row * 3) % 13 > 2 || row === 0;
      const fascia = row < 2 ? grey : plaster;
      box(white, south, x, y, .598, w + .166, .153, 1.299);
      box(fascia, south, x, y + .481, d - .061, w, .853, .135);
      box(white, south, x, y + .928, d - .045, w + .065, .073, .206);
      for (const s of [-1, 1]) {
        const u = x + s * (w - .085) / 2;
        box(fascia, south, u, y + pitch / 2, .586, .106, pitch - .083, 1.222);
      }
      const z = enclosed ? d - .08 : .062;
      const h = enclosed ? 1.796 : 2.632;
      const sill = enclosed ? y + .946 : y + .104;
      sheet(iron, south, x, sill, z, w - .17, h);
      sheet(glass, south, x, sill + .041, z + .018, w - .247, h - .081, id, row, 5);
      for (const p of [-1, 0, 1]) sheet(zinc, south, x + p * .726, sill, z + .036, .044, h);
      sheet(zinc, south, x, sill + h - .367, z + .037, w - .17, .052);
      if (!enclosed) {
        sheet(iron, south, x, y + 1.145, d, w, .053);
        for (const p of [-1, 0, 1]) sheet(zinc, south, x + p * .966, y + .954, d + .006, .044, .221);
      }
      if ((id + row * 5) % 9 < 2) {
        box(shade, south, x, y + 2.622, 1.435, w + .062, .071, .658);
        sheet(shade, south, x, y + 2.476, 1.761, w + .062, .154);
      } else if ((id + row * 2) % 7 === 2) {
        const head = y + 2.628;
        zinc.chain([south(x - 1.49, head, 1.115), south(x - 1.49, head, 2.045),
          south(x + 1.49, head, 2.045), south(x + 1.49, head, 1.115)], .042);
        zinc.strut(south(x - 1.49, head, 1.654), south(x + 1.49, head, 1.654), .041);
      }
    }

    for (let k = 0; k < 4; k++) {
      const u = (k - 1.5) * unit;
      // White-capped vents sit just inside the north eave in the aerial.
      box(grey, north, -u, eaves + .527, -.548, 1.045, 1.16, .726);
      sheet(iron, north, -u, eaves + .705, -.176, .687, .24);
      box(white, north, -u, eaves + 1.152, -.548, 1.239, .134, .909);
      box(grey, north, -u, eaves / 2 - .01, .106, 2.531, eaves + .048, .329);
      for (const s of [-1, 1]) {
        const id = 8 * k + (s === -1 ? 32 : 35);
        const x = u + s * 4.942;
        box(white, south, u + s * 3.211, eaves / 2, .064, .114, eaves + .052, .155);
        box(white, north, -u + s * 1.356, eaves / 2, .059, .094, eaves + .066, .143);
        box(grey, south, x, first / 2 - .021, .578, 3.157, first + .036, 1.241);
        for (let row = 0; row < 6; row++) {
          const y = first + pitch * row, d = row < 2 ? .037 : 0;
          balcony(x, row, id);
          opening(south, u + s * 1.799, y + .855, d, 2.024, 1.56, id + 1, row);
          opening(north, -u + s * 2.984, y + 1.121, d, 1.48, 1.201, id + 2, row);
          opening(north, -u + s * 5.575, y + 1.312, d, 1.118, .96, id + 4, row);
          if ((row + id) % 3 !== 1) air(south, u + s * 2.272, y + .449);
        }
      }
      for (let j = 0; j < 5; j++) {
        const y = 3.006 + j * pitch;
        opening(north, -u, y, .272, 1.269, 1.746, k + 78, j);
        if ((k + j) % 3 !== 0) sheet(light, north, -u, y + 1.483, .34, .728, .094);
      }
      box(iron, north, -u, 1.411, .284, 1.86, 2.271, .088);
      sheet(glass, north, -u, .717, .339, 1.47, 1.538, k + 93, 0, 2);
      box(zinc, north, -u, 1.382, .346, .071, 2.186, .054);
      box(white, north, -u, 2.619, .793, 2.897, .168, 1.388);
      box(light, north, -u, 2.506, .917, .522, .088, .25);
      for (let j = 0; j < 3; j++) {
        const h = .361 - .108 * j;
        box(grey, north, -u, h / 2 - .028, .456 + j * .386, 2.416, h, .397);
      }
    }
    for (const m of [plaster, grey, white, tile, iron, zinc, glass, light, shade]) m.flush();
    return group();
  },
};
