import { BufferAttribute, Color, DoubleSide, Mesh } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { financeTitle } from './space-bund-finance-title';
import { block, localFace, type Face, type Point } from './space-shanghai-block';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { fill, sheet } from './space-shanghai-west-art-centre-kit';
import { hallNPlan } from './space-shanghai-xuhui26-hall-n-plan';
import type { Finish } from './space-xuhui-finishes';
import type { Vec3 } from './space-state';

// West Bund Art Center N, formerly the Yuz Museum. The northwest corner
// and the heading follow way/543033477. Both the streamed mesh (root/63)
// and Footprints retain their five survey vertices and 12 m solid core.
// https://www.thepaper.cn/newsDetail_forward_4083765 (hangar and foyer)
// https://www.westbund.com/cn/index/KEY-PROJECTS/detail_12eD7.html
// Approximate the two curved shoulders and the stepped glass perimeter
// from the aerial and the original south and west views. Dimensions in m.
const { anchor, bearing, gutter, span, foyer, entrance, service, landing, frontStairs, serviceStairs,
  west: westX, north: northZ, south: southZ, skirt } = hallNPlan;
const south = localFace(0, southZ, 0);
const north = localFace(0, northZ, Math.PI);
const west = localFace(westX, 0, Math.PI / 2);
const eave = 12.27, back = 10.43, lobby = 15.31;

// A finite range is applied to each site by space-shanghai-xuhui26.
// Keep the silhouette and broad curtain-wall shading in three distant
// batches. The near tier contains only additional fittings.
type Parts = { dark: Members; zinc: Members; ivory: Members; wash: Members };
type Shell = Parts & { red: Members; glass: Members };
type Frame = Parts & { roof: Members };
type Layer = Shell | Frame;

// Inset glazing supported by a perimeter channel. Thin muntins share
// the sill and head instead of putting a full box behind every light.
function factoryWindow(m: Layer, face: Face, l: number, r: number, base: number, top: number,
  out: number, nx: number, ny: number, radius = .039) {
  const rail = out + .068, side = out + .035;
  if ('red' in m) {
    sheet(m.dark, face, l, r, base, top, out);
    sheet(m.glass, face, l, r, base, top, out + .021);
    m.red.quad(face(l - .074, base + .014, -.021), face(l - .074, base + .014, rail + .064),
      face(r + .074, base + .014, rail + .064), face(r + .074, base + .014, -.021));
    return;
  }
  for (const x of [l, r]) {
    const i = x === l ? -radius : radius;
    sheet(m.dark, face, x - radius, x + radius, base, top, side);
    const a = x === l ? side : -.023, b = x === l ? -.023 : side;
    m.dark.quad(face(x + i, base, a), face(x + i, top, a),
      face(x + i, top, b), face(x + i, base, b));
  }
  for (let i = 1; i < nx; i++) {
    const u = l + (r - l) * i / nx;
    sheet(m.dark, face, u - radius, u + radius, base, top, side);
  }
  for (let j = 0; j <= ny; j++) {
    const h = base + (top - base) * j / ny;
    const a = l - radius, b = r + radius;
    m.dark.quad(face(a, h - radius, out - .012), face(b, h - radius, out - .012),
      face(b, h, rail), face(a, h, rail));
    m.dark.quad(face(a, h, rail), face(b, h, rail),
      face(b, h + radius, out - .012), face(a, h + radius, out - .012));
  }
}

// The two sliding doors and their separate fixed lights occupy the south
// gables. Leave sufficient headroom for the rail and its sheet-metal hood.
function hangarDoor(m: Layer, { l, r }: typeof hallNPlan.sheds[number]) {
  const { jamb, pier, sill } = hallNPlan;
  const centre = (l + r) / 2;
  const head = 10.87;
  factoryWindow(m, south, centre - 10.878, centre + 10.878, 11.927, 14.559, .139, 14, 3, .047);
  if ('red' in m) {
    sheet(m.dark, south, l, r, .021, head, .117);
    sheet(m.glass, south, l, r, .021, head, .136);
    fill(m.red, l - .115, r + .115, -.367, .624, -.255, sill, south);
    for (const x of [l, r]) fill(m.red, x - jamb, x + jamb, -.361, 11.408, -.247, pier, south);
    fill(m.dark, l - .32, r + .32, 10.757, 11.002, -.043, .657, south);
    fill(m.red, l - .477, r + .477, 10.924, 11.784, -.053, .706, south);
    return;
  }
  for (let i = 0; i <= 12; i++) {
    const x = l + (r - l) * i / 12;
    m.dark.strut(south(x, -.021, .163), south(x, head, .163), .137);
    if (i !== 12) {
      const mid = x + (r - l) / 24;
      sheet(m.zinc, south, mid - .018, mid + .018, .616, head, .147);
    }
  }
  for (let i = 1; i < 9; i++) {
    const y = i * head / 9;
    m.dark.strut(south(l, y, .151), south(r, y, .151), .083, 4, .056);
  }
  fill(m.roof, l - .519, r + .519, 11.741, 11.862, -.098, .759, south);
}

function sheds(m: Layer) {
  const section = [[0, 0], [.031, 1.17], [.083, 2.179], [.171, 3.319], [.5, 6.351],
    [.829, 3.319], [.917, 2.179], [.969, 1.17], [1, 0]];
  if ('red' in m) sheet(m.red, south, westX, gutter, -.387, 12.152, 0);
  for (const sectionBay of hallNPlan.sheds) {
    const { x } = sectionBay;
    const ridge = (i: number, z: number, up = 0): Vec3 =>
      [x + section[i][0] * span, eave + section[i][1] + up, z];
    for (let i = 1; i < section.length; i++) {
      const a = ridge(i - 1, southZ), b = ridge(i, southZ);
      const c = ridge(i, back), d = ridge(i - 1, back);
      if ('red' in m) {
        m.red.quad(a, b, c, d);
        m.red.quad([a[0], 12.152, a[2]], [b[0], 12.152, b[2]], b, a);
        m.red.quad([c[0], 12.167, back], [d[0], 12.167, back], d, c);
        continue;
      }
      // Fold the drip to the adjoining facet, including the rounded shoulder.
      for (const sign of [-1, 1]) {
        const z = (sign === 1 ? southZ : back) + .096 * sign;
        const left = sign === 1 ? i - 1 : i, right = sign === 1 ? i : i - 1;
        m.roof.quad(ridge(left, z, -.107), ridge(right, z, -.107),
          ridge(right, z, .056), ridge(left, z, .056));
        m.roof.quad(ridge(left, z, .056), ridge(right, z, .056),
          ridge(right, z - sign * .157, -.034), ridge(left, z - sign * .157, -.034));
      }
    }
    if ('roof' in m) for (const j of [2, 4, 6]) {
      m.roof.strut(ridge(j, back), ridge(j, southZ), j === 4 ? .256 : .142, 4, .133);
    }
    hangarDoor(m, sectionBay);
  }
  if (!('red' in m)) return;
  fill(m.red, -.157, gutter + .038, 11.927, eave, -.207, back + .035);
  fill(m.red, -.171, 6.023, 11.951, eave + .015, back - .02, 61.763);
  fill(m.red, 5.857, 6.022, 12.119, eave + .031, back - .015, 61.735);
  fill(m.red, 41.448, 41.77, eave - .083, eave + .16, back - .023, 61.743);
}

function serviceSide(m: Layer) {
  // The industrial windows repeat up to a white double door at the
  // south end. Above the door is a much wider, four-light transom.
  for (let i = 0; i < 13; i++) {
    const u = 2.42 + 4.05 * i;
    factoryWindow(m, west, u - .632, u + .632, 1.018, 4.352, .061, 2, 3);
    factoryWindow(m, west, u - .851, u + .851, 6.385, 8.521, .061, 2, 3);
  }
  factoryWindow(m, west, 55.249, 58.301, 3.26, 4.367, .081, 4, 2);
  for (const y of [1.207, 5.061, 6.688, 8.315]) {
    factoryWindow(m, west, 59.393, 60.448, y, y + (y < 2 ? .807 : 1.371), .092, 2, 2);
  }

  // In the SW photograph only the top quarter of the plant screen is
  // open. The return folds around the corner and meets a solid upstand.
  if ('red' in m) {
    sheet(m.red, west, northZ, southZ, -.381, eave, 0);
    // A low rendered plinth projects beyond the factory windows.
    const toe = westX - skirt, front = northZ - skirt, y = .513;
    const end = foyer[10][0];
    sheet(m.red, west, front, southZ, -.381, y, skirt);
    sheet(m.red, north, -end, -toe, -.374, y, skirt);
    sheet(m.red, south, toe, westX, -.381, y, 0);
    m.red.quad([toe, y, front], [toe, y, southZ], [westX, y, southZ], [westX, y, northZ]);
    m.red.quad([toe, y, front], [westX, y, northZ], [end, y, northZ], [end, y, front]);
    fill(m.ivory, 55.3, 58.28, -.172, 2.913, -.24, .109, west);
    fill(m.red, -.142, .082, eave - .054, 14.449, -.177, 61.714);
    fill(m.red, -.137, 5.998, eave - .079, 14.431, 61.509, 61.722);
    fill(m.red, -.122, 6.06, eave - .039, 14.453, -.189, .054);
    return;
  }
  fill(m.dark, 56.773, 56.81, -.155, 2.907, .075, .127, west);
  for (const x of [55.829, 56.995, 57.863]) {
    m.zinc.strut(west(x, .331, .133), west(x, 2.524, .133), .063);
  }
  for (let i = 0; i <= 16; i++) {
    const u = -.167 + i * 61.86 / 16;
    m.dark.strut(west(u, 11.866, .025), west(u, 15.226, .025), .134);
  }
  for (const x of [2.761, 5.868]) {
    m.dark.strut([x, 12.024, 61.737], [x, 15.223, 61.737], .128);
  }
  for (let i = 0; i < 24; i++) {
    const y = 12.014 + i * .137;
    const a: Vec3 = [-.369, y, -.227], b: Vec3 = [-.369, y, 61.91], c: Vec3 = [5.965, y, 61.91];
    const p: Vec3 = [-.184, y + .059, -.227], q: Vec3 = [-.184, y + .059, 61.746];
    m.roof.quad(a, b, q, p);
    m.roof.quad(b, c, [c[0], y + .059, q[2]], q);
    const drop = ([x, h, z]: Vec3): Vec3 => [x, h - .053, z];
    m.roof.quad(drop(a), drop(b), b, a);
    m.roof.quad(drop(b), drop(c), c, b);
  }
}

const transom = 7.324;
const doors = [2.713, 6.78] as const;
const courses = [.614, 3.484, 6.372, 9.262, 12.143, 14.916, lobby];

// All folds of a horizontal rail meet at a single mitre. A constant
// per-face offset would expose wedges of the original procedural glazing.
const normals = foyer.map(([x, z], i): Point => {
  const [a, b] = foyer[(i + 1) % foyer.length];
  const len = Math.hypot(a - x, b - z);
  return [(z - b) / len, (a - x) / len];
});
const joint = foyer.map(([x, z], i) => {
  const [a, b] = normals[(i + normals.length - 1) % normals.length], [c, d] = normals[i];
  const k = 1 / (1 + a * c + b * d);
  return (y: number, depth: number): Vec3 => [x + depth * (a + c) * k, y, z + depth * (b + d) * k];
});

function curtainBay(m: Layer, f: Face, width: number, count: number, index: number) {
  const high = index === 0 || index === 10;
  const sill = high ? transom : courses[0], dx = width / count;
  const l = joint[index], r = joint[index + 1];
  function band(batch: Members, low: number, top: number, face: number, back?: number) {
    batch.quad(l(low, face), r(low, face), r(top, face), l(top, face));
    if (back === undefined) return;
    batch.quad(l(top, face), r(top, face), r(top, back), l(top, back));
    batch.quad(l(low, back), r(low, back), r(low, face), l(low, face));
  }
  if ('red' in m) {
    band(m.dark, sill - .051, lobby, -.621);
    if (index !== 10) band(m.red, -.369, sill, 0, -.672);
    if (high) {
      if (!index) {
        m.red.quad(r(.593, 0), r(.593, -.651), r(sill, -.651), r(sill, 0));
        m.dark.quad(l(sill, -.621), l(sill, 0), l(lobby, 0), l(lobby, -.621));
      } else {
        m.dark.quad(r(sill, 0), r(sill, -.621), r(lobby, -.621), r(lobby, 0));
      }
      band(m.zinc, sill - .12, sill + .086, .111, -.685);
    }
    for (const y of [3.874, 6.456, 12.237, 14.789]) {
      if (y > sill) band(m.ivory, y - .095, y + .095, -.236, -.637);
    }
    band(m.dark, lobby - .083, lobby + .087, .055, -.667);
    band(m.glass, sill, lobby, 0);
  }
  // Separate the set-back gallery, soffit and lower desk returns. The
  // light seen at dusk lies behind the full-height steel.
  const bays = Math.max(1, Math.round(width / 6.85));
  const [nx, nz] = normals[index];
  const along = ([x, , z]: Vec3) => (x - foyer[index][0]) * nz - (z - foyer[index][1]) * nx;
  const left = Math.max(0, along(l(0, -.621)));
  const right = Math.min(width, along(r(0, -.621)));
  for (let i = 0; i < bays; i++) {
    const a = Math.max(left, width * i / bays), b = Math.min(right, width * (i + 1) / bays);
    const x = a + .347, reverse = (index + i) % 2 === 0;
    if ('red' in m) {
      m.ivory.strut(f(x, sill - .022, -.326), f(x, lobby, -.326), .508, 8);
      if (!high) {
        sheet(m.wash, f, a + .25, b - .184, 2.774, 3.818, -.566);
        if ((index + i) % 3 !== 1) sheet(m.wash, f, a + .311, b - .084, .613, 2.774, -.566);
        if (index === entrance && !i) {
          fill(m.red, 2.437, 4.747, .562, 1.635, -.648, -.337, f);
          fill(m.zinc, 2.408, 4.773, 1.606, 1.677, -.653, -.288, f);
        }
      }
      sheet(m.wash, f, a + .284, b - .214, reverse ? 9.183 : 11.12, 14.854, -.547);
      continue;
    }
    const low = high ? 7.371 : 6.501;
    m.ivory.strut(f(reverse ? x : b - .095, low, -.352),
      f(reverse ? b - .095 : x, 12.32, -.352), .156, 4, .13);
    m.ivory.strut(f(x, 12.282, -.259), f(b - .079, 14.782, -.259), .154, 4, .102);
    for (const y of [3.766, 12.102]) {
      if (y > sill) m.wash.strut(f(a + .199, y, -.418), f(b - .216, y, -.418), .157, 4, .096);
    }
  }
  if ('red' in m) return;
  for (let j = 0; j < count; j++) {
    const u = dx * j;
    const aboveEntry = index === entrance && u > doors[0] && u < doors[1];
    m.dark.strut(f(u, aboveEntry ? 3.472 : sill, .012), f(u, lobby, .012), j === 0 ? .089 : .043);
    // Pressed square clips sit over each glass cross-joint. One folded
    // face leans back into the rail, clear of the adjacent pane.
    if (j) for (const y of courses) {
      if (y <= sill || y >= 14.916) continue;
      m.zinc.quad(f(u - .087, y - .087, .024), f(u + .087, y - .087, .024),
        f(u + .087, y + .087, .109), f(u - .087, y + .087, .109));
    }
    if (!j || j % 3 !== 0 || j === count - 1) continue;
    for (const y of [6.372, 12.143]) {
      if (y < sill) continue;
      for (const x of [u, u + dx]) sheet(m.dark, f, x - .029, x + .029, y, y + 1.646, .051);
      const h = y + 1.65;
      m.dark.quad(f(u - .029, h - .044, .083), f(u + dx + .029, h - .044, .083),
        f(u + dx + .029, h + .042, -.01), f(u - .029, h + .042, -.01));
    }
  }
  for (const y of courses) {
    if (y < sill || y === lobby) continue;
    band(m.zinc, y - .037, y + .037, .058, -.061);
  }
}

// Printed, flat lettering on the first street pane. The photograph
// records the current Hall N name, not the old museum branding.
// https://whlyj.sh.gov.cn/gqfc/20260727/484ab375060141e790dc96545aeb7393.html
function identity(m: Frame, f: Face, font: Font) {
  fill(m.dark, .012, 1.008, .583, 15.252, -.08, .103, f);
  function ink(text: string, y: number, w: number, h: number, turn = false) {
    const g = financeTitle(font, text, w, h);
    if (turn) g.rotateZ(Math.PI / 2);
    const p = g.attributes.position, ids = g.index!.array;
    const point = (i: number) => f(.51 + p.getX(ids[i]), y + p.getY(ids[i]), .117);
    for (let i = 0; i < ids.length; i += 3) m.ivory.triangle(point(i), point(i + 1), point(i + 2));
    g.dispose();
  }
  [...signs.westBundCentre].forEach((letter, i) => ink(letter, 14.516 - i * .947, .783, .812));
  ink('N', 8.433, .803, 1.118);
  ink('馆', 7.245, .793, .791);
  ink('WEST BUND ART CENTER', 3.687, 5.323, .539, true);
  m.zinc.strut(f(.057, 6.492, .114), f(.958, 6.492, .114), .028);
}

function entry(m: Layer, f: Face) {
  const [l, r] = doors, mid = (l + r) / 2;
  // Closed sliding leaves retain the old wall and its walk boundary.
  if ('red' in m) {
    for (const x of [l, r]) fill(m.ivory, x - .09, x + .09, .529, 3.825, -.069, .284, f);
    fill(m.ivory, l - .159, r + .164, 3.517, 3.718, -.117, .325, f);
    fill(m.zinc, l - .11, r + .109, 3.367, 3.556, -.062, .346, f);
    fill(m.wash, l + .065, r - .065, 3.459, 3.537, .315, .431, f);
    // Narrow glass hood on projecting cleats above the sliding leaves.
    const start = l - .133, end = r + .128;
    m.glass.quad(f(start, 3.86, -.012), f(start, 3.839, .926),
      f(end, 3.839, .926), f(end, 3.86, -.012));
    for (let i = 0; i <= 4; i++) {
      const x = start + (end - start) * i / 4;
      m.zinc.strut(f(x, 3.913, -.108), f(x, 3.873, .951), .085, 4, .099);
      m.zinc.strut(f(x, 3.664, .143), f(x, 3.932, .143), .092);
    }
    m.zinc.strut(f(start - .036, 3.817, .93), f(end + .037, 3.817, .93), .062, 4, .082);
    steps(m, f, frontStairs);
    return;
  }
  m.zinc.strut(f(mid, .628, .029), f(mid, 3.417, .029), .053);
  for (const s of [-1, 1]) {
    const u = mid + s * .95;
    m.zinc.strut(f(u, .687, .073), f(u, 3.557, .073), .065);
    const a = Math.min(u, mid), b = Math.max(u, mid);
    fill(m.zinc, a + .024, b - .024, .649, .736, -.06, .124, f);
    const x = mid + s * .141;
    m.ivory.strut(f(x, 1.358, .212), f(x, 2.36, .212), .039, 6);
    for (const h of [1.386, 2.327]) m.ivory.strut(f(x, h, -.013), f(x, h, .226), .042);
  }
}

function steps(m: Shell, f: Face, flight: typeof frontStairs) {
  const { start, end, top, rise, first, run, count } = flight;
  const bottom = -.385;
  for (let j = 0; j < count; j++) {
    const h = top - j * rise, low = j === count - 1 ? bottom : h - rise;
    const d = first + j * run, inner = j === 0 ? -.046 : d - run;
    m.ivory.quad(f(start, h, inner), f(start, h, d), f(end, h, d), f(end, h, inner));
    sheet(m.zinc, f, start, end, low, h, d);
    for (const x of [start, end]) {
      const a = x === start ? d : inner, b = x === start ? inner : d;
      m.ivory.quad(f(x, bottom, a), f(x, h, a), f(x, h, b), f(x, bottom, b));
    }
  }
}

function glassHall(m: Layer, font: Font) {
  // Approximate pane counts from the street elevation and the aerial.
  const divisions = [11, 6, 9, 13, 11, 15, 11, 13, 9, 12, 10];
  const rim = (p: Point): Vec3 => [p[0], lobby + .036, p[1]];
  const centre: Vec3 = [92.5, lobby + .036, 31];
  for (let i = 0; i < foyer.length; i++) {
    const a = foyer[i], b = foyer[(i + 1) % foyer.length];
    if ('red' in m) m.zinc.triangle(centre, rim(a), rim(b));
    if (i === foyer.length - 1) break;
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const f = localFace(...a, Math.atan2(dz, dx));
    curtainBay(m, f, Math.hypot(dx, dz), divisions[i], i);
    if (i === entrance) {
      entry(m, f);
      if ('roof' in m) identity(m, f, font);
    }
  }
  ventilation(m);
  serviceDoors(m);
  if ('roof' in m) return;
  const side = localFace(gutter, 0, Math.PI / 2);
  const [x, z] = foyer[10], edge = foyer[11][1];
  sheet(m.red, side, edge, foyer[0][1], 11.934, lobby + .036, 0);
  sheet(m.red, side, edge, northZ, transom, 11.934, 0);
  sheet(m.red, side, southZ, foyer[0][1], -.36, 11.934, 0);
  // The street wall returns behind the high pane over both landings.
  sheet(m.red, north, -x, -westX, -.374, transom, 0);
  sheet(m.red, north, -x, -westX, transom, eave - .074, 0);
  sheet(m.red, localFace(x, 0, Math.PI / 2), z, northZ, -.368, transom, 0);
  m.zinc.quad([x, transom, z], [x, transom, northZ], [gutter, transom, northZ], [gutter, transom, edge]);
  // A red upstand is visible above the high bay in the 2026 view.
  fill(m.red, 73.868, 75.205, 12.081, 16.445, .217, 2.763);
}

// White steel leaves and a raised service landing are visible between
// the street trees. Their access steps turn along the face of the building.
function serviceDoors(m: Layer) {
  for (const { centre, start, end } of service) {
    if ('red' in m) {
      fill(m.dark, centre - 1.101, centre + 1.101, .609, 2.786, -.256, .128, north);
      for (const s of [-1, 1]) {
        const x = centre + s * .497;
        fill(m.ivory, x - .475, x + .475, .683, 2.708, .096, .163, north);
      }
      fill(m.red, centre - 1.168, centre + 1.168, 2.744, 2.838, -.034, .422, north);
      fill(m.zinc, start, end, -.368, .672, -.024, landing, north);
      steps(m, localFace(-end, northZ, Math.PI / 2), serviceStairs);
      continue;
    }
    for (const x of [centre - .159, centre + .159]) {
      m.dark.strut(north(x, 1.412, .172), north(x, 1.756, .172), .039);
    }
    for (const x of [start + .061, centre, end - .03]) {
      m.dark.strut(north(x, .639, 1.19), north(x, 1.614, 1.19), .047);
    }
    m.dark.strut(north(start + .061, 1.608, -.02), north(start + .061, 1.608, 1.221), .044);
    m.dark.strut(north(start + .035, 1.604, 1.19), north(end, 1.604, 1.19), .057);
    m.dark.strut(north(end, 1.604, 1.19), north(end + 1.655, .724, 1.19), .051);
    m.dark.strut(north(end + 1.594, -.233, 1.19), north(end + 1.594, .775, 1.19), .041);
  }
}

// The long plant grille, two small vents and the service shutter are
// clearer before the street trees matured. Use the older elevation
// only for permanent fittings. https://www.kankanews.com/detail/Gr21YoleB2e
function ventilation(m: Layer) {
  function blades(l: number, r: number, y: number, h: number, n: number) {
    if ('red' in m) fill(m.dark, l, r, y, y + h, -.045, .041, north);
    // The long grille is still visible from the river.
    if (('red' in m) !== (r - l > 10)) return;
    const metal = 'red' in m ? m.red : m.roof;
    for (let j = 0; j < n; j++) {
      const low = y + h * j / n, high = low + .78 * h / n;
      metal.quad(north(l, low, .14), north(r, low, .14),
        north(r, high, .015), north(l, high, .015));
    }
  }
  blades(-76.961, -58.261, 7.856, 2.279, 21);
  blades(-85.32, -83.792, 5.712, .481, 5);
  blades(-77.067, -75.391, 5.675, .469, 5);
  for (const x of [-52.486, -26.809]) {
    factoryWindow(m, north, x - 1.274, x + 1.274, 8.759, 9.688, .057, 4, 1);
  }
  blades(-54.174, -51.169, 2.173, 1.984, 17);
  factoryWindow(m, north, -54.096, -51.216, -.166, 2.098, .092, 2, 1);
  if ('roof' in m) fill(m.roof, -54.406, -50.949, 4.076, 4.198, -.037, .423, north);
}

function hall(fittings: boolean): ShanghaiSite {
  return {
    key: fittings ? 'xuhuiHallNFittings' : 'xuhuiHallN', ways: [], requires: [hallNPlan.way],
    build(lots, material, font) {
      const name = 'West Bund Art Center N ' + (fittings ? 'fittings' : 'envelope');
      const { g, finish, group } = block(name, anchor, lots, material);
      function batch(role: string, rgb: number, metal: number, rough: number, glow: number, key?: Finish) {
        const m = finish(role, rgb, metal, rough, glow);
        if (key) m.userData.spaceShaderKey = 'xuhui-' + key + '-v1';
        return new Members(g, m);
      }
      // Assign baked linear colours to the opaque shell. All four tones
      // share the same finish, so CityGeometry can merge them in one draw.
      const colours = new Map<Members, Color>();
      function envelope(): Shell {
        const paint = finish('painted shell', 0xffffff, .108, .705, .019);
        paint.vertexColors = true;
        function coat(rgb: number) {
          const b = new Members(g, paint);
          colours.set(b, new Color(rgb));
          return b;
        }
        return {
          red: coat(0x7a393b), dark: coat(0x354043), zinc: coat(0x92a2a3), ivory: coat(0xdddccf),
          wash: batch('foyer behind trusses', 0xd2b38d, .086, .613, .929),
          glass: batch('foyer curtain', 0x558692, .153, .157, .026, 'curtain'),
        };
      }
      const m: Layer = fittings ? {
        roof: batch('painted steel', 0x864244, .287, .573, .029, 'lid'),
        dark: batch('graphite framing', 0x354043, .342, .472, .039),
        zinc: batch('brushed rails', 0x8d9d9e, .54, .381, .043, 'aluminium'),
        ivory: batch('white structure', 0xdddccf, .127, .569, .153),
        wash: batch('recessed lights', 0xffd4a2, .119, .453, 1.631),
      } : envelope();
      const pane = 'glass' in m ? m.glass.material : undefined;
      if (pane) {
        pane.side = DoubleSide;
        pane.transparent = true;
        pane.opacity = .61;
        pane.depthWrite = false;
        pane.forceSinglePass = true;
      }
      sheds(m);
      serviceSide(m);
      glassHall(m, font);
      for (const b of Object.values<Members>(m)) b.flush(geometry => {
        geometry.rotateY(-bearing);
        const tone = colours.get(b);
        if (!tone) return;
        const rgb = new Float32Array(3 * geometry.attributes.position.count);
        for (let i = 0; i < rgb.length; i += 3) tone.toArray(rgb, i);
        geometry.setAttribute('color', new BufferAttribute(rgb, 3));
      });
      const result = group();
      for (const part of result.children) if (part instanceof Mesh && part.material === pane) part.castShadow = false;
      return result;
    },
  };
}

export const xuhuiHallN = hall(false);
export const xuhuiHallNFittings = hall(true);
