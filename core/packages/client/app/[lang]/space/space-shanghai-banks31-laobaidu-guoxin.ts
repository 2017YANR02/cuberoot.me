import type { Material } from 'three';
import { guoxinArcade } from './space-shanghai-banks31-laobaidu-plan';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import {
  between, block, counterclockwise, front, length, localFace, panel,
  type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { reflectivePool } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Guoxin Century Seaview, between the western Xiangyuan estate and
// Tangqiao Road. The two apartment slabs and the south office share
// the three rising cornices, blue glazed returns and fluted stone piers.
// https://house.leju.com/sh/56574/xinxi/
// https://sh.lizihang.com/loupan/598282.html
const both = [-1, 1] as const;
const grade = .132, base = 8.15, pitch = 3.1;
const profiles = [
  { key: 'tangqiaoGuoxinNorth', name: 'north', way: 369549397, origin: [911.4, 4227.23] as Point },
  { key: 'tangqiaoGuoxinMiddle', name: 'middle', way: 369549486, origin: [966.35, 4309.73] as Point },
  { key: guoxinArcade.key, name: 'south', way: 369549413, origin: [986.93, 4369.38] as Point },
];

function kit(site: ReturnType<typeof block>, office: boolean) {
  const { g, finish } = site;
  const batch = (m: Material) => new Members(g, m);
  const members = {
    pane: batch(curtain(finish('Deep blue windows', 0x3b4e68, .388, .217, .006), office ? 'laminate' : 'apartment')),
    blue: batch(curtain(finish('Cobalt returns', 0x4b6785, .297, .226, .004), 'bluecap')),
    hall: batch(curtain(finish('Door glazing', 0x43555e, .287, .221, .016), 'entrance')),
    stone: batch(exteriorFinish(finish('Granite facing', 0xbeaa94, .056, .682, .057), 'ashlar')),
    cornice: batch(exteriorFinish(finish('Pale fluting', 0xe0ccb4, .066, .622, .032), 'cladding')),
    dark: batch(finish('Iron canopy', 0x2e302e, .496, .287, .022)),
    brass: batch(exteriorFinish(finish('Inset metal', 0x948165, .611, .324, .047), 'bronze')),
    paths: batch(exteriorFinish(finish('Garden paths', 0xa8a291, .026, .767, .06), 'terrace')),
    water: batch(reflectivePool(finish('Water stairs', 0x244549, .382, .183, .012))),
    leaf: batch(bedding(finish('Garden hedges', 0x515632, .011, .939, .026))),
    lamp: batch(outlineLight(finish('Pier lights', 0xffdfa8, .159, .271, 1.94))),
  };
  const plant = courtyardTrees(site, 'Courtyard trees', 0x645881, .018);
  function tree(f: Face, u: number, z: number, height: number, kind: number) {
    const slim = kind === 1;
    plant([...f(u, .144, z), height * .362, height * .638, height * (slim ? .259 : .363),
      height * .312, z * .219, kind]);
  }
  const box = (m: Members, f: Face, u: number, z: number, y: number, w: number, d: number, h: number) =>
    panel(g, f, [w, h, d], [u, y + h / 2, z], m.material);
  function done() {
    for (const m of Object.values(members)) m.flush();
    return site.group();
  }
  return { ...members, box, tree, done, office };
}
type Kit = ReturnType<typeof kit>;

function axes(plan: Plan) {
  const ring = counterclockwise(plan);
  const north = Math.min(...ring.map(p => p[1])), j = ring.findIndex(p => p[1] === north);
  const [a, b, c, d] = ring.slice(j).concat(ring.slice(0, j));
  const width = (length(a, b) + length(c, d)) / 2, depth = (length(b, c) + length(d, a)) / 2;
  const centre = between(between(a, c, .5), between(b, d, .5), .5);
  const heading = Math.atan2(b[1] + c[1] - a[1] - d[1], b[0] + c[0] - a[0] - d[0]);
  const axis = localFace(...centre, heading);
  const broad = (s: number) => s < 0 ? front(a, b) : front(c, d);
  const end = (s: number) => s < 0 ? front(d, a) : front(b, c);
  return { axis, broad, end, width, depth };
}
type Lot = ReturnType<typeof axes>;

// Three full glazed elevations run uninterrupted from the second
// storey. Stone spandrels interrupt the glass between floor levels.
function setback(k: Kit, lot: Lot, tier: number) {
  const { stone, cornice, blue, pane, dark, brass, lamp, box, office } = k;
  const { axis, broad, width, depth } = lot;
  const floors = 26 + tier, top = base + floors * pitch;
  const span = width / 3, centre = (tier - 1) * span;
  const bays = office ? 4 : 3, panes = office ? 2 : 3, bay = span / bays;
  for (const s of both) {
    const f = broad(s), x = centre * s, l = x - span / 2, r = x + span / 2;
    const n = bays * panes, uv = n * (1 + (tier - 1) * s);
    sheet(pane, f, base, top, l, r, -.12, uv, 0, uv + n, floors);
    for (let j = 1; j <= floors; j++) {
      const h = base + j * pitch;
      const deep = j === floors || j === floors - 2;
      const left = l + .051, right = r - .051, y = h - (deep ? 1.073 : .691);
      sheet(stone, f, y, h, left, right, .134);
      cornice.quad(f(left, y, -.123), f(right, y, -.123), f(right, y, .134), f(left, y, .134));
      if (deep || j % 6 === 0) {
        box(cornice, f, x, .172, y + .157, span - .076, .169, .115);
        sheet(brass, f, y + .29, y + .351, left, right, .219);
      }
    }
    for (let j = 0; j < n; j++) {
      const major = j % panes === 0;
      const w = major ? .872 : .201, d = major ? .747 : .324;
      const u = l + j * bay / panes;
      box(major ? stone : cornice, f, u, d / 2 - .189, base - .19, w, d, top - base + .272);
      if (!major) continue;
      box(cornice, f, u, .496, base + .089, .352, .138, top - base + .18);
      sheet(lamp, f, base + .537, top - .218, u - .071, u + .071, .613);
      box(brass, f, u, .582, top - 1.053, .117, .083, 1.259);
    }
    box(cornice, f, r - .19, .221, base - .182, .407, .817, top - base + .562);
    box(stone, f, x, .13, top - .327, span + .158, 1.138, .634);
    box(cornice, f, x, .285, top + .307, span + .378, 1.226, .228);
    // The cool glass screens sit inside the uppermost lit ledge.
    sheet(blue, f, top + .28, top + 2.218, l + .081, r - .081, -.384, uv, 0, uv + n, 1);
    for (let j = 0; j <= bays; j++)
      box(brass, f, l + j * bay, -.312, top + .331, .088, .384, 1.969);
    box(dark, f, x, -.379, top + 2.173, span, .264, .127);
    sheet(lamp, f, top + .122, top + .249, l, r, .707);
  }
  box(dark, axis, centre, 0, top - .27, span, depth, .601);
  box(stone, axis, centre, 0, top + .331, span * .651, depth * .469, 3.47);
  box(cornice, axis, centre, 0, top + 3.801, span * .679, depth * .483, .293);
  for (const side of both) {
    box(dark, axis, centre + side * 2.04, 0, top + 4.094, 3.337, 5.525, .411);
    for (let j = -2; j <= 2; j++)
      brass.strut(axis(centre + side * 2.04 - 1.591, top + 4.551, j * 1.068),
        axis(centre + side * 2.04 + 1.591, top + 4.551, j * 1.068), .27, 4, .128);
  }
  if (tier !== 0) {
    const edge = centre - span / 2;
    box(blue, axis, edge, 0, top - pitch + .186, .379, depth - .698, pitch + 2.097);
    for (let j = -3; j <= 3; j++)
      box(brass, axis, edge - .201, j * depth * .131, top - pitch + .226, .13, .108, pitch + 1.915);
  }
}

// From 87 Tangqiao Xinlu the river ends show uninterrupted cobalt
// glazing between stone piers. The two centre piers and the stone
// spandrels belong on the opposite end, seen from Puming Road.
// https://www.21boya.cn/dianping/images/upload/coverimg/202401/203785689565a79c3e1e2ec.jpg
function riverReturn(k: Kit, lot: Lot) {
  const { stone, cornice, blue, brass, dark, lamp, box } = k;
  const f = lot.end(-1), h = lot.depth / 2, floors = 26, top = base + floors * pitch;
  const half = h - 1.468;
  sheet(blue, f, grade, top, -h, h, .046, 0, -2, 9, floors);
  sheet(blue, f, top, top + 2.304, -half, half, -.083, 0, 0, 9);
  for (let i = -4; i <= 4; i++) {
    const x = i * half / 4;
    box(dark, f, x, .121, grade, .094, .149, top + 2.214);
  }
  for (let j = 0; j <= floors; j++) {
    const y = base + j * pitch;
    sheet(dark, f, y - .176, y + .066, -half, half, .154);
    if (j % 3 === 0) sheet(brass, f, y + .067, y + .135, -half, half, .157);
  }
  for (const s of both) {
    const x = s * (h - .574);
    box(stone, f, x, .083, grade - .41, 1.864, .994, top - .792);
    box(cornice, f, x, .581, grade, 1.182, .211, top - .881);
    box(brass, f, x + s * .539, .737, grade + .24, .168, .122, top - 1.218);
    sheet(lamp, f, base, top - 1.127, x - .073, x + .073, .723);
    box(blue, f, x, -.061, top - .845, 1.501, .29, 2.289);
  }
  box(dark, f, 0, -.058, top + 2.21, half * 2 + .154, .331, .151);
}

function sideReturn(k: Kit, lot: Lot) {
  const { stone, cornice, blue, brass, dark, lamp, box } = k;
  const f = lot.end(1), h = lot.depth / 2;
  const floors = 28, top = base + floors * pitch;
  const centre = .297 * h;
  sheet(blue, f, grade, top, -h, h, .069, 0, -2, 12, floors);
  sheet(blue, f, top + .029, top + 2.197, -h + .287, h - .287, -.128, 0, 0, 12);
  for (let j = -4; j <= 4; j++)
    box(dark, f, j * h / 6, .123, grade, .081, .132, top);
  for (const sign of both) {
    const x = sign * (h - 1.064);
    box(stone, f, x, .042, grade - .41, 2.571, 1.069, top + .486);
    box(cornice, f, x, .627, grade + .013, 1.691, .194, top + .255);
    box(brass, f, x + .442 * sign, .775, grade + .404, .198, .091, top - .423);
    box(stone, f, centre * sign, .208, grade - .37, .846, .772, top + .179);
    box(cornice, f, centre * sign, .577, grade, .361, .182, top + .229);
    sheet(lamp, f, base, top - .519, x - .068, x + .068, .779);
    for (let j = 1; j <= floors; j++) {
      const y = base + j * pitch;
      const u = sign * (centre + (h - centre) * .448);
      sheet(stone, f, y - .762, y, u - h * .218, u + h * .218, .202);
    }
  }
  box(stone, f, 0, .182, top - .247, lot.depth + .394, 1.19, .553);
  box(cornice, f, 0, .241, top + .306, lot.depth + .78, 1.19, .231);
  for (let j = -4; j <= 4; j++)
    box(brass, f, j * h * .24, -.029, top + .496, .119, .19, 1.714);
  box(dark, f, 0, -.137, top + 2.158, lot.depth - .48, .253, .143);
}

// Hanging canopies and recessed brass-framed doors face the water garden.
function threshold(k: Kit, f: Face, u: number, prominent: boolean) {
  const { stone, dark, brass, hall, lamp, paths, box } = k;
  const h = prominent ? 4.172 : 3.587, width = prominent ? 7.173 : 4.294;
  const d = prominent ? 4.538 : 2.699;
  const edge = width / 2;
  box(dark, f, u, .021, grade, 3.983, .781, h - grade);
  sheet(hall, f, grade + .125, h - .283, u - 1.795, u + 1.795, .428, 0, 0, 4);
  box(brass, f, u, .492, h - .644, 3.812, .114, .124);
  for (let j = -2; j <= 2; j++) box(brass, f, u + .912 * j, .47, grade + .12, .068, .142, h - .43);
  for (const s of both) {
    box(brass, f, u + s * .146, .625, .977, .061, .09, 1.162);
    const x = u + (edge - .664) * s;
    dark.strut(f(x, h + .145, d - .27), f(x, h + 2.376, .089), .092, 6);
    brass.strut(f(x, h + 1.918, .853), f(x, h + 2.391, .074), .146, 6);
    box(stone, f, u + 2.074 * s, .247, grade, .395, .873, h - .175);
    box(brass, f, u + 2.074 * s, .729, 1.077, .227, .137, 1.836);
    box(lamp, f, u + 2.074 * s, .814, 1.168, .168, .082, 1.65);
  }
  box(dark, f, u, d / 2, h - .056, width, d + .136, .291);
  box(brass, f, u, d + .08, h + .091, width + .082, .098, .038);
  for (let j = -2; j <= 2; j++) {
    const x = u + j * width * .193;
    box(brass, f, x, d / 2, h - .155, .081, d - .093, .106);
    box(lamp, f, x, d - .604, h - .192, .512, .327, .048);
  }
  box(paths, f, u, .691, grade - .281, 4.81, 1.551, .419);
  box(dark, f, u, 1.011, grade + .137, 3.513, .876, .036);
}

function lowerHall(k: Kit, lot: Lot) {
  const { stone, cornice, brass, hall, dark, box } = k;
  const { width, depth, axis, broad } = lot;
  const count = k.office ? 6 : 9;
  box(stone, axis, 0, 0, -.42, width + .253, depth + .253, grade + .58);
  box(stone, axis, 0, 0, base - .352, width + .191, depth + .163, .662);
  for (const s of both) {
    const f = broad(s);
    sheet(hall, f, grade, base, -width / 2, width / 2, -.09, 0, 0, 24, 2);
    sheet(brass, f, 3.893, 4.293, -width / 2, width / 2, .103);
    for (let j = 0; j <= count; j++) {
      const x = width * (j / count - .5);
      const end = !j || j === count, pier = end ? 1.481 : .917;
      box(stone, f, x, .228, grade - .216, pier, .988, base + .091);
      box(stone, f, x, .221, -.163, pier + .315, 1.308, .919);
      box(cornice, f, x, .223, base - .751, pier + .281, 1.207, .758);
      box(brass, f, x, .324, .749, pier + .209, 1.181, .073);
      for (const t of both) box(cornice, f, x + .239 * t, .726, .811, .134, .159, base - 1.538);
    }
    for (let j = -8; j <= 8; j++) {
      const x = width * j / 18;
      dark.strut(f(x, grade, -.031), f(x, base, -.031), .089, 4, .193);
    }
    box(cornice, f, 0, .295, base - .238, width + .323, 1.29, .447);
    if (k.office) {
      // Keep a clear strip for the central doors of the six-bay hall.
      threshold(k, f, width / 12, s > 0);
    } else if (s > 0) {
      for (const t of both) threshold(k, f, width * 2 * t / 9, true);
    } else {
      threshold(k, f, 0, false);
    }
  }
}

function court(k: Kit, lot: Lot, north: boolean) {
  const { paths, dark, stone, brass, water, leaf, lamp, box, tree } = k;
  const f = lot.broad(1), half = lot.width / 2;
  const gate = 2 * lot.width / 9;
  box(paths, f, 0, 6.82, -.285, lot.width + 9.217, 13.743, .411);
  for (const z of [5.29, 8.62]) box(dark, f, 0, z, .118, lot.width + 9.086, .121, .023);
  for (const side of both) {
    const x = gate * side;
    box(leaf, f, x / 2, 3.63, .116, gate - 3.77, 2.509, .09);
    box(leaf, f, x * 1.766, 3.34, .116, gate - 1.431, 2.781, .093);
    box(leaf, f, x * 1.779, 12.19, -.188, gate + .614, 5.654, .39);
    box(leaf, f, x * 1.845, 14.39, .168, gate * 1.12, 1.63, .736);
    for (let j = 0; j < 5; j++)
      box(stone, f, x, 9.257 + .891 * j, .114, 2.707, .627, .049);
    for (const i of [1, 2]) {
      const u = side * (i === 1 ? gate * .537 : half - 4.58);
      box(dark, f, u, 4.72, .16, .148, .172, .847);
      box(lamp, f, u, 4.72, 1.007, .145, .169, .153);
      box(brass, f, u, 4.72, 1.16, .182, .201, .068);
    }
    tree(f, side * (half - 3.774), 3.17, side < 0 ? 8.514 : 7.891, 1);
    tree(f, side * (half - 1.21), 12.17, 7.766, side < 0 ? 8 : 2);
    if (north) tree(f, x * 1.629, 13.509, 6.189, 1);
  }
  // A low dark cascade and four square planters sit in the shallow
  // reflecting basin across the walk from the two canopies.
  box(dark, f, 0, 12.339, -.284, 13.62, 6.682, .468);
  const waterTop = .242;
  water.quad(f(-6.68, waterTop, 15.596), f(6.68, waterTop, 15.596),
    f(6.68, waterTop, 9.095), f(-6.68, waterTop, 9.095));
  for (const s of both) {
    box(stone, f, 0, 12.339 + s * 3.296, .174, 13.704, .232, .188);
    box(stone, f, s * 6.722, 12.339, .173, .231, 6.389, .188);
    for (const x of [1.344, 4.172]) {
      box(stone, f, x * s, 10.629, .16, 1.406, 1.421, .662);
      box(leaf, f, x * s, 10.629, .822, 1.082, 1.114, .498);
    }
  }
  for (let j = 0; j < 4; j++) {
    const rise = .431 * j, z = 12.13 + j * .819, width = 10.914 - 2.223 * j;
    box(dark, f, 0, z, .172, width, 1.04, .516 + rise);
    box(brass, f, 0, z - .374, .681 + rise, width, .352, .049);
    box(water, f, 0, z - .499, .689 + rise, width - .422, .139, .044);
  }
}

function arcade(k: Kit, origin: Point) {
  const points: Plan = guoxinArcade.points.map(([x, z]) => [x - origin[0], z - origin[1]]);
  const { axis, width, depth, broad, end } = axes(points);
  const { stone, cornice, hall, blue, dark, brass, paths, leaf, box } = k;
  const h = guoxinArcade.height;
  box(stone, axis, 0, 0, -.42, width, depth, .761);
  for (const s of both) {
    const f = broad(s), e = end(s), n = s > 0 ? 12 : 9;
    sheet(hall, f, .25, 4.53, -width / 2, width / 2, 0, 0, 0, n * 3);
    sheet(blue, f, 4.431, h - .31, -width / 2, width / 2, 0, 0, 0, n * 3, 2);
    for (let j = 0; j <= n; j++) {
      const x = (j / n - .5) * width;
      box(stone, f, x, .021, -.132, .792, .841, h + .043);
      box(cornice, f, x, .458, .324, .266, .16, h - .452);
      if (j !== n) {
        const u = x + width / n / 2;
        sheet(dark, f, 3.829, 4.392, u - 1.869, u + 1.869, .14);
        for (const side of both) box(brass, f, u + side * .117, .103, 1.086, .061, .147, 1.041);
      }
    }
    sheet(hall, e, .313, h - .218, -depth / 2, depth / 2, .081, 0, 0, 5, 3);
    for (let j = -1; j <= 1; j++) box(stone, e, j * depth * .241, .2, .289, .481, .534, h - .513);
    box(dark, f, 0, .497, 3.709, width + .651, s > 0 ? 1.682 : 1.254, .145);
    box(brass, f, 0, .073, 8.226, width + .58, .635, .503);
    box(leaf, f, 0, -.739, h - .23, width - .942, 1.039, .697);
  }
  for (const y of [4.271, h - .466]) {
    box(stone, axis, 0, 0, y, width + 1.128, depth + 1.25, .466);
    box(cornice, axis, 0, 0, y - .181, width + 1.366, depth + 1.371, .189);
  }
  for (const side of both) {
    const x = side * width * .236;
    box(stone, axis, x, 0, h, 9.351, 3.052, 1.539);
    for (let i = -3; i <= 3; i++) box(brass, axis, x + i * 1.203, 0, h + 1.539, .582, 2.798, .167);
  }
  box(paths, axis, 0, depth / 2 + 1.181, -.239, width + 1.527, 2.472, .375);
  box(paths, axis, 0, -depth / 2 - 3.82, -.265, width + 2.481, 7.775, .397);
}

function forecourt(k: Kit, lot: Lot) {
  const f = lot.broad(1);
  k.box(k.paths, f, 0, 5.169, -.236, lot.width + 11.219, 10.543, .386);
  for (const side of both) {
    const x = side * (lot.width / 2 - 5.66);
    k.box(k.leaf, f, x, 4.17, -.226, 9.178, 2.917, .673);
    k.box(k.brass, f, x, 5.681, .151, 9.257, .151, .231);
    for (const d of both) k.tree(f, x + d * 2.937, 4.033, 7.184 + .921 * d, 1);
  }
}

export const guoxinSites: ShanghaiSite[] = profiles.map(({ name, key, way, origin }) => ({
  key, ways: [way],
  build(lots, material) {
    const site = block('Guoxin Century Seaview ' + name, origin, lots, material);
    const k = kit(site, key === guoxinArcade.key);
    const lot = axes(site.outline(way));
    lowerHall(k, lot);
    for (let j = 0; j < 3; j++) setback(k, lot, j);
    riverReturn(k, lot);
    sideReturn(k, lot);
    if (k.office) {
      forecourt(k, lot);
      arcade(k, origin);
    } else {
      court(k, lot, name === 'north');
    }
    return k.done();
  },
}));
