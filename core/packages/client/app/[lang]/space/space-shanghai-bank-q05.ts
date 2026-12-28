import { IcosahedronGeometry } from 'three';
import { block, front, length, panel, planPoint, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// North bank of the Chuanyang River, between the pedestrian bridge and
// Yaolong Road. No operator or use is given for either structure in OSM.
// https://www.openstreetmap.org/way/865188878
// https://www.openstreetmap.org/way/865188877
// Oblique views of the west end, south facade and open red frame:
// https://and-structure.com/ch/project-56 (DJI_0012)
// https://finance.sina.com.cn/roll/2025-11-03/doc-infwcqvf5443482.shtml
// Roof step, forecourt and axis of the planted strip:
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107169/219523
const anchor: Point = [-2813, 9889];
const hall: Plan = [[-34.5, -11], [35.7, -9.2], [35.2, 10.8], [-35, 9.1]];
const frontWall = front(hall[2], hall[3]);
const width = length(hall[2], hall[3]);
const depth = (length(hall[1], hall[2]) + length(hall[3], hall[0])) / 2;
// The seven vertices in the survey sit 4.96 to 5.03 m from this centre.
const axis: Point = [-16.757, 55.743];
const tau = Math.PI * 2;
const polar = (r: number, a: number): Point => [axis[0] + r * Math.cos(a), axis[1] + r * Math.sin(a)];
const at = (r: number, a: number, y: number): Vec3 =>
  [axis[0] + r * Math.cos(a), y, axis[1] + r * Math.sin(a)];
const ring = (r: number, n = 32): Plan => Array.from({ length: n }, (_, i) => polar(r, tau * i / n));

function makeKit(lots: Lot, material: MaterialFactory) {
  const site = block('Chuanyang north bank hall and red frame', anchor, lots, material);
  const { g, finish } = site;
  g.group.position.y = -.44;
  const batch = (...args: Parameters<typeof finish>) => new Members(g, finish(...args));
  const m = {
    brick: batch('iron red masonry', 0x8b4739, .055, .84, .045),
    red: batch('oxide steel frame', 0xa0392d, .36, .45, .345),
    stone: batch('concrete shell', 0x9c9f99, .04, .8, .052),
    roof: batch('pale metal deck', 0xe1dfd1, .27, .52, .086),
    rail: batch('galvanised uprights', 0x767f81, .54, .39, .077),
    shade: batch('deep rebates', 0x243541, .34, .4, .025),
    glass: new Members(g, architecturalGlass(finish('smoke blue glazing', 0x506973, .26, .22))),
    cool: batch('diffuse work lights', 0x91a8aa, .2, .44, .49),
    warm: batch('amber wall lights', 0xffd4a0, .09, .42, 1.28),
    green: batch('riverbank foliage', 0x475c35, 0, .92, .012),
  };
  const plate = (m: Members, points: Plan, y: number, h: number) =>
    g.extrude({ points }, y, h, m.material);
  const box = (m: Members, f: Face, x: number, y: number, d: number, w: number, h: number, t: number) =>
    panel(g, f, [w, h, t], [x, y, d], m.material);
  return { ...site, m, plate, box };
}
type Kit = ReturnType<typeof makeKit>;

function pane(m: Members, f: Face, l: number, r: number, bottom: number, top: number, d: number) {
  m.quad(f(l, bottom, d), f(r, bottom, d), f(r, top, d), f(l, top, d));
}

// A single deep opening, with the glass behind the bright arris and
// the rear screen behind the glass. Horizontal louvers on the short ends
// are open underneath, so the shadow line survives the view from the river.
function opening(k: Kit, f: Face, x: number, y: number, w: number, h: number,
  material: Members, louver: boolean) {
  const { m } = k;
  const l = x - w / 2, r = x + w / 2, top = y + h;
  pane(material, f, l, r, y, top, -.64);
  pane(m.glass, f, l, r, y, top, -.23);
  for (const [a, b] of [[l, r], [r, l]]) {
    const z = a === l ? y : top;
    m.rail.quad(f(a, z, .015), f(b, z, .015), f(b, z, -.65), f(a, z, -.65));
    const t = a === l ? top : y;
    m.shade.quad(f(a, z, .015), f(a, z, -.65), f(a, t, -.65), f(a, t, .015));
  }
  const n = Math.max(2, Math.round(w / 1.14));
  for (let i = 1; i < n; i++) {
    const u = l + i * w / n;
    m.rail.strut(f(u, y, -.198), f(u, top, -.198), .078);
  }
  if (louver) {
    const rows = Math.round(h / .286);
    for (let i = 0; i < rows; i++) {
      const v = y + i * h / rows;
      m.rail.quad(f(l, v, .028), f(r, v, .028), f(r, v + .172, -.153), f(l, v + .172, -.153));
    }
  } else {
    pane(m.rail, f, l, r, y + h * .58, y + h * .58 + .105, -.186);
    if (material !== m.shade) pane(m.warm, f, l + .38, r - .55, top - .41, top - .314, -.44);
  }
}

function longWall(k: Kit, f: Face, north: boolean) {
  const { box, m } = k;
  const span = width / 12, h = north ? 7.72 : 10.32;
  box(m.stone, f, 0, .47, -.36, width, .94, .78);
  box(m.brick, f, 0, h - .64, -.38, width, 1.28, .76);
  box(m.brick, f, 0, 5.03, -.39, width, .84, .78);
  box(m.rail, f, 0, 5.425, .046, width, .097, .15);
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * span;
    const door = north ? i === 9 : i === 1 || i === 5 || i === 10;
    const openingWidth = span - .88;
    const lit = north ? [2, 3, 9, 11].includes(i) : [0, 3, 4, 9].includes(i);
    opening(k, f, x, 5.45, openingWidth, h - 6.73, lit ? m.cool : m.shade, north || i === 2 || i === 8);
    if (door) {
      // Rolled service doors and the small inset personnel doors do not
      // repeat on every bay of the long south wall.
      box(m.shade, f, x, 2.38, -.063, openingWidth, 4.51, .093);
      for (let j = 0; j < 18; j++) {
        const z = .22 + j * .234;
        pane(m.rail, f, x - 2.31, x + 2.31, z, z + .203, .042);
      }
      box(m.brick, f, x + 1.31, 1.34, .114, 1.28, 2.51, .107);
      pane(m.glass, f, x + .83, x + 1.79, 1.34, 2.42, .179);
      box(m.roof, f, x, 4.84, .99, 5.32, .164, 2.23);
      box(m.warm, f, x, 4.743, 1.758, 3.81, .061, .104);
      box(m.stone, f, x, .062, .81, openingWidth + .31, .18, 1.57);
      for (const s of [-1, 1]) m.rail.strut(f(x + s * 2.17, 5.81, .12), f(x + s * 2.17, 4.88, 1.97), .074);
    } else {
      const lowerLit = north ? i === 0 || i === 3 || i === 10 : i === 4 || i === 7 || i === 9;
      opening(k, f, x, .94, openingWidth, 3.67, lowerLit ? m.cool : m.shade, north || i === 3 || i === 11);
      if (lowerLit) pane(m.shade, f, x - openingWidth / 2, x + openingWidth / 2, .94, 1.76 + (i % 3) * .14, -.34);
    }
    for (const sign of [-1, 1]) {
      if (sign === 1 && i < 11) continue;
      const end = sign === 1 || i === 0;
      const u = x + sign * (span / 2 - (end ? .22 : 0));
      box(m.brick, f, u, (h + .07) / 2, -.18, end ? .44 : .88, h - .07, 1.14);
      if (!north && !end && i % 3 === 0) {
        m.rail.strut(f(u, .12, .54), f(u, h, .54), .166, 8);
        for (const y of [1.12, 4.96, 8.66]) box(m.rail, f, u, y, .456, .22, .08, .28);
      }
    }
  }
}

function hallShell(k: Kit) {
  const { box, m, plate } = k;
  const f = frontWall, back = front(hall[0], hall[1]);
  plate(m.stone, hall, -.86, 1.04);
  longWall(k, f, false);
  longWall(k, back, true);
  // The silver strip along the north side is lower than the wide southern
  // roof. Both return along the west end visible from across the Huangpu.
  const ledge = 4.34, highDepth = depth - ledge;
  const run = front(planPoint(f, -width / 2, -highDepth), planPoint(f, width / 2, -highDepth));
  box(m.brick, run, 0, 9, -.33, width, 2.73, .66);
  box(m.roof, f, 0, 10.5, -highDepth / 2, width + 1, .39, highDepth + .88);
  box(m.roof, back, 0, 7.93, -ledge / 2, width + .58, .43, ledge + .48);
  for (const s of [-1, 1]) {
    const end = s < 0 ? front(hall[3], hall[0]) : front(hall[1], hall[2]);
    // West looking east: the lower roof returns on the left.
    const main = s < 0 ? ledge / 2 : -ledge / 2;
    const wing = main - Math.sign(main) * depth / 2;
    box(m.stone, end, 0, .75, -.38, depth, 1.5, .82);
    box(m.stone, end, wing, 4.61, -.34, ledge, 6.23, .68);
    box(m.brick, end, main, 9.78, -.41, highDepth, 1.16, .82);
    const pitch = highDepth / 3;
    for (let i = -1; i <= 1; i++) {
      const x = main + i * pitch;
      const solid = i === 0 && s < 0;
      if (solid) {
        box(m.brick, end, x, 5.35, -.35, pitch, 7.7, .71);
        for (let n = 0; n < 5; n++) {
          const u = x + (n - 2) * .74;
          box(m.red, end, u, 5.32, .149, .183, 7.48, .315);
        }
      } else {
        opening(k, end, x, 1.5, pitch - .75, 7.7, i === 1 ? m.cool : m.shade, true);
      }
    }
    for (const n of [-1.5, -.5, .5, 1.5]) {
      const x = main + n * pitch;
      box(m.brick, end, x, 5.39, -.125, .75, 7.78, 1.07);
      box(m.warm, end, x, 1.47, .463, .32, .14, .19);
    }
    for (const y of [2.23, 4.82]) {
      box(m.shade, end, wing, y, .048, 2.89, 1.61, .165);
      for (const x of [-.91, 0, .91]) {
        if (y > 3 && s < 0) pane(m.cool, end, wing + x - .411, wing + x + .411, y - .73, y + .73, .145);
        pane(m.glass, end, wing + x - .411, wing + x + .411, y - .73, y + .73, .152);
      }
    }
    box(m.roof, end, main, 10.89, .33, highDepth + .88, .415, .19);
    box(m.rail, f, 0, 10.93, -highDepth / 2 + s * (highDepth / 2 + .34), width + .85, .46, .16);
  }
  // Narrow standing seams and flush access hatches keep the roof light
  // and low in the sightline to the buildings behind this site.
  for (let i = -23; i <= 23; i++) {
    box(m.roof, f, i * 1.49, 10.731, -highDepth / 2, .063, .084, highDepth + .48);
  }
  for (const x of [-29.3, 8.78]) {
    box(m.stone, f, x, 10.823, -9.77, 3.82, .32, 2.05);
    box(m.roof, f, x, 11.02, -9.77, 3.99, .127, 2.18);
  }
}

function drum(k: Kit) {
  const { m, plate, box } = k;
  plate(m.stone, ring(5.59), -.83, 1.16);
  plate(m.shade, ring(4.54), .31, 7.15);
  for (const h of [.3, 3.89, 7.2]) plate(m.stone, ring(5.03), h, .48);
  for (const y of [1.97, 5.52]) plate(m.rail, ring(5.038), y, .076);
  const count = 20, outline = ring(4.99, count);
  for (let i = 0; i < count; i++) {
    const a = outline[i], b = outline[(i + 1) % count];
    const f = front(a, b), w = length(a, b);
    box(m.stone, f, 0, 2.921, -.185, w + .013, 1.94, .4);
    box(m.stone, f, 0, 4.96, -.185, w + .013, 1.22, .4);
    for (const [lo, hi] of [[.78, 1.952], [5.57, 7.21]]) {
      if (i % 5 === 1) {
        box(m.stone, f, 0, (lo + hi) / 2, -.193, w + .012, hi - lo, .407);
        continue;
      }
      const post = .27;
      box(m.stone, f, w / 2 - post / 2, (lo + hi) / 2, -.168, post, hi - lo, .47);
      const lit = lo > 2 ? [2, 3, 8, 9, 12, 13, 19].includes(i) : [0, 4, 5, 12, 17].includes(i);
      pane(lit ? m.cool : m.shade, f, -w / 2, w / 2 - post, lo, hi, -.295);
      if (lit) pane(m.warm, f, -w / 2 + .06, w / 2 - post - .06, hi - .24, hi - .14, -.24);
      pane(m.glass, f, -w / 2, w / 2 - post, lo, hi, -.105);
      m.rail.strut(f(-.14, lo, -.062), f(-.14, hi, -.062), .052);
    }
    const angle = i * tau / count;
    m.stone.strut(at(4.95, angle, .63), at(4.95, angle, 7.32), .164);
  }
  const entry = front(outline[9], outline[10]);
  box(m.shade, entry, 0, 1.74, .183, 1.78, 2.85, .38);
  box(m.rail, entry, 0, 1.71, .416, 1.55, 2.72, .114);
  box(m.red, entry, 0, 3.26, .65, 2.32, .143, 1.29);
  box(m.warm, entry, 0, 3.173, 1.02, .78, .073, .165);
  for (let j = 0; j < 3; j++) {
    box(m.stone, entry, 0, .234 - j * .129, .89 + j * .37, 1.94, .196, .51);
  }
}

function redTower(k: Kit) {
  const { m, plate, box } = k;
  drum(k);
  // Grey drum, open steel cage, a narrow gallery and a dark top deck.
  // The uprights occupy paired sectors, leaving four large openings.
  plate(m.red, ring(5.08, 24), 7.66, .36);
  const lower = 8.02, upper = 19.84, offset = .166;
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI / 4 + i * tau / 4;
    for (const side of [-1, 1]) {
      const a = angle + side * offset;
      m.brick.strut(at(4.36, a, lower), at(4.36, a, upper), .405, 4, .475);
      for (const r of [4.1, 4.68]) {
        m.red.strut(at(r, a, lower), at(r, a, upper), .182, 4, .541);
      }
      for (const y of [lower + .26, upper - .23]) {
        m.red.strut(at(3.9, a, y), at(4.91, a, y), .56);
      }
      // Sparse lights set into the inside of the posts leave the silhouette
      // of the steelwork legible against the river without a luminous shell.
      m.shade.strut(at(3.7, a, 8.31), at(4.05, a, 8.31), .168);
      m.warm.strut(at(3.75, a, 8.34), at(3.75, a, 8.6), .143);
    }
    for (let j = 0; j < 4; j++) {
      const y = lower + j * (upper - lower) / 4;
      const a = angle + offset * (j % 2 ? -1 : 1), b = 2 * angle - a;
      m.red.strut(at(4.37, a, y), at(4.37, b, y + (upper - lower) / 4), .151);
      m.red.strut(at(4.37, a, y), at(4.37, b, y), .192);
    }
    const a = angle + offset, b = angle + tau / 4 - offset;
    const f = front(polar(4.44, a), polar(4.44, b));
    for (const y of [8.17, 19.64]) {
      m.red.strut(at(4.44, a, y), at(4.44, b, y), .422);
      const sign = y > 10 ? -1 : 1;
      for (const side of [-1, 1]) {
        m.red.strut(f(2.36 * side, y + sign * 1.06), f(1.58 * side, y), .19);
      }
    }
    box(m.shade, f, 0, 19.36, -.026, 1.72, .22, .225);
    box(m.warm, f, 0, 19.236, .016, 1.39, .087, .179);
    if (i === 2) {
      // Approximate the short horizontal member seen through the open
      // frame with a narrow landing on the north side.
      box(m.red, f, 0, 11.68, -.43, 5.17, .23, 1.11);
      for (const z of [-.87, .07]) {
        for (let j = -3; j <= 3; j++) {
          m.red.strut(f(j * .78, 11.77, z), f(j * .78, 12.74, z), .075);
        }
        for (const y of [12.22, 12.74]) m.red.strut(f(-2.4, y, z), f(2.4, y, z), .082);
      }
      for (const x of [1.58, 2.154]) m.rail.strut(f(x, lower, -.73), f(x, upper, -.73), .072);
      for (let j = 1; j < 37; j++) {
        const y = lower + j * .318;
        m.rail.strut(f(1.58, y, -.73), f(2.154, y, -.73), .043);
      }
    }
  }
  // The deck and the grating are visible from the pedestrian bridge.
  const gallery = (r: number, y: number) => {
    for (let i = 0; i < 24; i++) {
      const a = tau * i / 24, b = tau * (i + 1) / 24;
      m.rail.strut(at(r, a, y), at(r, a, y + .91), .055);
      for (const t of [.43, .91]) m.rail.strut(at(r, a, y + t), at(r, b, y + t), .054);
    }
  };
  gallery(4.93, lower);
  plate(m.red, ring(5.09, 16), upper - .11, .57);
  plate(m.shade, ring(4.81, 16), upper + .45, .14);
  gallery(4.78, upper + .58);
  for (let i = 0; i < 16; i++) {
    const u = tau * i / 16, v = tau * (i + 1) / 16;
    m.brick.strut(at(5.087, u, upper + .13), at(5.087, v, upper + .13), .12);
    m.red.strut(at(4.27, u, upper - .1), at(2.68, u, upper - .34), .195);
    m.red.strut(at(2.68, u, upper - .34), at(2.68, v, upper - .34), .168);
  }
  for (let i = -10; i <= 10; i++) {
    const x = i * .42, d = Math.sqrt(4.58 * 4.58 - x * x);
    m.red.strut([axis[0] + x, 20.49, axis[1] - d], [axis[0] + x, 20.49, axis[1] + d], .132);
  }
}

function forecourt(k: Kit) {
  const { m, g, plate, box } = k;
  // Keep clear of the footpath to the west and the bend of the river.
  plate(m.stone, [[-38, 7.6], [37.2, 8.65], [37.1, 33.34], [-38, 31.54]], -.56, .61);
  box(m.green, frontWall, 2.1, .17, 20.17, 63.4, .41, 4.65);
  for (let j = -6; j <= 6; j++) {
    box(m.rail, frontWall, j * 5.86, .054, 10.55, .044, .014, 12.97);
  }
  for (let i = -3; i <= 3; i++) {
    const x = 10.4 * i + (i === 0 ? 1.82 : 0), z = 5.92 + Math.sin(i * 7) * .56;
    box(m.green, frontWall, x, .089, z, 3.02, .14, 2.13);
    for (const d of [-1, 1]) {
      box(m.stone, frontWall, x + 1.54 * d, .139, z, .14, .22, 2.45);
      box(m.stone, frontWall, x, .139, z + d * 1.14, 3.12, .22, .15);
    }
    m.brick.strut(frontWall(x, .08, z), frontWall(x, 3.98, z), .198, 7);
    for (let j = 0; j < 4; j++) {
      const h = 4.31 + .56 * Math.cos(i * 13 + j) + (j === 3 ? 1.48 : 0);
      const angle = i * 1.17 + j * 2.094, offset = j === 3 ? .16 : 1.21;
      const u = x + Math.cos(angle) * offset, v = z + Math.sin(angle) * offset;
      m.brick.strut(frontWall(x, 2.16, z), frontWall(u, h, v), .129);
      const crown = new IcosahedronGeometry(1, 1).scale(1.61, 1.97 + .36 * Math.sin(angle), 1.54);
      crown.rotateY(angle).rotateZ(.38 * Math.sin(j * 4 + i));
      g.add(crown, m.green.material, frontWall(u, h, v));
    }
  }
}

export const bankQ05: ShanghaiSite = {
  key: 'bankQ05', ways: [865188878, 865188877],
  build(lots, material) {
    const k = makeKit(lots, material);
    hallShell(k);
    redTower(k);
    forecourt(k);
    for (const batch of Object.values(k.m)) batch.flush();
    const result = k.group();
    result.userData.reconstruction = {
      source: 'OSM ways 865188878 and 865188877, AND bridge aerial, 2025 Houtan aerial and Esri World Imagery',
      estimated: ['hall 11.16 m and tower 21.33 m from image proportions', 'facade bays', 'steelwork and access details', 'lighting'],
    };
    return result;
  },
};
