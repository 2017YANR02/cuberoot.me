import type { Mesh } from 'three';
import { block, front, length, localFace, sides, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { fold, solid } from './space-shanghai-west-campus-detail';

// 耀华璟耀 11-3 地块北排西楼。总平标注规划 2#、32F，规划编号与门牌分开。
// https://www.openstreetmap.org/way/1269024711
// https://m.thepaper.cn/newsDetail_forward_20726287
// https://imagepphcloud.thepaper.cn/pph/image/225/203/111.jpg (site plan)
// https://imagepphcloud.thepaper.cn/pph/image/225/203/116.jpg (built massing)
// https://img.huazhu.com/hdata_hcube/2f254a5abe520f17016e0b5009b4f0cc.jpg
// https://img.huazhu.com/hdata_hcube/4641d15d00cfb3d9e73cd25ba3b4af2d.jpg
// https://notice.10jqka.com.cn/api/pdf/cea23689be182348.pdf#page=73
// The south and west faces are visible from the Xuhui bank. The plan scale
// and aerial show a 16 m slab, shallower than the mapped ground apron.
// Floor pitch, reveals, lights, plant and grille spacing are estimates.
const way = 1269024711;
const grade = .18, first = 5.35, floors = 31, pitch = 3;
const roof = first + floors * pitch, parapet = roof + 1.04;
const depth = 16.38, face = localFace(0, 0, 0);
const frontWall = localFace(0, depth, 0);

// The apartment program reads one UV cell per light and per occupied floor.
function windows(m: Members, f: Face, l: number, r: number, d: number, n: number, seed: number,
  bottom = first, top = roof, count = floors) {
  m.quad(f(r, bottom, d), f(r, top, d), f(l, top, d), f(l, bottom, d), seed, 0, seed + n, count);
}

// Each reveal faces into its own recessed bay. Both ends use the same
// near and far coordinates, with opposite winding for the two jambs.
function reveals(m: Members, f: Face, l: number, r: number, back: number, out: number) {
  m.quad(f(l, first, back), f(l, roof, back), f(l, roof, out), f(l, first, out));
  m.quad(f(r, first, out), f(r, roof, out), f(r, roof, back), f(r, first, back));
}

export const bankS04: ShanghaiSite = {
  key: 'bankS04', ways: [way],
  build(lots, material) {
    const { g, group, outline, finish } = block('Yaohua Jingyao northwest tower', [-2500.2, 9169.4], lots, material);
    const survey = outline(way);
    const [nw, , , , , ne] = survey;
    if (survey.length !== 8 || Math.abs(length(nw, ne) - 48.5) > .4 || Math.abs(length(survey[2], survey[3]) - 13.4) > .4) {
      throw Error('Check the Jingyao northwest tower footprint and north court');
    }
    const yaw = Math.atan2(nw[1] - ne[1], ne[0] - nw[0]);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const base: Plan = survey.map(([x, z]) => [c * (x - nw[0]) - s * (z - nw[1]), s * (x - nw[0]) + c * (z - nw[1])]);
    g.group.position.x += nw[0];
    g.group.position.z += nw[1];
    const w = base[5][0];
    const plate: Plan = [...base.slice(0, 6), [w, depth], [0, depth]];
    const m = {
      wall: new Members(g, exteriorFinish(finish('Warm grey precast', 0xccc6b9, .06, .72, .021), 'cladding')),
      band: new Members(g, finish('Light balcony ribbons', 0xddd7ca, .08, .61, .038)),
      window: new Members(g, curtain(finish('Apartment lights', 0x40566a, .246, .205), 'apartment')),
      dark: new Members(g, finish('Dark window frames', 0x272a30, .36, .367, .023)),
      grey: new Members(g, finish('Charcoal returns', 0x42474d, .25, .397, .043)),
      screen: new Members(g, architecturalGlass(finish('Balcony panels', 0x7694a1, .186, .237))),
      stone: new Members(g, finish('Entrance stone', 0xd5cfc4, .06, .595, .102)),
      green: new Members(g, finish('Green roof covering', 0x709283, .06, .79, .015)),
      warm: new Members(g, finish('Warm rooms', 0xffd59c, .04, .53, .56)),
      cool: new Members(g, finish('Cool rooms', 0xcfdee9, .04, .53, .33)),
    };

    // Local light pools stay visible in a plain GLB viewer too. Use a
    // different distribution on each stack, with some blinds half lowered.
    function interior(f: Face, x: number, y: number, d: number, bay: number, index: number) {
      const h = Math.floor(65535 * Math.abs(Math.sin(index * 37.793 + 2.11)));
      if (h % 11 > 3) return;
      const lamp = h % 11 === 3 ? m.wall : h % 4 === 0 ? m.cool : m.warm;
      const l = x - bay * .42, r = x + bay * .42;
      const sill = y + 1.17 + (h % 7) * .087, head = y + 2.79;
      fold(lamp, f, l, r, [[sill, d], [head, d]]);
      fold(m.dark, f, l, r, [[y + 1.85, d + .03], [y + 1.93, d + .03]]);
      if (h % 3 !== 2) {
        const edge = l + bay * (.19 + h % 5 * .051);
        fold(m.grey, f, l, edge, [[y + .99, d + .055], [head, d + .055]]);
      }
    }

    // A sheltered ground floor steps back under the residential slab.
    g.extrude({ points: base }, -.58, grade + .58, m.stone.material);
    g.extrude({ points: [...base.slice(0, 6), [w, depth - 2.06], [0, depth - 2.06]] }, grade, first - grade, m.wall.material);
    g.extrude({ points: plate }, first - .32, .32, m.grey.material);
    const door = w * .52;
    windows(m.window, frontWall, .68, w - .68, -1.96, 28, 113, grade, first - .32, 1);
    for (let i = 0; i <= 8; i++) {
      const x = .68 + (w - 1.36) * i / 8;
      if (i !== 4) solid(m.stone, frontWall, [x, 2.59, -.53], [.83, 4.87, 1.14]);
      if (i === 8) continue;
      const lx = x + (w - 1.36) / 16;
      solid(m.warm, frontWall, [lx, 5.017, -.74], [3.59, .067, .19]);
      if (i % 3 !== 1) fold(m.warm, frontWall, lx - 1.88, lx + 1.81, [[3.68, -1.93], [4.02, -1.93]]);
      solid(m.grey, frontWall, [lx, 3.64, -1.86], [5.95, .097, .15]);
      for (let j = -1; j <= 1; j++) {
        m.dark.strut(frontWall(lx + j * 1.61, grade, -1.9), frontWall(lx + j * 1.61, 5.03, -1.9), .113);
      }
    }
    // Portal with a deep canopy and a narrow illuminated soffit.
    solid(m.stone, frontWall, [door, 4.47, .21], [9.06, .73, 4.58]);
    solid(m.grey, frontWall, [door, 4.22, 2.48], [9.19, .23, .23]);
    solid(m.warm, frontWall, [door, 4.075, 1.92], [7.72, .085, .13]);
    for (const sign of [-1, 1]) {
      solid(m.wall, frontWall, [door + sign * 4.02, 2.15, -.24], [.47, 3.96, 3.52]);
      solid(m.dark, frontWall, [door + sign * 2.43, 1.89, -1.51], [.27, 3.48, .87]);
      solid(m.screen, frontWall, [door + sign * 1.18, 1.835, -1.29], [2.29, 3.3, .057]);
      solid(m.stone, frontWall, [door + sign * .17, 1.55, -1.18], [.062, 1.2, .18]);
    }
    solid(m.dark, frontWall, [door, 3.77, -1.47], [5.12, .35, .9]);
    const forecourt = front(base[6], base[7]);
    for (let i = 0; i < 3; i++) {
      const h = grade - .153 * i;
      solid(m.wall, forecourt, [door - w / 2, (h - .5) / 2, i * .4 + .19], [10.2, h + .5, .41]);
    }
    for (let j = 0; j < 13; j++) {
      solid(m.wall, frontWall, [1.52 + 3.72 * j, grade, 4.43], [.049, .028, 8.84]);
    }

    // The south facade has a separate dark bay against the west gable.
    // The pale frame wraps four broad window bays alternating with paired
    // recessed balconies. End balconies are half-width.
    const left = 6.32, right = w - 1.23, moduleWidth = (right - left) / 4;
    const recess = moduleWidth * .217;
    windows(m.window, frontWall, 0, 5.5, -.22, 5, 209);
    for (let j = 0; j < 5; j++) {
      solid(m.dark, frontWall, [.08 + 1.08 * j, (first + roof) / 2, -.132], [.115, roof - first, .22]);
    }
    solid(m.wall, frontWall, [5.91, (roof + first) / 2, -.05], [.82, roof - first, .59]);
    solid(m.wall, frontWall, [w - .615, (roof + first) / 2, -.05], [1.23, roof - first, .59]);
    for (let j = 0; j < 4; j++) {
      const l = left + j * moduleWidth + recess, r = l + moduleWidth - 2 * recess;
      windows(m.window, frontWall, l, r, -.138, 6, 48 + 6 * j);
      for (let k = 0; k <= 6; k++) {
        const x = l + (r - l) * k / 6;
        m.dark.strut(frontWall(x, first, -.068), frontWall(x, roof, -.068), .093);
      }
    }
    for (let j = 0; j <= 4; j++) {
      const mid = left + j * moduleWidth, l = Math.max(left, mid - recess), r = Math.min(right, mid + recess);
      windows(m.window, frontWall, l, r, -1.17, j === 0 || j === 4 ? 2 : 4, 77 + 4 * j);
      reveals(m.grey, frontWall, l, r, -1.17, -.138);
      solid(m.grey, frontWall, [mid, (first + roof) / 2, -.85], [.54, roof - first, .82]);
      for (let i = 0; i < floors; i++) {
        const y = first + i * pitch;
        fold(m.screen, frontWall, l, r, [[y + .92, -.03], [y + 1.46, -.03]]);
        fold(m.dark, frontWall, l, r, [[y + 1.43, -.08], [y + 1.43, .043], [y + 1.51, .043]]);
        for (const side of [-1, 1]) {
          const post = mid + side * recess * .53;
          if (post > l && post < r) m.dark.strut(frontWall(post, y + .98, -.021), frontWall(post, y + 1.49, -.021), .058);
        }
        fold(m.dark, frontWall, mid - .266, mid + .266, [[y + 1.21, -.418], [y + 2.28, -.418]]);
        for (const h of [1.42, 1.63, 1.84]) {
          fold(m.grey, frontWall, mid - .253, mid + .253, [[y + h, -.36], [y + h + .121, -.36]]);
        }
        const sign = j === 4 || (j !== 0 && i % 2) ? -1 : 1;
        interior(frontWall, mid + sign * 1.13, y, -1.07, 1.41, 1301 + i * 19 + j);
      }
    }
    for (let i = 0; i < floors; i++) {
      const y = first + i * pitch;
      fold(m.band, frontWall, left, right, [[y, -1.24], [y, .24], [y + 1.02, .24], [y + 1.02, -1.24]]);
      fold(m.grey, frontWall, 0, 5.5, [[y, -.26], [y, .06], [y + .88, .06], [y + .88, -.26]]);
      fold(m.dark, frontWall, 0, 5.5, [[y + 1.73, -.133], [y + 1.83, -.133]]);
      interior(frontWall, 1.78 + (i % 2) * 1.92, y, -.18, 1.56, 439 + i * 29);
      for (let j = 0; j < 4; j++) {
        const x = left + (j + .5) * moduleWidth, half = moduleWidth / 2 - recess;
        fold(m.dark, frontWall, x - half, x + half, [[y + 1.73, -.061], [y + 1.812, -.061]]);
        if ((i + 2 * j) % 4 === 1) {
          fold(m.band, frontWall, x - half, x + half, [[y + 1, .242], [y + 1.32, .242], [y + 1.32, -.17]]);
        }
        for (const sgn of [-1, 1]) interior(frontWall, x + sgn * half * .51, y, -.109, 2.7, 4313 + i * 71 + j * 5 + sgn);
      }
    }

    // On the west end the dark corner windows turn towards the river.
    // Long recessed stair lights divide the plain facade from the grey
    // ventilation strip. Reverse the arrangement at the opposite gable.
    for (const west of [true, false]) {
      const f = west ? localFace(0, 0, Math.PI / 2) : localFace(w, depth, -Math.PI / 2);
      const mid = (roof + first) / 2, h = roof - first;
      // A low glazed return under the vertical slot and a grilled plant
      // intake in the stone plinth. Keep the light behind the outer bars.
      const opening = west ? 10.77 : 5.43;
      windows(m.window, f, opening - 3.18, opening + 3.18, .063, 5, west ? 138 : 117, grade, 4.25, 1);
      solid(m.stone, f, [opening, 4.39, .21], [7.24, .43, .65]);
      solid(m.warm, f, [opening, 3.64, .132], [5.97, .19, .11]);
      for (const sign of [-1, 1]) {
        solid(m.stone, f, [opening + 3.33 * sign, 2.19, .14], [.42, 4.15, .54]);
        solid(m.dark, f, [opening + 1.35 * sign, 2.16, .12], [.18, 4.15, .19]);
      }
      const grille = west ? 3.28 : 11.99;
      solid(m.dark, f, [grille, 2.35, .063], [4.05, 2.42, .19]);
      for (let j = 0; j < 17; j++) {
        solid(m.grey, f, [grille - 1.87 + .235 * j, 2.35, .178], [.094, 2.36, .12]);
      }
      solid(m.wall, f, [2.61, mid, -.065], [5.22, h, .43]);
      solid(m.wall, f, [6.64, mid, -.065], [1.86, h, .43]);
      solid(m.grey, f, [8.47, mid, -.16], [1.8, h, .43]);
      solid(m.grey, f, [10.44, mid, -.16], [1.04, h, .43]);
      solid(m.band, f, [11.31, mid, -.085], [.7, h, .53]);
      windows(m.window, f, 5.22, 5.71, -.23, 1, west ? 97 : 154);
      windows(m.window, f, 9.37, 9.92, -.27, 1, west ? 118 : 113);
      windows(m.window, f, 11.66, depth, -.22, 4, west ? 273 : 321);
      reveals(m.dark, f, 11.66, depth, -.22, 0);
      solid(m.grey, f, [depth - .096, mid, -.036], [.19, h, .51]);
      for (const u of [7.71, 8.89, 10.22]) {
        solid(m.dark, f, [u, mid, .068], [.087, h, .096]);
      }
      for (let k = 0; k <= 4; k++) {
        const u = 11.66 + k * (depth - 11.66) / 4;
        m.dark.strut(f(u, first, -.071), f(u, roof, -.071), .138);
      }
      for (let i = 0; i < floors; i++) {
        const y = first + i * pitch;
        fold(m.grey, f, 11.66, depth, [[y, -.265], [y, .08], [y + .89, .08], [y + .89, -.265]]);
        fold(m.dark, f, 11.66, depth, [[y + 1.75, -.08], [y + 1.835, -.08]]);
        fold(m.dark, f, 5.22, 5.71, [[y, -.16], [y + .92, -.16]]);
        fold(m.dark, f, 9.37, 9.92, [[y, -.18], [y + 1.17, -.18]]);
        if ((i * 13 + i * i + (west ? 1 : 4)) % 9 < 3) {
          fold(m.cool, f, 5.31, 5.61, [[y + 1.23, -.19], [y + 2.31, -.19]]);
        }
        if (i % 4 === 1) fold(m.grey, f, 0, 5.22, [[y, .153], [y + .034, .153]]);
        fold(m.dark, f, 7.8, 8.89, [[y + .81, .068], [y + 2.85, .068]]);
        for (let j = 0; j < 8; j++) {
          const k = y + .94 + j * .246;
          fold(m.grey, f, 7.8, 8.88, [[k, .063], [k + .116, .158], [k + .155, .158]]);
        }
        for (const x of [12.83, 15.17]) interior(f, x, y, -.163, 2.1, i * 41 + Math.round(x * 7) + (west ? 874 : 3));
      }
    }

    // North court. Retain both full-depth returns and the surveyed
    // 13.4 m wide inset between the two stair and lift wings.
    sides(plate, (a, b, i, span) => {
      if (i > 4) return;
      const f = front(a, b), r = span / 2;
      if (i === 1 || i === 3) {
        fold(m.wall, f, -r, r, [[first, 0], [roof, 0]]);
        solid(m.grey, f, [0, (roof + first) / 2, .053], [1.87, roof - first, .13]);
        windows(m.window, f, -.593, .593, .147, 1, 382 + i);
        for (let j = 0; j < floors; j++) {
          const y = first + pitch * j;
          fold(m.dark, f, -.62, .62, [[y, .186], [y + 1.09, .186]]);
          if ((j + i) % 6 === 0) fold(m.cool, f, -.51, .51, [[y + 1.28, .179], [y + 2.71, .179]]);
        }
        return;
      }
      const centre = i === 2;
      const extent = centre ? 3.81 : 4.97;
      solid(m.grey, f, [0, 2.26, .063], [extent * 2, 4.18, .16]);
      windows(m.window, f, .23 - extent, extent - .23, .17, 6, 352 + i, grade, 4.16, 1);
      solid(m.stone, f, [0, 4.32, .69], [extent * 2 + .37, .29, 1.51]);
      solid(centre ? m.warm : m.cool, f, [0, 4.14, 1.18], [extent * 1.62, .071, .094]);
      for (let j = -2; j <= 2; j++) {
        solid(m.dark, f, [j * extent / 3, 2.19, .21], [.12, 4.07, .17]);
      }
      if (centre) {
        solid(m.stone, f, [0, -.13, 1.06], [8.55, .62, 2.18]);
        solid(m.wall, f, [0, -.214, 2.34], [8.79, .424, .41]);
        solid(m.wall, f, [0, -.277, 2.73], [9.01, .273, .39]);
      }
      const n = Math.round(span / 1.3);
      windows(m.window, f, -r, r, -.19, n, i * 37 + 8);
      for (const side of [-1, 1]) {
        const x = side * (r - .91);
        solid(m.wall, f, [x, (first + roof) / 2, -.02], [1.82, roof - first, .58]);
        const pier = side * (span - 3.64) / 6;
        solid(centre ? m.grey : m.wall, f, [pier, (first + roof) / 2, -.06], [centre ? .44 : .83, roof - first, .43]);
      }
      for (let j = 2; j < n - 1; j += 2) {
        const u = j * span / n - r;
        m.dark.strut(f(u, first, -.06), f(u, roof, -.06), .103);
      }
      for (let k = 0; k < floors; k++) {
        const y = first + k * pitch;
        fold(i === 2 ? m.grey : m.band, f, -r + 1.82, r - 1.82,
          [[y, -.24], [y, .14], [y + 1.08, .14], [y + 1.08, -.24]]);
        for (const j of [-1, 0, 1]) interior(f, j * (r - 3.25), y, -.15, 2.3, 377 + k * 47 + 3 * j + 32 * i);
      }
    });

    // Shallow green membrane, offset plant cores and two see-through
    // slatted enclosures visible against the sky in the courtyard photos.
    g.extrude({ points: plate }, roof - .13, .18, m.green.material);
    sides(plate, (a, b, i, span) => {
      const f = front(a, b);
      solid(i === 5 ? m.grey : m.wall, f, [0, roof + .52, -.036], [span, 1.04, .49]);
      solid(m.band, f, [0, parapet + .04, -.049], [span, .083, .56]);
    });
    for (const x of [10.58, 37.42]) {
      solid(m.wall, face, [x, roof + 1.6, 4.19], [8.48, 3.19, 6.18]);
      solid(m.band, face, [x, roof + 3.26, 4.19], [8.79, .22, 6.58]);
      solid(m.grey, face, [x, roof + 1.52, 7.32], [6.77, 1.83, .15]);
      for (let i = 0; i < 7; i++) {
        solid(m.dark, face, [x, roof + .78 + i * .241, 7.43], [6.88, .089, .16]);
      }
    }
    for (const [x, z] of [[3.31, 12.61], [w - 3.35, 3.81]]) {
      for (const d of [-1, 1]) {
        solid(m.grey, face, [x, roof + 3.17, z + 2.87 * d], [5.76, .27, .21]);
        solid(m.grey, face, [x + 2.76 * d, roof + 3.17, z], [.23, .27, 5.82]);
        for (const side of [-1, 1]) {
          solid(m.grey, face, [x + 2.76 * d, roof + 1.61, z + 2.87 * side], [.24, 3.22, .24]);
        }
        for (let i = 0; i < 9; i++) {
          const y = roof + 1.16 + i * .22;
          solid(m.dark, face, [x + 2.76 * d, y, z], [.106, .081, 5.72]);
          solid(m.dark, face, [x, y, z + 2.87 * d], [5.56, .081, .106]);
        }
      }
    }
    for (const batch of Object.values(m)) batch.flush();
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(yaw);
    return result;
  },
};
