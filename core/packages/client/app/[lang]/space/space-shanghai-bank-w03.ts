import type { Mesh } from 'three';
import {
  block, length, localFace, panel, type Face, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Lane 579, Yaohua Road. The estate map places four stairs (15–18)
// in the northern red-roofed row. Use the survey for width and bearing,
// aerial imagery for the four roof projections and estate photos for the
// balustrades and bow windows. The 2.8 m storey is a local estimate.
// https://m.fang.com/xiaoqu/strategy/sh/1210019583.html
// https://www.openstreetmap.org/way/862246840
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214319/439055
const way = 862246840;
const rise = 2.8;
const grade = .26;
const eaves = grade + 6 * rise;
const peak = eaves + 2.69;
const signs = [-1, 1];

export const bankW03: ShanghaiSite = {
  key: 'bankW03', ways: [way],
  build(lots, material) {
    const [sw, nw, ne, se] = lots.get('way/' + way)!.points;
    const origin: Point = [(sw[0] + ne[0]) / 2, (sw[1] + ne[1]) / 2];
    const { g, finish, group } = block('New Century Garden north terrace', origin, lots, material);
    g.group.position.y = -1;
    const angle = Math.atan2(ne[1] - nw[1], ne[0] - nw[0]);
    const half = Math.min(length(nw, ne), length(sw, se)) / 2 - .751;
    const depth = Math.min(length(nw, sw), length(ne, se)) / 2 - .451;
    const bay = half / 2;
    const front = localFace(0, 5.09, 0), back = localFace(0, -5.43, Math.PI);
    const axes = localFace(0, 0, 0);
    const m = {
      wall: new Members(g, exteriorFinish(finish('Peach render', 0xe3cea9, .027, .841, .042), 'dash')),
      base: new Members(g, exteriorFinish(finish('Dusty rose base course', 0xad9081, .032, .781, .034), 'cladding')),
      edge: new Members(g, finish('Ivory window trims', 0xe8e5da, .126, .55, .052)),
      grey: new Members(g, finish('Grey copings', 0x8d9897, .28, .587, .046)),
      roof: new Members(g, exteriorFinish(finish('Red pantiles', 0xb45b41, .032, .809, .041), 'tile')),
      dark: new Members(g, finish('Shadow gaps', 0x374442, .247, .583, .023)),
      glass: new Members(g, curtain(finish('Residential windows', 0x426070, .302, .221, .007), 'apartment')),
      lit: new Members(g, curtain(finish('Lit flats', 0xa18b6c, .253, .233, .731), 'apartment')),
      light: new Members(g, finish('Entry lamps', 0xffe2ae, .083, .38, 1.07)),
    };
    const box = (s: Members, f: Face, x: number, y: number, d: number, w: number, h: number, t: number) =>
      panel(g, f, [w, h, t], [x, y, d], s.material);
    const sheet = (s: Members, f: Face, a: number, b: number, y: number, h: number, d = 0) =>
      s.quad(f(a, y, d), f(b, y, d), f(b, h, d), f(a, h, d));
    const ledge = (s: Members, f: Face, a: number, b: number, y: number, near: number, far: number) =>
      s.quad(f(a, y, near), f(b, y, near), f(b, y, far), f(a, y, far));
    const room = (seed: number, l: number) =>
      (seed * 23 + l * (19 + seed + 13 * l) + Math.floor(seed / 2) * 29) % 47 < 12 ? m.lit : m.glass;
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

    // The end loggias bend around the gable. Each glazing strip and its
    // balustrade use the same turning points so the end seams stay closed.
    function loggia(x: number, w: number, l: number, seed: number, curved: boolean) {
      const y = grade + l * rise, h = y + rise, a = x - w / 2, b = x + w / 2;
      const path: Point[] = curved
        ? [[a,0], [a,.811], [a+.217,1.289], [x-.526,1.592], [x+.526,1.592],
          [b-.217,1.289], [b,.811], [b,0]]
        : [[a,0], [a,1.83], [b,1.83], [b,0]];
      const at = (i: number, v: number) => front(path[i][0], v, path[i][1]);
      const mat = room(seed, l);
      for (let j = 1; j < path.length; j++) {
        const draw = (s: Members, lo: number, hi: number, panes = 1) =>
          s.quad(at(j - 1, hi), at(j - 1, lo), at(j, lo), at(j, hi),
            seed * 5 + j - 1, l + 1, seed * 5 + j - 1 + panes, l);
        if (l === 0) draw(m.grey, -.17, y);
        draw(m.edge, y, y + .162);
        draw(l === 0 ? m.base : m.wall, y + .162, y + .922);
        draw(mat, y + .922, h - .155, !curved && j === 2 ? 4 : 1);
        draw(m.edge, h - .155, h);
        if (j > 1) m.edge.strut(at(j - 1, y + .883), at(j - 1, h - .133), .082);
      }
      if (!curved) {
        for (const u of [-.25, 0, .25]) {
          sheet(m.edge, front, x + u * w - .039, x + u * w + .039, y + .912, h - .13, 1.866);
        }
        sheet(m.edge, front, a, b, h - .499, h - .441, 1.861);
        // Recesses between the turned balusters below each sun room.
        for (let j = -3; j <= 3; j++) {
          const u = x + .317 * j;
          sheet(m.dark, front, u - .078, u + .078, y + .293, y + .821, 1.853);
        }
        box(m.edge, front, x, y + .919, 1.869, w + .142, .108, .237);
      }
    }

    function stairs(x: number, index: number) {
      const left = x - 1.69, right = x + 1.69, d = 1.142;
      box(m.grey, back, x, -.047, d / 2, 3.404, .614, d + .033);
      for (const s of signs) {
        const u = x + 1.69 * s;
        m.wall.quad(back(u, grade, s < 0 ? 0 : d), back(u, grade, s < 0 ? d : 0),
          back(u, eaves, s < 0 ? d : 0), back(u, eaves, s < 0 ? 0 : d));
      }
      sheet(m.base, back, left, right, grade, grade + rise, d);
      pane(m.glass, back, x - .92, x + .92, grade, grade + 2.336, d + .046, index + 109, 0, 2);
      for (const offset of [-.98, 0, .98]) box(m.grey, back, x + offset, grade + 1.178, d + .067, .122, 2.356, .18);
      for (const s of signs) box(m.edge, back, x + s * .132, grade + 1.13, d + .081, .049, .613, .081);
      box(m.edge, back, x, grade + 2.522, d + .312, 2.97, .269, .866);
      box(m.light, back, x, grade + 2.373, d + .477, 1.14, .042, .089);
      box(m.grey, back, x, .128, d + .329, 2.496, .264, .763);
      box(m.grey, back, x, .052, d + .858, 2.665, .152, .362);
      for (let l = 1; l < 6; l++) cell(back, left, right, x, l, 1.363, index + 73, false, d);
      box(m.edge, back, x, eaves - .118, d + .027, 3.607, .242, .208);
    }

    // A long hipped roof, interrupted by the four north-facing stair bays.
    // The shorter gable pitches die into the main roof without crossing its ridge.
    function roof() {
      const extent = half + .486, r = extent - 5.856;
      const sloping = (x: number, z: number) => axes(x, eaves + .227, z);
      const west = axes(-r, peak, 0), east = axes(r, peak, 0);
      const a = sloping(-extent, depth), b = sloping(extent, depth);
      const c = sloping(extent, -depth), d = sloping(-extent, -depth);
      m.roof.quad(a, b, east, west);
      m.roof.quad(c, d, west, east);
      m.roof.triangle(b, c, east);
      m.roof.triangle(d, a, west);
      for (const [p, q] of [[west, east], [a, west], [d, west], [b, east], [c, east]]) m.roof.strut(p, q, .175);
      box(m.edge, axes, 0, eaves + .105, 0, 2 * extent, .247, 2 * depth);
      for (const s of signs) {
        box(m.grey, axes, 0, eaves + .207, s * depth, 2 * extent, .136, .117);
      }
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * bay;
        const z = depth - 5.43 + .082;
        const p = back(x - 2.138, eaves + .225, z);
        const q = back(x + 2.138, eaves + .225, z);
        const v = back(x, eaves + 1.431, z);
        const t = back(x, eaves + 1.431, -1.772);
        m.edge.triangle(p, q, v);
        m.roof.triangle(p, v, t);
        m.roof.triangle(v, q, t);
        m.roof.strut(v, t, .14);
        m.roof.strut(p, v, .136);
        m.roof.strut(v, q, .136);
        for (const side of signs) {
          const u = x + side * 3.77, dz = i % 2 ? 1.27 : -1.26;
          box(m.wall, axes, u, peak - .188, dz, .593, 1.036, .536);
          box(m.dark, axes, u, peak + .39, dz, .49, .146, .431);
          box(m.grey, axes, u, peak + .498, dz, .726, .112, .688);
        }
      }
    }

    box(m.grey, axes, 0, -.045, -.17, 2 * half + .143, .61, 10.642);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * bay;
      stairs(x, i);
      for (let l = 0; l < 6; l++) {
        const y = grade + rise * l;
        sheet(l ? m.wall : m.base, front, x - .307, x + .307, y, y + rise);
        for (const s of signs) {
          const seed = i * 2 + (s + 1) / 2 + 34;
          loggia(x + 2.287 * s, 3.96, l, seed, false);
          const bounds = (a: number, b: number): Point =>
            s === 1 ? [x + a, x + b] : [x - b, x - a];
          if ((i === 0 && s < 0) || (i === 3 && s > 0)) {
            const w = bay / 2 - 4.592;
            sheet(l ? m.wall : m.base, front, ...bounds(4.267, 4.592), y, y + rise);
            loggia(x + (4.592 + w / 2) * s, w, l, seed + 19, true);
          } else {
            cell(front, ...bounds(4.267, bay / 2), x + 6.28 * s, l, 1.954, seed + 19);
            if (l && (seed + 2 * l) % 5 === 1) condenser(front, x + 6.28 * s, y + .383);
          }
          cell(back, ...bounds(1.69, 4.04), x + 2.854 * s, l, .789, seed + 44, true);
          cell(back, ...bounds(4.04, bay / 2), x + 5.92 * s, l, 1.761, seed + 65);
          if (l && (seed * 3 + l) % 4 === 0) condenser(back, x + 5.92 * s, y + .383);
        }
      }
      for (const s of signs) {
        const u = x + s * 5.138, d = depth - 5.09 + .104;
        const p = front(u - 1.171, eaves + .107, d), q = front(u + 1.171, eaves + .107, d);
        const v = front(u, eaves + .782, d), apex = front(u, eaves + .782, .42);
        m.edge.triangle(p, q, v);
        m.roof.triangle(p, v, apex);
        m.roof.triangle(v, q, apex);
        m.edge.strut(p, v, .154);
        m.edge.strut(v, q, .154);
        box(m.edge, front, u, eaves + .017, (d + 1.1) / 2, 2.482, .224, d - 1.05);
      }
    }
    for (const s of signs) {
      const end = localFace(s * half, -.17, -s * Math.PI / 2);
      for (let l = 0; l < 6; l++) cell(end, -5.26, 5.26, .37 * s, l, 1.53, s + 155);
      for (const x of [-4.19, 4.32]) m.grey.strut(end(x, .107, .056), end(x, eaves, .056), .141, 6);
    }
    roof();
    for (const batch of Object.values(m)) batch.flush();
    const result = group();
    for (const mesh of result.children as Mesh[]) {
      mesh.geometry.rotateY(-angle);
      mesh.geometry.computeBoundingSphere();
    }
    return result;
  },
};
