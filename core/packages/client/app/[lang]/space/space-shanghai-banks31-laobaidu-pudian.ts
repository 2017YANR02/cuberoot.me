import { northDoors } from './space-shanghai-banks31-laobaidu-pudian-door';
import { both, drain, pudianKit, right, sash, type PudianKit } from './space-shanghai-banks31-laobaidu-pudian-kit';
import { eaves, firstFloor, pitch, pudianRows, runs, stairs, type PudianRow } from './space-shanghai-banks31-laobaidu-pudian-plan';
import { pudianRoof } from './space-shanghai-banks31-laobaidu-pudian-roof';
import { cage, cooler } from './space-shanghai-banks31-laobaidu-windows';
import { block, length, planPoint, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// Seven 1993 rows at 29 Pudian Road. The local stair survey covers all 30
// entrances on pp. 68–69, including the shorter eastern return walls.
// https://www.pudong.gov.cn/016002005/20231215/771772/fab507c0ee3243d781ae94e5af0d8ebd.pdf#page=68
// https://m.fang.com/xiaoqu/strategy/sh/1210418462.html
// https://www.gooood.cn/k-wah-riverside-e18-residence-by-atelier-ping-jiang-eid-arch-tianhua-architecture-design-ltd-aedas.htm
function rack(k: PudianKit, f: Face, x: number, y: number, phase: number) {
  const { aluminium, ivory, stone } = k;
  for (const s of both) {
    const u = x + s * 1.177;
    aluminium.strut(f(u, y + .813, .017), f(u, y + .816, 1.32), .038);
    aluminium.strut(f(u, y + .387, .02), f(u, y + .816, 1.241), .041);
  }
  aluminium.strut(f(x - 1.216, y + .815, 1.287), f(x + 1.216, y + .815, 1.287), .032);
  if (!(phase % 3)) return;
  for (let j = -1; j <= 1; j++) {
    const u = x + j * .652, d = 1.324 + .079 * Math.cos(phase + 3 * j);
    const a = y + .836, b = a - .436 - .188 * Math.sin(j * 4.371 + phase);
    const cloth = j % 2 ? ivory : stone;
    cloth.quad(f(u - .224, b, d), f(u + .261, b - .037, d), f(u + .232, a, 1.316), f(u - .232, a, 1.316));
  }
}

function balconies(k: PudianKit, row: PudianRow) {
  const { at, ivory, pane, charcoal, aluminium, stone, box } = k;
  for (const { u, d, w, no } of stairs(row, false)) {
    const f = at(u, d), glass = at(u, d + .311);
    drain(k, f, w / 2 - .084, eaves - .118);
    for (let i = 0; i < 6; i++) {
      const y = firstFloor + i * pitch, n = i + no * 6;
      const rail = n % 7 === 2 && i > 0;
      const base = y + (rail ? .247 : .856), top = y + pitch - .214;
      box(ivory, f, 0, y - .122, .217, w - .078, rail ? .397 : .991, .561);
      if (!rail) {
        sheet(stone, f, y + .077, y + .108, -w / 2 + .091, w / 2 - .091, .517);
        sheet(aluminium, f, y + .824, y + .889, -w / 2 + .083, w / 2 - .083, .529);
      }
      box(rail ? aluminium : ivory, f, 0, base, .206, .169, top - base, .498);
      for (const s of both) {
        const x = s * w / 4, l = x - w / 4 + .129, r = x + w / 4 - .131;
        const trim = (n + s) % 5 ? ivory : charcoal;
        sheet(pane, glass, base, top, l, r, .032, n + s, 0, n + 4 + s, 1);
        const panes = w > 9 ? 5 : 4;
        for (let j = 0; j <= panes; j++) {
          const a = l + j * (r - l) / panes;
          sheet(trim, glass, base, top, a - .029, a + .028, .056);
        }
        sheet(trim, glass, top - .411, top - .358, l, r, .061);
        if ((n + s) % 4 === 1) {
          const shade = s < 0 ? l + .066 : r - .642;
          sheet((n + s) % 3 ? ivory : aluminium, glass, base + .103, top - .442, shade, shade + .581, .052);
        }
        if (rail) {
          for (const h of [.412, 1.062]) sheet(charcoal, glass, y + h, y + h + .05, l, r, .194);
          for (let j = 0; j <= 13; j++) {
            const a = l + j * (r - l) / 13;
            sheet(charcoal, glass, y + .223, y + 1.073, a - .021, a + .021, .208);
          }
        }
        if ((n + s) % 4 === 0 && i > 0) rack(k, glass, x, y, n + s);
        else if (!rail && (n + s * 2) % 5 === 0)
          cooler(k, glass, x - s * .617, y + .014, n + s);
      }
      for (const s of both) {
        const x = s * (w / 2 - .112);
        sheet(aluminium, glass, base, top, x - .044, x + .045, .081);
        const a = (h: number, z: number) => f(x, h, s > 0 ? .358 - z : z);
        ivory.quad(a(base, 0), a(base, .352), a(top, .352), a(top, 0));
      }
      sheet(ivory, f, top, top + .136, -w / 2 + .042, w / 2 - .042, .392);
    }
  }
}

function ends(k: PudianKit, row: PudianRow) {
  const { at, ivory, stone, aluminium, box } = k;
  for (const s of both) {
    const [a, b] = s < 0 || !row.turn ? [0, row.depth] : [row.turn[1], row.turn[3]];
    const side = at(s < 0 ? 0 : row.width, (a + b) / 2, s * right);
    for (const x of [-4.971, 4.963]) drain(k, side, x, eaves - .149);
    for (const x of [-2.172, 1.974]) sheet(stone, side, firstFloor, eaves, x - .019, x + .019, .018);
    for (let j = 0; j < 6; j++) {
      const y = firstFloor + pitch * j, n = row.first * 6 + j + s;
      sash(k, side, .563 * s, y + .906, 1.321, 1.493, n, n % 9 === 0);
      if (j < 2 && s < 0) cage(k, side, -.563, y + .864, 1.513, 1.604);
      if (j > 1 && n % 4 === 1) {
        cooler(k, side, -1.196 * s, y + .314, n);
        aluminium.chain([side(-1.181 * s, y + .566, .184), side(-1.181 * s, y + .21, .101),
          side(-.48 * s, y + .152, .101), side(-.163 * s, y + .679, .033)], .046);
      }
      for (const x of [-3.089, 3.283])
        sheet(stone, side, y + 2.128, y + 2.268, x - .114, x + .114, .036);
      if (j > 0) sheet(ivory, side, y - .086, y + .02, (a - b) / 2, (b - a) / 2, .023);
    }
    box(aluminium, side, 0, eaves - .473, .054, b - a + .147, .161, .23);
  }
  for (const north of [true, false]) {
    for (const { l, r, d } of runs(row, north)) {
      const f = at((l + r) / 2, d, north ? Math.PI : 0);
      box(stone, f, 0, -.362, .031, r - l, firstFloor + .448, .119);
      box(ivory, f, 0, eaves - .459, .117, r - l, .303, .271);
    }
  }
}

function outline(row: PudianRow): Plan {
  const { width: w, depth: d, turn } = row;
  if (!turn) return [[0, 0], [0, d], [w, d], [w, 0]];
  const [x, z, u, v] = turn;
  return [[0, 0], [0, d], [u, d], [u, v], [w, v], [w, z], [x, z], [x, 0]];
}

export const pudianSites: ShanghaiSite[] = pudianRows.map(row => ({
  key: row.key, ways: [row.way],
  build(lots, material) {
    const site = block('Pudian Lane ' + row.first, row.anchor, lots, material);
    const k = pudianKit(site, row), ring = outline(row);
    const edge = site.outline(row.way);
    // The map rounds each axis separately to 0.1 m. The longest row
    // differs by 0.108 m at the eastern end of its set-back facade.
    if (edge.length !== ring.length || edge.some((p, i) => length(p, planPoint(k.frame, ...ring[i])) > .119))
      throw Error('Recheck the stair bays of no. ' + row.first + ' in Lane 29');
    k.slab(k.stone, ring, -.382, firstFloor);
    k.slab(k.paint, ring, firstFloor, eaves - .19);
    ends(k, row);
    northDoors(k, row);
    balconies(k, row);
    pudianRoof(k, row);
    return k.done();
  },
}));
