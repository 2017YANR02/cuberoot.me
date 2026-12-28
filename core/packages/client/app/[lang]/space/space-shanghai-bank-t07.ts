import { ShapeUtils, Vector2 } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  between, block, front, length, localFace, panel, planPoint, scaled, wordmark,
  type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// EBA Center T1, facing Dalian Road. TJAD called this tower A1.
// https://www.zoscape.com/article-2783-1.html
// T1 technical sheet: 99.7 m, 23 physical storeys (27 labelled), 10.3 m lobby.
// https://caomeiheqiezi.com/uploads/allimg/210115/205H14553-3.jpg
// Eighth floor plan and the J / K podium connections:
// https://caomeiheqiezi.com/uploads/allimg/210115/205H164R-4.jpg
// https://caomeiheqiezi.com/uploads/allimg/210115/205H145I-1.jpg
// North-facing facets and short east wing, seen from National Anthem Square:
// https://guangdaanshizhongxin.51cbd.com/static/picture/11.jpg
// Both towers now have offices with roof terraces, including T1's upper floors.
// https://www.shanghai.gov.cn/nw4411/20241004/5c75c920f00548f382e8751e1571a365.html
const id = 1267812602;
const lobby = 10.3, setback = 92.3, cap = 99.7, foot = -.434;
const axisWidth = 37.1;

function survey(lots: Lot, factory: MaterialFactory) {
  const kit = block('EBA Center T1', [1141, -559], lots, factory);
  const { g, finish } = kit;
  const outline = kit.outline(id), [a, b] = outline;
  if (outline.length !== 8 || Math.abs(length(a, b) - axisWidth) > .12)
    throw Error('Check the Dalian Road T1 footprint against the T2 arcade');
  const axis = localFace(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
  const point = (u: number, v: number) => planPoint(axis, u, v);
  const slab = (pts: Plan, lo: number, hi: number, color: Members) => {
    g.extrude({ points: pts.map(([u, v]) => point(u, v)) }, lo, hi - lo, color.material);
  };
  const cuboid = (u: number, v: number, w: number, d: number, lo: number, hi: number, color: Members) =>
    panel(g, axis, [w, hi - lo, d], [u, (lo + hi) / 2, v], color.material);
  const member = (name: string, hex: number, metal: number, rough: number, light = 0) =>
    new Members(g, finish(name, hex, metal, rough, light));
  const m = {
    glass: member('Cobalt unit glass', 0x49687f, .37, .24, .032),
    pale: member('Sky reflections', 0x6d889c, .32, .28, .055),
    fold: member('Mirrored corner returns', 0x31475a, .41, .26, .026),
    seam: member('Dark backpans', 0x2b4055, .24, .37),
    aluminium: member('Aluminium mullions', 0x91a6b6, .44, .34, .08),
    white: member('White reveals', 0xc6d9e3, .26, .28, .58),
    work: member('Occupied floors', 0x9db6c5, .15, .32, .496),
    warm: member('Meeting rooms', 0xf8cf96, .089, .39, .811),
    garden: member('Terrace hedges', 0x657654, .03, .9),
  };
  curtain(m.glass.material, 'laminate');
  curtain(m.pale.material, 'laminate');
  const complete = () => {
    for (const member of Object.values(m)) member.flush();
    return kit.group();
  };
  return { g, axis, point, slab, cuboid, m, complete };
}
type Site = ReturnType<typeof survey>;

// At level eight the bends are 6 and 31 metres in from the survey origin.
// Move the folds, not the glazing grid. The aperture of the central plane
// broadens towards the rim, leaving two tapering triangular reflections.
const left = (y: number) => .45 + .10 * (cap - y);
const right = (y: number) => axisWidth - .4 - .087 * (cap - y);
const depth = (u: number, y: number) => Math.max(0, (left(y) - u) * .403, (u - right(y)) * .187);
function ring(y: number, high = false): Plan {
  const north: Plan = [[0, depth(0, y)], [left(y), 0], [right(y), 0], [axisWidth, depth(axisWidth, y)]];
  const south: Plan = high ? [[axisWidth, 25]] :
    [[axisWidth, 7.2], [46.48, 7.2], [46.48, 33.47], [12.02, 33.47], [12.02, 24.95]];
  return [...north, ...south, [1.21, 24.95], [0, 17.27]];
}

function facade(site: Site) {
  const { axis, m, slab } = site;
  const occupancy = (row: number, col: number, side: number, glass: Members) => {
    const zone = Math.floor((col + row % 3) / 3);
    const n = (row * 89 + side * 53 + zone * 17 + row * zone * 7 + side * row * 2) % 47;
    if (n < 2) return m.warm;
    if (n < 6) return m.work;
    if (n < 10) return m.pale;
    return glass;
  };
  const pane = (u: number, y: number) => axis(u, y, depth(u, y));
  const uv = ([u, y]: Point): Point => [u * 25 / axisWidth, (y - lobby) / 4.1];
  // Split the glass at the actual fold: a single twisted quad would round
  // the notch off in silhouette and break the diagonal metal bead.
  const cut = (bay: Plan, line: (y: number) => number, keep: number): Plan => {
    const ans: Plan = [];
    bay.forEach((p, i) => {
      const q = bay[(i + 1) % bay.length];
      const dp = (p[0] - line(p[1])) * keep, dq = (q[0] - line(q[1])) * keep;
      if (dp >= 0) ans.push(p);
      if (dp * dq < 0) ans.push(between(p, q, dp / (dp - dq)));
    });
    return ans;
  };
  const northStrip = (lo: number, hi: number, row: number, solid?: Members) => {
    const n = solid ? 1 : 25;
    for (let j = 0; j < n; j++) {
      const p = axisWidth * j / n, q = axisWidth * (j + 1) / n;
      const bay: Plan = [[p, lo], [p, hi], [q, hi], [q, lo]];
      const pieces = [cut(bay, left, -1), cut(cut(bay, left, 1), right, -1), cut(bay, right, 1)];
      pieces.forEach((part, i) => {
        const base = i === 1 ? m.pale : m.fold;
        const finish = solid ?? occupancy(row, j, 0, base);
        for (let k = 2; k < part.length; k++)
          finish.triangle(pane(...part[0]), pane(...part[k - 1]), pane(...part[k]),
            ...uv(part[0]), ...uv(part[k - 1]), ...uv(part[k]));
      });
    }
  };
  for (let i = 0; i <= 20; i++) {
    const lo = lobby + 4.1 * i;
    northStrip(lo, lo + .82, i, m.fold);
    northStrip(lo + .82, lo + 4.1, i);
    if (i % 4 === 0) m.seam.strut(pane(left(lo) + .07, lo), pane(right(lo) - .07, lo), .116);
  }
  northStrip(96.4, cap, 21, m.fold);
  for (const fold of [left, right])
    m.aluminium.strut(pane(fold(lobby), lobby), pane(fold(cap), cap), .224);
  for (let i = 0; i <= 25; i++) {
    const x = i * axisWidth / 25;
    const turn = x < axisWidth / 2 ? cap - (x - .45) / .1 : cap - (axisWidth - x - .4) / .087;
    const path = [pane(x, lobby)];
    if (turn > lobby && turn < cap) path.push(pane(x, turn));
    path.push(pane(x, cap));
    (i % 4 ? m.seam : m.aluminium).chain(path, i % 4 ? .111 : .158);
  }
  const skin = (high: boolean) => {
    const start = high ? setback : lobby, end = high ? cap : setback;
    const bottom = ring(start, high), top = ring(end, high);
    for (let edge = 3; edge < bottom.length; edge++) {
      const next = (edge + 1) % bottom.length;
      const n = Math.round(length(bottom[edge], bottom[next]) / 1.52);
      const at = (s: number, y: number) => {
        const t = (y - start) / (end - start);
        const p = between(bottom[edge], top[edge], t), q = between(bottom[next], top[next], t);
        const [u, v] = between(p, q, s);
        return axis(u, y, v);
      };
      const pane = (c: Members, u: number, v: number, y: number, h: number) =>
        c.quad(at(u, y), at(u, h), at(v, h), at(v, y),
          36 * edge + u * n, (y - lobby) / 4.1, 36 * edge + v * n, (h - lobby) / 4.1);
      for (let j = 0; j < n; j++) {
        const material = j % 4 === 0 ? m.aluminium : m.seam;
        material.strut(at(j / n, start), at(j / n, end), j % 4 ? .096 : .167);
      }
      for (let i = 0; i < (high ? 1 : 20); i++) {
        const lo = start + i * 4.1;
        pane(edge === 4 || edge === 7 ? m.seam : m.fold, 0, 1, lo, lo + .82);
        if (i % 5 === 2) m.seam.strut(at(.02, lo + .806), at(.98, lo + .806), .101);
        for (let j = 0; j < n; j++) {
          const glass = (j % 6 === 1 || edge === 9) ? m.fold : m.glass;
          pane(occupancy(high ? 20 : i, j, edge, glass), j / n, (j + 1) / n, lo + .82, lo + 4.1);
        }
      }
      if (high) pane(m.fold, 0, 1, 96.4, cap);
      (edge % 3 ? m.aluminium : m.white).strut(at(.017, end - .114), at(.983, end - .114), .139);
    }
  };
  skin(false);
  skin(true);
  slab(scaled(ring(setback), 1.004, [22, 17]), setback - .164, setback, m.aluminium);
  slab(scaled(ring(cap, true), 1.004, [20, 14]), cap - .123, cap, m.seam);
  for (const y of [96.4, cap - .069]) {
    const pts = ring(y, true);
    for (let i = 0; i < 3; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      const end = .05 / length(a, b), [u, v] = between(a, b, end), [p, q] = between(a, b, 1 - end);
      m.white.strut(axis(u, y, v), axis(p, y, q), .127);
    }
  }
}

// Two echelons of office terraces. Set the lift overruns behind the taller
// glazed edge and leave the south and east walkways open to the river.
function terraces({ cuboid, axis, m }: Site) {
  for (const [u, v, w, d, h] of [[12, 12.5, 8.6, 9.6, 2.01], [23.6, 12.5, 11, 8.4, 2.31]]) {
    cuboid(u, v, w, d, cap - .04, cap + h, m.aluminium);
    cuboid(u, v, w + .34, d + .31, cap + h - .034, cap + h + .176, m.fold);
    for (let i = 0; i < 6; i++) {
      cuboid(u, v + d / 2, w - .82, .154, cap + .36 + i * .231, cap + .47 + i * .231, m.seam);
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = 10.3 + 3.54 * i;
    cuboid(x, 20, 3.1, 2.7, cap - .051, cap + .75, m.fold);
    for (let j = 0; j < 6; j++)
      cuboid(x - 1.22 + j * .486, 20, .168, 2.56, cap + .725, cap + .916, m.aluminium);
  }
  const edge: Plan = [[37, 7.48], [46.2, 7.48], [46.2, 33.2], [12.3, 33.2], [12.3, 24.9]];
  for (let i = 0; i + 1 < edge.length; i++) {
    const a = edge[i], b = edge[i + 1], w = length(a, b);
    const f = (s: number, y: number) => {
      const [x, z] = between(a, b, s);
      return axis(x, y, z);
    };
    m.fold.quad(f(0, setback - .02), f(0, 93.36), f(1, 93.36), f(1, setback - .02));
    m.white.strut(f(.006, 93.37), f(.994, 93.37), .085);
    const n = Math.round(w / 1.65);
    for (let j = 0; j < n; j++) m.seam.strut(f(j / n, 92.27), f(j / n, 93.39), .062);
  }
  for (const [u, v, w, d] of [[18.1, 31.8, 8, 1.23], [31, 31.8, 9.4, 1.21], [44.5, 20, 1.17, 12.1]]) {
    cuboid(u, v, w, d, 92.255, 92.81, m.aluminium);
    cuboid(u, v, w - .16, d - .13, 92.69, 93.149, m.garden);
  }
}

function foyer({ g, axis, point, m, slab, cuboid }: Site, font: Font) {
  const base = scaled(ring(lobby), .956, [22, 17]);
  slab(scaled(base, 1.03, [22, 17]), foot, .123, m.seam);
  slab(scaled(ring(lobby), 1.012, [22, 17]), 10.057, lobby + .015, m.aluminium);
  base.forEach((a, i) => {
    const b = base[(i + 1) % base.length], n = Math.round(length(a, b) / 1.62);
    const f = (s: number, y: number) => {
      const [u, v] = between(a, b, s);
      return axis(u, y, v);
    };
    for (let j = 0; j < n; j++) {
      const u = j / n, v = (j + 1) / n;
      const glass = j % 4 ? m.fold : m.work;
      glass.quad(f(u, .087), f(u, 10.15), f(v, 10.15), f(v, .087));
      m.aluminium.strut(f(u, .096), f(u, 10.12), j % 4 ? .126 : .238);
    }
    for (const y of [1.043, 4.368, 7.73])
      m.seam.strut(f(.015, y), f(.985, y), .151);
  });
  const south = front(point(...base[6]), point(...base[7]));
  panel(g, south, [15.63, .383, 4.69], [0, 4.075, 2.091], m.fold.material);
  panel(g, south, [15.738, .142, .122], [0, 4.082, 4.431], m.white.material);
  panel(g, south, [8.65, 3.951, .515], [0, 2.037, .199], m.seam.material);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 2.064;
    panel(g, south, [1.986, 3.421, .115], [x, 1.903, .476], m.work.material);
    panel(g, south, [1.935, .105, .079], [x, 1.114, .546], m.white.material);
    panel(g, south, [.088, .815, .138], [x + (i % 2 ? -.79 : .79), 1.283, .592], m.aluminium.material);
  }
  for (const s of [-1, 1]) {
    panel(g, south, [.61, 4.427, .59], [s * 6.914, 1.801, 3.93], m.aluminium.material);
    for (let i = 0; i < 5; i++)
      panel(g, south, [.163, .092, 2.803], [s * (.717 + i * 1.295), 3.868, 2.161], m.warm.material);
  }
  // Brushed-metal portal carrying just the verified tower number.
  panel(g, south, [3.32, 1.824, .342], [0, 5.312, .079], m.seam.material);
  wordmark(g, south, font, 'T1', [0, 5.32, .251], 2.36, 1.246, m.white.material, { depth: .104 });
  for (const u of [1.37, 7.93, 21.4])
    cuboid(u, 2.68, .562, .563, foot + .03, 10.069, m.aluminium);
}

// J has an open colonnade and a glazed upper level. The link to K meets
// the T2 model on the survey axis at u=60, v=-28..-17. Leave this end
// uncapped so neither model doubles the other one's cut plane.
function gallery({ axis, m, cuboid }: Site) {
  const arcade: Plan = [
    [24.1, -23.52], [30.38, -28], [60, -28], [60, -17], [50.1, -17],
    [50.1, 1.32], [56.63, 14.38], [56.63, 25.85], [48.97, 33.42],
    [44.9, 33.42], [44.9, 8.26], [24.1, 7.91],
  ];
  // Omit the closing face at the common grid. The supporting decks have
  // independent upper and lower returns and no hidden end cap.
  const triangles = ShapeUtils.triangulateShape(arcade.map(([u, v]) => new Vector2(u, v)), []);
  const deck = (lo: number, hi: number, member: Members) => {
    const at = (i: number, y: number) => axis(arcade[i][0], y, arcade[i][1]);
    for (const [a, b, c] of triangles) {
      member.triangle(at(a, lo), at(b, lo), at(c, lo));
      member.triangle(at(a, hi), at(c, hi), at(b, hi));
    }
    for (let i = 0; i < arcade.length; i++) {
      if (i === 2) continue;
      const j = (i + 1) % arcade.length;
      member.quad(at(i, lo), at(i, hi), at(j, hi), at(j, lo));
    }
  };
  deck(5.2, 5.66, m.seam);
  deck(9.887, 10.3, m.aluminium);
  arcade.forEach((a, i) => {
    if (i === 2) return;
    const b = arcade[(i + 1) % arcade.length];
    const f = (s: number, y: number) => {
      const [u, v] = between(a, b, s);
      return axis(u, y, v);
    };
    const n = Math.round(length(a, b) / 1.512);
    for (let j = 0; j < n; j++) {
      const u = j / n, v = (j + 1) / n;
      const glass = (j + i) % 7 === 2 ? m.work : m.fold;
      glass.quad(f(u, 5.66), f(u, 9.887), f(v, 9.887), f(v, 5.66));
      if (i !== 3 || j) m.aluminium.strut(f(u, 5.48), f(u, 10.041), .114);
    }
    m.white.strut(f(.009, 5.39), f(.991, 5.39), .088);
    m.seam.strut(f(.014, 8.9), f(.986, 8.9), .107);
  });
  for (const [u, v] of [[26.4, -21.3], [26.4, -10.4], [26.4, -.54], [37.8, -25.9], [47.3, -25.9],
    [56.4, -25.9], [56.4, -19.1], [47.2, -13.24], [47.2, -3.34], [49.3, 6.67], [54.53, 15.7],
    [54.53, 24.36], [48.43, 30.95]]) {
    m.aluminium.strut(axis(u, foot, v), axis(u, 5.306, v), .716, 10);
    cuboid(u, v, .928, .926, foot - .023, .284, m.seam);
    cuboid(u, v, .916, .918, 4.888, 5.369, m.fold);
  }
  for (const [x, z, w, d] of [[31, -25.2, 6.08, 1.74], [45, -25.2, 13.53, 1.74], [54.54, 20.2, 1.23, 7.26]]) {
    cuboid(x, z, w, d, 10.254, 10.72, m.fold);
    cuboid(x, z, w - .14, d - .16, 10.63, 11.18, m.garden);
  }
}

export const bankT07: ShanghaiSite = {
  key: 'bankT07',
  ways: [id],
  build(lots, factory, font) {
    const site = survey(lots, factory);
    foyer(site, font);
    gallery(site);
    facade(site);
    terraces(site);
    return site.complete();
  },
};
