import { block, front, length, offsetPoint, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// 浦江国际金融广场，东大名路 1098 号。仅细化江侧办公立面。
// https://www.openstreetmap.org/way/442978951
// 新黄浦公布楼高 180 m、标准层高 4.3 m。Gensler 的实景 04、05、07 可见
// 玻璃前的波形横边、连续转角及窗内照明。出挑、窗套进深、帘位和亮暗节奏估算。
// https://www.600638.com/index/fdc/info/id/15
// https://www.gensler.com/projects/pujiang-international-financial-plaza
// https://static1.gensler.com/uploads/image/17410/filename/project_pujiang-ifc_large_07_1470175953.jpg
// 对齐 design/space/scripts/hongkou_towers.py 的 pujiang 及 hongkou_facade.py。
// 保留原楼 8.4 m 门厅、机电层、既有办公室灯和 165.12 / 171.42 / 177.88 m 三道檐口。
const way = 442978951;
const base = 8.4, pitch = 4.3;

// One row per storey from the bottom up, in survey order 0 to 4.
// The openings of the original folded-glass mesh and its twin dark
// piers stay untouched (.). A room may continue to the next storey,
// but shades move independently. a = amber, w = white, c = cool, d = dim.
const offices = [
  'dd .aaaa......ccccc ... www....dd......... ...',
  '.. aa.aaaa..wwww... ... ..ddddd....wwwww.. aaa',
  '.. .....ddd.a....cc dd. ..wwww............ ...',
  '.. .ccccc....dddd.. ... aaaa..www...aaaaaa ...',
  '.. ddddd........... ... .wwwww....aaaa.www ccc',
  'aa .wwww....dddddd. ... ......aaa....ccccc ...',
  '.. ...ccccc....aaaa ddd ..aaaaa...wwww.... ...',
  '.. aaa...dd.cccc... ... .....wwww....ddd.. aa.',
  'aa .aaawwww..ddd... ... .ccc.dd....www..aa ...',
  '.. .dddddd...wwwww. ... aaaa.aa.....ccccc. ...',
  '.. ................ ... .................. ...',
  '.. ...dddd..cc..ww. ... ..........ddd.wwww ww.',
  'dd .wwwww....aaa... .ww .......dd.cccc.... ...',
  '.. cccc.aaa...aaaaa ... .....wwww..wwww.dd aaa',
  '.. .dddd........ccc ddd ...........aaaaa.. ...',
  'aa ..aaaaa.....cccc dd. .ccc..dd......wwww ww.',
  '.. ....ddd..wwwwww. ... aaaawww...aaa.dddd ...',
  '.a ....cccc..aaaaa. aaa dddd.dddd...wwww.. ...',
  '.. .c.......dddd... ... .ccccc.ww.......aa ddd',
  '.. ....www..aaaa... aaa aaa.dddd..ccc..... ...',
  'dd aaaaaddd.dddd... www .wwwwww...aaa..aaa ...',
  '.. ................ ... .................. ...',
  '.c ..ddd.....dddd.. ... .....aaa......ccc. ...',
  '.. ...wwwww..aa.... ... aaa....dd..wwwwww. aa.',
  '.d ...ddddd.aa..... aaa aaaa.wwww..ddd.... ...',
  '.. .ccccc....cccc.. ... .cccc..........aaa aaa',
  '.. ..........d..ddd cc. ....aaa...ccccc... ...',
  'aa aaa.www......aaa ddd ddd.aaaaa...dddd.. ...',
  '.. ....cccc.dddd.aa aa. www...ddd.......ww www',
  '.. ddd............c .cc .....aaa..ddddd... ...',
  '.. ...aaaaa..dd.... ... .www..........wwww aaa',
  'dd ..aaaadd..ccc... ... ddd.......wwwww.aa ddd',
  '.. ................ ... .................. ...',
  '.. .........aaa.... ..d .aaaaaa......cccc. ...',
  '.. ..wwww...wwwwdd. ... wwwww........dddd. ddd',
  'cc ................ ccc .ddd..........www. ...',
];

function envelope(lots: Lot, material: MaterialFactory) {
  const { g, group, outline, finish } = block('Pujiang river facade', [630.17, 18.54], lots, material);
  const ring = outline(way);
  if (ring.length !== 21 || Math.abs(length(ring[1], ring[2]) - 23.402) > .05 ||
      Math.abs(length(ring[3], ring[4]) - 25.557) > .05) {
    throw Error('Review Pujiang river bays and the two central piers');
  }
  const batch = (name: string, colour: number, metal: number, rough: number, light: number) =>
    new Members(g, finish(name, colour, metal, rough, light));
  const m = {
    back: batch('Deep anodised returns', 0x344451, .43, .39, .048),
    silver: batch('Satin soffit', 0x99a7ac, .49, .384, .139),
    champagne: batch('Champagne nosing', 0xdfbe8c, .44, .351, .252),
    amber: batch('Grazing light', 0xffd59a, .26, .394, .521),
    shade: batch('Part lowered blinds', 0x807668, .19, .499, .232),
    a: batch('Warm office', 0xb99672, .17, .331, .939),
    w: batch('Pearl office', 0xc1b9ab, .152, .34, 1.058),
    c: batch('Sky reflected glass', 0x7896b0, .245, .302, .581),
    d: batch('After hours', 0x596775, .262, .325, .211),
    lamp: batch('Ceiling glow', 0xdac9ab, .15, .426, 1.474),
  };
  const complete = () => {
    for (const part of Object.values(m)) part.flush();
    return group();
  };
  return { ring, m, complete };
}
type Envelope = ReturnType<typeof envelope>;

// Use the actual western and eastern returns as the stops of the sill.
// The projections bow forward on the two long facets. All adjacent
// profiles share a single mitre so their illuminated lips join cleanly.
function sills({ ring, m }: Envelope) {
  const line: Plan = [ring[20], ...ring.slice(0, 7)];
  const samples: { p: Point; dx: number; dz: number; bulge: number }[] = [];
  for (let i = 0; i < line.length; i++) {
    const p = line[i], q = offsetPoint(line, i, -1);
    samples.push({ p, dx: q[0] - p[0], dz: q[1] - p[1], bulge: 0 });
    const cuts = i === 2 ? 8 : i === 4 ? 9 : 1;
    for (let j = 1; j < cuts; j++) {
      const dx = line[i + 1][0] - p[0], dz = line[i + 1][1] - p[1];
      const t = j / cuts, span = Math.hypot(dx, dz);
      samples.push({
        p: [p[0] + t * dx, p[1] + t * dz],
        dx: -dz / span, dz: dx / span, bulge: 4 * t * (1 - t),
      });
    }
  }
  for (let row = 0; row < offices.length; row++) {
    const y = base + row * pitch;
    const plant = row === 10 || row === 21 || row === 32;
    const lip = plant || row === 35 || row === 1 ? m.amber : m.champagne;
    const section = [m.back, m.silver, lip, m.back];
    const profiles = samples.map(({ p: [x, z], dx, dz, bulge }) => {
      const d = .506 + .381 * bulge;
      const at = (out: number, h: number): Vec3 => [x + dx * out, y + h, z + dz * out];
      return [at(-.032, .028), at(d - .108, .066), at(d, .185),
        at(d - .041, .518 + .046 * bulge), at(-.032, .592)];
    });
    for (let i = 1; i < profiles.length; i++) {
      const a = profiles[i - 1], b = profiles[i];
      for (let j = 0; j < section.length; j++) section[j].quad(a[j], b[j], b[j + 1], a[j + 1]);
    }
    // Ends terminate inside the short returns, over the existing spandrel.
    for (const p of [profiles[0], profiles[profiles.length - 1].slice().reverse()]) {
      for (let j = 1; j < p.length - 1; j++) m.silver.triangle(p[0], p[j], p[j + 1]);
    }
  }
}

function pane(m: Members, f: Face, left: number, right: number, low: number, high: number, d: number) {
  m.quad(f(left, low, d), f(right, low, d), f(right, high, d), f(left, high, d));
}

// The window lining actually runs back through the shell. The inner light
// plane intersects all four returns. A deeper lip shades the frame above it.
function room({ m }: Envelope, f: Face, left: number, right: number, bottom: number, top: number,
  code: string, seed: number) {
  const glass = code === 'a' ? m.a : code === 'w' ? m.w : code === 'c' ? m.c : m.d;
  const lit = code === 'a' || code === 'w';
  const front = .386, back = -.038, light = .184;
  const l = f(left, bottom, back), r = f(right, bottom, back);
  const a = f(left, bottom, front), b = f(right, bottom, front);
  const L = f(left, top, back), R = f(right, top, back);
  const A = f(left, top, front), B = f(right, top, front);
  m.back.quad(l, a, b, r);
  m.back.quad(L, R, B, A);
  m.back.quad(l, L, A, a);
  m.back.quad(r, b, B, R);
  const head = top - (lit ? .324 : .173);
  const cut = bottom + .124 + ((seed * 17) % 13) * .041 + (seed % 5 === 0 ? .661 : 0);
  pane(code === 'd' ? m.back : m.shade, f, left, right, bottom, cut, light);
  pane(glass, f, left, right, cut, head, light);
  pane(lit ? m.lamp : m.silver, f, left, right, head, top, light);
}

function riverWindows(k: Envelope) {
  const { ring, m } = k;
  const floors = offices.map(line => line.split(' '));
  for (let i = 0; i <= 4; i++) {
    const a = ring[i], b = ring[i + 1], span = length(a, b);
    const f = front(b, a), n = Math.round(span / 1.45), bay = span / n;
    const half = span / 2, pier = .03 * span;
    for (let j = 0; j < floors.length; j++) {
      const row = floors[j][i], y = base + j * pitch;
      if (row.length !== n) throw Error('Pujiang illumination grid shifted');
      if (j === 10 || j === 21 || j === 32) {
        // Shaded plant levels separate the occupied banks. Stop short of
        // the original warm louvre slot at 82 percent of the storey.
        for (const h of [1.683, 2.361, 3.039]) {
          const l = -half + .081, r = half - .081;
          m.silver.quad(f(l, y + h, -.018), f(l, y + h - .166, .362),
            f(r, y + h - .166, .362), f(r, y + h, -.018));
          pane(m.silver, f, l, r, y + h - .24, y + h - .166, .362);
        }
        continue;
      }
      for (let col = 0; col < n; col++) {
        const code = row[col];
        if (code === '.') continue;
        let l = col * bay - half + (col % 5 === 0 ? .399 : .218);
        let r = (col + 1) * bay - half - .047;
        if (i === 1 || i === 3) {
          if (r < pier) r = Math.min(r, pier - 1.005);
          else l = Math.max(l, pier + 1.005);
        }
        if (r <= l) throw Error('Pujiang bay behind dark pier');
        const seed = j * 29 + col * 11 + 17 * i;
        room(k, f, l, r, y + 1.285, y + 4.083 - .084 * (Math.floor(col / 4) % 3), code, seed);
      }
    }
    // Both recesses fit between the widest parts of the three original
    // cornices. Leave the existing western penthouse lights unobscured.
    for (let row = 0; row < 2; row++) {
      if (row && i === 1) continue;
      const y = row ? 173.019 : 166.842;
      const count = Math.round(span / 1.54), unit = span / count;
      for (let col = 0; col < count; col++) {
        // Preserve the sightline to the gold return in the last east bay.
        if (i === 4 && col === count - 1) continue;
        const l = col * unit - half + .156, r = (col + 1) * unit - half - .065;
        const active = (i + row * 7 + Math.floor(col / 3) * 3) % 7;
        room(k, f, l, r, y, y + 2.953, active === 1 ? 'a' : active === 2 ? 'c' : 'd', col + 8 * i);
      }
    }
  }
}

export const bankN08: ShanghaiSite = {
  key: 'bankN08', ways: [], requires: [way],
  build(lots, material) {
    const k = envelope(lots, material);
    sills(k);
    riverWindows(k);
    return k.complete();
  },
};
