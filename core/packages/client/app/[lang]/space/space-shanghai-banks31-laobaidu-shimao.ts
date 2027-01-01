import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { shimao52, shimaoPlates } from './space-shanghai-banks31-laobaidu-plan';
import { signBacking } from './space-shanghai-banks31-laobaidu-signs';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import {
  block, front, length, localFace, panel, planPoint,
  type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { level } from './space-shanghai-pudong-shimao-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// 680 Pucheng Road. The open arcade, north escalators and southern
// glazed drum belong to the mall. The office tower is pudongShimao.
// https://www.sohu.com/a/315782556_120059752
// https://m.winshang.com/news651235.html
const {
  bearing, west, east, north, south, passage: [northEnd, southStart], lobby,
} = shimao52;
const { up, down, corner, bow } = shimaoPlates();
const grade = .141, second = level(2), third = level(3), terrace = level(4);
const roof = 16.121, both = [-1, 1] as const;
const axis = localFace(0, 0, bearing);
const point = (x: number, z: number) => planPoint(axis, x, z);
const face = (x: number, z: number, a = 0) => localFace(...point(x, z), a + bearing);

function kit(site: ReturnType<typeof block>, font: Font) {
  const { g, finish } = site;
  const member = (m: Material) => new Members(g, m);
  const materials = {
    pane: member(curtain(finish('Retail curtain', 0x617d8b, .319, .247, .01), 'laminate')),
    shop: member(curtain(finish('Shop interiors', 0x725e4d, .198, .318, .031), 'entrance')),
    clear: member(regentGlass(finish('Structural glazing', 0x95bbca, .083, .162, .012))),
    pearl: member(exteriorFinish(finish('Aluminium cladding', 0xd8dfdf, .273, .368, .098), 'aluminium')),
    steel: member(finish('Structural steel', 0x859499, .44, .333, .042)),
    frame: member(finish('Graphite frames', 0x222c32, .39, .337, .022)),
    brass: member(finish('Bronze channels', 0x75503f, .404, .378, .083)),
    glow: member(finish('Recessed lighting', 0xffe5b4, .113, .31, 2.019)),
    stone: member(exteriorFinish(finish('Pavement', 0xb8b4ab, .035, .809, .041), 'cladding')),
    green: member(bedding(finish('Terrace garden', 0x50573a, .018, .88, .017))),
  };
  const plant = courtyardTrees(site, 'Plane trees', 0x5f5385, .016, .676);
  function tree(x: number, z: number, y: number, h: number, kind = 2) {
    plant([...axis(x, y, z), h * .436, h * .564, h * .274, h * .261, x - z, kind]);
  }
  function box(m: Members, f: Face, u: number, d: number, y: number, w: number, t: number, h: number) {
    panel(g, f, [w, h, t], [u, y + h / 2, d], m.material);
  }
  function slab(m: Members, plan: Plan, y: number, h: number) {
    g.extrude({ points: plan.map(([x, z]) => point(x, z)) }, y, h, m.material);
  }
  function sign(m: Members, f: Face, text: string, x: number, y: number, d: number, w: number, h: number) {
    printSign(g, f, font, text, [x, y, d], w, h, m.material);
  }
  function done() {
    for (const m of Object.values(materials)) m.flush();
    return site.group();
  }
  return { ...materials, box, slab, sign, tree, done };
}
type Kit = ReturnType<typeof kit>;

// A single pane per floor carries one UV unit for each mullion bay.
// The narrow blue spandrels sweep round the north block's corner.
function shopWall(k: Kit, f: Face, width: number, bays: number, crown = true) {
  const { shop, pane, pearl, frame, steel, glow, box } = k;
  const u = width / 2;
  sheet(shop, f, grade, second - .464, -u, u, .079, 0, 0, bays, 1);
  sheet(frame, f, grade, grade + .18, -u, u, .126);
  for (const [i, floor] of [second, third, terrace].entries()) {
    const top = floor + (i === 2 ? roof - terrace - .172 : 3.512);
    sheet(frame, f, floor - .783, floor + .221, -u, u, .106);
    if (i < 2 || crown) {
      // Restaurant displays occupy several bays together. A continuous
      // crown band and the darker intermediate spandrel wrap the corner.
      if (bays >= 9 && i < 2 && crown) {
        const pitch = width / bays;
        for (let a = 0; a < bays; a += 3) {
          const b = Math.min(a + 3, bays);
          const unit = (a / 3 + i + bays) % 4;
          const material = unit === 1 || unit === 2 && i === 0 ? shop : pane;
          sheet(material, f, floor + .1, top, a * pitch - u, b * pitch - u, .141, a, i + 1, b, i + 2);
        }
      } else sheet(pane, f, floor + .1, top, -u, u, .141, 0, i + 1, bays, i + 2);
      sheet(steel, f, floor + .056, floor + .149, -u, u, .182);
      sheet(frame, f, floor + 1.182, floor + 1.251, -u, u, .181);
      sheet(frame, f, floor + 2.761, floor + 2.813, -u, u, .185);
      if (i === 2) {
        sheet(pearl, f, top, roof + .144, -u, u, .143);
        sheet(glow, f, top - .291, top - .228, -u, u, .149);
      }
    }
  }
  for (let i = 0; i <= bays; i++) {
    const x = i * width / bays - u;
    frame.strut(f(x, grade, .096), f(x, second - .698, .096), .128);
    frame.strut(f(x, second - .738, .154), f(x, crown ? roof - .083 : terrace + .065, .154), .103);
  }
  box(pearl, f, 0, .167, 3.677, width, .305, .179);
  box(glow, f, 0, .201, 3.625, width, .101, .059);
}

function run(k: Kit, a: Point, b: Point, crown = true) {
  const width = length(a, b);
  shopWall(k, front(point(...a), point(...b)), width, Math.max(1, Math.round(width / 1.621)), crown);
}

function shopDoor(k: Kit, f: Face, x: number, w: number) {
  const { box, frame, brass, steel, shop, clear, glow, pearl } = k;
  box(frame, f, x, .225, grade, w + .443, .343, 3.588);
  sheet(shop, f, grade + .059, 3.478, x - w / 2, x + w / 2, .428, 0, 0, 4, 1);
  sheet(clear, f, grade + .164, 3.297, x - w / 2, x + w / 2, .53);
  box(brass, f, x, .495, 2.708, w + .183, .206, .113);
  box(steel, f, x, .491, grade, w + .149, .179, .129);
  for (let j = -2; j <= 2; j++)
    box(brass, f, x + w * j / 4, .496, grade, .121, .251, 2.764);
  for (const s of both) {
    const u = x + s * .186;
    box(pearl, f, u, .689, .865, .051, .071, 1.496);
    for (const y of [.93, 2.23]) box(steel, f, u, .593, y, .056, .184, .057);
    box(brass, f, x + s * (w / 2 + .157), .429, grade, .153, .179, 3.361);
    box(glow, f, x + s * (w / 2 + .151), .524, .393, .053, .039, 2.897);
  }
  box(pearl, f, x, .981, 3.409, w + .746, 1.798, .148);
  for (let j = -1; j <= 1; j++) {
    box(glow, f, x + j * w / 3, 1.566, 3.358, .189, .193, .057);
    steel.strut(f(x + j * w / 2, 3.566, 1.71), f(x + j * w / 2, 4.482, .172), .058);
  }
}

function northShops(k: Kit) {
  const { box, steel, pearl, stone } = k;
  const { radius } = shimao52;
  k.slab(stone, up, -.424, .424 + grade);
  k.slab(steel, up, grade, roof - grade);
  run(k, up[1], up[2]);
  run(k, up[2], up[3]);
  for (let j = 1; j < corner.length; j++) run(k, corner[j - 1], corner[j]);
  run(k, corner[corner.length - 1], up[0]);
  const blank = face((west + east) / 2, north, Math.PI);
  box(pearl, blank, 0, .114, grade, east - west + .372, .361, roof - grade + .063);
  for (let j = 0; j < 11; j++)
    box(steel, blank, -13.821 + 2.766 * j, .308, grade, .052, .036, roof - grade - .414);
  const wall = face(west, (north + northEnd - radius) / 2, Math.PI / 2);
  shopDoor(k, wall, -3.811, 4.591);
  shopDoor(k, wall, 3.642, 3.432);
  box(pearl, wall, 0, .207, roof - .346, northEnd - radius - north, .427, .443);
  k.slab(steel, up, roof - .024, .238);
  k.slab(pearl, up, roof + .204, .132);
}

function escalators(k: Kit, f: Face, lo: number, hi: number, width: number, run: number) {
  const { clear, frame, steel, brass, pearl, glow, box } = k;
  const start = 1.13, end = run - 1.123;
  const count = Math.ceil((hi - lo) / .174);
  const rise = (hi - lo) / count, tread = (end - start) / count;
  for (const s of both) {
    const z = s * width / 4, half = (width / 2 - .309) / 2;
    // The tread well also keeps the incline solid when the individual
    // steps are reduced for the first distant pass.
    frame.quad(f(start, lo - .032, z - half), f(start, lo - .032, z + half),
      f(end, hi - .032, z + half), f(end, hi - .032, z - half));
    for (let i = 0; i < count; i++) {
      const x = start + i * tread, y = lo + i * rise;
      steel.quad(f(x, y + rise, z - half), f(x, y + rise, z + half),
        f(x + tread, y + rise, z + half), f(x + tread, y + rise, z - half));
      frame.quad(f(x, y, z - half), f(x, y, z + half), f(x, y + rise, z + half), f(x, y + rise, z - half));
      brass.strut(f(x + .018, y + rise, z - half), f(x + .018, y + rise, z + half), .034);
    }
    box(frame, f, start / 2, z, lo - .101, start, half * 2, .101);
    box(frame, f, (run + end) / 2, z, hi - .184, run - end, half * 2, .184);
    box(steel, f, start - .173, z, lo - .092, .217, half * 2, .109);
    const d = width / 2 * s;
    const a = f(start, lo, d), b = f(start, lo - .617, d), c = f(end, hi - .617, d), e = f(end, hi, d);
    if (s > 0) pearl.quad(a, b, c, e);
    else pearl.quad(e, c, b, a);
  }
  frame.quad(f(start, lo - .618, -width / 2), f(end, hi - .618, -width / 2),
    f(end, hi - .618, width / 2), f(start, lo - .618, width / 2));
  for (const d of [-width / 2, 0, width / 2]) {
    const prof = [[.083, lo], [start, lo], [end, hi], [run - .056, hi]];
    const pt = (j: number, y: number) => f(prof[j][0], prof[j][1] + y, d);
    for (let i = 1; i < 4; i++) {
      clear.quad(pt(i - 1, .053), pt(i - 1, .963), pt(i, .963), pt(i, .053));
      frame.strut(pt(i - 1, .955), pt(i, .955), .115);
      pearl.strut(pt(i - 1, .062), pt(i, .062), .227);
      glow.strut(pt(i - 1, .192), pt(i, .192), .039);
    }
    for (const j of [0, 3]) {
      frame.strut(pt(j, .937), pt(j, .176), .118);
      box(steel, f, prof[j][0], d, prof[j][1], .157, .227, .274);
    }
  }
}

function crossWalk(k: Kit, x: number, z0: number, z1: number, y: number, width: number) {
  const { box, steel, frame, pearl, glow, clear } = k;
  const d = z1 - z0, z = (z0 + z1) / 2;
  box(steel, axis, x, z, y - .481, width, d, .481);
  for (const s of both) {
    const u = x + s * (width / 2 - .126);
    const pt = (t: number, h: number) => axis(u, y + h, t);
    box(frame, axis, u, z, y - .701, .237, d, .354);
    box(pearl, axis, u + s * .101, z, y - .567, .162, d, .648);
    clear.quad(pt(z0, 0), pt(z0, 1.199), pt(z1, 1.199), pt(z1, 0));
    box(steel, axis, u, z, y + 1.187, .113, d, .103);
    box(glow, axis, u + s * .135, z, y - .641, .056, d, .089);
    const n = Math.ceil(d / 1.836);
    for (let j = 1; j < n; j++) {
      const t = z0 + d * j / n;
      steel.strut(pt(t, .028), pt(t, 1.197), .088);
      box(frame, axis, u, t, y - .21, .118, .188, .459);
    }
  }
  for (let i = 0; i < 6; i++)
    box(pearl, axis, x, z0 + (i + .5) * d / 6, y - .662, width - .428, .229, .213);
}

function passage(k: Kit) {
  const { escalator: e } = shimao52;
  const { box, clear, steel, pearl, frame, stone, glow, brass } = k;
  const z = (northEnd + southStart) / 2, depth = southStart - northEnd;
  box(stone, axis, -.374, z, -.421, 34.99, depth + .136, grade + .421);
  for (const s of both)
    box(steel, axis, .217, z + 2.341 * s + 1.168, grade, 33.519, .153, .019);
  escalators(k, face(e.x, e.z), grade + .026, second, e.width, e.end - e.x);
  for (const y of [second, third]) {
    crossWalk(k, 1.004, northEnd - .129, southStart + .129, y, 7.126);
    for (const s of both) {
      const dz = z + s * (depth / 2 - .411);
      box(frame, axis, 1.183, dz, y, 4.823, .237, 3.181);
      box(brass, axis, 1.183, dz - s * .137, y + .119, 4.41, .127, 2.944);
      const f = face(1.183, dz, s < 0 ? 0 : Math.PI);
      sheet(k.shop, f, y + .213, y + 2.927, -2.094, 2.094, .215, 0, 0, 4, 1);
    }
  }
  const h = roof + 1.831;
  const x0 = west - 3.051, x1 = east - .188;
  const w = x1 - x0, m = (x0 + x1) / 2;
  const q = (x: number, t: number) => axis(x, h, z + t);
  const a = depth / 2 - .167;
  clear.quad(q(x0, -a), q(x0, a), q(x1, a), q(x1, -a));
  for (let j = 0; j <= 20; j++) {
    const x = x0 + w * j / 20;
    box(pearl, axis, x, z, h - .233, .164, depth, .213);
    if (j % 4 === 0) {
      box(steel, axis, x, z, h - .429, .274, depth + .575, .198);
      for (let light = 0; light < 4; light++)
        box(glow, axis, x, z - a + (light + .5) * a / 2, h - .487, .191, .191, .091);
    }
  }
  for (let j = 1; j < 6; j++) box(pearl, axis, m, z + a * (j / 3 - 1), h - .148, w, .133, .175);
  for (const s of both) {
    const t = z + s * (depth / 2 + .192);
    box(pearl, axis, m, t, h - .651, w + .366, .859, .929);
    box(pearl, axis, -.62, t, roof - .118, 32.476, .485, h - roof);
    box(steel, axis, west + .288, t, 3.885, .781, .967, h - 4.127);
    box(glow, axis, m, t - s * .429, h - .693, w - .331, .081, .11);
  }
  box(pearl, axis, x0, z, h - .688, .337, depth + 1.626, .981);
  const entrance = face(x0 - .208, z, Math.PI / 2);
  k.sign(frame, entrance, '滨江世茂52+', 0, h - .173, .036, 4.412, .51);
}

function hall(k: Kit) {
  const { box, frame, brass, clear, pearl, steel, stone, shop, glow } = k;
  const { rear, side, x: cx, z: cz, rx, rz } = lobby;
  const arc: Plan = [[side, south], ...bow, [west, rear]];
  const hallPlan: Plan = [[side, rear], ...arc];
  const cap = (z: number) => 17.459 + .075 * (z - 38.461);
  const at = (p: Point, y: number) => axis(p[0], y, p[1]);
  const top = (p: Point, d = 0) => at(p, cap(p[1]) + d);
  const centre = top([cx, cz]);
  const mezzanine = 3.63;
  // The sill and upper guard rails follow the bow of the glass. The
  // lobby floor continues behind the arc into the escalator gallery.
  k.slab(stone, hallPlan, grade - .027, .088);
  for (let i = 0; i < hallPlan.length; i++) {
    const a = hallPlan[i], b = hallPlan[(i + 1) % hallPlan.length];
    clear.triangle(top(a), centre, top(b));
    brass.strut(top(a), top(b), .253);
    brass.quad(top(a, -.432), top(a, .084), top(b, .084), top(b, -.432));
    if (!i || i === hallPlan.length - 1) continue;
    const width = length(a, b), n = Math.ceil(width / 1.824);
    const f = front(point(...a), point(...b));
    clear.quad(at(a, .194), at(a, mezzanine), at(b, mezzanine), at(b, .194));
    clear.quad(at(a, 4.017), top(a), top(b), at(b, 4.017));
    for (const y of [.248, 3.127, 3.592, 4.132, 8.266, 9.121, 12.67, 13.074])
      brass.strut(at(a, y), at(b, y), y === 3.592 ? .217 : .086);
    glow.strut(at(a, 3.414), at(b, 3.414), .071);
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const p: Point = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
      brass.strut(at(p, grade), at(p, mezzanine), .19);
      steel.strut(at(p, 3.921), top(p), .152);
      const u = (t - .5) * width;
      brass.strut(f(u, 4.074, .081), f(u, cap(p[1]) - .082, .081), .064);
    }
    if (i >= 3 && i <= 10) {
      const w = width / 2;
      sheet(clear, f, .294, 3.121, -w, w, .074);
      for (const s of both) {
        box(brass, f, s * (w - .072), .084, .204, .131, .119, 2.984);
        box(pearl, f, s * .116, .174, .822, .052, .067, 1.538);
      }
      box(brass, f, 0, .131, .239, .064, .107, 2.843);
      box(steel, f, 0, .162, .246, width, .129, .188);
      glow.strut(f(-w, 3.212, .15), f(w, 3.212, .15), .071);
    }
    const w = width / 2;
    const lip = ([x, z]: Point, y: number) => axis(cx + (x - cx) * 1.097, y, cz + (z - cz) * 1.094);
    pearl.quad(lip(a, 3.534), lip(a, 3.812), lip(b, 3.812), lip(b, 3.534));
    steel.quad(at(a, 3.534), lip(a, 3.534), lip(b, 3.534), at(b, 3.534));
    steel.quad(at(b, 3.812), lip(b, 3.812), lip(a, 3.812), at(a, 3.812));
    for (const y of [second, third, terrace]) {
      const rail = (x: number, level: number) => f(x, level, -.223);
      steel.strut(rail(-w, y - .32), rail(w, y - .32), .117);
    }
  }
  // Intersect the skylight grid with the actual sampled rim; no slat
  // continues outside the rounded corners or through the flat return.
  for (const dim of [0, 1] as const) {
    const other = 1 - dim;
    const minimum = Math.min(...hallPlan.map(p => p[dim]));
    const maximum = Math.max(...hallPlan.map(p => p[dim]));
    const n = Math.round((maximum - minimum) / 1.682);
    for (let i = 1; i < n; i++) {
      const u = minimum + (maximum - minimum) * i / n;
      const bounds: Point[] = [];
      for (let j = 0; j < hallPlan.length; j++) {
        const a = hallPlan[j], b = hallPlan[(j + 1) % hallPlan.length];
        if ((a[dim] > u) !== (b[dim] > u)) {
          const v = a[other] + (b[other] - a[other]) * (u - a[dim]) / (b[dim] - a[dim]);
          bounds.push(dim === 0 ? [u, v] : [v, u]);
        }
      }
      if (bounds.length === 2) {
        const [a, b] = bounds;
        brass.strut(top(a, -.13), top(b, -.13), .197);
        steel.strut(top(a, .048), top(b, .048), .104);
      }
    }
  }
  const rearWall = face((side + west) / 2, rear), right = face(side, (rear + south) / 2, Math.PI / 2);
  for (const [f, w] of [[rearWall, side - west], [right, south - rear]] as const) {
    box(brass, f, 0, .122, grade, w, .24, 17.224);
    for (let j = 0; j < 4; j++) {
      const floor = j ? level(j + 1) : grade + .066;
      sheet(shop, f, floor + .04, floor + 3.133, -w / 2 + .682, w / 2 - .682, .267, 0, j, 10, j + 1);
      for (let m = -4; m <= 4; m++) box(steel, f, m * w / 10, .294, floor, .108, .101, 3.178);
      if (j === 3) continue;
      box(brass, f, 0, 1.032, floor + 3.194, w, 1.637, .883);
      box(glow, f, 0, 1.847, floor + 3.231, w, .067, .061);
      box(brass, f, 0, 1.833, floor + 5.278, w, .086, .085);
      sheet(clear, f, floor + 3.967, floor + 5.257, -w / 2, w / 2, 1.764);
      for (let bar = 0; bar < 23; bar++)
        box(steel, f, (bar / 22 - .5) * (w - .621), 1.885, floor + 3.371, .061, .093, .647);
    }
  }
  escalators(k, face(cx - 5.863, cz - rz * .338), grade + .082, second, 3.298, rx + 1.319);
  k.sign(glow, rearWall, '滨江世茂 52+', 1.816, 7.869, 1.934, 4.963, .447);
  const display = face(cx + 3.44, cz + 2.932, .287);
  box(brass, display, 0, -.398, 1.692, 2.208, .241, 2.68);
  box(frame, display, 0, -.276, 1.812, 2.063, .147, 2.452);
  k.sign(glow, display, '52+', 0, 3.424, -.18, 1.562, .633);
  k.sign(pearl, display, '滨江世茂', 0, 2.757, -.18, 1.34, .302);
  box(glow, display, 0, -.182, 2.447, 1.71, .051, .037);
  box(brass, axis, cx + 3.473, cz + 2.447, .185, 2.729, .956, 1.35);
  box(pearl, axis, cx + 3.473, cz + 2.447, 1.534, 2.796, 1.046, .118);
  box(frame, axis, cx + 3.473, cz + 2.447, 1.652, 1.912, .631, .096);
}

function southShops(k: Kit) {
  const { box, frame, steel, pearl, stone } = k;
  const { rear, side } = lobby;
  const shell: Plan = [[west, southStart], [east, southStart], [east, south],
    [side, south], [side, rear], [west, rear]];
  k.slab(stone, down, -.424, .424 + grade);
  k.slab(steel, shell, grade, terrace - grade);
  run(k, shell[0], shell[1]);
  run(k, shell[1], shell[2], false);
  run(k, shell[2], shell[3], false);
  run(k, shell[5], shell[0]);
  const w = rear - southStart, mid = (rear + southStart) / 2;
  const f = face(west, mid, Math.PI / 2);
  for (const x of [-17.64, -5.35, 7.76, 19.66]) shopDoor(k, f, x, 4.454);
  box(pearl, f, 0, .262, 3.593, w + .386, .427, .464);
  box(frame, f, 0, .268, terrace - .42, w + .266, .193, .504);
  for (const side of both) box(pearl, f, side * (w / 2 - .101), .263, 3.693, .492, .518, roof - 3.514);
  box(pearl, f, 0, .137, roof - .354, w + .315, .421, .488);
  box(steel, axis, west + .285, mid, terrace, .519, w, roof - terrace);
  box(steel, axis, .039, southStart + .195, terrace, east - west, .387, roof - terrace + .049);
  hall(k);
}

// The first floor is recessed behind the curtain. Keep the display
// furniture between a dark shop pane and the outer clear front.
function displayCase(k: Kit, f: Face, u: number, w: number, odd: boolean) {
  const { box, frame, pearl, shop, brass, glow, clear, green, stone } = k;
  const l = u - w / 2, r = u + w / 2;
  sheet(shop, f, .338, 3.397, l, r, .227, 0, 0, 4, 1);
  box(frame, f, u, .48, grade, w, .634, .311);
  box(frame, f, u, .507, 3.102, w, .684, .294);
  box(glow, f, u, .523, 3.039, w - .116, .106, .079);
  for (const s of both) {
    box(frame, f, u + s * (w / 2 - .048), .51, .357, .119, .666, 2.831);
    box(pearl, f, u + s * (w / 2 - .094), .847, .428, .038, .041, 2.666);
  }
  if (odd) {
    for (const s of both) {
      const x = u + s * w * .251;
      box(stone, f, x, .564, .444, w * .397, .441, .587);
      box(brass, f, x, .573, .993, w * .414, .513, .143);
      for (let i = 0; i < 3; i++) {
        const c = x + w * (i - 1) * .113;
        box(green, f, c, .531, 1.129, w * .11, .331, .486 - .064 * i);
      }
      frame.strut(f(x, 2.595, .58), f(x, 3.11, .58), .035);
      box(brass, f, x, .58, 2.448, .496, .311, .197);
      box(glow, f, x, .58, 2.382, .372, .223, .078);
    }
  } else {
    for (let j = 0; j < 3; j++) {
      const y = .723 + j * .618;
      box(brass, f, u, .507, y, w - .239, .39, .106);
      box(glow, f, u, .591, y - .035, w - .449, .073, .052);
      for (let i = 0; i < 6; i++) {
        const x = u + (i - 2.5) * w / 7;
        box((i + j) % 3 ? stone : frame, f, x, .534, y + .103, w * .119, .236,
          .19 + .149 * Math.sin(i + .41 * j) ** 2);
      }
    }
  }
  sheet(clear, f, .434, 3.166, l, r, .81);
  box(frame, f, u, .832, .397, .067, .07, 2.732);
  box(frame, f, u, .831, 2.683, w, .086, .063);
}

function retail(k: Kit) {
  const long = face(west, (southStart + lobby.rear) / 2, Math.PI / 2);
  for (const [i, x] of [-11.476, 1.104, 13.966].entries()) displayCase(k, long, x, 6.331, i % 2 === 0);
  const short = face(west, (north + northEnd - shimao52.radius) / 2, Math.PI / 2);
  displayCase(k, short, -.12, 2.427, true);
  const a = face(0, southStart, Math.PI), b = face(0, northEnd);
  displayCase(k, a, 10.896, 6.939, false);
  displayCase(k, a, -2.309, 4.531, true);
  shopDoor(k, a, 3.206, 4.757);
  shopDoor(k, a, -10.31, 4.722);
  displayCase(k, b, 8.644, 4.763, false);
  shopDoor(k, b, 13.764, 3.572);
}

function landing(k: Kit, f: Face, y: number) {
  const { box, frame, steel, pearl, brass, shop, glow } = k;
  box(steel, f, 0, 0, y - .069, 4.004, .842, 3.038);
  box(frame, f, 0, .418, y, 3.661, .342, 2.807);
  sheet(shop, f, y + .091, y + 2.631, -1.629, 1.629, .631, 0, 0, 4, 1);
  for (const s of both) {
    box(pearl, f, s * 1.879, .376, y, .387, .832, 2.917);
    box(brass, f, s * .903, .664, y, .117, .127, 2.656);
    box(brass, f, s * .118, .779, y + .599, .071, .151, 1.417);
    box(glow, f, s * 1.753, .821, y + .307, .045, .051, 2.319);
  }
  box(brass, f, 0, .664, y, .103, .123, 2.684);
  box(pearl, f, 0, .53, y + 2.724, 4.156, 1.342, .223);
  box(glow, f, 0, 1.101, y + 2.671, 3.739, .083, .061);
}

function street(k: Kit) {
  const { box, stone, frame, steel, green, pearl, brass, glow } = k;
  const f = face(west, 0, Math.PI / 2);
  box(stone, f, -4.534, 2.139, -.428, 91.424, 4.598, .547);
  box(stone, f, 0, 12.299, -.412, 104.866, 6.276, .498);
  for (const z of [3.992, 10.172, 14.766])
    box(steel, f, -4.493, z, .083, 91.401, .178, z < 5 ? .056 : .029);
  for (const [a, b] of [[-50.714, -39.217], [-36.176, -29.423], [-17.825, -6.192],
    [-.996, 10.842], [14.849, 25.723], [29.751, 42.926], [45.591, 51.684]]) {
    const mid = (a + b) / 2, len = b - a;
    // Arc-ended granite planters face the road. The public pavement
    // remains the unmodified footway 1429697270 between the two strips.
    function bed(pad: number): Plan {
      const pts: Plan = [];
      const r = 1.298 - pad;
      for (const s of both) {
        const z = mid - s * (len / 2 - 1.298);
        for (let j = 0; j <= 6; j++) {
          const t = Math.PI * j / 6;
          pts.push([-29.764 + s * r * Math.cos(t), z - s * r * Math.sin(t)]);
        }
      }
      return pts;
    }
    k.slab(stone, bed(0), .068, .588);
    k.slab(steel, bed(.048), .639, .076);
    k.slab(green, bed(.172), .708, .644);
    const positions = len > 9 ? [-.257, .257] : [0];
    for (const u of positions) {
      const z = mid + u * len;
      k.tree(-29.744, z, .684, 8.747 + 1.37 * Math.sin(z));
      for (const side of both) brass.strut(axis(-29.865, 1.212, z + 1.121 * side), axis(-29.71, 2.949, z), .084);
    }
    box(frame, f, mid, 10.737, .111, .239, .267, 1.023);
    box(glow, f, mid, 10.737, .881, .271, .293, .191);
  }
  // Three shallow curved risers approach the shops without extending
  // beyond the pavement, including the wide opening below the skylight.
  const mid = (southStart + lobby.rear) / 2;
  for (const x of [mid - 17.64, mid - 5.35, mid + 7.76, mid + 19.66]) {
    for (let i = 0; i < 3; i++) {
      const rw = 3.736 - i * .266, rd = 1.487 - i * .428;
      const plan: Plan = [[west - .102, x + rw], [west - .102, x - rw]];
      for (let j = 0; j <= 12; j++) {
        const t = Math.PI * j / 12;
        plan.push([west - 1.278 - rd * Math.sin(t), x - rw * Math.cos(t)]);
      }
      k.slab(stone, plan, .108 + .073 * i, .079);
    }
  }
  const z = (northEnd + southStart) / 2;
  for (const s of both) {
    const u = z + 4.332 * s;
    box(stone, f, u, 3.754, .089, 1.781, 1.643, .872);
    box(green, f, u, 3.759, .939, 1.616, 1.461, .523);
    box(pearl, f, u, 2.912, .813, 1.819, .109, .096);
  }
  for (let j = 0; j < 4; j++) {
    const d = 3.817 - .261 * j;
    box(steel, f, z, d, .118, 6.676, .131, .03);
    box(stone, f, z, d - .134, .117, 6.604, .121, .025);
  }
  const plaza: Plan = [[-21.308, 40.86], [-13.877, 40.86], [-2.466, 48.016], [16.642, 48.016],
    [16.642, 56.181], [-15.473, 56.181], [-20.187, 51.725], [-21.308, 48.091]];
  k.slab(stone, plaza, -.414, .528);
  for (let j = 0; j < 9; j++) box(steel, axis, 2.679 + j * 1.61, 53.823, .107, .247, 2.603, .032);
  box(stone, axis, -19.867, 42.478, .103, 2.244, 5.816, .599);
  box(green, axis, -19.872, 42.481, .692, 2.037, 5.651, .634);
  k.tree(-19.891, 42.63, .698, 6.253, 1);
}

function identifiers(k: Kit) {
  const { box, frame, pearl, brass, glow } = k;
  const f = face(west, (southStart + lobby.rear) / 2, Math.PI / 2);
  for (const s of both) {
    box(frame, f, .34 + s * .716, .264, second + .361, .116, .294, 6.834);
    box(brass, f, .34 + s * .879, .529, second + .244, .102, .134, 7.031);
  }
  signBacking(frame, f, .34, second + 3.76, .631, 1.697, 6.984, .237);
  k.sign(glow, f, '52+', .328, 10.025, .638, 1.276, .516);
  for (let i = 0; i < 4; i++) {
    const y = 5.354 + i * 1.061;
    k.sign(pearl, f, (i + 1) + 'F', .347, y, .651, .573, .388);
    box(brass, f, .347, .628, y + .468, 1.214, .067, .039);
  }
  // The south entrance and north escalators have separate wayfinding.
  const sign = face(-14.261, 55.382, Math.PI / 2 - .461);
  box(frame, sign, 0, 0, -.421, 1.248, .323, 2.55);
  box(brass, sign, 0, .096, .29, 1.177, .242, 1.761);
  box(frame, sign, 0, .177, .326, 1.098, .168, 1.687);
  k.sign(glow, sign, '52+', 0, 1.604, .281, .88, .381);
  k.sign(pearl, sign, '南入口', 0, .928, .281, .891, .293);
  box(glow, sign, 0, .217, 1.312, .953, .151, .037);
  const arch = face(-2.602, (northEnd + southStart) / 2, Math.PI / 2);
  signBacking(frame, arch, 0, second - .375, .175, 3.882, .672, .25);
  k.sign(glow, arch, '2F', 0, second - .365, .203, .658, .371);
  const tip = arch(-1.359, second - .377, .231);
  pearl.strut(tip, arch(-.711, second - .377, .231), .059);
  for (const s of both) pearl.strut(tip, arch(-1.132, second - .377 + s * .177, .231), .056);
}

function services(k: Kit, x: number, z: number, y: number, units: number) {
  const { box, steel, frame, pearl } = k;
  const w = 2.958 * units;
  box(steel, axis, x, z, y, w + .696, 6.872, .265);
  for (const s of both) {
    box(pearl, axis, x, z + s * 3.375, y + .263, w + .954, .184, 1.638);
    box(steel, axis, x + s * (w / 2 + .298), z, y + .261, .191, 6.424, 1.687);
    for (let j = 0; j < 6; j++) {
      box(frame, axis, x, z + s * 3.476, y + .476 + .219 * j, w + .581, .078, .089);
      box(pearl, axis, x + s * (w / 2 + .399), z, y + .429 + .246 * j, .13, 6.253, .111);
    }
    for (let i = 0; i < units; i++) {
      const u = x + (i - (units - 1) / 2) * 2.958, d = z + s * 1.472;
      box(pearl, axis, u, d, y + .256, 2.661, 2.593, 1.412);
      frame.strut(axis(u, y + 1.664, d), axis(u, y + 1.943, d), 2.316, 12);
      for (let j = -3; j <= 3; j++) {
        const span = 2 * Math.sqrt(1.23 - .099 * j * j);
        box(steel, axis, u + .314 * j, d, y + 1.836, .139, span, .117);
      }
    }
  }
}

function roofGarden(k: Kit) {
  const { box, pearl, brass, steel, stone, green, clear, frame } = k;
  const h = terrace + .088;
  const rear = lobby.rear;
  const mid = (rear + southStart) / 2;
  box(stone, axis, 0, mid, terrace - .024, 33.59, rear - southStart, .112);
  box(stone, axis, 10.134, (rear + south) / 2, terrace - .051, 13.193, south - rear, .143);
  box(pearl, axis, lobby.side - .113, (south + rear) / 2, h, .568, south - rear + .294, 4.397);
  box(pearl, axis, -6.649, rear - .109, h, 20.399, .462, 4.267);
  box(steel, axis, lobby.side + .151, (south + rear) / 2, h + 4.236, .235, south - rear + .421, .201);
  for (let j = 0; j < 14; j++) box(steel, axis, lobby.side + .171, rear + .646 + 1.279 * j, h + .2, .107, .114, 4.02);
  const edge = face(16.793, (southStart + south) / 2, -Math.PI / 2);
  const half = (south - southStart) / 2;
  box(steel, edge, 0, .061, terrace - .211, half * 2, .226, .473);
  sheet(clear, edge, h + .024, h + 1.347, -half, half, .043);
  box(frame, edge, 0, .04, h + 1.336, half * 2, .104, .107);
  for (let i = 0; i <= 37; i++) box(steel, edge, -half + i * half * 2 / 37, 0, h, .097, .118, 1.376);
  const alcove = face(west, mid, Math.PI / 2);
  for (let j = 0; j < 12; j++) {
    const u = (j - 5.5) * 3.976;
    box(pearl, alcove, u, -.769, h, .19, 1.193, 2.857);
    box(steel, alcove, u, -.726, h + 2.791, 3.977, 1.133, .174);
  }
  for (const x of [-13.148, 13.381]) {
    box(stone, axis, x, 6.568, h - .012, 3.693, 43.812, .529);
    box(green, axis, x, 6.568, h + .511, 3.472, 43.526, .691);
    for (const z of [-10.311, 5.356, 21.761]) k.tree(x, z, h + .769, 4.39 + .297 * Math.cos(x + z), 1);
  }
  services(k, -.527, -41.81, roof + .316, 6);
  services(k, -2.123, -33.79, roof + .317, 4);
  services(k, -.321, -11.627, h - .012, 3);
  box(pearl, axis, -5.586, 21.521, h - .039, 7.987, 11.244, 3.273);
  box(steel, axis, -5.586, 21.521, h + 3.228, 8.29, 11.513, .28);
  box(frame, axis, -1.538, 21.524, h, .187, 3.139, 2.703);
  for (const s of both) {
    const x = s * 6.763;
    for (const d of [1.479, 10.827]) {
      box(stone, axis, x, d, h, 6.342, 4.136, .326);
      for (const side of both) {
        box(brass, axis, x, d + side * 1.524, h + .322, 5.448, .665, .492);
        box(steel, axis, x, d + side * 1.826, h + .771, 5.412, .117, .426);
      }
      box(frame, axis, x, d, h + .312, 2.114, .493, .783);
      box(pearl, axis, x, d, h + 1.079, 3.977, .945, .163);
    }
  }
  for (let j = 0; j < 7; j++) {
    box(brass, axis, 4.43 + j * 1.119, 5.269, h + 3.151, .264, 18.587, .311);
    if (j % 3 === 0)
      for (const z of [-3.56, 5.269, 14.07]) box(steel, axis, 4.43 + j * 1.119, z, h, .208, .215, 3.24);
  }
}

function towerBridges(k: Kit) {
  // F3 and the terrace tie into the north facade of the existing office.
  // Both decks clear the independent service lane beneath.
  const office = face(9.783, 64.413, Math.PI);
  const mall = face(9.783, south);
  for (const y of [third, terrace]) {
    crossWalk(k, 9.783, south - .209, 64.713, y, 4.174);
    landing(k, office, y);
    if (y === third) landing(k, mall, y);
  }
  for (const s of both) {
    const x = 9.783 + s * 4.446;
    k.box(k.green, axis, x, south - 6.202, terrace, 2.581, 9.923, 1.096);
    k.box(k.stone, axis, x, south - 6.178, terrace - .076, 2.702, 10.337, .503);
    k.box(k.steel, axis, x, south - .369, terrace, 4.036, .182, 1.329);
  }
}


export const shimaoMall: ShanghaiSite = {
  key: shimao52.key, ways: [shimao52.way], requires: [shimao52.office],
  build(lots, material, font) {
    const site = block('Shimao Riverside 52 Plus', shimao52.anchor, lots, material);
    const survey = site.outline(shimao52.way);
    if (survey.length !== 10 || length(survey[0], point(west, north)) > .47 ||
        length(survey[8], point(east, south)) > .47 || length(survey[9], point(east, north)) > .47)
      throw Error('Review the Shimao arcade and Pucheng Road corner against the updated footprint');
    const k = kit(site, font);
    northShops(k);
    southShops(k);
    passage(k);
    retail(k);
    towerBridges(k);
    identifiers(k);
    street(k);
    roofGarden(k);
    return k.done();
  },
};
