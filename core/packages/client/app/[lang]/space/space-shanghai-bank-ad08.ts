import { block, front, length, offsetPoint, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { box, pane, reveal, shifted } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// No. 6, Lane 95 Jiyang Road. Second Y from the river, east of Jiyang Road.
// https://www.openstreetmap.org/way/862247295 inside estate 1431116171
// https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x=219532&y=107169&z=18
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.47650,31.16542,121.47821,31.16721&bboxSR=4326&imageSR=3857&size=545,677&format=jpg&f=image
// https://m.fang.com/zf/sh/1_56145628.html (estate six-storey walk-ups)
// https://www.fang.com/xiaoqu/sh-1210764776/ (render, eaves, sliding sashes)
// The trees mask No. 6 in panorama 09000300122001021126184185O.
// Use the other Y blocks on the same road for the west slot and dormer:
// https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122001021126280825O&pos=1_1&z=4&from=PC
// https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121708281504457565B&pos=1_7&z=4
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
// The section and two-tone finish are from the neighbouring Xiying Road
// group. The exact floor pitch, balconies and service fittings are inferred.
const way = 862247295;
const entry = .35, floorHeight = 2.8, eave = entry + 6 * floorHeight;
const split = entry + 2 * floorHeight, pair = [-1, 1] as const;

function finishes({ g, finish }: ReturnType<typeof block>) {
  return {
    buff: new Members(g, exteriorFinish(finish('sand render', 0xe7d6a8, .026, .879, .06), 'dash')),
    oxide: new Members(g, exteriorFinish(finish('oxide skirt', 0xae5749, .04, .84, .057), 'dash')),
    chalk: new Members(g, finish('warm white enamel', 0xf3eedc, .127, .552, .083)),
    slate: new Members(g, finish('cement and zinc', 0x96948a, .19, .651, .043)),
    ink: new Members(g, finish('green black metalwork', 0x334448, .25, .506, .039)),
    tile: new Members(g, exteriorFinish(finish('clay tile', 0x9e4638, .046, .727, .05), 'tile')),
    blue: new Members(g, curtain(finish('smoked sashes', 0x4b6271, .303, .256), 'apartment')),
    clear: new Members(g, architecturalGlass(finish('casement glass', 0xadbdca, .238, .146))),
    amber: new Members(g, finish('warm living rooms', 0xffcf91, .035, .616, .71)),
  };
}
type Paint = ReturnType<typeof finishes>;

function wide(plan: Plan, overhang: number) {
  const loop = [plan[plan.length - 1], ...plan, plan[0]];
  return plan.map((_, i) => offsetPoint(loop, i + 1, -overhang));
}

// Three distinct gable spans meet over a triangular stair. The low points
// shared by two roof planes are precisely the three re-entrant corners.
function roof(m: Paint, plan: Plan) {
  const eaves = plan.map(([x, z]): Vec3 => [x, eave, z]);
  const junction: Vec3 = [(plan[1][0] + plan[4][0] + plan[7][0]) / 3, eave + 1.826,
    (plan[1][1] + plan[4][1] + plan[7][1]) / 3];
  for (const end of [2, 5, 8]) {
    const a = (end + 8) % 9, b = (end + 1) % 9, c = (end + 2) % 9;
    const f = front(plan[end], plan[b]), w = length(plan[end], plan[b]);
    const peak = f(0, junction[1], -w * .437);
    m.tile.quad(eaves[a], junction, peak, eaves[end]);
    m.tile.quad(eaves[b], peak, junction, eaves[c]);
    m.tile.strut(peak, junction, .233, 8);
    m.slate.strut(eaves[a], junction, .118);
    m.tile.triangle(eaves[end], peak, eaves[b]);
    m.tile.chain([eaves[end], peak, eaves[b]], .183, 4, false, .159);
    m.slate.strut(f(-w / 2, eave + .033, .052), f(w / 2, eave + .033, .052), .101);
    const face = shifted(f, 0, -.423);
    box(m.chalk, face, 0, eave + .636, -1.131, 2.112, 1.022, 2.262);
    const top = eave + 1.147, head = f(0, junction[1] + .069, -.294);
    m.chalk.triangle(face(-1.056, top), face(1.056, top), head);
    pane(m.ink, face, -.459, .459, eave + .35, eave + 1.069, .041);
    for (let j = 0; j < 6; j++)
      pane(m.slate, face, -.712 + j * .117, .712 - j * .117, top + .021 + j * .09, top + .059 + j * .09, .107);
    for (const s of pair) {
      const side = face(s * 1.218, top - .067, .128), rear = face(s * 1.218, top - .067, -1.98);
      if (s > 0) m.tile.quad(side, rear, peak, head);
      else m.tile.quad(head, peak, rear, side);
      m.chalk.strut(side, head, .169);
    }
  }
}

// The outdoor condenser stands on two cantilever rails. Its grille is
// independently oriented to the wall, even on the acute wing returns.
function condenser(m: Paint, f: Face, y: number, side: number) {
  const h = y + .468;
  box(m.chalk, f, 0, h, .249, .887, .582, .367);
  const x = side * .093;
  pane(m.ink, f, x - .274, x + .274, h - .232, h + .232, .441);
  for (let j = 0; j < 6; j++)
    pane(m.slate, f, x - .273, x + .273, h - .222 + .077 * j, h - .192 + .077 * j, .458);
  for (const s of pair) {
    const p = s * .339;
    m.slate.chain([f(p, y + .037), f(p, y + .138, .381), f(p, y + .138, -.016)], .063);
  }
  m.chalk.strut(f(-side * .432, h, .176), f(-side * .577, h + .18, 0), .058, 5);
}

function porch(m: Paint, f: Face) {
  const top = entry + 2.327;
  reveal(m.slate, f, -.96, .96, entry, top, -.757);
  pane(m.ink, f, -.96, .96, entry, top, -.757);
  for (const s of pair) {
    const x = s * .433;
    pane(m.blue, f, x - .364, x + .364, entry + .417, top - .304, -.723);
    m.chalk.strut(f(s * .124, entry + .79, -.659), f(s * .124, entry + 1.25, -.659), .051);
    box(m.slate, f, s * 1.067, (entry + top) / 2, .07, .208, top - entry, .24);
    m.ink.strut(f(s * 1.014, top + .462, .012), f(s * 1.014, top + .121, 1.318), .046);
  }
  box(m.chalk, f, 0, top + .073, .728, 2.672, .154, 1.583);
  box(m.amber, f, 0, top - .006, .796, .781, .033, .219);
  for (let i = 0; i < 5; i++) {
    const y = entry - i * .164;
    box(m.slate, f, 0, (y - .44) / 2, i === 0 ? .487 : .818 + i * .312,
      2.224, y + .44, i === 0 ? .974 : .312);
  }
  box(m.ink, f, -1.433, entry + 1.273, .098, .485, .713, .242);
  for (let i = 0; i < 4; i++) pane(m.slate, f, -1.648, -1.216, entry + .954 + .167 * i,
    entry + 1.092 + .167 * i, .228);
}

type Room = 'kitchen' | 'bedroom' | 'landing' | 'loggia' | 'slot';
type Opening = [Room, number, number];
// Width fractions measured along the individual edges, from outside left.
// The entrance faces the short path to the next slab, away from the flyover.
const bays: Opening[][] = [
  [['kitchen', .43, 1.214], ['bedroom', .57, 1.914]],
  [['bedroom', .56, 1.986], ['kitchen', .44, 1.135]],
  [['kitchen', .412, 1.029], ['bedroom', .588, 1.847]],
  [['bedroom', .392, 1.719], ['loggia', .608, 3.417]],
  [['bedroom', .487, 2.106], ['landing', .513, 2.313]],
  [['loggia', .591, 3.697], ['bedroom', .409, 1.965]],
  [['kitchen', .43, 1.362], ['bedroom', .57, 2.236]],
  [['loggia', .604, 3.168], ['bedroom', .396, 1.546]],
  [['slot', 1, .842]],
];

function windowSection(m: Paint, f: Face, level: number, id: number, span: number, room: Room, width: number) {
  const y = entry + level * floorHeight, wall = y < split ? m.oxide : m.buff;
  if (room === 'slot') {
    const x = span * .183, low = y + 1.535, high = low + .581;
    const a = x - width / 2, b = x + width / 2;
    pane(wall, f, -span / 2, a, y, y + floorHeight);
    pane(wall, f, b, span / 2, y, y + floorHeight);
    pane(wall, f, a, b, y, low);
    pane(wall, f, a, b, high, y + floorHeight);
    reveal(m.chalk, f, a, b, low, high, -.173);
    pane(level === 2 ? m.amber : m.ink, f, a, b, low, high, -.173);
    box(m.chalk, f, x, low - .052, .027, width + .14, .103, .209);
    if (level === 5) box(m.ink, f, x, high + .041, .154, 1.12, .065, .339);
    return;
  }
  const stair = room === 'landing', kitchen = room === 'kitchen', balcony = room === 'loggia';
  const groundDoor = stair && level === 0, w = groundDoor ? 1.92 : width, l = -w / 2, r = w / 2;
  const lo = y + (stair ? 1.271 : balcony ? .791 : kitchen ? 1.09 : .896);
  const hi = y + (groundDoor ? 2.327 : 2.396);
  const state = (id * 113 + id * id * 17 + level * 47 + level * id * 11 + level * level * 3) % 127;
  pane(wall, f, -span / 2, l, y, y + floorHeight);
  pane(wall, f, r, span / 2, y, y + floorHeight);
  pane(wall, f, l, r, hi, y + floorHeight);
  if (groundDoor) {
    porch(m, f);
    return;
  }
  pane(wall, f, l, r, y, lo);
  const depth = balcony ? .561 : -.198;
  const count = balcony ? 5 : kitchen ? 2 : 3;
  const casing = state % 5 === 0 ? m.ink : m.chalk;
  if (balcony) {
    for (const s of pair) {
      const x = s * r, a = s > 0 ? 0 : depth, b = depth - a;
      m.blue.quad(f(x, lo, a), f(x, hi, a), f(x, hi, b), f(x, lo, b), id, level, id + 1, level + 1);
    }
  } else reveal(m.chalk, f, l, r, lo, hi, depth);
  if (state < (stair ? 19 : kitchen ? 24 : 39)) {
    const back = depth - .712;
    reveal(m.ink, f, l, r, lo, hi, back, depth);
    pane(m.amber, f, l, r, lo, hi, back);
    const hem = lo + .16 + state % 4 * .091;
    pane(m.slate, f, l + w * .179, r - w * .104, lo, hem, back + .291);
    const fold = w * (.117 + state % 5 * .039);
    pane(m.buff, f, l, l + fold, lo, hi, depth - .083);
    if (state % 3 === 0) pane(m.chalk, f, r - fold * .852, r, lo, hi, depth - .134);
    pane(m.clear, f, l, r, lo, hi, depth);
  } else {
    const u = 70 + id * 6, v = 13 + level;
    m.blue.quad(f(r, lo, depth), f(r, hi, depth), f(l, hi, depth), f(l, lo, depth),
      u, v, u + count, v + 1);
  }
  for (let j = 1; j < count; j++) {
    const x = l + w * j / count;
    pane(casing, f, x - .037, x + .037, lo, hi, depth + .028);
  }
  pane(casing, f, l, r, hi - .328, hi - .269, depth + .062);
  box(m.chalk, f, 0, lo - .058, balcony ? .322 : .018, w + .152, .116, balcony ? .701 : .215);
  if (balcony) {
    box(wall, f, 0, y + .335, .287, w + .103, .683, .597);
    box(m.chalk, f, 0, hi + .058, .351, w + .414, .12, .774);
    for (const s of pair) box(m.chalk, f, s * r, (lo + hi) / 2, depth, .104, hi - lo, .111);
    if (state % 3 === 1) {
      const blind = hi - .384 - (state % 4) * .153;
      pane(m.buff, f, l, r, blind, hi, depth + .027);
      pane(m.slate, f, l, r, blind, blind + .044, depth + .037);
    }
    if (level && state % 4 !== 2) {
      const end = 1.46 + (state % 3) * .146;
      for (const s of pair) {
        const x = s * w * .366;
        m.slate.strut(f(x, lo - .049, .621), f(x, lo - .049, end), .048);
      }
      for (const z of [end - .312, end])
        m.slate.strut(f(l + .028, lo - .024, z), f(r - .028, lo - .024, z), .043);
    }
  } else if (!stair && state % 5 === 1) {
    condenser(m, shifted(f, (state % 3 - 1) * .276), y, id % 2 ? -1 : 1);
  }
  if (kitchen && (level === 5 || state % 6 === 0)) {
    const d = .472;
    box(m.ink, f, 0, hi + .083, .211, w + .277, .067, d);
    for (const s of pair) {
      const x = s * (r - .094);
      m.slate.strut(f(x, hi - .194), f(x, hi + .063, .394), .037);
    }
  }
  if (!stair && (level === 0 || (level < 3 && state % 4 === 3))) {
    const cage = balcony ? shifted(f, 0, depth) : f;
    const n = Math.ceil(w / .197);
    for (let i = 0; i <= n; i++) {
      const x = l + w * i / n;
      pane(m.ink, cage, x - .018, x + .018, lo, hi, .071);
    }
    for (const h of [lo + .321, hi - .362]) m.ink.strut(cage(l, h, .081), cage(r, h, .081), .053);
  }
}

export const bankAD08: ShanghaiSite = {
  key: 'bankAD08', ways: [way],
  build(lots, material) {
    const site = block('Jiyang Road Lane 95 No 6', [-2082, 9711], lots, material);
    const plan = site.outline(way), m = finishes(site);
    site.g.extrude({ points: wide(plan, .693) }, -.492, .458, m.slate.material);
    site.g.extrude({ points: plan }, -.034, entry + .034, m.ink.material);
    const rim = wide(plan, .391);
    site.g.extrude({ points: rim }, eave - .217, .217, m.chalk.material);
    roof(m, rim);
    plan.forEach((p, i) => {
      const q = plan[(i + 1) % plan.length], f = front(p, q), w = length(p, q);
      for (let level = 0; level < 6; level++) {
        let left = -w / 2;
        for (const [index, [room, fraction, width]] of bays[i].entries()) {
          const span = w * fraction;
          windowSection(m, shifted(f, left + span / 2), level, i * 2 + index + 1, span, room, width);
          left += span;
        }
      }
      for (let k = 1; k < 6; k++) {
        const y = entry + k * floorHeight;
        if (k === 2) box(m.slate, f, 0, split, .021, w, .109, .136);
        else pane(m.slate, f, -w / 2, w / 2, y - .041, y, .009);
      }
      m.slate.strut(f(-w / 2, eave - .074, .397), f(w / 2, eave - .074, .397), .137, 4, .117);
      if (i === 8) {
        for (const x of [-w * .339, w * .271, w * .304]) {
          m.chalk.chain([f(x, eave - .158, .314), f(x, eave - .603, .096),
            f(x, .133, .096), f(x, -.018, .265)], .093, 6);
          for (const y of [entry + 1.24, split, eave - 5.41, eave - 1.77])
            box(m.slate, f, x, y, .073, .132, .049, .148);
        }
      }
      if (i % 3 !== 2) {
        const x = (i % 3 ? -1 : 1) * (w / 2 - .243);
        m.chalk.chain([f(x, eave, .333), f(x, eave - .594, .122),
          f(x, .146, .122), f(x, -.012, .318)], .118, 6);
        for (const y of [entry + .55, split, eave - 4.19])
          box(m.slate, f, x, y, .076, .166, .063, .219);
      }
    });
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
