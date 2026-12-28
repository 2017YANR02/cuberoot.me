import * as THREE from 'three';
import { block, front, length, panel, scaled, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Eastern Harbor International Tower, 1080 East Daming Road, Shanghai.
// The plan in fig. 6 matches the chamfer on the OSM main tower. Leave
// the separate low annex and the smaller building nearer the street alone.
// https://www.openstreetmap.org/way/1322937143
// https://www.gbwindows.org/news/201907/12801.html
// https://www.hellermanus.com/eastern-harbor-international-tower
// https://www.jfdaily.com/sgh/detail?id=1756952
// https://m.1000work.com/sys-pd/810.html
const tower = 1322937143;
const lobby = 12.5, podium = 21, deck = 113.4, garden = 120;
// 26 storeys. Fit the two tall entrance levels, regular office grid and
// restaurant under the roof garden. The intermediate heights are estimates.
const levels = [lobby, 16.75, ...Array.from({ length: 22 }, (_, i) => podium + i * 4.1), deck];

function elevation(plan: Plan, index: number) {
  const a = plan[index], b = plan[(index + 1) % plan.length];
  const span = length(a, b), face = front(a, b);
  const at: Face = (x, y, d = 0) => face(x - span / 2, y, d);
  return { span, at };
}

export const bankC08: ShanghaiSite = {
  key: 'bankC08',
  ways: [tower],
  build(lots, material) {
    const { g, finish, outline, group } = block('Eastern Harbor International Tower', [485, 24], lots, material);
    const ring = outline(tower);
    if (ring.length !== 5 || ring[0][0] > ring[1][0] || ring[2][1] <= ring[1][1])
      throw Error('Recheck the main tower survey at 1080 East Daming Road');

    const blue = finish('Low-E blue glass', 0x355675, .43, .21, .096);
    const basalt = finish('dark reveals', 0x233340, .32, .37, .076);
    const stone = finish('pale granite', 0xd0c1b0, .064, .62, .176);
    const metal = finish('satin aluminium', 0xbec1bf, .56, .34, .124);
    const zinc = finish('slate frames', 0x637682, .47, .34, .115);
    const tint = finish('glazed spandrels', 0x54748c, .36, .29, .119);
    const amber = finish('warm office light', 0xc5a57e, .13, .42, .94);
    const frost = finish('cool office light', 0x8eacbf, .19, .31, .64);
    const grass = finish('roof garden', 0x587446, .022, .86, .118);
    const lit = new Members(g, amber), cool = new Members(g, frost), shade = new Members(g, tint);
    const rails = new Members(g, zinc), blades = new Members(g, metal);
    const box = (f: Face, m: THREE.Material, x: number, y: number, d: number, w: number, h: number, t: number) =>
      panel(g, f, [w, h, t], [x, y, d], m);
    const sill = (m: Members, f: Face, start: number, end: number, y: number, d: number, h: number, depth: number) =>
      m.strut(f(start, y, d), f(end, y, d), depth, 4, h);
    function light(f: Face, m: Members, x: number, end: number, y: number, high: number, d: number) {
      m.quad(f(end, y, d), f(end, high, d), f(x, high, d), f(x, y, d));
    }

    const recessed = scaled(ring, .868);
    g.extrude({ points: ring }, -.42, .575, stone);
    g.extrude({ points: recessed }, .121, lobby, blue);
    g.extrude({ points: scaled(ring, 1.002) }, lobby - .21, .29, basalt);
    g.extrude({ points: ring }, lobby, deck - lobby, blue);
    g.extrude({ points: scaled(ring, 1.004) }, deck - .095, .24, metal);

    // The north entrance has twelve clear lights beside three stone-framed
    // pairs. The long returns alternate glass corners and heavier punched bays.
    // Office lights share mullions, but stop at each floor's opaque sill.
    function screen(side: number, start: number, end: number, bays: number, granite = false) {
      const { at: f, span } = elevation(ring, side);
      // Leave a shadow joint at each corner. The continuous glass core
      // closes it behind the folded ends of the cladding and transoms.
      const left = start === 0 ? start + .093 : start;
      const right = end === span ? end - .093 : end;
      const width = end - start, pitch = width / bays;
      const pier = granite ? pitch * .32 : 0;
      const base = granite ? .142 : lobby - .12;
      const top = granite ? garden - .41 : deck + .13;
      for (let j = 0; j <= bays; j++) {
        const x = start + j * pitch;
        const edge = j === 0 || j === bays;
        if (granite) {
          const w = edge ? pier / 2 + .11 : pier;
          const u = j === 0 ? left + w / 2 : j === bays ? right - w / 2 : x;
          box(f, stone, u, (base + top) / 2, .101, w, top - base, .298);
          if (j !== bays)
            box(f, zinc, x + pitch / 2, (base + deck) / 2, .033, .076, deck - base - .021, .123);
        } else {
          box(f, side === 3 ? metal : zinc, Math.max(left, Math.min(x, right)),
            (base + top) / 2, .109, .098, top - base, .286);
        }
      }
      if (granite) {
        box(f, blue, (start + end) / 2, 6.41, -.123, width - .48, 12.55, .211);
        box(f, stone, start + width / 2, garden - .47, .016, width - .58, .94, .571);
        box(f, basalt, start + width / 2, (garden + deck) / 2, -.06, width - .36, garden - deck - .12, .11);
      }
      for (let k = 0; k < levels.length - 1; k++) {
        const y = levels[k], next = levels[k + 1], lintel = next - (granite ? 1.1 : .86);
        // One broad transom and a recessed upper rail leave the verticals proud.
        if (granite) {
          box(f, stone, start + width / 2, next - .535, .041, width - .31, 1.08, .202);
        } else {
          light(f, shade, start, end, lintel, next - .045, .019);
          sill(rails, f, left, right, next - .044, .065, .14, .171);
          sill(blades, f, left, right, lintel, .063, .067, .154);
        }
        for (let j = 0; j < bays; j++) {
          const seed = (side * 61 + j * 19 + k * 13 + 3 * j * k + k * k + 7 * j * j) % 47;
          if (seed >= 21 && k < 23) continue;
          const x = start + j * pitch;
          const colour = seed < 4 ? lit : seed < 10 || (k === 23 && j % 3 === 0) ? cool : shade;
          light(f, colour, x + pier / 2, x + pitch - pier / 2, y + .01, lintel + .017, .012);
        }
      }
    }

    const [north, east, south, bevel, west] = ring.map((_, i) => elevation(ring, i));
    screen(0, 0, 17.86, 12);
    screen(0, 17.86, north.span, 3, true);
    screen(1, 0, 17.02, 11);
    screen(1, 17.02, east.span - 8.14, 6, true);
    screen(1, east.span - 8.14, east.span, 5);
    screen(2, 0, south.span, 10);
    screen(3, 0, bevel.span, 10);
    screen(4, 0, west.span - 4.86, 9, true);
    screen(4, west.span - 4.86, west.span, 3);

    // Louvred relief bands above the entrance and half way up the north
    // glass wall. The horizontal blades overlap the backing at the inner lip.
    for (const [f, start, end] of [[north.at, 9, 17.86], [east.at, east.span - 8.14, east.span]] as const) {
      for (const y of [13.94, 61.49]) {
        const left = y > podium && f === north.at ? .06 : start;
        box(f, basalt, (left + end) / 2, y, .061, end - left - .045, 1.77, .137);
        for (let i = -5; i <= 5; i++)
          sill(rails, f, left, end, y + .15 * i, .161, .064, .104);
      }
    }

    // Deep external sun shelves turn the river-facing chamfer into a
    // distinct elevation. Return their supports to the ten glass bays.
    const sw = bevel.at, span = bevel.span;
    for (const y of levels.slice(1, -1)) {
      for (let i = 0; i <= 5; i++) {
        const x = .08 + (span - .16) * i / 5;
        rails.strut(sw(x, y - .168, .035), sw(x, y - .168, 1.107), .086, 4, .143);
      }
      for (let j = 0; j < 6; j++)
        sill(blades, sw, 0, span, y - .087, .285 + j * .155, .073, .112);
    }
    // Slender diagonal metalwork in the two glazed corner reveals.
    for (const sign of [-1, 1]) {
      const u = sign > 0 ? span - .03 : .03, v = u - sign * 1.25;
      for (let i = 0; i < 12; i++) {
        const y = levels[2 * i], top = levels[2 * i + 2];
        blades.strut(sw(u, y, .246), sw(v, (y + top) / 2, .081), .077);
        blades.strut(sw(v, (y + top) / 2, .081), sw(u, top, .246), .069);
      }
    }

    // The two tall storeys behind the piers are set back from the upper
    // glass. Carry the stone down to the common entrance slab.
    for (const [side, from, to, count] of [
      [0, 1.42, 17.09, 3], [1, 2.12, 15.64, 3], [2, 1.43, south.span - 1.45, 3],
      [3, 1.5, span - 1.5, 3], [4, west.span - 1.6, west.span - 1.6, 1],
    ]) {
      const f = elevation(ring, side).at;
      for (let j = 0; j < count; j++) {
        const u = from + j * (to - from) / Math.max(1, count - 1);
        box(f, stone, u, 6.25, -.654, 1.14, 12.29, 1.185);
        for (const y of [2.61, 5.01, 7.41, 9.81])
          box(f, zinc, u, y, -.066, 1.142, .027, .029);
      }
      const lower = elevation(recessed, side);
      const n = Math.round(lower.span / 1.55);
      for (let j = 0; j <= n; j++)
        box(lower.at, metal, .104 + (lower.span - .208) * j / n, 6.25, .025, .094, 12.24, .146);
      for (const y of [3.85, 5.62, 9.09, 11.79])
        sill(rails, lower.at, .122, lower.span - .122, y, .031, .119, .214);
      for (let j = 1; j < n; j += 3)
        light(lower.at, j % 2 ? lit : cool, lower.span * j / n, lower.span * (j + 1) / n, 9.06, 11.82, .019);
    }

    // East Daming Road arrival. Stop the cantilever before the detached annex.
    const f = north.at, door = elevation(recessed, 0).at;
    box(f, zinc, 8.1, 5.68, .74, 19.16, .397, 4.47);
    box(f, metal, 8.1, 5.758, 2.982, 19.25, .271, .103);
    for (let j = 0; j < 11; j++) {
      const x = -.91 + 1.8 * j;
      box(f, basalt, x, 5.485, .76, .037, .035, 4.36);
      if (j % 2) box(f, amber, x + .4, 5.472, 1.96, .53, .045, .18);
    }
    box(door, basalt, 7.99, 1.907, .075, 5.92, 3.575, .189);
    for (let j = 0; j < 4; j++) {
      const x = 5.883 + j * 1.405;
      box(door, blue, x, 1.921, .187, 1.364, 3.42, .092);
      for (const side of [-1, 1]) box(door, metal, x + side * .66, 1.922, .229, .062, 3.46, .084);
      box(door, metal, x + (j % 2 ? -.46 : .46), 1.55, .257, .057, 1.29, .088);
    }
    box(door, metal, 7.99, 3.764, .45, 6.19, .249, .999);
    box(door, amber, 7.99, 3.632, .771, 5.89, .029, .092);

    // Mechanical crown, restaurant terrace and the open trellis visible
    // against the sky. All dimensions above the occupied storeys are fitted
    // to the published 120 m roof garden and 125 m overall height.
    const core = scaled(ring, .66, [-2, -6]);
    g.extrude({ points: core }, deck + .104, garden - deck - .16, basalt);
    g.extrude({ points: scaled(core, 1.017) }, garden - .132, .178, metal);
    g.extrude({ points: scaled(core, .956) }, garden + .017, .09, grass);
    for (let i = 0; i < 5; i++) {
      const { at, span: width } = elevation(core, i);
      for (let j = 0; j < 12; j++)
        sill(rails, at, .086, width - .086, deck + .51 + j * .453, .02, .166, .124);
    }
    for (let j = 0; j <= 12; j++)
      box(f, metal, j * 17.86 / 12, 116.67, .047, .12, 6.871, .36);
    for (let j = 0; j < 25; j++)
      sill(rails, f, -.01, 17.87, 113.59 + .26 * j, .057, .136, .238);
    for (const [x, d] of [[8, -12], [14, -12], [8, -18]]) {
      box(f, zinc, x, 120.53, d, 4.69, .912, 3.38);
      for (let j = 0; j < 4; j++)
        box(f, metal, x, 120.29 + j * .17, d + 1.708, 4.57, .075, .147);
      for (const dx of [-1, 1]) {
        g.add(new THREE.CylinderGeometry(.888, .97, .227, 14), metal, f(x + dx, 121, d));
        g.add(new THREE.CylinderGeometry(.757, .757, .078, 14), basalt, f(x + dx, 121.101, d));
      }
    }
    for (const face of [south, bevel]) {
      const { at, span: width } = face;
      for (let j = 0; j <= 8; j++)
        box(at, metal, .21 + (width - .42) * j / 8, 114.66, -.12, .083, 2.54, .128);
      for (const y of [113.76, 115.86]) box(at, metal, width / 2, y, -.12, width - .37, .15, .151);
    }
    for (const x of [1.1, span / 2, span - 1.1])
      box(sw, metal, x, 119.145, -1.527, .226, 11.325, .23);
    for (const d of [-3.4, -1.527, .384])
      box(sw, metal, span / 2, 124.745, d, span + .42, .432, .267);
    for (let j = 0; j <= 16; j++)
      box(sw, zinc, span * j / 16, 124.855, -1.508, .14, .29, 4.219);

    for (const batch of [lit, cool, shade, rails, blades]) batch.flush();
    return group();
  },
};
