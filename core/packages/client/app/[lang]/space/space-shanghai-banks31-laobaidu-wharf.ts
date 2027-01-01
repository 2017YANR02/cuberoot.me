import type { Material } from 'three';
import { wharfClub, wharfGarden, wharfSouthEast, wharfWest } from './space-shanghai-banks31-laobaidu-plan';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import {
  between, block, length, localFace, panel, planPoint,
  type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass, reflectivePool } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// GOA, The E18 Riverside. Five houses on Zhangjiabang, then two
// pairs around the cross-shaped garden. See banks31-laobaidu.md.
// https://www.goa.com.cn/project/the-e18-riverside
// https://sh.focus.cn/zixun/d992c1fb7f5e4a10.html
// https://www.forcitis.com/case/house/209
type House = {
  key: string; title: string; anchor: Point; ways: number[]; floors: 17 | 18;
  door: 'north' | 'south'; requires?: number[];
};
const houses: House[] = [
  { key: wharfWest.key, title: 'West', anchor: [1138.6, 4118], ways: [], requires: [1286966442], floors: 17, door: 'south' },
  { key: 'tangqiaoWharfNorthWest', title: 'North West', anchor: [1203, 4146], ways: [1286966442], floors: 18, door: 'south' },
  { key: 'tangqiaoWharfNorth', title: 'North', anchor: [1265.4, 4142], ways: [1286966443], floors: 17, door: 'south' },
  { key: 'tangqiaoWharfNorthEast', title: 'North East', anchor: [1328, 4130], ways: [1286966445], floors: 18, door: 'south' },
  { key: 'tangqiaoWharfEast', title: 'East', anchor: [1396, 4124], ways: [1286966444], floors: 17, door: 'south' },
  { key: 'tangqiaoWharfCourtWest', title: 'Court West', anchor: [1232, 4232], ways: [1286966441], floors: 18, door: 'north' },
  { key: 'tangqiaoWharfCourtEast', title: 'Court East', anchor: [1300, 4232], ways: [1286966440], floors: 18, door: 'north' },
  { key: 'tangqiaoWharfSouthWest', title: 'South West', anchor: [1216, 4321], ways: [1286966437], floors: 17, door: 'north' },
  { key: wharfSouthEast.key, title: 'South East', anchor: [1291, 4321], ways: [1286966438, 1286966439], floors: 17, door: 'north' },
];
const both = [-1, 1] as const;
const grade = .138, base = .321, shoulder = 7.24;

function kit(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  const member = (m: Material) => new Members(g, m);
  const surfaces = {
    stone: member(exteriorFinish(finish('Cream granite', 0xb9ada0, .036, .759, .025), 'cladding')),
    edge: member(exteriorFinish(finish('Cut stone', 0xd5c9b6, .074, .68, .038), 'ashlar')),
    recess: member(exteriorFinish(finish('Reveals', 0x918374, .108, .713, .018), 'cladding')),
    frame: member(exteriorFinish(finish('Black bronze', 0x3b3530, .429, .317, .017), 'bronze')),
    window: member(curtain(finish('Blue grey panes', 0x58616b, .272, .258, .006), 'apartment')),
    door: member(curtain(finish('Vestibule glass', 0x584b3f, .349, .189, .018), 'entrance')),
    glass: member(architecturalGlass(finish('Glass guards', 0x667788, .181, .171, .008))),
    lamp: member(outlineLight(finish('Sconces', 0xffe1ae, .119, .262, 2.142))),
    path: member(exteriorFinish(finish('Flagstones', 0xb7aa9a, .044, .811, .031), 'cladding')),
    pool: member(reflectivePool(finish('Reflecting basin', 0x284344, .178, .236, .023))),
    green: member(bedding(finish('Topiary beds', 0x4c5330, .022, .852, .014))),
  };
  const plant = courtyardTrees(site, 'Evergreens', 0x5f508a, .015, .533);
  function tree(f: Face, u: number, d: number, h: number, kind = 2) {
    plant([...f(u, grade, d), h * .317, h * .683, h * .335, h * .295, u - d * 1.27, kind]);
  }
  function box(m: Members, f: Face, u: number, d: number, y: number, w: number, t: number, h: number) {
    panel(g, f, [w, h, t], [u, y + h / 2, d], m.material);
  }
  function done() {
    for (const m of Object.values(surfaces)) m.flush();
    return site.group();
  }
  return { ...surfaces, g, box, tree, done };
}
type Kit = ReturnType<typeof kit>;

function plate([a, b, c, d]: Plan, house: House) {
  const span = (length(a, b) + length(c, d)) / 2;
  const depth = (length(b, c) + length(d, a)) / 2;
  const angle = Math.atan2(b[1] + c[1] - a[1] - d[1], b[0] + c[0] - a[0] - d[0]);
  const axis = localFace(...between(between(a, c, .5), between(b, d, .5), .5), angle);
  const north = localFace(...planPoint(axis, 0, -depth / 2), angle + Math.PI);
  const south = localFace(...planPoint(axis, 0, depth / 2), angle);
  const ends = both.map(s => localFace(...planPoint(axis, s * span / 2), angle - s * Math.PI / 2));
  const pitch = span > 60 ? 3.325 : span > 34 ? 3.211 : 3.144;
  const rows = house.floors - 4, crown = shoulder + rows * pitch;
  const street = house.door === 'south' ? south : north;
  return { axis, north, south, ends, street, span, depth, pitch, rows, crown, roof: crown + 6.819 };
}
type Plate = ReturnType<typeof plate>;

// Copper sill flashings, stone spandrels, shallow guard rails and the
// two-storey head all have independent depths. Each bay is glazed once
// per zone so its shader mullions align with the different floor heights.
function range(k: Kit, p: Plate, f: Face, u: number, w: number, rhythm: number[], out: number, rise: number) {
  const { stone, edge, frame, window, glass, recess, box } = k;
  const { pitch, rows, crown } = p;
  const roof = p.roof + rise;
  const left = u - w / 2;
  const unit = w / rhythm.reduce((a, b) => a + b, 0);
  const jamb = Math.min(.89, unit * .244), reveal = out + .143;
  box(stone, f, u, out / 2 - .022, base, w, out + .044, roof - base);
  box(frame, f, u, out / 2, roof, w + .087, out + .175, .148);
  box(edge, f, u, out + .114, crown - .179, w, .277, .413);
  box(stone, f, u, out + .117, roof - .693, w, .234, .666);
  let x = left;
  for (const [i, width] of rhythm.entries()) {
    const next = x + width * unit;
    const a = x + jamb * (i ? .44 : .87), b = next - jamb * (i === rhythm.length - 1 ? .87 : .44);
    const panes = Math.max(1, Math.round((b - a) / 1.382));
    sheet(frame, f, shoulder - .23, roof - .39, a - .076, b + .076, out + .054);
    sheet(window, f, shoulder, crown, a, b, out + .092, 0, 2, panes, 2 + rows);
    sheet(window, f, crown + .357, roof - .928, a, b, out + .096, 0, 2 + rows, panes, 4 + rows);
    sheet(frame, f, crown + 3.012, crown + 3.249, a, b, reveal);
    for (const s of both) {
      const line = s > 0 ? b : a;
      sheet(recess, f, shoulder, roof - .784, line - .087, line + .087, reveal + .021);
      sheet(edge, f, shoulder, roof - .721, line + s * .139 - .045, line + s * .139 + .045, reveal + .043);
    }
    // Return the double-height flutes into the projecting stone at the head.
    if (i) {
      box(edge, f, x, out + .123, shoulder - .132, jamb * .733, .301, roof - shoulder - .226);
      box(stone, f, x, out + .259, crown, jamb * .415, .148, roof - crown - .431);
    }
    x = next;
  }
  for (let j = 0; j < rows; j++) {
    const y = shoulder + j * pitch, x1 = left + w;
    box(stone, f, u, reveal, y - .236, w, .293, .53);
    sheet(edge, f, y + .221, y + .318, left, x1, out + .328);
    sheet(frame, f, y + .319, y + .407, left + .24, x1 - .24, reveal + .07);
    sheet(recess, f, y - .236, y - .146, left, x1, reveal + .165);
    if (out > .49) {
      sheet(glass, f, y + .369, y + 1.163, left + .558, x1 - .558, out + .208);
      sheet(frame, f, y + 1.163, y + 1.231, left + .556, x1 - .556, out + .219);
    }
  }
}

// Two towers at the west and east ends have a narrow return at the two
// outside bays. On the paired blocks a recessed stair divides the front.
function elevation(k: Kit, p: Plate, f: Face, width: number, end = false) {
  const { stone, edge, window, frame, box } = k;
  const { street, north, roof } = p;
  const long = width > 48, entrance = street === f;
  if (end) {
    range(k, p, f, 0, width - .14, width > 20 ? [1, 1.47, 1.47, 1] : [1, 1.34, 1], .267, -.682);
  } else if (long) {
    const gap = width * .119, w = (width - gap) / 2;
    range(k, p, f, 0, gap, [1, 1], .213, -.532);
    const bays = f === north ? [1, 1, 1.12, 1.15, 1, 1] : [1, 1.071, 2, 1, 1, 2, 1.071, 1];
    for (const s of both) {
      const u = s * (gap + w) / 2;
      range(k, p, f, u, w, bays, f === north ? .926 : .754, .582);
      const cap = Math.min(w * .7, 14);
      box(stone, f, u, .18, roof + .128, cap, 1.327, 1.188);
      box(frame, f, u, .259, roof + 1.309, cap + .193, 1.768, .14);
    }
  } else {
    const step = width * .111, core = width - step * 2;
    const bays = f === north ? [1.21, 1.23, 1, 1, 1.23, 1.21] : [1, 2.073, 1.12, 1.12, 2.073, 1];
    range(k, p, f, 0, core, bays, f === north ? .845 : .733, .719);
    for (const s of both) range(k, p, f, s * (width - step) / 2, step, [1], .177, -.742);
  }
  box(stone, f, 0, .519, -.407, width + .893, 1.118, shoulder + .19);
  box(edge, f, 0, .712, shoulder - .668, width + 1.196, 1.173, .46);
  box(frame, f, 0, .541, shoulder - .205, width + 1.039, 1.269, .087);
  const margin = entrance ? 3.823 : .265;
  const n = Math.max(1, Math.round((width / 2 - margin - .486) / 3.856));
  const bay = (width / 2 - margin - .518) / n;
  for (const s of both) {
    const lo = s > 0 ? margin : .518 - width / 2, hi = lo + n * bay;
    for (let j = 0; j < n; j++) {
      const x = lo + j * bay, l = x + .314, r = x + bay - .314;
      const panes = Math.max(2, Math.round(bay / 1.45));
      sheet(frame, f, base + .29, shoulder - .908, l - .101, r + .101, 1.127);
      sheet(window, f, base + .397, shoulder - 1.028, l, r, 1.177, 0, 0, panes, 2);
      sheet(frame, f, 3.152, 3.416, l, r, 1.208);
      box(edge, f, x + bay / 2, 1.205, .481, r - l + .416, .305, .174);
      sheet(frame, f, 4.589, 4.667, l, r, 1.25);
    }
    box(stone, f, (lo + hi) / 2, 1.165, 3.311, hi - lo + .201, .351, .682);
    box(edge, f, (lo + hi) / 2, 1.263, 3.934, hi - lo + .154, .278, .163);
  }
}

function lantern(k: Kit, f: Face, x: number, y: number, d: number) {
  k.box(k.frame, f, x, d, y, .321, .431, .912);
  k.box(k.recess, f, x, d + .123, y + .106, .335, .291, .659);
  k.box(k.lamp, f, x, d + .113, y + .089, .349, .361, .691);
  for (const a of both) k.box(k.frame, f, x + a * .114, d + .294, y + .086, .033, .06, .699);
}

function doorway(k: Kit, f: Face) {
  const { box, stone, frame, recess, lamp, edge, door, path } = k;
  box(recess, f, 0, 1.186, grade, 7.251, .351, 6.28);
  box(frame, f, 0, 1.364, grade, 6.427, .173, 6.077);
  sheet(door, f, .447, 3.529, -2.917, 2.917, 1.501, 0, 0, 6, 1);
  sheet(door, f, 4.063, 6.112, -3.053, 3.053, 1.516, 0, 1, 5, 2);
  sheet(frame, f, 2.891, 2.989, -2.916, 2.916, 1.566);
  sheet(frame, f, 5.692, 5.768, -3.049, 3.049, 1.579);
  for (let i = -3; i <= 3; i++) box(frame, f, i * .968, 1.566, .361, .11, .197, 3.264);
  for (const s of both) {
    box(edge, f, s * 3.63, 1.416, grade, .685, .737, 6.326);
    box(stone, f, s * 3.631, 1.53, grade, .911, .871, .477);
    lantern(k, f, s * 3.633, 2.047, 1.862);
    box(lamp, f, s * 2.821, 1.623, .491, .046, .168, 2.984);
    box(recess, f, s * .216, 1.747, 1.189, .066, .141, 1.378);
    frame.strut(f(3.049 * s, 3.849, 4.633), f(3.049 * s, 5.814, 1.559), .087);
    for (let i = 0; i < 3; i++)
      box(lamp, f, s * (i + .5), 3.61, 3.625, .179, .179, .123);
  }
  box(frame, f, 0, 3.167, 3.673, 7.067, 3.734, .252);
  box(recess, f, 0, 3.183, 3.921, 7.126, 3.811, .082);
  for (let j = 0; j < 3; j++) {
    box(j === 2 ? edge : stone, f, 0, 2.84 - .213 * j, grade - .119, 8.1 - j * .41,
      3.88 - j * .444, .159 + j * .139);
  }
  box(path, f, 0, 6.143, -.411, 11.768, 9.872, grade + .411);
  for (const s of both) {
    for (let j = 0; j < 2; j++) box(recess, f, s * (4.36 + .48 * j), 6.91, grade, .143, 8.204, .026);
    for (let j = 0; j < 3; j++) box(stone, f, s * 2.041, 6.037 + j * 1.104, grade, 3.673, .353, .019);
  }
}

function roofGarden(k: Kit, p: Plate) {
  const { frame, box, stone, edge, recess } = k;
  const { axis: f, span, depth, roof } = p;
  const sign = span > 48 ? both : [0];
  box(recess, f, 0, 0, roof - .77, span - .771, depth - .656, .565);
  for (const s of both) {
    box(stone, f, s * (span / 2 - .36), 0, roof - .51, .379, depth - .29, .632);
    box(edge, f, 0, s * (depth / 2 - .324), roof - .25, span - .287, .312, .547);
    box(frame, f, 0, s * (depth / 2 - .316), roof + .294, span - .255, .379, .09);
  }
  for (const s of sign) {
    const u = s * span * .243, d = -depth * .111;
    box(stone, f, u, d, roof - .302, 8.953, 6.317, 3.398);
    box(frame, f, u, d, roof + 3.091, 9.264, 6.612, .182);
    box(edge, f, u, d, roof + 3.273, 9.143, 6.419, .19);
    box(recess, f, u, d, roof + 3.457, 8.37, 5.67, .132);
    for (const side of both) {
      const x = u + side * 7.663;
      box(recess, f, x, d, roof - .243, 4.498, 4.174, 2.186);
      box(frame, f, x, d, roof + 1.936, 4.689, 4.36, .142);
      for (let j = 0; j < 7; j++) {
        box(stone, f, x - 1.923 + j * .641, d, roof + 2.078, .214, 4.076, .101);
        box(frame, f, u, d + 3.181 * side, roof + .332 + j * .334, 5.446, .186, .174);
      }
    }
    for (let j = 0; j < 2; j++) {
      box(edge, f, u + 4.548 * (j - .5), depth * .311, roof - .247, 4.244, 2.173, 1.417);
      for (const side of both) {
        const x = u + 4.548 * (j - .5) + side * .979;
        frame.strut(f(x, roof + 1.151, depth * .311), f(x, roof + 1.333, depth * .311), 1.517, 10);
        for (let m = 0; m < 5; m++) {
          box(frame, f, x + (m - 2) * .269, depth * .311, roof + 1.332, .122, 1.46 - Math.abs(m - 2) * .225, .104);
        }
      }
    }
  }
}

function shrub(k: Kit, f: Face, u: number, d: number, r: number, h: number, bottom = grade) {
  const ring = (i: number, j: number) => {
    const t = Math.PI * (i % 8) / 4;
    const w = r * [1, .854, .479][j];
    return f(u + w * Math.cos(t), bottom + h * [0, .57, .857][j], d + w * Math.sin(t));
  };
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 2; j++) k.green.quad(ring(i, j), ring(i, j + 1), ring(i + 1, j + 1), ring(i + 1, j));
    k.green.triangle(ring(i, 2), f(u, bottom + h, d), ring(i + 1, 2));
  }
}

function forecourt(k: Kit, p: Plate) {
  const { box, green, stone, path, lamp, frame } = k;
  const { street: f, span } = p;
  const w = span / 2 - 6.023;
  for (const s of both) {
    const u = s * (w / 2 + 6.023);
    box(path, f, u, 6.789, -.414, w, 11.813, .529);
    box(green, f, u, 5.569, -.407, w - .46, 8.032, .893);
    box(stone, f, s * 6.158, 5.568, grade, .268, 8.175, .366);
    box(stone, f, u, 9.591, grade, w, .272, .372);
    box(green, f, u, 9.072, .481, w - .626, .73, .417);
    for (let j = 0; j < 3; j++)
      shrub(k, f, s * (6.857 + .47 * (j % 2)), 3.428 + j * 1.882, .927, [1.817, 2.387, 1.339][j]);
    for (const v of [3.236, 9.148]) {
      box(frame, f, s * 5.41, v, grade, .232, .232, .933);
      box(lamp, f, s * 5.41, v, .892, .237, .237, .142);
      box(frame, f, s * 5.41, v, 1.031, .295, .295, .097);
    }
    k.tree(f, s * 9.876, 6.789, 8.236 + .778 * s);
    if (span > 35) k.tree(f, s * (span / 2 - 3.494), 5.226, 9.388 - .717 * s, 1);
    if (span > 47) k.tree(f, s * (.33 * span), 7.188, 7.152 - .566 * s, 8);
  }
}

function gardenEdges(k: Kit, p: Plate) {
  const { span, south: f } = p;
  for (const s of both) {
    const u = s * (span / 4 + 3.587), w = span / 2 - 7.319;
    k.box(k.green, f, u, 3.211, -.414, w, 3.697, .972);
    k.box(k.stone, f, u, 5.112, -.409, w + .203, .191, .661);
    for (let j = 0; j < 3; j++) shrub(k, f, u + (j - 1) * 2.603, 3.357, 1.713, 1.601 + .296 * j);
  }
}


// Both porticos use a circular light cove above a suspended ring of
// frosted drops. The owner entrance is deeper than the lodge soffit.
function chandelier(k: Kit, f: Face, x: number, d: number, ceiling: number) {
  const { frame, lamp, edge } = k;
  const pt = (j: number, n: number, r: number, y: number) =>
    f(x + Math.sin(Math.PI * 2 * j / n) * r, ceiling - y, d + Math.cos(Math.PI * 2 * j / n) * r);
  for (let j = 0; j < 20; j++) {
    edge.quad(pt(j, 20, 2.824, .073), pt(j + 1, 20, 2.824, .073), pt(j + 1, 20, 2.597, .073), pt(j, 20, 2.597, .073));
    lamp.strut(pt(j, 20, 2.534, .061), pt(j + 1, 20, 2.534, .061), .054);
  }
  frame.strut(f(x, ceiling, d), f(x, ceiling - 1.436, d), .119, 6);
  for (let j = 0; j < 9; j++) {
    const drop = j % 3 ? 1.321 : 1.604;
    frame.strut(f(x, ceiling - .82, d), pt(j, 9, .736, drop - .252), .062);
    edge.strut(pt(j, 9, .736, drop - .3), pt(j, 9, .736, drop + .016), .16, 6);
    lamp.strut(pt(j, 9, .736, drop - .283), pt(j, 9, .736, drop), .189, 6);
    frame.strut(pt(j, 9, .736, drop), pt(j, 9, .736, drop + .059), .113, 6);
  }
}

function gate(k: Kit, anchor: Point) {
  const { x, z, depth, clear, wing } = wharfWest.gate;
  const f = localFace(x - anchor[0], z - anchor[1], Math.PI / 2);
  const { box, edge, path, frame, recess, stone, green, door } = k;
  const w = clear / 2, h = depth / 2;
  box(path, f, 0, -20.88, -.42, clear + 1.571, 61.629, .539);
  box(stone, f, 0, 0, 5.64, clear + 3.511, depth - .147, 1.132);
  box(edge, f, 0, 0, 6.471, clear + 4.244, depth + .393, .253);
  box(recess, f, 0, 0, 6.729, clear + 3.879, depth + .182, .213);
  box(frame, f, 0, 0, 6.939, clear + 3.981, depth + .231, .096);
  chandelier(k, f, 0, 0, 5.64);
  for (const s of both) {
    const u = s * (w + wing / 2);
    box(stone, f, u, 0, -.427, wing, depth, 6.764);
    box(edge, f, u, 0, 5.802, wing + .491, depth + .465, .286);
    box(recess, f, u, 0, 6.336, wing + .166, depth + .124, .089);
    box(frame, f, u, 0, 6.426, wing - .491, depth - .518, .072);
    box(stone, f, s * (w + .679), 0, grade, 1.525, depth + .643, 6.161);
    box(recess, f, u, 0, -.409, wing + .33, depth + .441, .952);
    for (let j = 0; j < 3; j++) {
      const a = u + (j - 1) * 2.41;
      box(frame, f, a, h + .039, .583, 1.817, .183, 4.551);
      sheet(door, f, .769, 4.98, a - .78, a + .78, h + .174, 0, 0, 2, 1);
      box(frame, f, a, h + .218, 3.539, 1.73, .133, .168);
      box(edge, f, a, h + .08, 5.133, 2.078, .332, .122);
    }
    const inside = localFace(...planPoint(f, s * w), Math.PI / 2 * (1 + s));
    for (const side of both) {
      const offset = side * (h - .741);
      box(edge, f, s * (w + .705), offset, grade, 1.518, 1.422, 5.712);
      box(edge, f, s * (w + .705), offset, 5.081, 1.944, 1.74, .318);
      lantern(k, f, s * (w + .691), 2.623, offset + 1.103);
      box(frame, inside, 2.411 * side, .147, .42, 3.924, .173, 4.398);
      sheet(door, inside, .59, 4.733, 2.411 * side - 1.834, 2.411 * side + 1.834, .267, 0, 0, 3, 1);
      sheet(frame, inside, 3.383, 3.487, 2.411 * side - 1.834, 2.411 * side + 1.834, .311);
    }
    box(green, f, u + s * 1.273, h + 1.846, -.414, wing - 1.73, 3.23, 1.101);
    box(green, f, u, -26.127, -.425, wing + 3.54, 40.331, .764);
    box(green, f, s * (w + .261), -26.389, .334, 1.653, 39.627, .523);
    box(path, f, s * (w + .329), -26.533, -.423, 4.016, 40.092, .514);
    for (let j = 0; j < 5; j++) {
      shrub(k, f, u + (j - 2) * 1.175 + s, h + 1.941, 1.071, 1.57 + .18 * Math.sin(j));
      k.tree(f, u - s * 2.481, -10.713 - 7.533 * j, 8.271 + 1.432 * Math.cos(j + s), j % 2 ? 1 : 2);
    }
    box(recess, f, s * (w - 1.661), -20.923, .119, .243, 60.81, .024);
    for (let j = 0; j < 12; j++)
      box(stone, f, s * 2.217, 8.711 - 1.351 * j, .12, 4.218, .342, .017);
  }
}

function clubWall(k: Kit, f: Face, width: number, count: number, entrance = false) {
  const { box, edge, recess, stone, frame, door, glass } = k;
  for (let j = 0; j < count; j++) {
    const i = j - (count - 1) / 2, u = i * width / count;
    const main = entrance && i === 0, half = width / count * (main ? .438 : .326);
    const bottom = main ? .309 : .879;
    box(edge, f, u, .052, bottom - .146, half * 2 + .589, .206, 5.735 - bottom);
    box(recess, f, u, .117, bottom, half * 2 + .307, .127, 5.307 - bottom);
    box(frame, f, u, .181, bottom + .056, half * 2, .173, 5.119 - bottom);
    sheet(door, f, bottom + .169, 5.033, u - half + .096, u + half - .096, .291, 0, 0, 2, 1);
    box(frame, f, u, .309, bottom + .161, .079, .069, 4.912 - bottom);
    box(frame, f, u, .334, 3.731, half * 2, .086, .139);
    box(stone, f, u, .086, 5.464, half * 2 + .647, .376, .218);
    if (main) {
      for (const s of both) {
        box(recess, f, u + s * .164, .393, .928, .097, .1, 1.342);
        lantern(k, f, s * (half + .473), 2.164, .173);
      }
    } else {
      sheet(glass, f, bottom, bottom + .911, u - half + .116, u + half - .116, .391);
      box(frame, f, u, .423, bottom + .926, 2 * half - .194, .098, .093);
    }
  }
}

function portico(k: Kit, f: Face) {
  const { stone, edge, recess, frame, box } = k;
  const { canopy: d, portico: w } = wharfClub;
  box(stone, f, 0, d / 2, 6.116, w, d + .026, 1.526);
  box(edge, f, 0, d / 2, 6.287, w + .17, d + .201, .226);
  box(frame, f, 0, d / 2, 7.101, w + .193, d + .174, .088);
  box(edge, f, 0, d / 2, 7.182, w + .439, d + .37, .165);
  box(recess, f, 0, d / 2, 7.644, w - .378, d - .669, .092);
  chandelier(k, f, 0, d / 2, 6.116);
  for (const s of both) {
    box(stone, f, s * (w / 2 - .92), d - .94, -.428, 1.84, 1.88, 6.625);
    box(recess, f, s * (w / 2 - .92), d - .94, grade, 1.998, 2.067, .255);
    box(edge, f, s * (w / 2 - .92), d - .94, 5.986, 2.026, 2.111, .277);
    for (const offset of [2.29, 5.13]) {
      const u = offset * s;
      const p = (y: number) => f(u, y, d - .85);
      box(stone, f, u, d - .85, -.419, .993, .981, .741);
      edge.strut(p(.299), p(.524), .992, 12);
      stone.strut(p(.504), p(5.786), .743, 12);
      edge.strut(p(5.764), p(5.949), .875, 12);
      edge.strut(p(5.948), p(6.164), 1.007, 12);
      box(edge, f, u, d - .85, 6.041, 1.173, 1.103, .102);
    }
    for (let j = 0; j < 4; j++) {
      const u = s * (w / 2 - .92);
      box(edge, f, u, j * 2.181 + 1.662, 5.772, 1.409, .247, .36);
    }
  }
}

function clubHouse(k: Kit) {
  const { depth, span, wing, extension, canopy } = wharfClub;
  const { box, path, frame, stone, edge, recess, green } = k;
  const west = localFace(0, 0, Math.PI / 2);
  const court = localFace(depth, 0, -Math.PI / 2);
  box(stone, west, 0, -depth / 2, -.421, span, depth, 7.749);
  box(recess, west, 0, -depth / 2, 7.323, span - .49, depth - .429, .092);
  box(edge, west, 0, -depth / 2, 5.927, span + .335, depth + .334, .367);
  box(edge, west, 0, -depth / 2, 6.819, span + .551, depth + .491, .256);
  box(frame, west, 0, -depth / 2, 7.054, span + .214, depth + .147, .077);
  box(path, west, 0, 8.759, -.429, span + 1.747, 18.106, .571);
  box(stone, west, 0, 1.089, grade, 6.61, 2.671, .182);
  clubWall(k, west, span - .481, 9, true);
  portico(k, west);
  clubWall(k, court, span - 2 * wing - .811, 3);
  box(path, court, 0, extension / 2, -.412, span + .621, extension + 1.426, .536);
  for (const s of both) {
    const u = s * (span - wing) / 2;
    box(stone, court, u, extension / 2, -.428, wing, extension, 7.568);
    box(recess, court, u, extension / 2, 7.14, wing - .591, extension - .616, .153);
    box(edge, court, u, extension / 2, 5.861, wing + .345, extension + .219, .238);
    box(edge, court, u, extension / 2, 6.711, wing + .441, extension + .317, .186);
    box(frame, court, u, extension / 2, 6.834, wing + .226, extension + .177, .095);
    const inner = localFace(...planPoint(court, u - s * wing / 2, extension / 2), s < 0 ? Math.PI : 0);
    const outer = localFace(...planPoint(court, s * span / 2, (extension - depth) / 2), s < 0 ? 0 : Math.PI);
    const end = localFace(...planPoint(court, u, extension), -Math.PI / 2);
    clubWall(k, end, wing - .901, 2);
    clubWall(k, inner, extension - 1.162, 3);
    clubWall(k, outer, depth + extension - .646, 7);
    box(green, west, s * 11.24, canopy / 2 + 1.372, -.409, 5.944, canopy + .728, 1.167);
    for (let j = 0; j < 4; j++) shrub(k, west, s * (10.282 + j * .671), 2.9 + j * 2.3, 1.868, 2.257 - j * .104);
    k.tree(west, s * 12.281, 7.191, 8.428 + s * .771);
    box(recess, west, s * 4.253, 7.811, .141, .23, 15.479, .031);
    box(green, court, 0, 6.719 + 3.721 * s, -.417, 7.62, 1.282, 1.061);
    for (let m = 0; m < 7; m++) shrub(k, court, (m - 3) * 1.023, 6.719 + 3.721 * s, .638, .918);
    for (let j = 0; j < 4; j++)
      box(stone, west, 4.017 * s, -6.72 + (j - 1.5) * 1.618, 7.369, 4.482, 1.046, .396);
  }
  box(green, court, 0, 6.726, -.411, 4.83, 4.662, .818);
  k.tree(court, 0, 6.727, 6.428, 1);
}


// The reflecting pools are raised water tables with narrow stone lips.
// Leave a continuous paved path on both sides and a crossing between them.
const axisX = wharfGarden.x;
function basin(k: Kit, f: Face, x: number, z: number, w: number, d: number, level: number) {
  const { box, stone, recess, pool } = k;
  box(stone, f, x, z, grade - .04, w, d, level + .041 - grade);
  const dx = w / 2 - .087, dz = d / 2 - .087;
  pool.quad(f(x - dx, level + .074, z - dz), f(x - dx, level + .074, z + dz),
    f(x + dx, level + .074, z + dz), f(x + dx, level + .074, z - dz));
  for (const s of both) {
    box(recess, f, x + s * (w / 2 - .049), z, level - .01, .098, d, wharfGarden.coping + .01);
    box(recess, f, x, z + s * (d / 2 - .049), level - .01, w - .196, .098, wharfGarden.coping + .01);
  }
}

function pools(k: Kit) {
  const { box, green, path, stone, recess, frame, lamp } = k;
  const f = localFace(axisX - wharfClub.x, 0, 0);
  const start = -95.51;
  box(path, f, (start + 13) / 2, 0, -.429, 13 - start, 27.639, .548);
  box(path, f, 0, -15.764, -.427, 12.861, 5.412, .554);
  for (const [x, z, w, d, y] of wharfClub.pools) basin(k, f, x, z, w, d, y);
  for (const s of both) {
    const z = s * 9.883;
    box(green, f, -41.512, z, -.42, 59.426, 6.887, .87);
    box(green, f, -41.42, s * 6.889, .438, 58.973, .782, .458);
    box(stone, f, -41.462, s * 6.401, .106, 59.678, .232, .243);
    box(recess, f, -41.525, s * 5.379, .118, 59.649, .161, .024);
    box(stone, f, 0, s * 7.799, .113, 17.633, 1.17, .034);
    box(recess, f, 0, s * 8.952, .117, 17.152, .19, .051);
    box(green, f, -83.107, s * 11.31, -.411, 21.163, 4.509, .977);
    for (let j = 0; j < 9; j++) {
      const x = -14.17 - 6.818 * j;
      k.tree(f, x, z, 9.667 + 1.232 * Math.cos(j * 1.332 + s), j % 2 ? 8 : 2);
      shrub(k, f, x + .941, s * 8.213, 1.891, 1.364 + .591 * Math.sin(j * 1.232));
      if (j % 2) continue;
      box(frame, f, x, s * 6.241, grade, .251, .26, .671);
      box(lamp, f, x, s * 6.241, .631, .291, .282, .125);
    }
    for (let j = 0; j < 4; j++) {
      const x = -93.856 + j * 3.958;
      shrub(k, f, x, s * 11.307, 2.126, 1.728 + .337 * Math.cos(j));
    }
  }
  for (let j = 0; j < 11; j++) {
    box(stone, f, -78.61, -6.342 + 1.267 * j, .112, 6.317, .648, .038);
    box(recess, f, -87.062 + .762 * j, 0, .116, .314, 15.47, .023);
  }
}


const fountainZ = wharfGarden.z;

function lathe(m: Members, f: Face, profile: Plan, count: number) {
  const pt = ([r, y]: Point, j: number) => {
    const t = Math.PI * 2 * (j % count) / count;
    return f(r * Math.sin(t), y, -r * Math.cos(t));
  };
  for (let j = 0; j < count; j++) {
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1], b = profile[i];
      m.quad(pt(a, j), pt(b, j), pt(b, j + 1), pt(a, j + 1));
    }
    const last = profile[profile.length - 1];
    m.triangle(pt(last, j), f(0, last[1]), pt(last, j + 1));
  }
}

// Carved stone bowls and the low balustrade on the sides of the southern
// parterre. The entrances line up with the channel and the east-west path.
function fountain(k: Kit, f: Face) {
  const { box, frame, pool, stone, edge, recess, lamp, green } = k;
  lathe(stone, f, [[wharfGarden.basin, -.414], [wharfGarden.basin, .347], [3.807, .451], [3.804, .759], [3.93, .817],
    [3.942, .971], [3.501, .968], [3.433, .688]], 32);
  lathe(pool, f, [[3.46, .754], [3.46, .869]], 32);
  lathe(edge, f, [[1.194, .841], [1.155, 1.32], [.901, 1.39], [.514, 1.846], [.483, 2.314],
    [.742, 2.516], [1.407, 2.757], [1.498, 2.978], [1.518, 3.136], [1.338, 3.129]], 20);
  lathe(stone, f, [[.496, 3.117], [.419, 3.329], [.24, 3.756], [.429, 3.816], [.892, 3.972],
    [.927, 4.087], [.776, 4.108]], 16);
  lathe(frame, f, [[.168, 4.062], [.174, 4.396], [.105, 4.466]], 8);
  for (const s of both) {
    for (const t of both) {
      const arm = Math.atan2(t, s), radius = wharfGarden.balustrade;
      const point = (a: number, y: number, r = radius) => f(r * Math.cos(a), y, r * Math.sin(a));
      const arc = (i: number) => arm + wharfGarden.angle * (i / 8 - .5);
      for (const y of [.227, 1.147]) {
        edge.chain(Array.from({ length: 9 }, (_, j) => point(arc(j), y)), .282, 4, false, .206);
      }
      for (let i = 0; i <= 8; i++) {
        const a = arc(i);
        if (i === 0 || i === 8) {
          const x = radius * Math.cos(a), z = radius * Math.sin(a);
          box(stone, f, x, z, -.418, .759, .756, 1.694);
          box(edge, f, x, z, 1.243, .916, .917, .207);
          stone.strut(point(a, 1.45), point(a, 1.82), .623, 8);
          frame.strut(point(a, 1.818), point(a, 1.917), .683, 8);
          lamp.strut(point(a, 1.672), point(a, 1.787), .637, 8);
          shrub(k, f, x, z, .449, .681, 1.896);
        } else {
          stone.strut(point(a, .328), point(a, 1.142), .194, 6);
          edge.strut(point(a, .47), point(a, .727), .29, 6);
        }
      }
      box(green, f, 13.838 * s, 12.746 * t, -.416, 6.95, 7.07, 1.27);
      k.tree(f, 13.791 * s, 12.572 * t, 8.554 + s * t * 1.177, 2);
    }
  }
  for (let j = 0; j < 32; j++) {
    const pt = (i: number, r: number) => f(r * Math.sin(i * Math.PI / 16), .169, -r * Math.cos(i * Math.PI / 16));
    for (const r of [4.542, 7.549, 9.224])
      recess.quad(pt(j, r), pt(j + 1, r), pt(j + 1, r + .191), pt(j, r + .191));
    if (!(j % 2)) stone.quad(pt(j, 4.791), pt(j + 1, 4.791), pt(j + 1, 7.5), pt(j, 7.5));
  }
}

function channel(k: Kit) {
  const { box, green, path, edge, stone, recess, frame, lamp } = k;
  const f = localFace(0, 0, 0);
  box(path, f, 0, -53.152, -.421, 12.917, 54.83, .551);
  box(path, f, 0, -.318, -.424, 35.613, 52.168, .563);
  basin(k, f, ...wharfGarden.channel);
  for (const s of both) {
    box(green, f, s * 5.434, -57.587, -.42, 1.684, 34.108, .895);
    box(stone, f, s * 2.022, -57.51, .128, .248, 35.143, .061);
    box(green, f, s * 5.446, -57.708, .471, 1.381, 33.774, .362);
    for (const u of [2.369, 3.373, 4.411])
      box(recess, f, s * u, -57.453, .126, .141, 34.981, .031);
    for (let j = 0; j < 7; j++) {
      const x = s * 5.383, z = -42.714 - j * 4.993;
      k.tree(f, x, z, 9.552 + Math.sin(j * 1.972) * 1.136, 8);
      for (const t of both) recess.strut(f(x, .781, z + t * 1.271), f(x, 2.722, z), .041);
      if (j % 2) {
        box(frame, f, s * 4.766, z + 1.487, grade, .422, .432, .993);
        box(lamp, f, s * 4.766, z + 1.487, .894, .457, .456, .172);
      }
    }
    box(green, f, s * 9.277, -32.222, -.419, 5.436, 13.606, 1.277);
    box(edge, f, s * 9.267, -25.324, grade, 5.696, .31, .379);
    k.tree(f, s * 9.361, -31.427, 8.375 + s * .697);
    for (const a of both) {
      box(stone, f, 15.714 * s, 6.256 * a, .132, .416, 12.164, .027);
      box(recess, f, 5.237 * s, 15.218 * a, .132, 9.337, .262, .032);
      box(frame, f, 10.18 * s, 10.161 * a, grade, .47, .478, 1.194);
      box(lamp, f, 10.18 * s, 10.161 * a, .967, .507, .492, .274);
    }
  }
  fountain(k, f);
}

function lawns(k: Kit, anchor: Point, north: boolean, side: number) {
  const { box, green, path, stone, recess, frame } = k;
  const f = localFace(axisX - anchor[0], fountainZ - anchor[1], 0);
  const u = 37.617 * side;
  const d = north ? -17.75 : 13.109;
  const width = 39.351, deep = north ? 27.852 : 18.083;
  box(path, f, u, d, -.419, width, deep, .537);
  box(green, f, u, d, -.408, width - 4.749, deep - 4.816, .71);
  box(green, f, u + side * 15.741, d, .289, 2.416, deep - 4.921, .749);
  box(green, f, u, d + (north ? -1 : 1) * (deep / 2 - 3.47), .286, width - 4.954, 2.012, .664);
  for (const s of both) {
    box(stone, f, u + s * (width / 2 - 2.182), d, .114, .323, deep - 4.511, .215);
    box(stone, f, u, d + s * (deep / 2 - 2.235), .115, width - 4.277, .313, .217);
  }
  box(recess, f, u - side * 16.841, d, .284, .326, deep - 5.247, .329);
  if (north) {
    box(path, f, u, .12, -.427, width + .21, 7.873, .574);
    for (let j = 0; j < 9; j++) {
      box(recess, f, u + (j - 4) * 4.264, .121, .143, .168, 7.873, .026);
      if (j % 2) continue;
      box(frame, f, u + (j - 4) * 4.264, -4.263, .13, .34, .342, 1.211);
      box(k.lamp, f, u + (j - 4) * 4.264, -4.263, 1.013, .398, .392, .188);
    }
  }
  for (let j = 0; j < 5; j++) {
    const x = u + (j - 2) * 6.183;
    const z = d + (north ? -1 : 1) * (deep / 2 - 4.336);
    k.tree(f, x, z, 7.753 + 1.496 * Math.sin(j + side), j % 2 ? 1 : 2);
    shrub(k, f, x, z + (north ? 1 : -1) * 1.793, 1.715, 1.45 + .331 * Math.sin(j));
  }
  k.tree(f, u + side * 14.893, d, 8.197 + side * .427);
  if (north) k.tree(f, u + side * 15.023, d + 7.047, 9.496 - side * .498);
}

const residential: ShanghaiSite[] = houses.map(house => ({
  key: house.key, ways: house.ways, requires: house.requires,
  build(lots, material) {
    const { title, anchor, ways } = house;
    const site = block('Wharf E18 ' + title, anchor, lots, material);
    const k = kit(site);
    const outline = ways.length ? site.outline(ways[0]) :
      wharfWest.points.map(([x, z]): Point => [x - anchor[0], z - anchor[1]]);
    if (ways.length === 2) {
      const east = site.outline(ways[1]);
      outline.splice(1, 2, east[1], east[2]);
    }
    const p = plate(outline, house);
    k.box(k.stone, p.axis, 0, 0, -.42, p.span, p.depth, p.roof - .204);
    k.box(k.recess, p.axis, 0, 0, -.418, p.span + 2.296, p.depth + 2.296, .418 + base);
    elevation(k, p, p.north, p.span);
    elevation(k, p, p.south, p.span);
    for (const side of p.ends) elevation(k, p, side, p.depth, true);
    doorway(k, p.street);
    roofGarden(k, p);
    forecourt(k, p);
    if (house.key === wharfWest.key) gate(k, anchor);
    if (house.key === 'tangqiaoWharfNorth') {
      for (const s of both) {
        k.tree(p.street, s * 7.639, 11.483, 10.269 + s * .72, 8);
        k.tree(p.street, s * 15.054, 12.657, 9.113 + s * .613);
        k.box(k.green, p.street, s * 12.896, 11.578, -.415, 13.561, 3.349, 1.039);
        for (let j = 0; j < 6; j++) shrub(k, p.street, s * (7.161 + 2.243 * j), 11.342, 1.483, 1.26 + .161 * j);
      }
    }
    if (house.door === 'north') {
      gardenEdges(k, p);
      lawns(k, anchor, anchor[1] < fountainZ, anchor[0] < axisX ? -1 : 1);
    }
    return k.done();
  },
}));

const club: ShanghaiSite = {
  key: wharfClub.key, ways: [], requires: [1286966440, 1286966443, 1286966445],
  build(lots, material) {
    const site = block('Wharf E18 Club', [wharfClub.x, wharfClub.z], lots, material);
    const k = kit(site);
    clubHouse(k);
    pools(k);
    return k.done();
  },
};

const garden: ShanghaiSite = {
  key: wharfGarden.key, ways: [], requires: [1286966440, 1286966441, 1286966437, 1286966438],
  build(lots, material) {
    const site = block('Wharf E18 Parterre', [axisX, fountainZ], lots, material);
    const k = kit(site);
    channel(k);
    return k.done();
  },
};

export const wharfSites: ShanghaiSite[] = [...residential, club, garden];
