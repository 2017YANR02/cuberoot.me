import { DoubleSide } from 'three';
import { between, block, front, length, panel, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// 航汇大厦, 600 Yunjin Road. The 4–13F plan shows a continuous bow with
// two office wings, not two towers. The lobby signage reads AIR CENTER.
// https://www.hanghuidasha.com.cn/static/picture/44.jpg  typical floor
// https://www.hanghuidasha.com.cn/static/picture/11.jpg  south at dusk
// https://www.zucbd.com/xuhui/binjiang/hanghui.html  atrium, north wall
// https://www.hanghuidasha.cn/images/0loupantu/3.jpg  entrance fittings
// Roof extents checked against Esri World Imagery, z19/439022/214336.
// Heights and the sections of both curved roofs are photographic estimates.
const way = 745536116;
const lobby = 6.4, pitch = 4.05, floors = 14;
const roof = lobby + floors * pitch, crown = roof + 5.35;
const bays = 13, joint = 7, divisions = 9;

// Interpolate through the three surveyed northern points. The inner arc
// and the two raked ends give a typical plate of approximately 3,100 m².
function bow(w: Point, mid: Point, e: Point, t: number): Point {
  const [x, z] = between(w, e, t);
  const [cx, cz] = between(w, e, .5);
  const d = 4 * t * (1 - t);
  return [x + (mid[0] - cx) * d, z + (mid[1] - cz) * d];
}

function layout(footprint: Plan) {
  const [e, n, w, west, elbow, turn, sw, se, corner, bend, east] = footprint;
  const scale = 24.6 / length(w, e);
  const centre: Point = [n[0] + (w[1] - e[1]) * scale, n[1] + (e[0] - w[0]) * scale];
  const north: Plan = [], south: Plan = [], apron: Plan = [];
  for (let i = 0; i <= bays; i++) {
    north.push(bow(w, n, e, i / bays));
    south.push(bow(between(w, west, .96), centre, between(e, east, .855), i / bays));
    apron.push(i <= 2 ? between(west, elbow, i / 2)
      : i <= joint ? between(elbow, corner, (i - 2) / (joint - 2))
      : i <= 10 ? between(corner, bend, (i - joint) / (10 - joint))
      : between(bend, east, (i - 10) / (bays - 10)));
  }
  return { north, south, apron, podium: [elbow, corner, se, sw, turn] };
}

function finishes(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  const silver = exteriorFinish(finish('Silver curtain rails', 0xbfc5c8, .45, .34, .064), 'aluminium');
  const shell = exteriorFinish(finish('Simulator hall panels', 0xd4d0c5, .24, .58, .042), 'cladding');
  const glass = architecturalGlass(finish('Atrium and crown glass', 0x82acbd, .24, .14, .012));
  const windows = curtain(finish('Recessed office bays', 0x46677b, .39, .22, .003), 'laminate');
  const shade = finish('Blinds', 0x8c918f, .19, .68, .11);
  const warm = finish('Lobby and task lighting', 0xffcc8e, .09, .34, 1.38);
  const cool = finish('Office luminaires', 0xd4e5ec, .08, .32, .87);
  for (const m of [shade, warm, cool, silver]) m.side = DoubleSide;
  return {
    frame: new Members(g, silver), shell: new Members(g, shell), glass: new Members(g, glass),
    office: new Members(g, windows), blind: new Members(g, shade),
    black: new Members(g, finish('Graphite mullions', 0x222d36, .37, .39, .024)),
    zinc: new Members(g, finish('Steel soffits', 0x6b7880, .51, .36, .044)),
    warm: new Members(g, warm), cool: new Members(g, cool),
  };
}
type Palette = ReturnType<typeof finishes>;
type Site = ReturnType<typeof block>;

// Open-backed fascia with a real top return and a shadowed underside.
function rail(m: Palette, f: Face, half: number, y: number, h: number, depth: number, dark = false) {
  const lo = y - h / 2, hi = y + h / 2;
  const a = f(-half, lo, depth), b = f(half, lo, depth);
  const c = f(half, hi, depth), d = f(-half, hi, depth);
  (dark ? m.black : m.frame).quad(a, b, c, d);
  m.zinc.quad(d, c, f(half, hi, -.04), f(-half, hi, -.04));
  m.black.quad(b, a, f(-half, lo, -.04), f(half, lo, -.04));
}

function elevation(m: Palette, a: Point, b: Point, bay: number, end = false) {
  const f = front(a, b), w = length(a, b), half = w / 2;
  const panes = end ? 13 : 5, u = bay * 5;
  // One unit per pane and per storey, with a continuous offset between bays.
  // The office shader groups neighbouring panes into occupied suites.
  m.office.quad(f(half, lobby), f(half, roof), f(-half, roof), f(-half, lobby),
    u, 0, u + panes, floors);
  const projection = end ? .14 : .72;
  const skin = end ? .112 : .16;
  m.glass.quad(f(-half, lobby, skin), f(half, lobby, skin), f(half, roof, skin), f(-half, roof, skin));
  for (let i = 0; i <= floors; i++) {
    const y = lobby + i * pitch;
    rail(m, f, half, y, end ? .29 : .82, projection, end);
    if (!i) continue;
    // A few lowered shades and recessed ceiling strips just inside the
    // outer glass. Offset the ends and break up long illuminated runs.
    const seed = (bay * 37 + i * 17 + i * bay * 3) % 47;
    const unit = w / panes;
    const left = -half + unit * (seed % (panes - 1)) + .08;
    const right = left + unit * (seed % 3 ? 1 : 2) - .16;
    if (seed < 11) {
      const top = y - .43, bottom = top - .53 - (seed % 6) * .23;
      m.blind.quad(f(left, bottom, .034), f(right, bottom, .034),
        f(right, top, .034), f(left, top, .034));
    } else if (seed > 28) {
      const top = y - .69;
      (seed < 37 ? m.cool : m.warm).quad(f(left, top - .082, .059), f(right, top - .082, .059),
        f(right, top, .059), f(left, top, .059));
    }
  }
  m.glass.quad(f(-half, roof, .09), f(half, roof, .09), f(half, crown, .09), f(-half, crown, .09));
  for (let k = 1; k < panes; k++) {
    const x = -half + w * k / panes;
    m.black.strut(f(x, lobby, .083), f(x, crown, .083), .096);
  }
  for (const y of [roof + 1.33, crown - .81, crown]) {
    const w = y === crown ? .28 : .12;
    m.zinc.strut(f(-half, y, .13), f(half, y, .13), w);
  }
  if (!end) {
    // The crown frame is open behind the glass. Diagonals land on the
    // roof slab, avoiding a solid extra storey at the skyline.
    m.zinc.strut(f(half, crown - .22, -.16), f(half, roof + .13, -2.7), .18);
    m.frame.strut(f(half, lobby - .38, .36), f(half, crown, .36), .69);
  }
}

function plant(site: Site, m: Palette, north: Plan, south: Plan) {
  site.g.extrude({ points: [...north, ...south.slice().reverse()] }, roof - .35, .56, m.zinc.material);
  for (let i = 1; i < bays - 1; i++) {
    const f = front(north[i], north[i + 1]);
    if (i < 7) {
      // The dark western roof field breaks into narrow tilted rows.
      for (let row = 0; row < 6; row++) {
        const z = -4 - row * 2.33;
        m.black.quad(f(-4.58, roof + .58, z), f(4.58, roof + .58, z),
          f(4.58, roof + .29, z - 2.16), f(-4.58, roof + .29, z - 2.16));
        m.zinc.strut(f(-4.58, roof + .57, z), f(4.58, roof + .57, z), .083);
      }
    } else if (i < 11) {
      for (const z of [-6.1, -13.3]) {
        panel(site.g, f, [6.9, 1.53, 5.4], [0, roof + .94, z], m.shell.material);
        panel(site.g, f, [6.15, .16, 4.61], [0, roof + 1.76, z], m.black.material);
        for (let k = -2; k <= 2; k++) {
          m.zinc.strut(f(k * 1.19, roof + 1.89, z - 2.36), f(k * 1.19, roof + 1.89, z + 2.36), .13);
        }
      }
    } else {
      panel(site.g, f, [6.9, 2.83, 12.2], [0, roof + 1.6, -11], m.shell.material);
    }
  }
}

// Southern glass roofs. The high western scoop lands on the simulator hall,
// the low eastern one rolls out over the entrance. Each rib is tangent to
// the vertical office face above and horizontal at its landing.
function scoop(m: Palette, south: Plan, apron: Plan, first: number, last: number, low: number) {
  const rise = 4 * pitch;
  const rib = (i: number, j: number, offset = 0): Vec3 => {
    const a = j * Math.PI / (2 * divisions);
    const width = length(south[i], apron[i]);
    const [x, z] = between(south[i], apron[i], 1 - Math.cos(a) * (1 - offset / width));
    return [x, low + rise - (rise - offset) * Math.sin(a), z];
  };
  for (let i = first; i <= last; i++) {
    if (i === 0 || i === bays) {
      const [x, z] = south[i], [u, v] = apron[i];
      m.glass.quad([x, .2, z], [u, .2, v], [u, low, v], [x, low, z]);
      m.zinc.strut([u, .2, v], [u, low, v], .25);
    }
    for (let j = 0; j < divisions; j++) {
      const a = rib(i, j), b = rib(i, j + 1);
      m.frame.strut(rib(i, j, .51), rib(i, j + 1, .51), .38, 4, .82);
      if (i < last) {
        const c = rib(i + 1, j + 1), d = rib(i + 1, j);
        m.glass.quad(a, b, c, d);
        m.frame.strut(rib(i, j + 1, .38), rib(i + 1, j + 1, .38), .48, 4, .36);
        m.black.strut(b, c, .093);
      }
      if (i === 0 || i === bays) {
        const [x, z] = south[i];
        if (j) m.glass.quad(a, b, [x, b[1], z], [x, a[1], z]);
        else m.glass.triangle(a, b, [x, b[1], z]);
      }
    }
  }
  return rib;
}

function simulator(site: Site, m: Palette, podium: Plan, height: number) {
  const [elbow, corner, se, sw, turn] = podium;
  site.g.extrude({ points: podium }, .14, height - 1.41, m.shell.material);
  // Faceted metal cladding and low service glazing under the broad roof.
  for (const [a, b] of [[corner, se], [se, sw], [sw, turn], [turn, elbow]]) {
    const f = front(a, b), span = length(a, b);
    const n = Math.round(span / 2.5);
    for (let i = 1; i < n; i++) {
      const x = span * (i / n - .5);
      m.zinc.strut(f(x, .22, .013), f(x, height - 1.24, .013), .043);
    }
    rail(m, f, span / 2, height - 1.01, .61, .36);
    if (span < 18) continue;
    m.office.quad(f(7.6, 1.54, .055), f(7.6, 4.42, .055),
      f(-7.6, 4.42, .055), f(-7.6, 1.54, .055), 135, 0, 143, 1);
    rail(m, f, 7.86, 4.46, .21, .49, true);
  }
  // A shallow continuation of the scoop, narrowing along the two returns.
  const point = (i: number, j: number): Vec3 => {
    const v = j / 12;
    const left = j < 4 ? between(elbow, turn, j / 4) : between(turn, sw, (j - 4) / 8);
    const [x, z] = between(left, between(corner, se, v), i / 5);
    return [x, height - v * .81, z];
  };
  for (let i = 0; i <= 5; i++) {
    for (let j = 0; j < 12; j++) {
      const a = point(i, j), b = point(i, j + 1);
      m.frame.strut(a, b, .39);
      if (i < 5) {
        const c = point(i + 1, j + 1), d = point(i + 1, j);
        m.black.quad(a, b, c, d);
        m.zinc.strut(b, c, .48);
        m.glass.quad([a[0], a[1] + .12, a[2]], [b[0], b[1] + .12, b[2]],
          [c[0], c[1] + .12, c[2]], [d[0], d[1] + .12, d[2]]);
      }
    }
  }
}

function entrance(site: Site, m: Palette, a: Point, b: Point) {
  const f = front(b, a), half = length(a, b) / 2;
  const box = (batch: Members, x: number, y: number, z: number, w: number, h: number, d: number) =>
    panel(site.g, f, [w, h, d], [x, y, z], batch.material);
  m.glass.quad(f(-half, .19), f(half, .19), f(half, lobby), f(-half, lobby));
  rail(m, f, half, lobby, .44, .93);
  for (let i = -6; i <= 6; i++) {
    const x = i * half / 6;
    m.black.strut(f(x, .19, -.053), f(x, lobby, -.053), .087);
    if (i % 2) {
      const z = -3.75;
      m.shell.strut(f(x, .23, z), f(x, lobby - .09, z), .81, 10);
      box(m.warm, x, lobby - .22, z + 1.22, 3.75, .13, .24);
      m.zinc.strut(f(x, lobby, 0), f(x, lobby - .05, z - 2.43), .21);
    }
  }
  for (const y of [3.14, 4.72]) m.zinc.strut(f(-half, y, .02), f(half, y, .02), .082);
  for (const s of [-1, 1]) {
    const x = s * 5.48;
    m.frame.strut(f(x, .49, .67), f(x, lobby, .67), .83, 10);
    m.zinc.strut(f(x, .2, .67), f(x, .55, .67), .53, 10);
    box(m.zinc, s * 3.91, 1.62, .13, .29, 2.88, .4);
    for (const u of [1.6, 3.14]) box(m.frame, u * s, 1.52, .29, .054, 2.17, .07);
  }
  box(m.frame, 0, 3.05, .16, 8.16, .31, .44);
  box(m.zinc, 0, -.021, 1.42, 11.7, .44, 2.94);
  box(m.black, 0, .216, 1.33, 7.4, .025, 2.54);
  box(m.shell, 0, .86, -5.16, 7.22, 1.31, .98);
  box(m.warm, 0, 1.35, -4.64, 6.91, .081, .08);
  box(m.zinc, 0, 3.2, -7.17, 12.6, 6.1, .31);
  for (let i = -4; i <= 4; i++) box(m.warm, i * 1.29, 5.85, -5.27, .16, .17, 3.36);
}

export const bankI05: ShanghaiSite = {
  key: 'bankI05', ways: [way],
  build(lots, material) {
    const site = block('West Bund Air Center', [-4390, 9791], lots, material);
    const { g } = site, m = finishes(site);
    const footprint = site.outline(way);
    const { north, south, apron, podium } = layout(footprint);
    g.group.position.y = -.44;
    g.extrude({ points: footprint }, -.67, .87, m.zinc.material);
    g.extrude({ points: [...north, ...south.slice().reverse()] }, -.53, lobby + .53, m.black.material);
    for (let i = 0; i < bays; i++) {
      elevation(m, north[i], north[i + 1], i);
      elevation(m, south[i + 1], south[i], i + bays);
      for (const [a, b] of [[north[i], north[i + 1]], [south[i + 1], south[i]]]) {
        const f = front(a, b), h = length(a, b) / 2;
        m.office.quad(f(h, .2, .09), f(h, lobby, .09), f(-h, lobby, .09), f(-h, .2, .09),
          160 + i * 5, 0, 165 + i * 5, 1);
        m.zinc.strut(f(h, .2, .27), f(h, lobby, .27), .42, 8);
      }
    }
    for (const i of [0, bays]) {
      const [a, b] = i ? [north[i], south[i]] : [south[i], north[i]];
      elevation(m, a, b, i ? 31 : 27, true);
      const f = front(a, b), h = length(a, b) / 2;
      m.office.quad(f(h, .21, .07), f(h, lobby, .07), f(-h, lobby, .07), f(-h, .21, .07), 17, 0, 29, 1);
      m.frame.strut(f(-h, lobby, .05), f(-h, crown, .05), .71);
    }
    plant(site, m, north, south);
    const upper = lobby + 2 * pitch;
    const west = scoop(m, south, apron, 0, joint, upper);
    const east = scoop(m, south, apron, joint, bays, lobby);
    for (let i = 0; i < divisions; i++) {
      m.glass.quad(west(joint, i), east(joint, i), east(joint, i + 1), west(joint, i + 1));
      m.black.strut(west(joint, i), east(joint, i), .12);
    }
    simulator(site, m, podium, upper);
    entrance(site, m, apron[joint], apron[10]);
    for (const [a, b, high] of [[0, 2, upper], [10, bays, lobby]] as const) {
      const f = front(apron[b], apron[a]), h = length(apron[a], apron[b]) / 2;
      m.glass.quad(f(-h, .2), f(h, .2), f(h, high), f(-h, high));
      rail(m, f, h, high, .48, .61);
      for (let i = -4; i <= 4; i++) m.zinc.strut(f(h * i / 4, .19), f(h * i / 4, high), .19);
    }
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
