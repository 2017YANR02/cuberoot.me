import type { Mesh } from 'three';
import { block, localFace, type Face, type Lot, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Jingyao Residence Hall, Tower 3 (planning block 8, 31 floors).
// https://www.openstreetmap.org/way/1269024710
// https://m.thepaper.cn/newsDetail_forward_20726287 (site plan and aerial)
// https://cdn.shanghai.nyu.edu/sites/default/files/media/p-residential-life-2-2_0.jpg
// https://img.huazhu.com/hdata_hcube/2f254a5abe520f17016e0b5009b4f0cc.jpg
// https://img.huazhu.com/hdata_hcube/4641d15d00cfb3d9e73cd25ba3b4af2d.jpg
// The photographed south elevation has 27 pale window bands above two
// graphite tiers and the two-storey podium. Depths and equipment are estimates.
const way = 1269024710;
const podiumTop = 9.75, pitch = 3, rows = 31 - 2;
const roof = podiumTop + pitch * rows;
const depth = 14.8, width = 47;
const south = localFace(0, depth, 0);

function kit(lots: Lot, material: MaterialFactory) {
  const footprint = lots.get('way/' + way)!.points;
  const [, nw, , , , , , se, sw] = footprint;
  const { g, outline, group, finish } = block('Jingyao Apartments Tower 3', nw, lots, material);
  // Align the adjoining commercial roofs on their common cadastral edge.
  const yaw = Math.atan2(sw[1] - se[1], se[0] - sw[0]);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const podium: Plan = outline(way).map(([x, z]) => [x * c - z * s, x * s + z * c]);
  const wall = new Members(g, exteriorFinish(finish('warm precast', 0xccc6b9, .06, .64, .017), 'cladding'));
  const ivory = new Members(g, finish('slab noses', 0xddd7ca, .08, .58, .023));
  const pane = new Members(g, curtain(finish('apartments', 0x40566a, .29, .22, .001), 'apartment'));
  const ink = new Members(g, finish('window frame', 0x272a30, .38, .35, .016));
  const grey = new Members(g, finish('graphite panels', 0x42474d, .31, .44, .02));
  const warm = new Members(g, finish('warm room lights', 0xffd59c, .035, .45, .49));
  const cool = new Members(g, finish('cool room lights', 0xcfdee9, .038, .38, .38));
  const stone = new Members(g, finish('podium limestone', 0xd5cfc4, .03, .71, .022));
  const smoked = new Members(g, curtain(finish('smoked glass', 0x35404a, .42, .22, .014), 'entrance'));
  const bronze = new Members(g, finish('lobby metalwork', 0xb29170, .53, .35, .052));
  const build = () => {
    for (const m of [wall, ivory, pane, ink, grey, warm, cool, stone, smoked, bronze]) m.flush();
    // The city exporter keeps translation only on the site root.
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(yaw);
    return result;
  };
  return { g, podium, wall, ivory, pane, ink, grey, warm, cool, stone, smoked, bronze, build };
}
type Kit = ReturnType<typeof kit>;

// A projecting spandrel with its own top and soffit. All adjacent sections
// meet at a frame, so no duplicate end caps are needed.
function ledge(m: Members, f: Face, a: number, b: number, y: number, h: number, inside: number, out: number) {
  sheet(m, f, y, y + h, a, b, out);
  m.quad(f(a, y, inside), f(b, y, inside), f(b, y, out), f(a, y, out));
  m.quad(f(a, y + h, out), f(b, y + h, out), f(b, y + h, inside), f(a, y + h, inside));
}

// The apartment material supplies room-by-room blinds and reflective glazing.
// Offset the UV cell range between stacks to avoid mirrored lighting.
function windows(k: Kit, f: Face, a: number, b: number, row: number, z: number, bay: number, count: number) {
  const y = podiumTop + row * pitch;
  const unit = (b - a) / count;
  const seed = Math.abs(Math.sin((bay + 11) * 17.6 + row * 53.4)) * 713.56;
  const glass = (i: number, j: number) => sheet(k.pane, f, y + .31, y + 3, a + i * unit, a + j * unit,
    z, bay + i, row, bay + j, row + 1);
  // Occasionally expose a room behind the glass line. Keep the opaque
  // glass shader off that opening so the recess remains visible in GLB.
  if (seed % 1 < .235) {
    const start = Math.floor(seed % count), end = Math.min(count, start + (seed % 5 > 4 ? 2 : 1));
    const l = a + start * unit, r = a + end * unit;
    glass(0, start);
    glass(end, count);
    sheet(seed % 3 < .87 ? k.cool : k.warm, f, y + .31, y + 3, l, r, z - .24);
    sheet(k.grey, f, y + .31, y + .87 + (seed % .69), l, r, z - .121);
    k.ink.quad(f(l, y + .31, z), f(l, y + .31, z - .25), f(l, y + 3, z - .25), f(l, y + 3, z));
    k.ink.quad(f(r, y + .31, z - .25), f(r, y + .31, z), f(r, y + 3, z), f(r, y + 3, z - .25));
    sheet(k.ink, f, y + 2.74, y + 3, l, r, z - .145);
  } else glass(0, count);
  sheet(k.ink, f, y + 1.147, y + 1.205, a, b, z + .019);
  for (let i = 1; i < count; i++) {
    const x = a + i * unit;
    sheet(k.ink, f, y + .39, y + 2.9, x - .038, x + .038, z + .024);
  }
}

function apartments(k: Kit) {
  const { g, ink, wall, ivory, grey } = k;
  // A continuous dark envelope behind the recessed doors, balcony
  // reveals and corner joints keeps the sky out at grazing angles.
  const core: Plan = [[.62, 1.46], [16.64, 1.46], [16.64, 5.42], [31.48, 5.42],
    [31.48, 1.78], [46.33, 1.78], [46.33, 13.05], [.62, 13.05]];
  g.extrude({ points: core }, podiumTop, roof - podiumTop - .17, ink.material);
  // The dark corner stack is outside the large light stone frame. Three
  // recessed pairs of doors and condenser niches interrupt the main bays.
  const jamb = (x: number, w: number, m: Members) => {
    const lo = m === ivory ? podiumTop + 2 * pitch : podiumTop;
    g.box([w, roof + 1.17 - lo, 1.26], [x, (roof + 1.17 + lo) / 2, depth - .48], m.material);
  };
  jamb(.29, .54, grey);
  jamb(6.72, 1.21, ivory);
  jamb(46.33, 1.34, ivory);
  const slots = [16.82, 27.73, 37.91];
  const bays = [[.56, 6.115], [7.325, slots[0] - 2.5], [slots[0] + 2.5, slots[1] - 2.5],
    [slots[1] + 2.5, slots[2] - 2.5], [slots[2] + 2.5, 45.66]];
  for (let row = 0; row < rows; row++) {
    const y = podiumTop + row * pitch, trim = row < 2 ? grey : ivory;
    ledge(grey, south, .22, 6.5, y - .085, .725, -1.48, -.1);
    bays.forEach(([a, b], i) => {
      const z = i ? -.209 : -.481;
      if (i) {
        ledge(trim, south, a, b, y - .08, row === 2 ? 1.08 : .97, -.68, .107);
        for (const x of [a, b]) sheet(ink, south, y + .81, y + 2.99, x - .05, x + .05, -.116);
      }
      windows(k, south, a, b, row, z, 17 + 11 * i, Math.round((b - a) / 1.09));
      sheet(ink, south, y + 2.87, y + 3.02, a, b, z + .017);
      if (!i) sheet(grey, south, y + .43, y + 2.98, 1.04, 2.14, z + .046);
    });
    for (let j = 0; j < 3; j++) {
      const x = slots[j];
      ledge(trim, south, x - 2.5, x + 2.5, y - .08, row === 2 ? 1.08 : .603, -1.55, .107);
      windows(k, south, x - 2.5, x + 2.5, row, -1.219, 95 + j * 7, 4);
      for (const side of [-1, 1]) {
        const u = x + side * 2.5;
        const far = side < 0 ? -1.23 : -.192, near = side < 0 ? -.192 : -1.23;
        grey.quad(south(u, y + .35, near), south(u, y + .35, far),
          south(u, y + 2.97, far), south(u, y + 2.97, near));
      }
      sheet(ink, south, y + .45, y + 2.98, x - .669, x + .669, -.646);
      for (const side of [-1, 1]) {
        const u = x + side * .669;
        const near = side < 0 ? -1.2 : -.646, far = side < 0 ? -.646 : -1.2;
        grey.quad(south(u, y + .43, near), south(u, y + .43, far),
          south(u, y + 2.97, far), south(u, y + 2.97, near));
      }
      sheet(grey, south, y + 1.21, y + 1.98, x - .478, x + .478, -.612);
      sheet(wall, south, y + 1.31, y + 1.88, x - .336, x + .336, -.571);
      for (const h of [1.34, 1.55, 1.76]) sheet(grey, south, y + h, y + h + .116, x - .29, x + .29, -.553);
      sheet(ink, south, y + 1.26, y + 1.332, x - 2.5, x + 2.5, -.11);
      for (const u of [x - 1.41, x + 1.41]) sheet(grey, south, y + .52, y + 1.263, u - .03, u + .03, -.118);
    }
  }
  for (const x of [6.72, 46.32]) g.box([1.33, 6.02, .78], [x, podiumTop + 3, depth - .42], grey.material);
  ledge(ivory, south, 6.115, width, roof - .07, 1.24, -1.47, .153);
  ledge(grey, south, 0, 6.115, roof - .07, .66, -1.37, -.07);
}

function ends(k: Kit) {
  const { g, wall, ink, grey, ivory } = k;
  const bottom = podiumTop;
  // The west elevation faces the river. Its corner glazing is broken by
  // deep charcoal ribs and the tall, narrow stair lights of the shear wall.
  for (const west of [true, false]) {
    const f = west ? localFace(.073, .073, Math.PI / 2) : localFace(46.94, depth, -Math.PI / 2);
    const pier = (a: number, b: number, m: Members, d: number) => {
      const out = m === grey ? .147 : .076;
      g.box([d, roof + .91 - bottom, b - a], f((a + b) / 2, (roof + .91 + bottom) / 2, out - d / 2), m.material);
    };
    const l = west ? .45 : 9.12, r = west ? 5.84 : 13.99;
    const slit = west ? 9.13 : 5.18;
    pier(0, l, wall, .45);
    pier(r, depth - .08, wall, .43);
    pier(l + 2.08, l + 2.42, wall, .68);
    const spine = west ? 6.26 : 6.63;
    pier(spine, spine + 1.93, grey, .71);
    for (const u of [spine + .39, spine + 1.58]) sheet(ink, f, bottom, roof - .63, u - .133, u + .133, .171);
    sheet(ink, f, bottom, roof - .96, slit - .187, slit + .187, .091);
    for (let row = 0; row < rows; row++) {
      const y = bottom + row * pitch;
      windows(k, f, l, r, row, -.231, west ? 155 : 167, 4);
      ledge(grey, f, l, r, y - .106, .758, -.56, .035);
      sheet(ink, f, y + 2.866, y + 3, l, r, -.212);
      sheet(grey, f, y + .77, y + 2.72, slit - .157, slit + .157, .119);
      sheet(grey, f, y + .674, y + 2.88, l + .1, l + .72, -.186);
      if (row % 3 === 0) sheet(ink, f, y, y + .031, west ? r : 0, west ? depth - .08 : l, .085);
    }
    ledge(ivory, f, l, r, roof - .101, 1.02, -.65, .086);
  }
}

function courtyard(k: Kit) {
  const { g, wall, ink, grey, ivory } = k;
  // Each return follows a real step in the north outline. The bridge
  // between the projecting stair cores is recessed by about 4.6 metres.
  const centre = localFace(31.4, 4.77, Math.PI);
  for (const [x, z, span] of [[16.7, .049, 16.7], [width, .294, 15.6]]) {
    const f = localFace(x, z, Math.PI);
    const west = x < 20;
    const slot = west ? 6.7 : 5.47;
    const slit = west ? 2.13 : 12.48;
    const full = (a: number, b: number, m: Members) => g.box([b - a, roof + 1.03 - podiumTop, .54],
      f((a + b) / 2, (roof + 1.03 + podiumTop) / 2, m === grey ? -.15 : -.22), m.material);
    full(0, slot, wall);
    full(slot + 3.49, span, wall);
    full(slot - 1.41, slot, grey);
    for (const u of [slot, slot + 3.49]) {
      const front = u === slot ? -.41 : -1.34, rear = u === slot ? -1.34 : -.41;
      grey.quad(f(u, podiumTop, front), f(u, podiumTop, rear),
        f(u, roof, rear), f(u, roof, front));
    }
    sheet(ink, f, podiumTop, roof, slit - .72, slit + .72, .061);
    for (let row = 0; row < rows; row++) {
      const y = podiumTop + row * pitch;
      sheet(k.pane, f, y + .77, y + 2.38, slit - .65, slit + .65, .083, 216, row, 218, row + 1);
      windows(k, f, slot, slot + 3.49, row, -1.02, west ? 224 : 233, 3);
      ledge(ivory, f, slot, slot + 3.49, y - .09, .57, -1.07, .097);
      sheet(ink, f, y + 1.09, y + 1.181, slot, slot + 3.49, -.194);
    }
    ledge(wall, f, slot, slot + 3.49, roof, 1.03, -1.07, .097);
    const returnWall = west ? localFace(16.7, 4.77, -Math.PI / 2) : localFace(31.4, .294, Math.PI / 2);
    sheet(grey, returnWall, podiumTop, roof + .99, west ? -.7 : 0, 4.77 - z + (west ? 0 : .7), 0);
    for (let j = 0; j < 5; j++) {
      const u = .71 + j * .56;
      sheet(ink, returnWall, podiumTop, roof, u, u + .097, .054);
    }
  }
  for (let row = 0; row < rows; row++) {
    const y = podiumTop + row * pitch;
    windows(k, centre, 0, 14.7, row, -.286, 260, 9);
    ledge(grey, centre, 0, 14.7, y - .09, .82, -.57, .052);
    for (const u of [1.79, 7.35, 12.91]) sheet(ink, centre, y + .66, y + 2.99, u - .35, u + .35, -.123);
  }
  ledge(wall, centre, 0, 14.7, roof, .84, -.6, .073);
}

function base(k: Kit) {
  const { g, podium, stone, bronze, ink, smoked, warm } = k;
  // S10 owns the triangular apron and the entire link to Tower 2. Stop
  // this plinth exactly on the shared west and south boundaries.
  g.extrude({ points: podium }, -.57, podiumTop + .57 - .16, ink.material);
  g.extrude({ points: podium }, podiumTop - .16, .16, stone.material);
  const end = localFace(47.044, 27.08, -Math.PI / 2);
  sheet(stone, end, .08, podiumTop, 0, 26.74, .02);
  for (const x of [3.3, 9.01]) for (const y of [.81, 5.41]) {
    sheet(ink, end, y, y + 2.46, x - .88, x + .88, .057);
    sheet(smoked, end, y + .12, y + 2.32, x - .76, x + .76, .093);
    sheet(ink, end, y + .12, y + 2.32, x - .04, x + .04, .117);
  }
  // Two plain openings on the commercial wing, then a continuous stair
  // slit and the framed entrance under the east corner glazing.
  sheet(ink, end, .07, podiumTop, 17.27, 17.65, .076);
  sheet(k.grey, end, .07, podiumTop, 18.92, 20.85, .081);
  for (const u of [19.31, 20.5]) sheet(ink, end, .07, podiumTop, u - .133, u + .133, .117);
  sheet(ink, end, .06, podiumTop, 21.37, 26.27, .088);
  for (const y of [.41, 4.98, 7.2]) {
    const h = y < 1 ? 3.12 : 1.83;
    sheet(smoked, end, y, y + h, 21.72, 25.92, .121, 36, 0, 40, 1);
    for (let i = 1; i < 4; ++i) {
      const u = 21.72 + i * 1.05;
      sheet(ink, end, y, y + h, u - .072, u + .072, .174);
    }
  }
  for (const u of [21.63, 26.01]) g.box([.53, 4.33, .48], end(u, 2.17, .251), stone.material);
  g.box([.56, .61, 4.86], end(23.82, 4.31, .264), stone.material);
  g.box([.69, .13, 4.2], end(23.82, 3.63, .323), ink.material);
  warm.strut(end(22.85, 3.54, .47), end(24.79, 3.54, .47), .058);
  for (const u of [23.63, 24.01]) bronze.strut(end(u, .93, .272), end(u, 2.02, .272), .057);
  for (const [x, z, span] of [[16.7, .023, 16.7], [width, .254, 15.6]]) {
    const f = localFace(x, z, Math.PI);
    sheet(stone, f, .025, podiumTop, 0, span, .08);
    for (let i = 0; i < 4; i++) {
      const u = (i + .5) * span / 4;
      sheet(ink, f, .38, 8.62, u - 1.47, u + 1.47, .108);
      for (const y of [.54, 5.32]) sheet(smoked, f, y, y + 3.11, u - 1.31, u + 1.31, .158);
      for (let j = 0; j < 12; j++) sheet(bronze, f, 3.88, 5.03, u - 1.26 + j * .22, u - 1.17 + j * .22, .163);
    }
  }
  const lobby = localFace(31.4, 4.7, Math.PI);
  for (const u of [0, 4.62, 7.35, 10.08, 14.7]) ink.strut(lobby(u, .06), lobby(u, 9.71), .147);
  for (const y of [3.36, 4.49, 8.1]) bronze.strut(lobby(0, y), lobby(14.7, y), .097);
  g.box([8.1, .29, 3.97], lobby(7.35, 3.51, 1.96), ink.material);
  for (const u of [4.8, 9.9]) warm.strut(lobby(u, 3.33, .61), lobby(u, 3.33, 3.68), .074);
  for (const u of [6.9, 7.8]) bronze.strut(lobby(u, .7, .18), lobby(u, 1.79, .18), .052);
  // Low duct runs sit on the building's own platform, behind the separate
  // condenser line along the angled hotel parapet.
  for (const x of [6.2, 17.6, 29.7, 40.5]) {
    g.box([5.2, .54, .76], [x, podiumTop + .27, 16.58], k.grey.material);
    for (const dx of [-1.9, 1.9]) g.box([.16, .61, .83], [x + dx, podiumTop + .305, 16.58], stone.material);
  }
}

function crown(k: Kit) {
  const { g, ink, grey, wall } = k;
  // Two stair overruns and the open metal enclosure on the east end
  // give the tower its asymmetric outline over the lower building to the west.
  const deck: Plan = [[0, 0], [16.7, .05], [16.7, 4.77], [31.4, 4.77], [31.4, .26],
    [47, .3], [47, depth], [0, depth]];
  g.extrude({ points: deck }, roof - .14, .234, grey.material);
  for (const x of [11.5, 34.52]) {
    g.box([6.58, 2.77, 5.61], [x, roof + 1.477, 4.52], wall.material);
    g.box([6.82, .18, 5.83], [x, roof + 2.93, 4.52], grey.material);
    g.box([4.19, 1.78, .18], [x, roof + 1.46, 7.36], ink.material);
    for (let j = 0; j < 7; j++) {
      const y = roof + .72 + j * .21;
      grey.strut([x - 2, y, 7.51], [x + 2, y, 7.51], .089);
    }
  }
  // The east frame is open to the sky. The western return shows a
  // lower, solid plant enclosure on the two hotel aerials.
  g.box([5.73, 2.34, 4.69], [4.21, roof + 1.23, 4.06], grey.material);
  for (let j = 0; j < 6; j++) {
    const y = roof + .96 + j * .231;
    ink.strut([1.29, y, 2.17], [1.29, y, 5.99], .119);
  }
  {
    const x = 43.04, top = roof + 3.23;
    const corners: Plan = [[x - 2.89, 1.7], [x + 2.89, 1.7], [x + 2.89, 6.28], [x - 2.89, 6.28]];
    for (const [a, b] of corners) ink.strut([a, roof, b], [a, top, b], .252);
    for (let j = 1; j < 8; j++) {
      const z = 1.7 + j * 4.58 / 8;
      for (const u of [x - 2.89, x + 2.89]) ink.strut([u, roof, z], [u, top, z], .052);
    }
    for (let i = 0; i <= 10; i++) {
      const y = roof + .47 + i * (top - roof - .47) / 10;
      ink.chain(corners.map(([a, b]) => [a, y, b]), i === 10 ? .172 : .047, 4, true);
    }
    g.box([3.52, 1.24, 2.64], [x, roof + .72, 3.99], grey.material);
  }
  for (const x of [8, 16, 24, 32, 40]) {
    g.box([5.86, .59, 2.25], [x, roof + .383, 11.06], ink.material);
    for (let i = 0; i < 8; i++) {
      const a = x - 2.69 + i * .76;
      grey.strut([a, roof + .692, 10.01], [a, roof + .692, 12.11], .145);
    }
  }
}

export const bankS03: ShanghaiSite = {
  key: 'bankS03',
  ways: [way],
  build(lots, material) {
    const k = kit(lots, material);
    base(k);
    apartments(k);
    ends(k);
    courtyard(k);
    crown(k);
    return k.build();
  },
};
