import { between, block, front, length, localFace, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { box, pane, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The 2023 site survey labels the small building NORTH of the detention
// tank 老耀华泵站. The new station to the south has a separate footprint.
// https://ghzyj.sh.gov.cn/nw2268/20230818/a9c04ab3cacf411795a891b91b12c1c7.html
// https://www.openstreetmap.org/way/862247024
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214329/439042
// https://mt1.google.com/vt/lyrs=s&x=439042&y=214329&z=19
// 21 Aug 2020, through the trees from the river walk and cycle path:
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821124223432Q3&pos=3_8&z=5
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821111058982Q3&pos=3_14&z=5
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821111059825Q3&pos=1_7&z=4
// Red masonry, a pale cornice, high short white sashes and a second row on
// the east are visible. The aerials show a darker raised middle on the west.
// Heights, unseen doors, pitch, roof vents and night lighting are estimates.
const way = 862247024;
const grade = .21, floor = .54, eaves = 10.48;
const axis = localFace(0, 0, 0);
const pair = [-1, 1] as const;

function finishes({ g, finish }: ReturnType<typeof block>) {
  return {
    brick: new Members(g, exteriorFinish(finish('Weathered brick', 0xa95d4c, .035, .84, .071), 'brick')),
    concrete: new Members(g, finish('Painted casements and cornice', 0xe0ddd2, .109, .56, .111)),
    base: new Members(g, exteriorFinish(finish('Plinth', 0x777a75, .09, .74, .041), 'court')),
    slate: new Members(g, finish('Blue grey roofing', 0x414f68, .21, .59, .043)),
    zinc: new Members(g, finish('Flashing', 0x91a0a8, .45, .37, .059)),
    steel: new Members(g, finish('Painted frames', 0x293b42, .32, .48, .026)),
    glass: new Members(g, architecturalGlass(finish('Wired lights', 0x7399a6, .24, .24))),
    shadow: new Members(g, finish('Deep bays', 0x233440, .09, .67, .024)),
    task: new Members(g, finish('Workshop lights', 0xb6d5dd, .04, .49, .78)),
    warm: new Members(g, finish('Door and side lights', 0xffcf8e, .044, .46, 1.06)),
  };
}
type Palette = ReturnType<typeof finishes>;

function louvres(m: Palette, f: Face, l: number, r: number, b: number, t: number, d: number) {
  pane(m.shadow, f, l, r, b, t, d - .12);
  const count = Math.round((t - b) / .14);
  for (let i = 0; i < count; i++) {
    const y = b + (i + .15) * (t - b) / count;
    m.steel.quad(f(r, y, d), f(r, y + .099, d - .092), f(l, y + .099, d - .092), f(l, y, d));
    m.zinc.quad(f(r, y - .022, d), f(r, y, d), f(l, y, d), f(l, y - .022, d));
  }
  for (const u of [l, (l + r) / 2, r]) box(m.steel, f, u, (b + t) / 2, d - .05, .048, t - b, .151);
}

// A single high hall. The side bays sit deeper in the wall than the
// metalwork, with working lights occupying only part of the rear plane.
function lights(m: Palette, f: Face, mid: number, w: number, low: number, high: number,
  lit: Members | undefined, vent: boolean) {
  const l = mid - w / 2, r = mid + w / 2, h = high - low;
  // The jamb up to the inner face of the wall is already in the masonry.
  reveal(m.base, f, l, r, low, high, -1.07, -.412);
  box(m.brick, f, mid, high + .096, .014, w + .29, .192, .126);
  box(m.concrete, f, mid, low - .061, .048, w + .26, .122, .32);
  box(m.zinc, f, mid, low - .022, -.034, w + .25, .048, .53);
  if (vent) {
    louvres(m, f, l, r, low, high, -.135);
    return;
  }

  pane(m.shadow, f, l, r, low, high, -1.063);
  if (lit) {
    pane(lit, f, l + .084, r - .084, low + .19 * h, high - .26, -1.04);
    box(lit, f, mid, high - .17, -.562, w * .73, .083, .127);
  }
  const rows = h > 2 ? 4 : 2;
  const n = rows === 2 ? 3 : Math.max(3, Math.round(w / .715));
  const y = high - h / rows, half = w * (n - 2) / n / 2;
  if (rows === 4) {
    pane(m.glass, f, l, r, low, y, -.236);
    pane(m.glass, f, l, mid - half, y, high, -.236);
    pane(m.glass, f, mid + half, r, y, high, -.236);
    // Occlusion within the high windows comes from rails at two depths,
    // a service cabinet and the sloping braces below the ceiling.
    const edge = lit === m.warm ? -.195 : .195;
    box(m.steel, f, mid + w * edge, low + .33 * h, -.836, w * .185, .66 * h, .235);
    box(m.zinc, f, mid + w * edge, low + .658 * h, -.836, w * .21, .056, .284);
    for (const h0 of [low + .47, low + .967]) m.zinc.strut(f(l, h0, -.585), f(r, h0, -.585), .061, 6);
    for (const s of pair) {
      const u = mid + s * w * .289;
      m.steel.strut(f(u, low, -.585), f(u, low + .986, -.585), .071, 6);
      m.steel.strut(f(mid + s * w / 2, high - .95, -.785), f(mid + s * .218, high, -.785), .098);
    }
  } else pane(m.glass, f, l, r, low, high, -.236);
  for (let k = 0; k <= n; k++) {
    const u = l + w * k / n;
    const top = rows === 4 && k > 1 && k < n - 1 ? y : high;
    box(m.concrete, f, u, (top + low) / 2, -.197, k === 0 || k === n ? .099 : .067, top - low, .131);
    if (!k || k === n) box(m.zinc, f, u, low + h / 2, -.121, .049, h, .038);
  }
  for (let k = 0; k <= rows; k++) {
    if (rows === 2 && k === 1) {
      box(m.concrete, f, mid, low + .54 * h, -.19, w / n, .06, .159);
    } else {
      box(m.concrete, f, mid, low + h * k / rows, -.19, w, k === rows - 1 ? .096 : .058, .159);
    }
  }
  // Short top-hung ventilators tilt inwards under the head of each sash.
  if (rows === 4) {
    for (let k = 1; k < n; k++) {
      const u = l + k * w / n;
      m.zinc.strut(f(u, y, -.457), f(u, high, -.235), .049);
      if (k === 1 || k === n - 1) {
        m.steel.strut(f(u, y, -.209), f(u, y + .158, -.422), .035);
        m.zinc.strut(f(u - .077, high - .047, -.249), f(u + .077, high - .047, -.249), .069, 8);
      }
    }
    box(m.zinc, f, mid, y, -.457, 2 * half, .062, .055);
    m.glass.quad(f(mid + half, y, -.457), f(mid + half, high, -.235),
      f(mid - half, high, -.235), f(mid - half, y, -.457));
  }
}

function entrance(m: Palette, f: Face, mid: number, w: number, h: number) {
  const left = mid - w / 2, right = mid + w / 2;
  box(m.slate, f, mid, floor + h / 2, -.361, w + .03, h, .126);
  for (const s of pair) {
    const u = mid + s * w * .25;
    const y = floor + h * .625;
    box(m.steel, f, u, y, -.279, w * .39, h * .238, .09);
    pane(s > 0 ? m.warm : m.shadow, f, u - .175 * w, u + .175 * w, y - .098 * h, y + .098 * h, -.217);
    pane(m.glass, f, u - .18 * w, u + .18 * w, y - .1 * h, y + .1 * h, -.174);
    box(m.zinc, f, mid + s * .139, floor + 1.13, -.217, .045, .58, .165);
    box(m.steel, f, u, floor + .288, -.284, w * .464, .45, .066);
    for (let i = -2; i <= 2; i++) {
      box(m.steel, f, u + i * w * .088, floor + .75, -.279, .038, .405, .064);
    }
    for (const y0 of [.66, h - .61]) {
      const hinge = mid + s * (w / 2 - .087);
      m.zinc.strut(f(hinge, floor + y0, -.166), f(hinge, floor + y0 + .18, -.166), .078, 8);
    }
    for (let j = 0; j < 3; j++) box(m.steel, f, u + (j - 1) * w / 8, y, -.155, .042, .215 * h, .067);
    box(m.steel, f, u, y, -.148, w * .36, .037, .079);
  }
  for (const u of [left, mid, right]) box(m.steel, f, u, floor + h / 2, -.294, .093, h, .219);
  const apron = w > 3 ? .955 : .88;
  box(m.base, f, mid, grade - .296, apron + .66, w + 1.12, .592, 1.32);
  for (let j = 0; j < 2; j++) {
    const height = (floor - grade) / 2;
    box(m.base, f, mid, grade + (j + .5) * height, .6 - j * .115, w + .64, height, 1.58 - j * .23);
    box(m.zinc, f, mid, grade + (j + 1) * height - .024, 1.384 - j * .23, w + .666, .052, .068);
    for (let k = 0; k < 3; k++) {
      box(m.steel, f, mid, grade + (j + 1) * height + .006, 1.311 - j * .23 - k * .042, w + .55, .014, .016);
    }
  }
  const top = floor + h + .27;
  box(m.slate, f, mid, top, .672, w + .92, .14, 1.49);
  box(m.zinc, f, mid, top + .021, 1.426, w + .96, .18, .081);
  box(m.warm, f, mid, top - .102, .427, .82 * w, .066, .148);
  for (let i = -3; i <= 3; i++) box(m.steel, f, mid + i * (w + .66) / 6, top - .115, .728, .063, .129, 1.444);
  for (const s of pair) {
    const u = mid + s * (w / 2 + .18);
    m.steel.strut(f(u, top + .074, 1.224), f(u, top + .94, -.02), .044, 6);
    box(m.zinc, f, u, top + .929, .036, .154, .224, .123);
    if (w > 3) {
      const x = u + s * .33, y = floor + 2.21;
      box(m.steel, f, x, y, .118, .254, .57, .239);
      box(m.warm, f, x, y, .248, .156, .423, .083);
      for (const k of [-1, 0, 1]) box(m.steel, f, x, y + k * .146, .267, .226, .026, .107);
    }
  }
}

function hall(m: Palette, w: number, d: number) {
  box(m.base, axis, 0, (grade - .49) / 2, 0, w * 2 + 1.76, grade + .49, d * 2 + 1.91);
  box(m.base, axis, 0, (floor + grade) / 2, 0, w * 2 + .23, floor - grade, d * 2 + .23);
  box(m.shadow, axis, 0, (eaves + floor) / 2, 0, w * 2 - 2.18, eaves - floor, d * 2 - 2.18);
  const corners = [[-w, -d], [w, -d], [w, d], [-w, d]] as const;
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i], b = corners[(i + 1) % 4];
    const f = front([...a], [...b]), half = i % 2 ? d : w;
    const river = i === 3, south = i === 2;
    const count = i % 2 ? 4 : 3, pitch = 2 * half / count;
    for (let k = 0; k < count; k++) {
      const mid = (k + .5) * pitch - half;
      const door = (south && k === 1) || (i === 1 && k === 0);
      const vent = (i === 1 && k === 3) || (i === 0 && k === 2);
      const clear = door ? (south ? 3.25 : 1.85) : pitch * (vent ? .56 : river ? .604 : .571);
      const low = door ? floor : river ? 4.74 : vent ? 2.19 : i === 1 ? 2.94 : 2.38;
      const high = door ? floor + (south ? 3.5 : 2.56) : river ? 5.96 : vent ? 4.32 : i === 1 ? 4.39 : 4.96;
      const left = mid - clear / 2, right = mid + clear / 2;
      const wall = (l: number, r: number, y0: number, y1: number) =>
        box(m.brick, f, (l + r) / 2, (y0 + y1) / 2, -.206, r - l, y1 - y0, .412);
      const wallTop = i % 2 ? eaves : eaves - .138;
      wall(mid - pitch / 2, left, floor, wallTop);
      wall(right, mid + pitch / 2, floor, wallTop);
      if (river || i === 0 || vent) {
        wall(left, right, high, wallTop);
      } else {
        const top = i === 1 ? 7.71 : 7.39, bottom = top - 1.39;
        wall(left, right, high, bottom);
        wall(left, right, top, wallTop);
        lights(m, f, mid, clear, bottom, top, k === 1 ? m.task : undefined, false);
      }
      if (door) {
        entrance(m, f, mid, clear, high - low);
      } else {
        wall(left, right, floor, low);
        const cool = river && k < 2;
        const amber = (river && k === 3) || (south && k === 0) || (i === 1 && k === 2);
        const lit = cool ? m.task : amber ? m.warm : undefined;
        lights(m, f, mid, clear, low, high, lit, vent);
      }
      if (k > 0) {
        const u = mid - pitch / 2;
        box(m.brick, f, u, (eaves + floor) / 2, .064, .338, eaves - floor, .172);
        box(m.base, f, u, floor + .33, .079, .41, .66, .208);
      }
    }
    box(m.concrete, f, 0, eaves - .325, .051, 2 * half + .276, .212, .217);
    box(m.steel, f, 0, eaves - .474, .025, 2 * half, .062, .094);
    box(m.brick, axis, a[0], (eaves + floor) / 2, a[1], .44, eaves - floor, .44);
    box(m.brick, f, 0, eaves - .695, .083, 2 * half + .38, .187, .222);
    box(m.concrete, f, 0, eaves - .191, .096, 2 * half + .515, .067, .34);
    if (river) {
      box(m.concrete, f, 0, 4.662, .089, 2 * half + .41, .104, .203);
      // The obscured lower wall stays solid, with narrow vents at its foot.
      for (const s of pair) {
        const u = s * pitch * .5;
        louvres(m, f, u - .93, u + .93, 1.17, 2.28, .152);
        for (const y of [1.18, 2.28]) box(m.brick, f, u, y, .079, 2.14, .155, .214);
      }
    }
    if (i % 2 === 0) {
      const u = south ? 1.52 : -1.52;
      louvres(m, f, u - .969, u + .969, eaves + .044, eaves + .704, .176);
      for (const y of [eaves + .04, eaves + .71]) box(m.concrete, f, u, y, .084, 2.09, .086, .262);
      for (const s of pair) box(m.concrete, f, u + s * 1.006, eaves + .375, .085, .082, .597, .247);
    }
  }
}

// The roof ridge is displaced east of the hall centre. The upper west
// sheet has its own low edge and a pair of long ventilators at its returns.
function roofing(m: Palette, w: number, d: number) {
  const ridge = 1.52, high = eaves + 1.67, brow = -5.83, shoulder = 4.15;
  const level = (x: number) => eaves + (high - eaves) * (x < ridge ? (x + w) / (ridge + w) : (w - x) / (w - ridge));
  const raised = (x: number) => eaves + 1.429 + (x - brow) * .117;
  function sheet(l: number, r: number, n: number, s: number, height = level) {
    const a: Vec3 = [l, height(l), n], b: Vec3 = [l, height(l), s];
    const c: Vec3 = [r, height(r), s], e: Vec3 = [r, height(r), n];
    const below = ([x, y, z]: Vec3): Vec3 => [x, y - .135, z];
    m.slate.quad(a, b, c, e);
    m.steel.quad(below(a), below(e), below(c), below(b));
    for (const [u, v] of [[a, b], [b, c], [c, e], [e, a]]) m.slate.quad(u, below(u), below(v), v);
    const seams = Math.round((s - n) / .41);
    for (let k = 0; k < seams; k++) {
      const z = n + (k + .5) / seams * (s - n);
      m.slate.strut([l, height(l) + .024, z], [r, height(r) + .024, z], .067, 6);
      // Folded lower lip on each seam; its highlight follows the pitch.
      if (l === -w || r === w) {
        const x = l === -w ? l + .088 : r - .088;
        m.zinc.strut([x, height(x) + .028, z - .06], [x, height(x) + .028, z + .06], .049);
      }
    }
  }
  sheet(ridge, w, -d, d);
  sheet(-w, brow, -d, d);
  sheet(brow, ridge, -d, -shoulder);
  sheet(brow, ridge, shoulder, d);
  sheet(brow, ridge, -shoulder, shoulder, raised);
  const bottom = level(brow), head = raised(brow) - .135;
  const west = localFace(brow, 0, Math.PI / 2);
  pane(m.steel, west, -shoulder, shoulder, bottom, head);
  for (const s of pair) {
    const end = s * (d - .578), z = s * shoulder;
    const x0 = s > 0 ? -w : w, x1 = -x0;
    m.brick.triangle([x0, eaves - .138, end], [x1, eaves - .138, end], [ridge, high - .138, end]);
    m.slate.strut([x0, eaves + .043, s * d], [ridge, high + .043, s * d], .118);
    m.slate.strut([x1, eaves + .043, s * d], [ridge, high + .043, s * d], .118);
    const p = s > 0 ? brow : ridge, q = p === brow ? ridge : brow;
    m.slate.quad([p, level(p), z], [q, level(q), z], [q, raised(q), z], [p, raised(p), z]);
    m.zinc.strut([brow, head + .18, z], [ridge, raised(ridge) + .048, z], .093);
    const vent = s * (shoulder - .99);
    louvres(m, west, vent - .92, vent + .92, bottom + .08, head - .064, .167);
    box(m.zinc, west, vent, head + .049, .072, 2.123, .165, .56);
    box(m.steel, west, vent, bottom + .04, .084, 2.068, .141, .399);
    m.slate.strut([ridge, high + .079, z], [ridge, high + .079, s * d], .172, 8);
    // Gutters follow each long eave. The cranks bring the downpipes back
    // towards the wall, behind the fascia but clear of the outer pilasters.
    box(m.steel, axis, s * w, eaves - .099, 0, .194, .179, d * 2);
    for (let i = -7; i <= 7; i++) {
      const v = i * (d - .317) / 7;
      box(m.slate, axis, s * (w - .226), eaves - .192, v, .723, .134, .105);
      m.zinc.strut([s * (w - .541), eaves - .44, v], [s * (w - .054), eaves - .173, v], .065);
    }
    for (const sign of pair) {
      const v = sign * (d - 1.073), u = s * (w - .394);
      m.zinc.chain([[s * w, eaves - .082, v], [s * w, eaves - .38, v], [u, eaves - .715, v],
        [u, grade + .32, v], [s * (w - .057), grade + .13, v]], .14, 8);
      for (let j = 0; j < 7; j++) {
        const y = .784 + j * 1.385;
        box(m.steel, axis, u, y, v, .233, .081, .183);
        box(m.steel, axis, s * (w - .531), y, v, .122, .149, .224);
      }
      const drain = s * (w + .023);
      box(m.shadow, axis, drain, grade + .009, v, .452, .028, .644);
      for (let j = -3; j <= 3; j++) {
        m.zinc.strut([drain - .216, grade + .032, v + j * .083], [drain + .216, grade + .032, v + j * .083], .036);
      }
    }
  }
  pane(m.slate, localFace(ridge, 0, -Math.PI / 2), -shoulder, shoulder, high, raised(ridge));
  box(m.slate, axis, ridge, raised(ridge) + .054, 0, .21, .134, shoulder * 2 + .225);
  for (let k = -2; k <= 2; k++) {
    const u = k * .778;
    pane(k < 0 ? m.shadow : m.task, west, u - .353, u + .353, bottom + .187, head - .165, .04);
    pane(m.glass, west, u - .353, u + .353, bottom + .187, head - .165, .083);
  }
}

export const bankQ06: ShanghaiSite = {
  key: 'bankQ06',
  ways: [way],
  build(lots, material) {
    const [sw, nw, ne] = lots.get('way/' + way)!.points;
    const site = block('Old Yaohua Pumping Station', between(sw, ne, .5), lots, material);
    const angle = Math.atan2(ne[1] - nw[1], ne[0] - nw[0]);
    const w = length(nw, ne) / 2, d = length(sw, nw) / 2;
    const m = finishes(site);
    m.glass.material.opacity = .433;
    hall(m, w - .579, d - .578);
    roofing(m, w, d);
    for (const part of Object.values(m)) part.flush(geometry => geometry.rotateY(-angle));
    return site.group();
  },
};
