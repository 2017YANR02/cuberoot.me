import { both, palette } from './space-shanghai-banks31-laobaidu-baifuda-kit';
import {
  baifudaRows, gardens, porch, treeAxis, treeStations, type BaifudaRow,
} from './space-shanghai-banks31-laobaidu-baifuda-west-plan';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { cage, cooler, windowBay } from './space-shanghai-banks31-laobaidu-windows';
import { block, length, localFace, planPoint, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Shanghai Pudong elevator survey, row 24, p. 74. Six storeys, half
// landings, projecting porches and bays confined to floors four to six.
// https://www.pudong.gov.cn/016002005/20231215/771772/fab507c0ee3243d781ae94e5af0d8ebd.pdf#page=74
// https://m.fang.com/xiaoqu/sh/1210008790/0.html
const first = .527, pitch = 2.934, eaves = first + 6 * pitch;
const south = 5.537, north = porch.face;

function house(k: ReturnType<typeof palette>, row: BaifudaRow) {
  const { width, heading } = row;
  const half = width / 2;
  const frame = localFace(0, 0, heading);
  const at = (u: number, v: number, angle = 0) => localFace(...planPoint(frame, u, v), heading + angle);
  const entrance = at(0, north, Math.PI), rear = at(0, south);
  const tree = courtyardTrees(k.site, 'Lane garden', 0x454e30, .017, .698);
  const zinc = new Members(k.site.g, k.site.finish('Blue grey roof', 0x6989a0, .208, .53, .037));
  return { ...k, ...row, half, frame, at, entrance, rear, tree, zinc };
}
type Slab = ReturnType<typeof house>;

// Triangular porch roofs with projecting red tiles and a white fascia.
// The door is on the low landing, recessed behind the projecting side walls.
function door(k: Slab, x: number, index: number) {
  const { entrance: f, ivory, red, stone, charcoal, lamp, dark, aluminium, box, pane } = k;
  const depth = north - porch.front, h = 3.176, peak = 4.416, e = porch.width / 2;
  const top = depth + .347;
  for (const s of both) {
    const a = x + s * e;
    box(ivory, f, a - s * .223, -.365, depth * .481, .446, 3.541, depth * 1.045);
    box(stone, f, a - s * .221, -.364, depth * .481, .541, 1.158, depth * 1.068);
    box(dark, f, x + s * .549, .291, .842, 1.101, 2.485, .164);
    sheet(pane, f, 1.044, 2.522, x + s * .549 - .411, x + s * .549 + .411, .934, index + s, 0, index + s + 1, 1);
    for (let j = -2; j <= 2; j++) {
      const u = x + s * .549 + j * .146;
      sheet(dark, f, 1.026, 2.557, u - .023, u + .023, .974);
    }
    for (const y of [1.131, 2.392]) box(aluminium, f, x + s * .526, y, 1.014, 1.008, .061, .051);
    box(aluminium, f, x + s * .083, .817, 1.083, .049, .749, .05);
    const outer = a + s * .265;
    const p = (out: number) => f(outer, h, out);
    const q = (out: number) => f(x, peak, out);
    if (s > 0) red.quad(q(top), p(top), p(.012), q(.012));
    else red.quad(p(top), q(top), q(.012), p(.012));
    red.strut(p(top), q(top), .123, 4, .165);
    ivory.strut(f(a, h - .063, top - .033), f(x, peak - .183, top - .033), .164, 4, .207);
    for (let i = 1; i <= 10; i++) {
      const t = i / 11, u = x + (outer - x) * t, y = peak - (peak - h) * t;
      red.strut(f(u, y + .037, .014), f(u, y + .037, top), .077, 5);
    }
  }
  box(stone, f, x, -.364, depth / 2, porch.width, .645, depth + .127);
  box(stone, f, x, -.26, depth + porch.step * .498, porch.width, .368, porch.step);
  box(ivory, f, x, .107, depth + .134, porch.width, .106, .331);
  box(ivory, f, x, 2.778, depth * .534, porch.width + .148, .424, depth * 1.096);
  ivory.triangle(f(x - e - .137, h, depth + .118), f(x + e + .137, h, depth + .118), f(x, peak, depth + .118));
  ivory.strut(f(x, 3.257, depth + .196), f(x, 3.424, depth + .196), .087);
  box(lamp, f, x, 2.688, 1.718, .851, .093, .231);
  box(dark, f, x - e + .223, 1.429, depth + .075, .339, .539, .088);
  sheet(ivory, f, 1.747, 1.886, x - e + .104, x - e + .343, depth + .132);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const a = x - e + .128 + i * .077;
    sheet(aluminium, f, 1.493 + j * .069, 1.533 + j * .069, a, a + .044, depth + .129);
  }
  // The hedge between gates is interrupted at every stair, as in the
  // alley photograph. Keep the tree roots inside the raised beds.
  for (const s of both) {
    const u = x + s * gardens.offset, v = gardens.depth / 2;
    box(stone, f, u, -.364, v, gardens.half * 2, .869, gardens.depth);
    box(charcoal, f, u, .499, v, gardens.half * 2 - .137, .091, gardens.depth - .139);
    box(red, f, u, .429, 2 * v, gardens.half * 2 + .058, .126, .123);
    for (const a of both) box(red, f, u + a * gardens.half, .429, v, .116, .125, 2 * v);
    const h = 1.821 + .413 * Math.cos(index * 3.61 + s);
    k.tree([...f(u, .559, v), .276, h, 1.287, 1.092, k.heading, 1, 4711 + index * 11 + s]);
  }
}

function kitchen(k: Slab, x: number, j: number, seed: number) {
  const { box, entrance: f, paint, charcoal, dark, aluminium } = k;
  const y = first + pitch * j;
  if (j < 3) {
    windowBay(k, f, x, y + .873, 1.924, 1.689, 2, seed, charcoal);
    if (j < 2) cage(k, f, x, y + .81, 2.037, 1.867);
    return;
  }
  const d = 1.394, w = 2.421;
  box(paint, f, x, y + .117, d * .495, w, 2.689, d * 1.011);
  const front = k.at(-x, north - d, Math.PI);
  windowBay(k, front, 0, y + .981, w - .146, 1.638, 3, seed + j, charcoal);
  for (const s of both) {
    const face = k.at(-x + s * w / 2, north - d / 2, -s * Math.PI / 2);
    windowBay(k, face, 0, y + .981, 1.132, 1.638, 1, seed + s, charcoal);
  }
  box(aluminium, f, x, y + 2.726, d / 2, w + .155, .118, d + .136);
  if (seed % 5 === 0) {
    const a = x - 1.384, b = x + 1.384;
    dark.quad(f(a, y + 2.379, 2.347), f(b, y + 2.379, 2.347), f(b, y + 2.821, d), f(a, y + 2.821, d));
    sheet(dark, f, y + 2.199, y + 2.379, a, b, 2.347);
  }
  if (seed % 3 === 0) {
    for (const s of both)
      aluminium.strut(f(x + s * .861, y + .849, d), f(x + s * .861, y + .949, d + 1.157), .042);
    for (const v of [.524, .967]) aluminium.strut(f(x - .997, y + .939, d + v), f(x + .997, y + .939, d + v), .047);
  }
}

function flights(k: Slab) {
  const { box, entrance: f, rear, width, stone, ivory, aluminium, charcoal, dark, paint } = k;
  for (let i = 0; i < 4; i++) {
    const x = width * (i - 1.5) / 4;
    door(k, x, i);
    for (const s of both) {
      const u = x + s * width * .071, across = x + s * width * .102;
      const line = x + s * width * .119;
      ivory.strut(f(line, .165, .106), f(line, eaves, .106), .117, 6);
      box(paint, rear, u, .118, .554, 3.627, eaves - .111, 1.151);
      for (let j = 0; j < 6; j++) {
        const y = first + j * pitch, phase = i * 12 + s * 3 + 5 * j + 4;
        kitchen(k, u, j, phase);
        windowBay(k, f, x + s * 1.671, y + .914, .831, 1.614, 1, phase, charcoal);
        if (j < 2) cage(k, f, x + s * 1.671, y + .871, .977, 1.743);
        if (j % 2 === 1 && phase % 3 !== 1) cooler(k, f, across + s * .254, y + .752, phase, .879);
        const sun = k.at(u, south + 1.129);
        windowBay(k, sun, 0, y + .877, 3.391, 1.836, 4, phase, phase % 4 === 0 ? dark : ivory);
        windowBay(k, rear, x + s * 1.087, y + .934, 1.406, 1.578, 2, phase, ivory);
        box(ivory, sun, 0, y + .092, .017, 3.846, .159, .338);
        if (j <= 1) cage(k, sun, 0, y + .837, 3.433, 1.939);
        if (phase % 4 === 1) cooler(k, rear, x + s * 1.366, y + .092, phase);
        if (j > 0) {
          for (const t of both)
            aluminium.strut(sun(t * 1.294, y + 2.33, .104), sun(t * 1.294, y + 2.392, 1.001), .052);
          for (const v of [.499, .879]) aluminium.strut(sun(-1.586, y + 2.391, v), sun(1.586, y + 2.391, v), .046);
        }
      }
    }
    for (let j = 1; j < 6; j++) {
      const y = first + j * pitch + .761;
      windowBay(k, f, x, y, 1.019, 1.99, 2, i * 2 + j, dark, true);
    }
    for (const y of [5.747, 5.837, 5.921]) {
      const p = (s: number) => f(x + s * width / 8, y - (s === 0 ? .227 : 0), .743);
      charcoal.chain([p(-1), p(0), p(1)], .024);
    }
    for (const s of both) {
      const z = x + s * 1.461;
      stone.strut(f(z, 5.62, .076), f(z, 5.71, .864), .086);
    }
  }
}

function ends(k: Slab) {
  const { box, half, frame, paint, stone, ivory, aluminium, dark } = k;
  const z = (south + north) / 2;
  box(stone, frame, 0, -.38, z, half * 2 + .047, .941, south - north + .073);
  box(paint, frame, 0, .517, z, half * 2, eaves - .486, south - north);
  for (const s of both) {
    const end = k.at(-s * half, 0, s * Math.PI / 2);
    for (const v of [-5.831, 4.839]) {
      aluminium.strut(end(v, .142, .133), end(v, eaves + .286, .133), .109, 6);
      for (let j = 0; j < 24; j++) {
        const y = .621 + j * .718;
        sheet(ivory, end, y, y + .341, v - .388, v + .388, .047);
      }
    }
    for (let j = 0; j < 6; j++) {
      const y = first + pitch * j;
      windowBay(k, end, .296, y + .913, 2.093, 1.557, 3, j + s, dark, true);
      if (j <= 1) cage(k, end, .296, y + .877, 2.218, 1.71);
      if (j % 3 !== 2) cooler(k, end, -1.717, y + .807, j + 3);
    }
    box(ivory, frame, s * (half - .107), eaves - .628, 0, .298, .121, 12.984);
  }
}

function roof(k: Slab) {
  const { frame: f, box, half, aluminium, dark, red, ivory, stone, zinc } = k;
  const x = half + .386, z = 7.067, ridge = eaves + 2.679;
  const a = f(-x, eaves, -z), b = f(x, eaves, -z);
  const c = f(x, eaves, z), d = f(-x, eaves, z);
  const p = f(6.219 - x, ridge, 0), q = f(x - 6.219, ridge, 0);
  zinc.quad(a, p, q, b);
  zinc.triangle(b, q, c);
  zinc.quad(d, c, q, p);
  zinc.triangle(a, d, p);
  zinc.flush();
  box(ivory, f, 0, eaves - .269, 0, 2 * x, .269, 2 * z);
  red.chain([a, b, c, d], .207, 4, true, .234);
  for (const v of [[a, p], [b, q], [c, q], [d, p], [p, q]]) aluminium.strut(v[0], v[1], .143);
  for (let i = -21; i <= 21; i++) {
    const u = i * (x - 6.351) / 21;
    for (const s of both)
      ivory.strut(f(u, ridge + .013, 0), f(u, eaves + .019, z * s), .047);
  }
  for (const v of [-3.547, 3.547]) {
    const x = half - 2.951, y = (ridge + eaves) / 2;
    aluminium.strut(f(-x, y, v), f(x, y, v), .079);
  }
  for (let i = 0; i < 4; i++) {
    const u = half * (i - 1.5) / 2;
    box(stone, f, u, eaves + .234, -4.479, 2.214, 1.879, 3.222);
    box(aluminium, f, u, eaves + 2.092, -4.479, 2.577, .185, 3.464);
    const face = k.at(u, -6.088, Math.PI);
    box(dark, face, 0, eaves + .881, .046, 1.546, .913, .113);
    for (let j = 0; j < 5; j++) {
      const y = eaves + 1.013 + .146 * j;
      sheet(ivory, face, y, y + .057, -.703, .703, .122);
    }
    for (const s of both) {
      const x = u + s * 2.677;
      box(stone, f, x, eaves, 3.762, .627, 1.831, .751);
      box(ivory, f, x, eaves + 1.819, 3.762, .817, .099, .937);
    }
  }
}

function lane(k: Slab) {
  const { strip, frame, half, tree, stone, aluminium, charcoal, ivory } = k;
  const edge = porch.front - porch.step - 2.5;
  strip(stone, frame, -half - 1.256, half + 1.182, edge, 7.072, -.039);
  // The southern row faces existing service 1429734882. Leave its
  // carriageway untouched. The northern forecourt stops at the old block.
  if (k.lane > 7) {
    strip(aluminium, frame, -half, half + 2.871, -14.168, edge, -.039);
    strip(aluminium, frame, -8.411, half + 2.871, edge - k.lane, -14.168, -.039);
  } else {
    strip(aluminium, frame, -half, half, -12.787, edge, -.039);
  }
  strip(aluminium, frame, -half, half + 1.161, 7.071, 19.542, -.064);
  strip(charcoal, frame, -25.823, 26.196, treeAxis - .773, treeAxis + .845, -.039);
  for (const s of both)
    strip(stone, frame, -25.827, 26.191, treeAxis + s * .797, treeAxis + s * .797 + .071, -.023);
  treeStations.forEach((u, i) => {
    const h = 5.476 + Math.sin(u) * 1.329;
    tree([...frame(u, -.044, treeAxis), 3.537, h, 3.263, 2.987, k.heading, 2, 1641 + i * 12]);
  });
  for (let i = 0; i <= 18; i++) {
    const u = (i - 9) * 2.773;
    strip(ivory, frame, u, u + .097, 14.792, 19.364, -.037);
  }
  strip(ivory, frame, -24.953, 25.044, 14.689, 14.778, -.032);
}

export const baifudaWestSites: ShanghaiSite[] = baifudaRows.map(row => ({
  key: row.key,
  ways: [row.way],
  build(lots, material, font) {
    const site = block('Baifuda West Range ' + row.key.slice(-2), row.origin, lots, material);
    const k = house(palette(site, font), row);
    const plan = site.outline(row.way);
    const corners: Plan = [[-1, -1], [-1, 1], [1, 1], [1, -1]];
    if (plan.length !== 4 || corners.some(([x, z], i) => length(plan[i], planPoint(k.frame, x * k.half, z * 6.705)) > .137))
      throw Error('Recheck the two west ranges of Lane 1650');
    ends(k);
    flights(k);
    roof(k);
    lane(k);
    return k.done();
  },
}));
