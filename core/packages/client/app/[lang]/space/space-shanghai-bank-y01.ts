import { financeTitle } from './space-bund-finance-title';
import { block, front, length, onFace, type Face, type Lot } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { box, pane, reveal, shifted } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// 济阳二村靠公园的西排中段，耀华路 550 弄。保留地块的东南偏角。
// https://www.openstreetmap.org/way/862247243
// https://news.xinmin.cn/2024/01/16/32568471.html  航拍、封阳台、南侧白山花
// https://news.xinmin.cn/2022/09/24/32236750.html  济阳片区红瓦屋面及晾晒架
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/44/351356/1edfc7deac894b218ff37b1061ed62ce.pdf
// 同街坊 35 号公示剖面为六层，层高 2.8 米。此栋的屋脊、开间和窗内状态按实景估算。
// 区位图西缘标 89 号，南面东端凸阳台。加梯方案仅属 35 号。
const way = 862247243, grade = .26, storeys = 6, pitch = 2.8, balconyDepth = 1.02;
const cornice = grade + storeys * pitch, crest = grade + 19.47;
const ends = [-1, 1] as const;

function survey(lots: Lot, material: MaterialFactory) {
  const { g, outline, finish, group } = block('Jiyang estate, 89 Lane 550 Yaohua Road', [-2219.35, 9097.2], lots, material);
  const plan = outline(way);
  const [nw, ne, se, sw] = plan;
  const south = front(se, sw), north = front(nw, ne), west = front(sw, nw), east = front(ne, se);
  const width = length(sw, se), depth = length(sw, nw);
  const m = {
    lime: new Members(g, exteriorFinish(finish('Eggshell render', 0xe4dfd0, .022, .82, .026), 'dash')),
    base: new Members(g, exteriorFinish(finish('Ochre stair paint', 0xa65945, .026, .81, .024), 'dash')),
    roof: new Members(g, exteriorFinish(finish('Clay roof', 0x963d2d, .042, .63, .021), 'tile')),
    sash: new Members(g, finish('Enamel sashes', 0xc7c7bd, .31, .45, .031)),
    iron: new Members(g, finish('Iron and shadows', 0x373d43, .32, .48, .012)),
    window: new Members(g, curtain(finish('Casements', 0x526374, .26, .28, .002), 'apartment')),
    clear: new Members(g, regentGlass(finish('Balcony glass', 0x8499aa, .13, .21))),
    warm: new Members(g, finish('Warm blinds', 0xffd59c, .03, .63, .6)),
    cool: new Members(g, finish('Landing lights', 0xcfdee9, .043, .52, .43)),
  };
  g.extrude({ points: plan }, -.57, grade + .57, m.iron.material);
  const done = () => {
    for (const batch of Object.values(m)) batch.flush();
    return group();
  };
  return { g, south, north, west, east, width, depth, m, done };
}
type House = ReturnType<typeof survey>;
type Paint = House['m'];

// The apartment is the unit of occupancy. Attached bedrooms and sunrooms
// share a key, while blinds and window opening vary independently.
function pattern(floor: number, key: number) {
  const n = Math.sin((floor + 2.74) * 37.25 + (key + 3.62) * 14.069) * 4703.587;
  return n - Math.floor(n);
}

function casement(m: Paint, f: Face, l: number, r: number, low: number, high: number, depth: number,
  floor: number, id: number, panes: number, apartment = id) {
  const w = r - l, x = (l + r) / 2, p = pattern(floor, id);
  const light = pattern(floor, apartment) < .29;
  const part = w / panes, back = depth - .123;
  reveal(m.sash, f, l, r, low, high, back, depth);
  if (light) {
    const glow = pattern(floor + 7, apartment) > .31 ? m.warm : m.cool;
    const room = back - .93, shade = w * (.12 + .32 * p);
    reveal(m.iron, f, l, r, low, high, room, back);
    pane(glow, f, l, r, low, high, room);
    pane(m.clear, f, l, r, low, high, back);
    pane(m.lime, f, l, l + shade, low, high, back - .22);
    pane(m.iron, f, l, r, low, low + .18 + .17 * p, back - .26);
    pane(m.sash, f, r - part * .58, r, low, high, back - .25);
    const u = x + .14 * p;
    pane(m.iron, f, u - .016, u + .016, high - .28, high, back - .56);
    pane(m.sash, f, u - .114, u + .114, high - .34, high - .28, back - .55);
    if (panes > 2) {
      box(m.iron, f, x + .27, low + .31, back - .53, .62, .51, .23);
      box(m.base, f, x + .27, low + .58, back - .53, .72, .048, .29);
    }
  } else {
    const start = 67 + id * 7;
    m.window.quad(f(r, low, back), f(r, high, back), f(l, high, back), f(l, low, back),
      start + panes, floor, start, floor + 1);
    if (p > .59) {
      const u = p > .78 ? l : r - part;
      pane(p > .88 ? m.sash : m.iron, f, u, u + part, high - .39 - p * .71, high, back + .023);
      pane(m.clear, f, u, u + part, low, high, back + .027);
    }
  }
  const trim = p > .79 ? m.iron : m.sash;
  for (let j = 0; j <= panes; j++) {
    const u = l + j * part;
    pane(trim, f, u - .034, u + .034, low, high, back + .041);
  }
  pane(trim, f, l, r, high - .31, high - .256, back + .045);
  box(m.sash, f, x, low - .035, depth, w + .15, .081, .224);
}

function condenser(m: Paint, f: Face, x: number, y: number, z: number) {
  box(m.sash, f, x, y, z + .226, .841, .571, .391);
  const hub = f(x - .083, y, z + .435);
  const rim = (j: number) => f(x - .083 + .224 * Math.cos(j * Math.PI / 6),
    y + .224 * Math.sin(j * Math.PI / 6), z + .435);
  for (let j = 0; j < 12; j++) m.iron.triangle(hub, rim(j), rim(j + 1));
  for (let j = -2; j <= 2; j++) {
    const v = y + j * .078;
    pane(m.sash, f, x - .328, x + .161, v - .009, v + .009, z + .45);
  }
  for (const u of [x - .29, x + .29]) {
    m.iron.chain([f(u, y + .06, z), f(u, y - .321, z), f(u, y - .321, z + .456)], .041);
  }
}

// External drying brackets sit above the transom. The safety grille is
// confined to individual windows, principally on the two lower floors.
function airer(m: Paint, f: Face, x: number, y: number, out: number, span: number, bars: boolean) {
  const h = y + 2.35, reach = bars ? .27 : .91;
  for (const u of [x - span / 2, x + span / 2]) {
    m.iron.chain([f(u, h, out), f(u, h, out + reach),
      f(u, bars ? y + .86 : h + .39, bars ? out + reach : out)], .032);
  }
  if (bars) {
    const count = Math.ceil(span / .185);
    for (let k = 1; k < count; k++) {
      const u = x - span / 2 + span * k / count;
      m.sash.strut(f(u, y + .86, out + reach), f(u, h, out + reach), .018);
    }
    for (const v of [y + .86, y + 1.69, h])
      m.iron.strut(f(x - span / 2, v, out + reach), f(x + span / 2, v, out + reach), .034);
  } else {
    for (const z of [.47, .86])
      m.sash.strut(f(x - span / 2 - .22, h + .018, out + z), f(x + span / 2 + .22, h + .018, out + z), .031);
  }
}

function balconies({ south, width, m }: House) {
  const f = shifted(south, 0, -balconyDepth);
  const X = width / 2;
  const breaks = [-X, -5.72, -1.96, 1.96, 5.72, X];
  const projection = [balconyDepth, 0, .76, 0, balconyDepth];
  for (let i = 0; i < 5; i++) {
    const a = breaks[i], b = breaks[i + 1], x = (a + b) / 2, d = projection[i];
    const l = a + (d ? .213 : .837), r = b - (d ? .213 : .837);
    for (let level = 0; level < storeys; level++) {
      const y = grade + level * pitch, end = y + pitch;
      const color = level < 2 ? m.base : m.lime;
      const low = y + (d ? .88 : .946), high = y + 2.43;
      pane(color, f, a, b, y, low, d);
      pane(color, f, a, b, high, end, d);
      pane(color, f, a, l, low, high, d);
      pane(color, f, r, b, low, high, d);
      const apartment = i < 2 ? 1 : i > 2 ? 3 : 2;
      const p = pattern(level, i + 16);
      if (!d) {
        casement(m, f, l, r, low, high, 0, level, i + 10, 3, apartment);
        if (p < .66) condenser(m, f, x + (i === 1 ? -.19 : .44), y + .5, 0);
        if (level === 0 || p > .85) airer(m, f, x, y, 0, r - l + .17, level < 2);
        continue;
      }
      const balcony = shifted(f, x, d);
      const open = (i === 2 && level === 2) || (i === 4 && level === 4);
      const split = level > 0 && p > .37;
      for (const side of ends) {
        const endFace: Face = (u, v, out = 0) => balcony(side * ((b - a) / 2 + out), v, -d / 2 - side * u);
        if (split) {
          pane(color, endFace, -d / 2, d / 2, y, low);
          pane(color, endFace, -d / 2, d / 2, high, end);
          pane(m.sash, endFace, -d / 2, d / 2, low, high);
          pane(m.window, endFace, -.39 * d, .39 * d, low + .075, high - .075, .018);
        } else pane(color, endFace, -d / 2, d / 2, y, end);
      }
      box(m.sash, f, x, y + .064, d / 2, b - a + .06, .135, d + .127);
      if (open) {
        pane(m.iron, f, a, b, low, high, -.17);
        reveal(m.lime, f, l, r, low, high, -.12, d);
        casement(m, f, l + .12, r - .12, low + .02, high - .04, .037, level, 27 + i, 4, apartment);
        for (let j = 0; j <= 9; j++) {
          const u = l + j * (r - l) / 9;
          m.iron.strut(f(u, low, d), f(u, low + .418, d), .042);
        }
        m.sash.strut(f(l, low + .418, d), f(r, low + .418, d), .071);
      } else {
        casement(m, f, l, r, low, high, d, level, i + 10, i === 2 ? 5 : 4, apartment);
      }
      if (level === 0 || p > .47) airer(m, f, x, y, d, r - l + .109, level < 2);
      if (level > 0 && p < .33) condenser(m, f, x + .73, y + .54, d);
    }
    if (d) box(m.lime, f, x, cornice - .09, d / 2, b - a + .28, .18, d + .33);
  }
}

function sides({ west, east, depth, m }: House) {
  const half = (depth - balconyDepth) / 2;
  for (const side of ends) {
    const f = shifted(side === -1 ? west : east, side * balconyDepth / 2);
    for (let floor = 0; floor < storeys; floor++) {
      const y = grade + floor * pitch, low = y + .947, high = y + 2.34;
      const color = floor < 2 ? m.base : m.lime;
      const centers = [-3.43, 3.81].map(q => -side * q).sort((a, b) => a - b);
      pane(color, f, -half, half, y, low);
      pane(color, f, -half, half, high, y + pitch);
      let start = -half;
      centers.forEach((x, index) => {
        const rear = x * side > 0, w = rear ? .535 : .638;
        pane(color, f, start, x - w, low, high);
        casement(m, f, x - w, x + w, low, high, 0, floor, 27 + index + side * 3, 2, rear ? 6 : side + 2);
        start = x + w;
        if (floor === 0) airer(m, f, x, y, 0, w * 2 + .1, true);
        if (rear && pattern(floor, 86 + side) > .37) condenser(m, f, x, y + .49, 0);
      });
      pane(color, f, start, half, low, high);
      if (floor) pane(m.sash, f, -half, half, y, y + .037, .013);
    }
    for (const sign of ends) {
      const u = (half - .49) * sign;
      m.sash.chain([f(u, grade - .5, .35), f(u, grade + .26, .093), f(u, cornice - .32, .093),
        f(u, cornice + .01, .35)], .121, 6);
      for (let j = 0; j < storeys; j += 2)
        box(m.iron, f, u, grade + j * pitch + .53, .074, .176, .067, .184);
    }
    m.iron.chain([f(.34, grade, .048), f(.34, 4.8, .048), f(.59, 5.33, .048),
      f(.59, cornice - .49, .048)], .046);
  }
}

function entry({ north: f, width, m }: House) {
  const half = width / 2;
  for (const side of ends) {
    const start = side === 1 ? 1.76 : -half, step = (half - 1.76) / 3;
    for (let j = 0; j < 3; j++) {
      const a = start + j * step, b = a + step, x = (a + b) / 2;
      const kitchen = j === (side > 0 ? 0 : 2), w = kitchen ? .56 : .81;
      for (let level = 0; level < storeys; level++) {
        const y = grade + level * pitch, low = y + (kitchen ? 1.23 : .91), high = y + 2.37;
        const color = level < 2 ? m.base : m.lime;
        pane(color, f, a, b, y, low);
        pane(color, f, a, b, high, y + pitch);
        pane(color, f, a, x - w, low, high);
        pane(color, f, x + w, b, low, high);
        casement(m, f, x - w, x + w, low, high, 0, level, 45 + side * 4 + j, 2, 6 + side);
        if (level < 2 && !kitchen && j === 1) airer(m, f, x, y, 0, w * 2 + .19, true);
        if (kitchen) {
          const u = x - .83 * side;
          box(m.sash, f, u, y + 2.018, .15, .334, .287, .37);
          for (const v of [1.96, 2.04, 2.12]) pane(m.iron, f, u - .132, u + .132, y + v, y + v + .024, .343);
        }
      }
    }
  }
  // The one stair is approached from the north. Set the landings between
  // the main floors, with the top window tucked under the single dormer.
  const d = .83;
  for (const side of ends) {
    const gable: Face = (u, y, out = 0) => f(side * (1.76 + out), y, -side * u);
    pane(m.lime, gable, side < 0 ? 0 : -d, side < 0 ? d : 0, grade, cornice);
    const x = side * 1.39;
    pane(m.base, f, x - .37, x + .37, grade, cornice, d);
    box(m.sash, f, side * 1.73, (grade + cornice) / 2, d, .107, cornice - grade, .134);
    m.sash.strut(f(side * 1.795, .19, .101), f(side * 1.795, cornice, .101), .123);
  }
  let end = grade + 2.46;
  for (let k = 0; k < 5; k++) {
    const y = grade + k * pitch + 2.93;
    pane(m.base, f, -1.02, 1.02, end, y, d);
    reveal(m.lime, f, -1.02, 1.02, y, y + 1.33, -1.46, d);
    pane(m.iron, f, -1.02, 1.02, y, y + 1.33, -1.46);
    pane(k % 3 === 0 ? m.cool : m.lime, f, -.94, .94, y + .21, y + 1.32, -1.37);
    pane(m.clear, f, -1.02, 1.02, y, y + 1.33, d - .18);
    for (const x of [-.99, -.33, .33, .99])
      box(m.sash, f, x, y + .664, d - .167, .073, 1.337, .091);
    box(m.sash, f, 0, y + 1.046, d - .173, 2.052, .074, .089);
    box(m.sash, f, 0, y - .054, d - .021, 2.215, .108, .33);
    for (let t = 0; t < 4; t++)
      box(m.sash, f, .47, y + .079 + .168 * t, -.182 - t * .284, .926, .16, .293);
    m.iron.strut(f(-.02, y + .52, .08), f(-.02, y + 1.294, -1.25), .059);
    for (let j = 0; j < 3; j++) {
      const z = -.114 - j * .527;
      m.iron.strut(f(-.02, y + j * .308, z), f(-.02, y + .635 + j * .308, z), .044);
    }
    end = y + 1.33;
  }
  pane(m.base, f, -1.02, 1.02, end, cornice, d);
  reveal(m.iron, f, -1.02, 1.02, grade, grade + 2.46, -1.12, d);
  pane(m.cool, f, -1.02, 1.02, grade, grade + 2.46, -1.12);
  pane(m.clear, f, -1.02, 1.02, grade, grade + 2.46, d - .29);
  box(m.iron, f, 0, grade + .43, d - .253, 2.04, .86, .094);
  for (let j = -6; j <= 6; j++)
    box(m.iron, f, j * .161, grade + 1.61, d - .218, j === 0 ? .11 : .029, 1.568, .083);
  box(m.iron, f, 0, grade + 2.28, d - .188, 2.04, .081, .125);
  box(m.sash, f, 0, grade + 2.53, d + .641, 3.83, .197, 1.51);
  box(m.iron, f, 0, grade + 2.648, d + .65, 3.95, .08, 1.62);
  box(m.warm, f, 0, grade + 2.404, d + .858, .716, .074, .233);
  box(m.sash, f, 0, grade - .446, d + .62, 3.42, .892, 1.46);
  for (let j = 0; j < 3; j++) {
    const height = grade - .15 - j * .15 + .6;
    box(m.sash, f, 0, height / 2 - .6, d + 1.52 + j * .34, 3.54 + j * .18, height, .34);
  }
  for (const side of ends) {
    const u = side * 1.55;
    m.iron.chain([f(u, grade, d + .41), f(u, grade + .918, d + .41),
      f(u, grade + .918, d + 1.24), f(u, grade + .439, d + 2.275), f(u, grade - .45, d + 2.275)], .05, 6);
    m.iron.strut(f(u, grade, d + 1.216), f(u, grade + .918, d + 1.216), .048);
    box(m.iron, f, side * .076, grade + 1.036, d - .097, .043, .38, .059);
    for (const h of [.87, 1.21]) box(m.iron, f, side * .076, grade + h, d - .156, .039, .037, .136);
  }
  box(m.iron, f, -1.385, grade + 1.934, d + .036, .485, .32, .096);
  // Narrow wall boxes stand to one side of the entrance, below the canopy.
  box(m.iron, f, 1.387, grade + 1.28, d + .089, .628, 1, .209);
  for (let i = 0; i < 6; i++)
    pane(m.sash, f, 1.11, 1.659, grade + .81 + i * .161, grade + .936 + i * .161, d + .201);
}

function roof({ m, south, north, depth, width }: House) {
  const eave = cornice + .19, peak = crest - .081;
  const r = depth / 2 + .411, w = width / 2 + .395, ridge = w - 4.92;
  const f = shifted(south, 0, -depth / 2);
  const sw = f(-w, eave, r), se = f(w, eave, r), ne = f(w, eave, -r), nw = f(-w, eave, -r);
  const a = f(-ridge, peak, 0), b = f(ridge, peak, 0);
  box(m.lime, f, 0, cornice - .029, 0, width + .453, .278, depth + .447);
  box(m.sash, f, 0, eave - .05, 0, w * 2, .121, r * 2);
  // Lay the leads into the hip, with a real overhanging tile edge. Last
  // courses on the two short ends terminate at a point below each cap.
  function courses(l: Vec3, r: Vec3, left: Vec3, right: Vec3) {
    const count = 18;
    const at = (start: Vec3, end: Vec3, n: number, lip = 0): Vec3 => [
      start[0] + (end[0] - start[0]) * n / count, eave + (peak - eave) * n / count + lip,
      start[2] + (end[2] - start[2]) * n / count,
    ];
    for (let i = 0; i < count; i++) {
      const p = at(l, left, i, .022), q = at(r, right, i, .022);
      m.roof.quad(at(l, left, i), at(r, right, i), q, p);
      if (i + 1 === count && left === right) m.roof.triangle(p, q, left);
      else m.roof.quad(p, q, at(r, right, i + 1), at(l, left, i + 1));
    }
  }
  courses(sw, se, a, b);
  courses(ne, nw, b, a);
  courses(nw, sw, a, a);
  courses(se, ne, b, b);
  m.roof.chain([sw, a, b, ne], .177, 7);
  m.roof.strut(nw, a, .177, 7);
  m.roof.strut(se, b, .177, 7);
  m.iron.chain([sw, se, ne, nw], .086, 4, true);
  // The long roof planes meet the little white pediments at a valley.
  // Its point is solved on the same pitch as the principal tiled planes.
  function dormer(face: Face, half: number, nose: number, rise: number, vent: boolean) {
    const y = eave + .13, out = nose + .08, t = y + rise;
    const fall = r / (peak - eave);
    const gable = face(0, t, .411 - (t - eave) * fall);
    const left = face(-half, y, out), right = face(half, y, out), centre = face(0, t, out);
    const west = face(-half, y, .411 - .13 * fall);
    const east = face(half, y, .411 - .13 * fall);
    m.roof.quad(left, centre, gable, west);
    m.roof.quad(centre, right, east, gable);
    m.roof.strut(centre, gable, .128, 6);
    m.sash.chain([west, gable, east], .078);
    m.lime.triangle(left, right, centre);
    box(m.lime, face, 0, y - .196, (out - .27) / 2, half * 2, .392, out + .27);
    m.sash.chain([left, centre, right], .183);
    m.lime.strut(face(-half - .11, y - .143, out + .034), face(half + .11, y - .143, out + .034), .151);
    if (vent) {
      box(m.iron, face, 0, y + .542, out + .027, .548, .382, .072);
      for (let i = 0; i < 4; i++)
        box(m.sash, face, 0, y + .412 + i * .084, out + .067, .487, .041, .083);
    }
  }
  dormer(north, 1.853, .968, 1.38, true);
  dormer(south, 2.049, .509, 1.07, false);
  for (const side of ends) {
    const x = side * (width / 2 - .54);
    for (const face of [north, south]) {
      const outer = face === north ? .422 : .15;
      m.sash.chain([face(x, .046, outer + .19), face(x, grade + .23, outer),
        face(x, cornice - .43, outer), face(x, cornice + .16, .389)], .105, 6);
      const from = face === south ? 6.12 : 1.94;
      m.iron.strut(face(side * from, cornice - .066, outer), face(side * (w - .174), cornice - .066, outer), .084);
    }
  }
}

export const bankY01: ShanghaiSite = {
  key: 'bankY01',
  ways: [way],
  build(lots, material, font) {
    const house = survey(lots, material);
    balconies(house);
    sides(house);
    entry(house);
    // Small, painted street numbers share the enamel of the casements.
    const numbers = financeTitle(font, '89', .298, .186).translate(-1.385, grade + 1.934, .923);
    onFace(house.g, house.north, numbers, house.m.sash.material);
    roof(house);
    return house.done();
  },
};
