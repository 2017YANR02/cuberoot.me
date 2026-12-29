import type { Mesh } from 'three';
import {
  block, length, localFace, panel, type Face, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Jiyang No. 3, west precinct. The south row has seven narrow, pale
// frames just below its ridge on the north-facing slope.
// https://www.openstreetmap.org/way/1431116176
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214329/439056
// https://m.fang.com/xiaoqu/strategy/sh/1210756796.html
// https://m.fang.com/xiaoqu/photo/sh/1210756796.html
// https://m.fang.com/esf/sh/8_1021588769.html
// Six floors, projecting drying frames, partly enclosed south balconies
// and pale yellow render over grey. Pitch estimated from nearby Lane 550.
const way = 862247352;
const rise = 2.8;
const grade = .26;
const eaves = grade + 6 * rise;
const peak = eaves + 2.438;
const signs = [-1, 1];

export const bankAF03: ShanghaiSite = {
  key: 'bankAF03', ways: [way],
  build(lots, material) {
    const [se, sw, nw, ne] = lots.get('way/' + way)!.points;
    const origin: Point = [(sw[0] + ne[0]) / 2, (sw[1] + ne[1]) / 2];
    const { g, finish, group } = block('Jiyang Three west precinct southern row', origin, lots, material);
    g.group.position.y = -1;
    const angle = Math.atan2(ne[1] - nw[1], ne[0] - nw[0]);
    const half = Math.min(length(nw, ne), length(sw, se)) / 2 - .649;
    const depth = Math.min(length(nw, sw), length(ne, se)) / 2 - .647;
    const bay = half / 2;
    const front = localFace(0, 5.521, 0), back = localFace(0, -6.744, Math.PI);
    const axes = localFace(0, 0, 0);
    const m = {
      wall: new Members(g, exteriorFinish(finish('Primrose render', 0xe6d3a2, .027, .841, .042), 'dash')),
      base: new Members(g, exteriorFinish(finish('Cement skirting', 0xa6b1ab, .032, .781, .034), 'cladding')),
      edge: new Members(g, finish('Ivory window trims', 0xe8e5da, .126, .55, .052)),
      grey: new Members(g, finish('Grey copings', 0x808c8a, .28, .587, .046)),
      roof: new Members(g, exteriorFinish(finish('Red pantiles', 0xa4513c, .032, .809, .041), 'tile')),
      dark: new Members(g, finish('Shadow gaps', 0x3d464b, .247, .583, .023)),
      glass: new Members(g, curtain(finish('Residential windows', 0x48636b, .302, .221, .007), 'apartment')),
      lit: new Members(g, curtain(finish('Lit flats', 0xb4976b, .253, .233, .689), 'apartment')),
      light: new Members(g, finish('Entry lamps', 0xffda9c, .083, .38, 1.07)),
    };
    const box = (s: Members, f: Face, x: number, y: number, d: number, w: number, h: number, t: number) =>
      panel(g, f, [w, h, t], [x, y, d], s.material);
    const sheet = (s: Members, f: Face, a: number, b: number, y: number, h: number, d = 0) =>
      s.quad(f(a, y, d), f(b, y, d), f(b, h, d), f(a, h, d));
    const ledge = (s: Members, f: Face, a: number, b: number, y: number, near: number, far: number) =>
      s.quad(f(a, y, near), f(b, y, near), f(b, y, far), f(a, y, far));
    const room = (seed: number, l: number) =>
      (seed * 31 + l * (17 + seed + 11 * l) + Math.floor(seed / 3) * 17) % 47 < 12 ? m.lit : m.glass;
    const pane = (s: Members, f: Face, a: number, b: number, y: number, h: number,
      d: number, seed: number, l: number, n: number) =>
      s.quad(f(a, h, d), f(a, y, d), f(b, y, d), f(b, h, d),
        seed * 5, l + 1, seed * 5 + n, l);

    // Wall cells end at the reveals. No backing wall covers the window
    // shader. Sills project past both jambs and turn back into the recess.
    function cell(f: Face, a: number, b: number, x: number, l: number, w: number, seed: number,
      small = false, setback = 0) {
      const y = grade + l * rise, top = y + rise;
      const lo = y + (small ? 1.169 : .784), hi = y + 2.338;
      const left = x - w / 2, right = x + w / 2;
      const coat = l === 0 ? m.base : m.wall;
      sheet(coat, f, a, left, y, top, setback);
      sheet(coat, f, right, b, y, top, setback);
      sheet(coat, f, left, right, y, lo, setback);
      sheet(coat, f, left, right, hi, top, setback);
      const inner = setback - .17;
      m.edge.quad(f(left, lo, setback), f(left, lo, inner), f(left, hi, inner), f(left, hi, setback));
      m.edge.quad(f(right, lo, inner), f(right, lo, setback), f(right, hi, setback), f(right, hi, inner));
      ledge(m.edge, f, left, right, hi, inner, setback);
      ledge(m.edge, f, left, right, lo, setback + .139, inner);
      sheet(m.edge, f, left - .072, right + .072, lo - .089, lo, setback + .139);
      pane(room(seed, l), f, left, right, lo, hi, inner, seed, l, small ? 1 : 2);
      if (!small) sheet(m.edge, f, x - .039, x + .039, lo, hi, inner + .041);
      sheet(m.edge, f, left, right, hi - .353, hi - .302, inner + .037);
    }

    function condenser(f: Face, x: number, y: number) {
      box(m.grey, f, x, y - .316, .185, .988, .082, .464);
      box(m.edge, f, x, y, .197, .857, .581, .338);
      sheet(m.dark, f, x - .363, x + .208, y - .219, y + .218, .367);
      for (let i = -2; i <= 2; i++) {
        sheet(m.grey, f, x - .37, x + .211, y + .078 * i - .014, y + .078 * i + .014, .383);
      }
    }

    // Thin projecting slabs continue under the boxed-in windows. The open
    // balconies instead have their glass at the inner face of the recess.
    function balcony(a: number, b: number, l: number, seed: number) {
      const y = grade + l * rise, h = y + rise, center = (a + b) / 2;
      const open = l > 0 && (3 * seed + 5 * l) % 13 < 2;
      const out = 1.471;
      const coat = l === 0 ? m.base : m.wall;
      const slab = y + .16;
      const curb = y + .91;
      const tint = room(seed, l);
      box(m.edge, front, center, y + .078, out / 2, b - a + .036, .164, out + .142);
      if (l === 0) box(m.base, front, center, -.038, out / 2, b - a, .598, out);
      sheet(coat, front, a, b, slab, curb, out);
      sheet(m.edge, front, a, b, curb, curb + .084, out + .018);
      for (const side of signs) {
        const x = side > 0 ? b : a;
        const p = side < 0 ? 0 : out, q = out - p;
        const turn = (s: Members, bot: number, top: number) =>
          s.quad(front(x, bot, p), front(x, bot, q), front(x, top, q), front(x, top, p));
        turn(coat, slab, curb + .084);
        if (!open) turn(tint, curb + .084, h);
      }
      if (open) {
        pane(tint, front, a, b, slab, h, -.002, seed, l, 3);
        box(m.grey, front, center, curb + .078, out, b - a, .063, .18);
        for (const x of [a, b]) {
          box(m.grey, front, x, curb + .047, out / 2, .09, .081, out);
        }
      } else {
        pane(tint, front, a, b, curb + .084, h, out, seed, l, 3);
        sheet(m.edge, front, a, b, h - .428, h - .374, out + .031);
      }
      for (const x of [a, center, b]) {
        const d = open ? .015 : out + .026;
        sheet(m.edge, front, x - .034, x + .034, open ? slab : curb, h, d);
      }
      if (l > 0 && (l + seed * 3) % 4 === 0) {
        const z = open ? .01 : out - .044;
        for (const s of signs) {
          const x = center + s * 1.07;
          m.grey.strut(front(x, h - .021, z), front(x, h - .051, 2.329), .046);
        }
        for (const d of [1.935, 2.281]) m.grey.strut(front(a, h - .048, d), front(b, h - .048, d), .041);
      }
    }

    function entrance(x: number, index: number) {
      sheet(m.base, back, x - 1.145, x + 1.145, grade, grade + rise);
      pane(m.glass, back, x - .834, x + .834, grade, grade + 2.329, .04, index + 107, 0, 2);
      for (const dx of [-.879, 0, .879]) {
        box(m.grey, back, x + dx, grade + 1.19, .069, .112, 2.38, .181);
      }
      for (const s of signs) {
        box(m.edge, back, x + s * .169, grade + 1.138, .073, .053, .652, .114);
      }
      box(m.edge, back, x, grade + 2.469, .479, 2.53, .2, 1.041);
      box(m.light, back, x, grade + 2.347, .681, 1.04, .056, .124);
      box(m.grey, back, x, .097, .268, 2.013, .327, .61);
      box(m.grey, back, x, .018, .668, 2.15, .212, .297);
      for (let l = 1; l < 6; l++) {
        cell(back, x - 1.145, x + 1.145, x, l, 1.232, index + 87);
      }
    }

    const span = half + .388;
    const ridge = (x: number) => axes(x, peak, 0);
    const tip = (x: number, z: number) => axes(x, eaves + .246, z);
    const p = tip(-span, depth), q = tip(span, depth);
    const r = tip(span, -depth), t = tip(-span, -depth);
    m.roof.quad(p, q, ridge(span), ridge(-span));
    m.roof.quad(r, t, ridge(-span), ridge(span));
    m.roof.strut(ridge(-span), ridge(span), .164);
    box(m.edge, axes, 0, eaves + .11, 0, span * 2, .276, depth * 2);
    for (const side of signs) {
      const sideFace = localFace(side * half, 0, -side * Math.PI / 2);
      m.wall.triangle(sideFace(-depth, eaves + .244), sideFace(depth, eaves + .244), sideFace(0, peak));
      for (const z of signs) {
        m.edge.strut(tip(side * span, z * depth), ridge(side * span), .133);
      }
      box(m.grey, axes, 0, eaves + .223, side * depth, 2 * span, .131, .135);
      for (let l = 0; l < 6; l++) {
        const [a, b] = side > 0 ? [-5.521, 6.744] : [-6.744, 5.521];
        const x = side * 4.882, y = grade + l * rise;
        cell(sideFace, a, b, x, l, 1.036, 124 + side, true);
        // Exposed floor bands, security grilles and bracket-mounted units
        // are prominent on the long blank west wall seen across the river.
        if (l > 0) sheet(m.grey, sideFace, a, b, y, y + .064, .016);
        if (l === 1 || l === 3 || l === (side < 0 ? 5 : 4)) {
          condenser(sideFace, x, y + .565);
        }
        if (l < 2) {
          box(m.grey, sideFace, x, y + 2.412, .158, 1.321, .071, .364);
          for (const u of [-.388, -.194, 0, .194, .388]) {
            m.grey.strut(sideFace(x + u, y + 1.111, -.013),
              sideFace(x + u, y + 2.361, -.013), .037);
          }
        }
      }
      for (const z of [-4.97, 6.27]) {
        m.grey.strut(sideFace(side * z, -.102, .046), sideFace(side * z, eaves + .009, .046), .109, 6);
      }
    }
    // Seven shallow kerbs follow the pitch below the ridge.
    // Their support runs back to the tile surface, including at both feet.
    for (let i = -3; i <= 3; i++) {
      const cx = i * bay * .486;
      const tile = (x: number, d: number, h: number) =>
        axes(cx + x, peak - d * (peak - eaves - .246) / depth + h, -d);
      const a = tile(-.793, .134, .141), b = tile(.793, .134, .141);
      const c = tile(.793, 2.937, .141), d = tile(-.793, 2.937, .141);
      m.dark.quad(a, b, c, d);
      for (const x of [-.773, .773]) {
        m.edge.strut(tile(x, .058, .095), tile(x, 3.008, .095), .218);
      }
      for (const offset of [.134, 2.937]) {
        m.edge.strut(tile(-.801, offset, .095), tile(.801, offset, .095), .2);
      }
      m.grey.strut(tile(0, .194, .166), tile(0, 2.93, .166), .072);
      for (const offset of [1.068, 2.002]) {
        m.grey.strut(tile(-.718, offset, .155), tile(.718, offset, .155), .064);
      }
    }
    box(m.base, axes, 0, -.051, -.6115, 2 * half + .11, .622, 12.313);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * bay;
      entrance(x, i);
      for (const dx of [-1.183, 1.183]) {
        const u = x + dx;
        m.edge.strut(back(u, .013, .046), back(u, eaves, .046), .113, 6);
        for (let floor = 1; floor < 6; floor++) {
          m.grey.strut(back(u, grade + floor * rise, .011),
            back(u, grade + floor * rise, .139), .154);
        }
      }
      for (const s of signs) {
        const seed = 2 * i + (s + 1) / 2;
        const bounds = (a: number, b: number): Point =>
          s > 0 ? [x + a, x + b] : [x - b, x - a];
        for (let l = 0; l < 6; l++) {
          const y = grade + rise * l;
          cell(back, ...bounds(1.145, 3.209), x + s * 2.219, l, .714, 45 + seed, true);
          cell(back, ...bounds(3.209, bay / 2), x + s * 4.997, l, 1.574, 61 + seed);
          cell(front, ...bounds(0, 2.931), x + s * 1.477, l, 1.773, seed + 29);
          balcony(...bounds(2.931, bay / 2 - .184), l, seed + 5);
          sheet(l ? m.wall : m.base, front, ...bounds(bay / 2 - .184, bay / 2), y, y + rise);
          if ((seed + 2 * l) % 5 === 1) condenser(front, x + s * 1.833, y + .38);
          if (l > 0 && (seed + l * 3) % 7 === 2) condenser(back, x + s * 5.136, y + .388);
        }
      }
      box(m.wall, front, x, eaves / 2, .064, .341, eaves, .264);
      for (let l = 0; l < 6; l++) {
        const bottom = grade + l * rise;
        if ((l + i) % 3 === 1) {
          const u = x + (i % 2 ? -1.477 : 1.477);
          box(m.grey, front, u, bottom + 2.403, .223, 2.041, .069, .521);
          for (const s of signs) {
            m.grey.strut(front(u + s * .939, bottom + 2.598, -.013),
              front(u + s * .939, bottom + 2.401, .414), .041);
          }
        }
      }
      if (i < 3) box(m.edge, front, x + bay / 2, eaves / 2, .321, .246, eaves, .661);
    }
    for (const batch of Object.values(m)) batch.flush();
    const result = group();
    for (const mesh of result.children as Mesh[]) {
      mesh.geometry.rotateY(-angle);
      mesh.geometry.computeBoundingSphere();
    }
    return result;
  },
};
