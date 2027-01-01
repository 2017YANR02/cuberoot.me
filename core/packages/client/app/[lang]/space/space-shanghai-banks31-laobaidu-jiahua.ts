import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { jiahuaEntry, jiahuaRotunda } from './space-shanghai-banks31-laobaidu-plan';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import {
  between, block, corners, front, length, localFace, panel, planPoint, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass, reflectivePool } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Jiahua Riverside Garden, Lane 1188 Puming Road. The long continuous
// residential slab has three distinct chords in the local map.
// https://m.fang.com/xiaoqu/strategy/sh/1210023725.html
// https://w.sinyi.com.cn/neighborhood/detail?id=816
// https://sh.jiwu.com/loupan/153150.html
const wings = [369549492, 369549460, 369549516], club = 369549504;
const anchor: Point = [966.6, 4079.3];
const grade = .118, lobby = 4.56, floors = 32, pitch = 2.91, roof = lobby + floors * pitch;
const both = [-1, 1] as const;

function kit(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  const batch = (m: Material) => new Members(g, m);
  const materials = {
    pane: batch(curtain(finish('Sea green windows', 0x577375, .372, .216, .002), 'apartment')),
    hall: batch(curtain(finish('Garden glazing', 0x55666c, .329, .211, .003), 'entrance')),
    clear: batch(architecturalGlass(finish('Curved green guards', 0x337672, .312, .189, .001))),
    cream: batch(exteriorFinish(finish('Ivory balcony fascias', 0xe1e1d9, .054, .616, .04), 'ashlar')),
    dark: batch(finish('Recessed metal', 0x293339, .352, .32, .021)),
    metal: batch(exteriorFinish(finish('Silver guard rails', 0xb5c1bf, .494, .344, .075), 'aluminium')),
    stone: batch(exteriorFinish(finish('Basalt plinth', 0x5f6666, .04, .759, .029), 'ashlar')),
    paving: batch(exteriorFinish(finish('Walkway stone', 0xaca491, .038, .749, .041), 'cladding')),
    hedge: batch(bedding(finish('Water garden', 0x425038, .008, .937, .044))),
    pool: batch(reflectivePool(finish('Entrance pools', 0x376058, .342, .177, .003))),
    lamp: batch(outlineLight(finish('Canopy lighting', 0xffdab1, .091, .39, 1.63))),
  };
  const plant = courtyardTrees(site, 'Courtyard trees', 0x6a6184, .013);
  const box = (m: Members, f: Face, u: number, z: number, y: number, w: number, d: number, h: number) =>
    panel(g, f, [w, h, d], [u, y + h / 2, z], m.material);
  const slab = (m: Members, ring: Plan, top: number, thickness: number) =>
    g.extrude({ points: corners(ring) }, top - thickness, thickness, m.material);
  function tree(f: Face, u: number, z: number, h: number, species = 2) {
    plant([...f(u, .123, z), h * .338, h * .662, h * .363, h * .301, u + z, species]);
  }
  function done() {
    for (const m of Object.values(materials)) m.flush();
    return site.group();
  }
  return { ...materials, g, box, slab, tree, done };
}
type Kit = ReturnType<typeof kit>;

// A single spline follows all three mapped sections. The south edge
// undulates, while the creek-facing north edge carries projecting stairs.
function contour(chords: Plan, south: boolean) {
  const spans = south ? [6, 8, 10] : [4, 5, 7];
  const curve: Plan = [];
  for (const [i, count] of spans.entries()) {
    const a = chords[Math.max(0, i - 1)], b = chords[i], c = chords[i + 1], d = chords[Math.min(3, i + 2)];
    for (let j = 0; j < count; j++) {
      const t = j / count;
      const v = (n: number) => b[n] + .5 * t * (c[n] - a[n] + t * (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]
        + t * (3 * (b[n] - c[n]) + d[n] - a[n])));
      curve.push([v(0), v(1)]);
    }
  }
  curve.push(chords[3]);
  return (south ? curve : curve.reverse()).map((p, i) => {
    const [x, z] = curve[Math.max(0, i - 1)], [u, v] = curve[Math.min(curve.length - 1, i + 1)];
    const angle = Math.atan2(v - z, u - x);
    const at = localFace(p[0], p[1], angle);
    const end = i === 0 || i === curve.length - 1;
    const glass = south && !end ? -.349 + .231 * Math.sin(i * .953) : 0;
    const lip = end ? .094 : 2.131 + .928 * Math.sin(i * 1.064 - .45);
    return { p, at, glass, lip };
  });
}
type Profile = ReturnType<typeof contour>;

function bands(k: Kit, line: Profile) {
  const { pane, dark, cream, clear, metal } = k;
  let uv = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], width = length(a.p, b.p);
    const A = (h: number, r = a.glass) => a.at(0, h, r);
    const B = (h: number, r = b.glass) => b.at(0, h, r);
    const next = uv + Math.max(1, Math.round(width / 1.368));
    pane.quad(B(lobby), B(roof), A(roof), A(lobby), next, 0, uv, floors);
    uv = next;
    if (i > 1) {
      dark.strut(A(lobby, a.glass + .031), A(roof, a.glass + .031), .144);
      if (i % 6 === 0 || i === 3 || i === 21) {
        const s = i === 6 || i === 18 ? .761 : .367;
        const depth = a.lip - a.glass + .327;
        k.box(cream, a.at, 0, a.glass + depth / 2, lobby - .491, s, depth, roof - lobby + 1.556);
        k.box(metal, a.at, 0, a.lip + .354, lobby, .164, .114, roof - lobby + .801);
      }
    }
    for (let j = 0; j <= floors; j++) {
      const y = lobby + j * pitch, high = j === floors || j === 0 ? .55 : .385;
      const x = a.lip, z = b.lip;
      cream.quad(A(y - high, x), B(y - high, z), B(y, z), A(y, x));
      cream.quad(A(y, x), B(y, z), B(y), A(y));
      cream.quad(A(y - high), B(y - high), B(y - high, z), A(y - high, x));
      if (j === floors) continue;
      const edge = x - .046, far = z - .046;
      const h = j >= floors - 3 ? pitch - .26 : 1.064;
      clear.quad(A(y, edge), B(y, far), B(y + h, far), A(y + h, edge));
      metal.quad(A(y + h - .061, edge), B(y + h - .061, far), B(y + h + .037, far), A(y + h + .037, edge));
    }
  }
}

function creek(k: Kit, line: Profile) {
  const { cream, pane, dark, metal, box } = k;
  let uv = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i];
    const next = uv + Math.round(length(a.p, b.p) / 1.479);
    const A = (y: number, z = 0) => a.at(0, y, z);
    const B = (y: number, z = 0) => b.at(0, y, z);
    pane.quad(B(lobby), B(roof), A(roof), A(lobby), next, 0, uv, floors);
    uv = next;
    for (let j = 1; j <= floors; j++) {
      const y = lobby + j * pitch;
      cream.quad(A(y - .445, .164), B(y - .445, .164), B(y, .164), A(y, .164));
      dark.quad(A(y - .496, .154), B(y - .496, .154), B(y - .44, .154), A(y - .44, .154));
    }
  }
  for (let i = 1; i < line.length - 1; i++) {
    const { at } = line[i];
    const shaft = i === 2 || i === 7 || i === 12 || i === 15;
    box(cream, at, 0, shaft ? .49 : .1, lobby - .18, shaft ? 3.28 : .594, shaft ? 2.18 : .712, roof - lobby + 1.68);
    if (!shaft) continue;
    sheet(pane, at, lobby, roof, -.873, .873, 1.596, 0, 0, 2, floors);
    box(metal, at, 0, 1.674, lobby, .075, .154, roof - lobby);
    for (let j = 1; j <= floors; j++) {
      const y = lobby + j * pitch;
      sheet(cream, at, y - .81, y, -.895, .895, 1.714);
    }
    box(metal, at, 0, .391, roof + 1.27, 3.53, 2.79, .44);
  }
}

function eastSign(k: Kit, f: Face, font: Font) {
  for (const [i, glyph] of [...'家化滨江苑'].entries()) {
    const y = roof - 10.33 - i * 4.13;
    if (glyph !== '化') {
      printSign(k.g, f, font, glyph, [-1.1, y, .286], 2.75, 2.79, k.dark.material);
    } else {
      // 化 is not part of the shared city font subset.
      for (const path of [
        [[-.193, 1.37], [-.66, .663], [-1.378, -.072]],
        [[-.926, .401], [-.926, -1.37]],
        [[.262, 1.34], [.262, -1.014], [.36, -1.241], [1.12, -1.241], [1.29, -1.099], [1.36, -.639]],
        [[1.266, .891], [.836, .41], [.229, .012]],
      ]) k.dark.chain(path.map(([u, v]) => f(-1.1 + u, y + v, .28)), .201);
    }
  }
}

function gable(k: Kit, f: Face, w: number, east: boolean, font: Font) {
  const { cream, stone, metal, pane, dark, box } = k;
  const end = east ? 1 : -1;
  const bay = (w / 2 - 2.46) * end;
  const strip = (2.06 - w / 2) * end, shaft = 1.037 * end;
  sheet(cream, f, lobby, roof + .51, -w / 2, w / 2, .009);
  sheet(stone, f, grade, lobby + pitch * 3, -w / 2, w / 2, .044);
  sheet(pane, f, lobby, roof, strip - 1.679, strip + 1.679, .097, 0, 0, 3, floors);
  sheet(pane, f, lobby, roof, shaft - .459, shaft + .459, .107, 0, 0, 1, floors);
  for (let j = 1; j <= floors; j++) {
    const y = lobby + j * pitch;
    box(cream, f, strip, .148, y - .527, 3.421, .397, .534);
    sheet(cream, f, y - 1.08, y, shaft - .5, shaft + .5, .176);
  }
  const arc: Plan = [];
  for (let i = 0; i <= 7; i++) {
    const a = i * Math.PI / 7;
    arc.push([bay - 2.03 * Math.cos(a), .093 + 1.637 * Math.sin(a)]);
  }
  for (let i = 1; i < arc.length; i++) {
    const [u, v] = arc[i - 1], [x, z] = arc[i];
    const a = (y: number) => f(u, y, v), b = (y: number) => f(x, y, z);
    pane.quad(f(x, lobby, z - .064), f(x, roof, z - .064), f(u, roof, v - .064), f(u, lobby, v - .064),
      i, 0, i - 1, floors);
    dark.strut(a(lobby), a(roof), .052);
    for (let j = 0; j <= floors; j++) {
      const y = lobby + j * pitch;
      cream.quad(a(y - .581), b(y - .581), b(y), a(y));
    }
    metal.triangle(a(roof), b(roof), f(bay, roof, .082));
    stone.triangle(b(lobby - .581), a(lobby - .581), f(bay, lobby - .581, .082));
  }
  if (east) {
    eastSign(k, f, font);
    return;
  }

  // Circular inset and the two projecting blades of the western crown.
  const centre = -2.35, y = roof - 7.21, radius = 3.237;
  for (let j = 0; j < 22; j++) {
    const theta = j * Math.PI / 11, phi = (j + 1) * Math.PI / 11;
    const at = (a: number, r: number, d: number) => f(centre + r * Math.cos(a), y + r * Math.sin(a), d);
    dark.triangle(f(centre, y, 2.023), at(theta, radius, 2.023), at(phi, radius, 2.023));
    metal.quad(at(theta, radius, 2.091), at(theta, radius + .34, 2.091),
      at(phi, radius + .34, 2.091), at(phi, radius, 2.091));
    cream.quad(at(theta, radius + .34, .013), at(phi, radius + .34, .013),
      at(phi, radius + .34, 2.091), at(theta, radius + .34, 2.091));
  }
  box(dark, f, 0, -.22, roof + .486, w + 1.21, 10.67, .391);
  for (let j = -3; j <= 3; j++)
    box(metal, f, 2.59 * j, 1.93, roof + .827, .411, 6.42, .243);
}

function roofGarden(k: Kit, north: Profile, south: Profile) {
  const { dark, metal, cream, box } = k;
  const plan = [...north, ...south].map(p => p.p);
  k.slab(k.stone, plan, roof, .356);
  for (const { p, at } of south.filter((_, i) => [4, 10, 18].includes(i))) {
    const wide = p[0] > 8;
    box(cream, at, 0, -7.36, roof, wide ? 10.73 : 8.74, 5.48, 2.803);
    box(dark, at, 0, -4.61, roof + .626, 7.54, .211, 1.532);
    for (let j = -3; j <= 3; j++)
      box(metal, at, j * .993, -4.469, roof + .633, .113, .177, 1.554);
    box(metal, at, 0, -7.31, roof + 2.803, wide ? 11.23 : 9.07, 5.67, .235);
    for (const s of both) {
      box(dark, at, s * 2.16, -7.26, roof + 3.038, 3.47, 3.99, .25);
      for (let j = -2; j <= 2; j++)
        box(metal, at, s * 2.16, -7.26 + .741 * j, roof + 3.288, 3.17, .262, .067);
    }
  }
  for (let i = 1; i < south.length; i++) {
    const { at: a, lip: ra } = south[i - 1], { at: b, lip: rb } = south[i];
    const h = roof + .973;
    k.clear.quad(a(0, roof, ra), b(0, roof, rb), b(0, h, rb), a(0, h, ra));
    metal.strut(a(0, h, ra), b(0, h, rb), .129);
    if (i > 8 && i < 19) continue;
    const y = roof + 2.813 + .573 * Math.sin((i - 1) * .62), t = roof + 2.813 + .573 * Math.sin(i * .62);
    const u = ra + .66, v = rb + .66;
    dark.quad(a(0, y, u), b(0, t, v), b(0, t, -3.76), a(0, y, -3.76));
    cream.quad(a(0, y - .269, u), b(0, t - .269, v), b(0, t, v), a(0, y, u));
    metal.quad(a(0, y - .269, -3.76), b(0, t - .269, -3.76), b(0, t - .269, v), a(0, y - .269, u));
    if (i % 2 === 1) metal.strut(a(0, roof, .11), a(0, y, .11), .22, 6);
    if ([1, 8, 19, 24].includes(i)) {
      const p = i === 8 || i === 24 ? b : a, h = p === b ? t : y, d = p === b ? v : u;
      const rim = [p(0, h - .269, d), p(0, h, d), p(0, h, -3.76), p(0, h - .269, -3.76)] as const;
      if (p === b) cream.quad(rim[3], rim[2], rim[1], rim[0]);
      else cream.quad(...rim);
    }
  }
}

function entrances(k: Kit, parcels: Plan[]) {
  const { stone, cream, hall, clear, dark, metal, lamp, box } = k;
  for (const [i, parcel] of parcels.entries()) {
    const [a, b, c, d] = parcel;
    const wall = front(c, d), rear = front(a, b), span = length(c, d);
    k.slab(k.paving, parcel, grade, .49);
    k.slab(stone, parcel, lobby, .423);
    sheet(hall, rear, grade, lobby, -span / 2, span / 2, 0, 0, 0, 13, 1);
    for (const [p, q] of [[b, c], [d, a]]) {
      const w = length(p, q);
      sheet(stone, front(p, q), grade, lobby - .125, -w / 2, w / 2, 0);
    }
    for (const s of both) {
      const centre = s * (span / 4 + 1.185), w = span / 2 - 2.37;
      sheet(hall, wall, grade, lobby, centre - w / 2, centre + w / 2, 0, 0, 0, Math.round(w / 1.51), 1);
      box(stone, wall, 2.34 * s, -.863, grade, .364, 2.63, lobby - grade);
      box(cream, wall, 2.34 * s, .48, .198, .212, .185, 3.13);
      box(metal, wall, .123 * s, .14, 1.07, .054, .078, 1.23);
      box(lamp, wall, 2.34 * s, .583, 1.16, .131, .096, 1.69);
      box(k.hedge, wall, s * (span / 2 - 4.77), 1.16, -.244, 6.13, .936, .99);
    }
    sheet(clear, wall, grade, 3.28, -2.11, 2.11, .016);
    sheet(hall, wall, grade, lobby, -2.36, 2.36, -2.08, 0, 0, 3, 1);
    box(metal, wall, 0, .046, grade, .086, .141, 3.171);
    box(dark, wall, 0, .19, 3.22, 5.01, 1.13, .724);
    box(cream, wall, 0, 1.67, 3.27, 5.34, 2.72, .296);
    box(k.paving, wall, 0, 4.62, -.24, 4.45, 9.31, .367);
    box(dark, wall, 0, 1.24, .127, 3.76, 2.17, .025);
    for (let j = 1; j < 4; j++) {
      const x = -span / 2 + j * span / 4;
      if (j !== 2) stone.strut(wall(x, grade, .063), wall(x, lobby, .063), .72, 8);
    }
    for (const u of [-1.61, 0, 1.61])
      box(lamp, wall, u, 2.58, 3.191, 1.18, .151, .079);
    if (i === 2) {
      box(stone, wall, 8.3, .489, grade, 2.48, .891, 2.368);
      box(metal, wall, 8.3, .489, grade + 2.368, 2.61, .964, .108);
    }
  }
}

function shrub(k: Kit, f: Face, u: number, v: number, r: number, base: number, height: number) {
  const ring = (n: number, t: number, scale: number) =>
    f(u + r * scale * Math.sin(n * Math.PI / 4), base + height * t, v - r * scale * Math.cos(n * Math.PI / 4));
  for (let j = 0; j < 8; j++) {
    const a = ring(j, .582, 1), b = ring(j + 1, .582, 1);
    const c = ring(j, .898, .73), d = ring(j + 1, .898, .73);
    k.hedge.quad(ring(j, 0, .747), a, b, ring(j + 1, 0, .747));
    k.hedge.quad(a, c, d, b);
    k.hedge.triangle(c, f(u, base + height, v), d);
  }
}

function gallery(k: Kit, line: Profile) {
  const { paving, clear, metal, cream, dark, lamp, pool, hedge } = k;
  // The V-shaped posts straddle a clear path between the ponds and the
  // planted bank. Three cross walks meet the three entrance halls.
  const walk = 9.52, inner = 7.28, outer = 11.76;
  for (let j = 1; j < line.length; j++) {
    const A = line[j - 1].at, B = line[j].at;
    const stripe = (m: Members, left: number, right: number, y: number) =>
      m.quad(A(0, y, right), B(0, y, right), B(0, y, left), A(0, y, left));
    const curb = (m: Members, d: number, lo: number, hi: number) =>
      m.quad(A(0, lo, d), B(0, lo, d), B(0, hi, d), A(0, hi, d));
    stripe(paving, inner, outer, .157);
    stripe(clear, inner - .36, outer + .36, 4.456);
    for (const d of [inner + .421, outer - .421])
      stripe(k.stone, d - .063, d + .063, .165);
    k.stone.strut(A(0, .158, inner), A(0, .158, outer), .028);
    const bridge = [3, 4, 10, 11, 19, 20].includes(j);
    if (!bridge) {
      stripe(pool, 4.51, 7.23, .053);
      stripe(hedge, 2.51, 4.51, .684);
      curb(hedge, 4.51, -.13, .684);
      curb(k.stone, 7.244, -.15, .197);
      if (j % 2 === 0) shrub(k, A, 0, 3.76, .837, .54, .517);
      for (let v = 0; v < 3; v++) {
        const y = .491 + v * .36;
        metal.strut(A(0, y, inner), B(0, y, inner), .064);
      }
      metal.strut(A(0, .113, inner), A(0, 1.22, inner), .063);
    } else {
      stripe(paving, 1.52, inner, .162);
    }
    if (j > 1 && j < 24 && !bridge) {
      // The garden-side pond has shorter timber posts with a loose rope,
      // opposite the straight silver rail beside the entrance bridges.
      stripe(pool, outer + .02, 15.61, .073);
      stripe(hedge, 15.61, 21.21, .364);
      curb(hedge, 21.21, -.149, .369);
      hedge.quad(B(0, -.149, 15.61), A(0, -.149, 15.61), A(0, .369, 15.61), B(0, .369, 15.61));
      const a = A(0, 1.043, outer), b = B(0, 1.043, outer);
      const mid = between(planPoint(A, 0, outer), planPoint(B, 0, outer), .5);
      paving.chain([a, [mid[0], .827, mid[1]], b], .048);
      k.stone.strut(A(0, .124, outer), A(0, 1.183, outer), .159);
      if (j === 2 || j === 9 || j === 18 || j === 23)
        k.stone.strut(B(0, .124, outer), B(0, 1.183, outer), .159);
      shrub(k, A, .18, 16.89, 1.304 + .371 * Math.sin(j), .192, 1.23 + .46 * Math.cos(j * .81));
      if ([2, 6, 13, 22].includes(j)) {
        k.box(k.stone, A, .725, outer - .489, .157, .473, .473, .396);
        shrub(k, A, .725, outer - .489, .403, .49, .578);
      }
    } else {
      stripe(paving, outer, 21.21, .152);
    }
    curb(cream, outer + .331, 4.244, 4.48);
    curb(dark, outer, -.191, .157);
    for (const d of [inner, outer]) {
      cream.strut(A(0, 4.293, d), B(0, 4.293, d), .182, 6);
      metal.strut(A(0, 3.722, d), B(0, 3.722, d), .156, 6);
      cream.strut(A(0, j % 2 ? 3.722 : 4.293, d), B(0, j % 2 ? 4.293 : 3.722, d), .084);
      // Split the supports either side of each crossing so a V does not
      // land directly in front of the door at station 3, 10 or 19.
      if (j === 1 || (j % 2 === 0 && j !== 4 && j !== 20) || [3, 5, 19, 21].includes(j)) {
        cream.strut(A(0, .137, d), A(-.916, 4.292, d), .178, 6);
        cream.strut(A(0, .137, d), A(.916, 4.292, d), .147, 6);
      }
    }
    metal.strut(A(0, 4.338, inner - .31), A(0, 4.338, outer + .31), .137, 4, .209);
    lamp.strut(A(0, 4.194, walk - .869), A(0, 4.194, walk + .869), .105);
  }
  const end = line[line.length - 1].at;
  for (const d of [inner, outer])
    cream.strut(end(0, .138, d), end(0, 4.431, d), .191, 6);
  for (const i of [1, 4, 6, 8, 12, 13, 15, 16, 17, 20, 22]) {
    const f = line[i].at;
    k.tree(f, 0, 18.41 + 1.29 * Math.sin(i), 7.12 + 1.63 * Math.cos(i), i % 3 === 2 ? 8 : 2);
  }
}

export const jiahua: ShanghaiSite = {
  key: 'tangqiaoJiahua',
  ways: wings,
  build(lots, material, font) {
    const site = block('Jiahua Riverside Garden', anchor, lots, material);
    const k = kit(site);
    const parcels = wings.map(way => site.outline(way));
    const [w, c, e] = parcels;
    const north = contour([w[0], between(w[1], c[0], .5), between(c[1], e[0], .5), e[1]], false);
    const south = contour([w[3], between(w[2], c[3], .5), between(c[2], e[3], .5), e[2]], true);
    entrances(k, parcels);
    k.slab(k.stone, [...north, ...south].map(p => p.p), lobby - .031, .291);
    bands(k, south);
    creek(k, north);
    gable(k, front(w[3], w[0]), length(w[3], w[0]), false, font);
    gable(k, front(e[1], e[2]), length(e[1], e[2]), true, font);
    roofGarden(k, north, south);
    gallery(k, south);
    return k.done();
  },
};

function rotunda(k: Kit, rect: Plan, drape: Members) {
  const { radius, bearing, height } = jiahuaRotunda;
  const { stone, cream, hall, metal, dark, clear, box, slab } = k;
  const axis = localFace(0, 0, bearing);
  const [sw, nw, ne, se] = rect;
  const c = Math.cos(bearing), s = Math.sin(bearing);
  const start = Math.asin((c * ne[0] + s * ne[1]) / radius);
  const end = 2 * Math.PI - Math.acos((s * se[0] - c * se[1]) / radius);
  const edge = [start, ...Array.from({ length: 18 }, (_, i) => (i + 1) * Math.PI / 12), end];
  const arc = edge.map(a => planPoint(axis, radius * Math.sin(a), -radius * Math.cos(a)));
  const outline: Plan = [sw, nw, ne, ...arc];
  slab(stone, outline, .394, .814);
  slab(metal, outline, 5.468, .514);
  slab(cream, outline, 10.438, .363);
  slab(stone, outline, 11.483, .244);
  for (let i = 0; i < outline.length; i++) {
    const from = outline[i], to = outline[(i + 1) % outline.length];
    const curved = i > 2 && i < outline.length - 1;
    const w = length(from, to), f = front(from, to), h = w / 2;
    if (curved) {
      // Paired curtains behind a continuous faceted glass skin.
      const bay = i - 3, entry = bay === 9 || bay === 10;
      const opening = bay % 5 === 2 ? .654 : bay % 3 === 0 ? .264 : .091;
      sheet(hall, f, .362, 10.158, -h, h, -.27, 0, 0, 2, 2);
      sheet(clear, f, .39, 10.116, -h, h, 0);
      for (const side of both) {
        const cx = side * (.5 * (h + opening) - .093), width = h - opening + .189;
        for (let j = 0; j < 3; j++) {
          const p = cx - width / 2 + j * width / 3;
          const left = p - .009, right = p + width / 3 + .009;
          const near = j % 2 ? -.131 : -.175;
          sheet(drape, f, 5.547, 9.927, left, right, near);
          if (!entry) sheet(metal, f, .499, 4.857, left, right, near);
        }
      }
      box(metal, f, -h, .019, .393, .116, .164, 10.998);
      box(metal, f, 0, .057, .394, .052, .089, 9.744);
      box(metal, f, 0, .067, 4.978, w + .071, .162, .506);
      box(metal, f, 0, .089, 10.063, w + .062, .196, .139);
      sheet(hall, f, 10.149, 11.261, -h, h, -.037, 0, 0, 2);
      box(cream, f, 0, .092, 11.214, w + .083, .241, .343);
    } else {
      const n = Math.round(w / 2.279);
      sheet(hall, f, .391, 10.218, -h, h, 0, 0, 0, n, 2);
      sheet(stone, f, 10.419, 11.322, -h, h, 0);
      for (let j = 0; j < n; j++) box(cream, f, -h + w * j / n, .047, .398, .218, .224, 10.896);
      box(cream, f, 0, .133, 5.043, w + .131, .378, .46);
    }
  }
  const entrance = front(arc[9], arc[11]);
  box(cream, entrance, 0, 1.314, 3.73, 6.44, 3.753, .268);
  box(k.lamp, entrance, 0, 2.681, 3.642, 5.97, .212, .094);
  box(metal, entrance, 0, .438, .391, 5.8, .223, 3.327);
  sheet(hall, entrance, .421, 3.689, -2.803, 2.803, .581, 0, 0, 4);
  for (const u of [-2.76, -1.38, 0, 1.38, 2.76]) box(dark, entrance, u, .624, .402, .087, .134, 3.373);
  for (const sign of both) box(metal, entrance, sign * .152, .721, 1.139, .067, .114, 1.112);
  for (let j = 0; j < 3; j++) box(k.paving, entrance, 0, .88 + .643 * j, -.165, 6.36, .71, .57 - .113 * j);
  // White frame above the rectangular back wing, clear of the rounded end.
  box(cream, axis, -14.93, -11.26, 11.432, 20.92, 8.46, height - 11.432);
  box(dark, axis, -15.3, -11.06, height, 15.67, 4.26, .267);
  for (let i = -5; i <= 5; i++) box(metal, axis, -15.3 + i * 1.281, -11.06, height + .267, .379, 3.76, .196);
  for (const side of both) {
    const x = -14.93 + 13.324 * side;
    for (const z of [-15.44, -6.89]) box(cream, axis, x, z, 11.433, .626, .663, 3.165);
    box(cream, axis, x, -11.17, 14.598, .642, 9.21, .537);
  }
  for (const z of [-15.44, -6.89]) box(cream, axis, -14.93, z, 14.598, 26, .64, .532);
}

function entryCourt(k: Kit, red: Members) {
  const { booth: b, island: i } = jiahuaEntry;
  const [x, z] = jiahuaRotunda.centre;
  const axis = localFace(0, 0, 0);
  const { paving, cream, hall, metal, dark, hedge, stone, lamp, box, slab } = k;
  const u = b.x - x, v = b.z - z;
  box(paving, axis, 5.51, v, -.42, 54.57, 19.62, .543);
  box(paving, axis, 0, v - 10.07, -.265, 12.4, 4.72, .391);
  // Return from the gallery to the driveway. This also leaves a gap
  // to enter the garden without passing through the round hall.
  slab(paving, [[-31.1, -18.18], [-23.61, -16.71], [-22.63, 5.63], [-14.24, 15.73],
    [-16.91, 19.01], [-27.79, 7.36], [-27.44, -13.54], [-31.21, -14.15]], .137, .351);
  for (const sign of both) {
    box(stone, axis, 5.51, v + 9.524 * sign, .113, 54.57, .316, .025);
    for (let n = 0; n < 5; n++)
      box(cream, axis, 27.21, v + sign * (4.019 + .933 * n), .115, 3.177, .454, .024);
  }
  box(cream, axis, u, v, .123, b.width, b.depth, b.height - .123);
  box(metal, axis, u, v, b.height, b.width + .194, b.depth + .194, .128);
  for (const sign of both) {
    const f = localFace(u, v + sign * b.depth / 2, sign > 0 ? 0 : Math.PI);
    sheet(hall, f, .857, 3.222, -2.116, 2.116, .039, 0, 0, 3);
    box(metal, f, 0, .146, .789, 4.54, .336, .091);
    box(lamp, f, 0, .337, 3.278, 3.99, .171, .057);
    box(hedge, f, 0, .478, .11, 5.264, .731, .631);
    for (const side of both) box(cream, f, side * .724, .091, .862, .138, .14, 2.387);
  }
  const east = localFace(u + b.width / 2, v, -Math.PI / 2);
  for (const sign of both) box(hall, east, sign * .782, .031, .178, 1.115, .063, 3.056);
  const cx = i.x - x;
  const plants = localFace(cx, v, 0);
  const disk = (r: number) => Array.from({ length: 16 }, (_, j) =>
    planPoint(plants, r * Math.sin(j * Math.PI / 8), -r * Math.cos(j * Math.PI / 8)));
  slab(stone, disk(i.radius), .321, .336);
  slab(hedge, disk(i.radius - .137), .371, .123);

  // Rough marker stone and two low cycads. The sign faces incoming cars.
  const base: Plan = [[-.42, -1.21], [.33, -.939], [.582, .616], [.143, 1.168], [-.451, .763], [-.561, -.437]];
  const peak = plants(.189, 1.69, -.064);
  for (let j = 0; j < base.length; j++) {
    const [a, c] = base[j], [d, e] = base[(j + 1) % base.length];
    const A = plants(a, .369, c), B = plants(d, .369, e);
    const P = plants(a * .833, 1.31 + .199 * c, c * .86), Q = plants(d * .833, 1.31 + .199 * e, e * .86);
    paving.quad(A, P, Q, B);
    paving.triangle(P, peak, Q);
  }
  for (const side of both) {
    const root = plants(.121, .493, 1.341 * side);
    for (let n = 0; n < 13; n++) {
      const theta = n * 2.4, r = n % 2 ? 1.02 : .712;
      const a = r * Math.sin(theta), c = r * Math.cos(theta), h = n % 2 ? 1.123 : 1.384;
      const P = plants(a * .66 - c * .137, h, 1.341 * side + c * .66 + a * .137);
      const Q = plants(a * .66 + c * .137, h, 1.341 * side + c * .66 - a * .137);
      hedge.quad(root, P, plants(a, h - .119, 1.341 * side + c), Q);
    }
  }
  const sign = localFace(cx + 1.867, v - .522, -Math.PI / 2);
  metal.strut(sign(0, .37), sign(0, 2.438), .068, 6);
  for (let j = 0; j < 18; j++) {
    const pt = (n: number, r: number) => sign(r * Math.cos(n * Math.PI / 9), 2.311 + r * Math.sin(n * Math.PI / 9), .074);
    red.quad(pt(j, .274), pt(j, .349), pt(j + 1, .349), pt(j + 1, .274));
    cream.triangle(sign(0, 2.311, .074), pt(j, .274), pt(j + 1, .274));
    metal.triangle(sign(0, 2.311, .069), pt(j + 1, .349), pt(j, .349));
  }
  dark.chain([[.102, .176], [-.093, .176], [-.101, .03], [.069, .035], [.107, .002],
    [.106, -.114], [.058, -.154], [-.073, -.154], [-.115, -.117]].map(([a, c]) => sign(a, 2.311 + c, .092)), .034);
  for (const [a, c, h] of [[-15, 9.51, 8.57], [-10, 10.55, 7.63], [13, 10.61, 6.87], [24, 9.39, 8.38],
    [-19, 34.86, 8.71], [-7, 34.61, 6.1], [5, 34.78, 8.11], [18, 34.7, 7.82]]) {
    shrub(k, axis, a, c, 1.62, -.184, 1.38);
    k.tree(axis, a, c, h, c > 14 ? 8 : 2);
  }
  box(hedge, axis, 1.63, 34.82, -.248, 45.95, 1.772, 1.682);
  box(hedge, axis, 20.09, 11.31, -.249, 13.52, 1.559, 1.067);
}

export const jiahuaClub: ShanghaiSite = {
  key: jiahuaRotunda.key,
  ways: [club],
  build(lots, material) {
    const site = block('Jiahua river club', jiahuaRotunda.centre, lots, material);
    const k = kit(site);
    const red = new Members(k.g, site.finish('Crimson drapes', 0x8f3e35, .02, .829, .037));
    rotunda(k, site.outline(club), red);
    entryCourt(k, red);
    red.flush();
    return k.done();
  },
};
