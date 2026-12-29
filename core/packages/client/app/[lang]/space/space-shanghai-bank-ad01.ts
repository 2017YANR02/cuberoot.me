import { DoubleSide } from 'three';
import { between, block, front, length, type Face, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { box, pair, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Lane 95, Jiyang Road, west of the first internal lane. Four stepped
// units, their projecting glazed corners and the long slits in the stairs.
// https://www.openstreetmap.org/way/862247277
// https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122001021126343335O&pos=1_0&z=4
// https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122001021126343335O&pos=1_7&z=4
// https://www.arcgis.com/apps/mapviewer/index.html?center=121.476686,31.16745&level=19&basemap=satellite
// The 2.8 m floor interval follows the section of an adjacent six-storey
// block in Jiyang Yicun. Estimate the east returns, pitch and occupancy.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
const way = 862247277;
const floor = .35, pitch = 2.8, eaves = floor + pitch * 6;
const ridge = eaves + 2.24;

export const bankAD01: ShanghaiSite = {
  key: 'bankAD01',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Jiyang Yicun stepped west block', [-2133, 9568], lots, material);
    const ring = outline(way);
    const m = {
      wall: new Members(g, exteriorFinish(finish('buff render', 0xe0ceba, .03, .82, .037), 'dash')),
      base: new Members(g, exteriorFinish(finish('grey lower storeys', 0x83878b, .045, .78, .036), 'dash')),
      roof: new Members(g, exteriorFinish(finish('clay pantiles', 0x9b4939, .028, .74, .021), 'tile')),
      trim: new Members(g, finish('painted metal', 0xd8d6cd, .34, .53, .057)),
      metal: new Members(g, finish('weathered grilles', 0x484745, .39, .53, .019)),
      glass: new Members(g, architecturalGlass(finish('sliding glass', 0x718fa0, .25, .183))),
      dark: new Members(g, finish('rooms in shade', 0x273a44, .08, .58, .016)),
      warm: new Members(g, finish('evening shades', 0xf6c78f, .034, .56, .644)),
      white: new Members(g, finish('lit kitchens', 0xe2f0ff, .067, .47, .72)),
    };
    m.trim.material.side = m.roof.material.side = m.metal.material.side = DoubleSide;
    g.extrude({ points: ring }, -.51, floor + .51, m.base.material);
    g.extrude({ points: ring }, eaves - .15, .17, m.trim.material);
    const pos = (p: Point, y: number): Vec3 => [p[0], y, p[1]];
    const edge = (i: number) => front(ring[(i + 1) % ring.length], ring[i]);

    // Follow each return separately. The ridge crosses a shared station in
    // each wing, so neither roof plane bridges a recessed corner of the plan.
    const west = [[12, 13, 14], [14, 15, 16], [16, 17, 18], [18, 0]];
    const east = [[11, 10, 9], [9, 8, 7, 6], [6, 5, 4, 3], [3, 2, 1]];
    for (let k = 0; k < 4; k++) {
      const w = west[k], e = east[k];
      const start = between(ring[w[0]], ring[e[0]], .5);
      const end = between(ring[w[w.length - 1]], ring[e[e.length - 1]], .5);
      const a = pos(start, ridge), b = pos(end, ridge);
      const c = pos(between(start, end, .51), ridge);
      for (const chain of [w, e]) {
        const ends = [a, ...chain.map(i => pos(ring[i], eaves + .02)), b];
        for (let j = 1; j < ends.length; j++) {
          const p = ends[j - 1], q = ends[j];
          const up = (q[2] - p[2]) * (c[0] - p[0]) > (q[0] - p[0]) * (c[2] - p[2]);
          if (up) m.roof.triangle(p, q, c);
          else m.roof.triangle(q, p, c);
        }
      }
      m.roof.strut(a, b, .254, 6);
      for (const [row, h, left, right] of [[0, a, w[0], e[0]], [3, b, e[e.length - 1], w[w.length - 1]]] as const) {
        if (row !== k) continue;
        const l = pos(ring[left], eaves), r = pos(ring[right], eaves);
        m.wall.triangle(r, l, h);
        m.trim.chain([l, h, r], .164);
      }
    }

    function room(code: number) {
      const n = (code * 617 + code * code * 83) % 41;
      return n < 9 ? m.warm : n < 14 ? m.white : m.dark;
    }
    function sash(f: Face, x: number, y: number, width: number, h: number, code: number, z = 0) {
      const a = x - width / 2, b = x + width / 2, top = y + h;
      reveal(m.base, f, a, b, y, top, z - .358, z);
      sheet(room(code), f, y, top, a, b, z - .358);
      if (code % 7 === 2) sheet(m.trim, f, y, top, a, a + width * .346, z - .255);
      sheet(m.glass, f, y, top, a, b, z - .125);
      sheet(m.metal, f, y, top, x - .029, x + .029, z - .092);
      sheet(m.metal, f, top - .08, top, a, b, z - .084);
      sheet(m.trim, f, y - .052, y, a - .036, b + .036, z + .036);
    }
    function condenser(f: Face, x: number, y: number, out: number, screened: boolean) {
      box(m.trim, f, x, y, out + .207, .842, .568, .412);
      sheet(m.metal, f, y - .225, y + .227, x - .364, x + .09, out + .42);
      if (screened) {
        for (let i = 0; i < 5; i++) {
          const h = y - .231 + i * .112;
          sheet(m.base, f, h, h + .063, x - .38, x + .374, out + .432);
        }
      }
      for (const s of pair) {
        const u = x + s * .304;
        m.metal.triangle(f(u, y - .502, out), f(u, y - .282, out + .452), f(u, y - .282, out));
      }
    }
    function corner(f: Face, x: number, y: number, code: number, level: number) {
      const l = x - 1.475, r = x + 1.475;
      const z = 1.034, h = y + 2.605, lo = y + .842;
      const paint = level < 2 ? m.base : m.wall;
      const open = code % 7 === 3;
      if (!level) box(m.base, f, x, -.154, .52, 2.953, .727, 1.069);
      box(m.base, f, x, y - .078, .537, 3.125, .16, 1.186);
      sheet(paint, f, y, lo, l, r, z);
      sheet(room(code), f, y, h, l, r, -.152);
      reveal(m.base, f, l, r, y, h, -.152, 0);
      for (const s of pair) {
        const u = x + s * 1.475;
        const side: Face = (v, height, out = 0) => f(u + s * out, height, z / 2 - s * v);
        sheet(paint, side, y, lo, -z / 2, z / 2, 0);
        if (!open) sheet(m.glass, side, lo, h, -z / 2, z / 2, -.023);
        sheet(m.metal, f, lo, h, u - .037, u + .037, z + .037);
        const end = -s * z / 2;
        sheet(m.metal, side, lo, h, end - .037, end + .037, .037);
      }
      if (code % 5 === 1) sheet(m.trim, f, lo, h, l, x - .53, .037);
      if (code % 5 === 4) sheet(m.base, f, h - .54, h, l, r, .056);
      if (code % 9 === 2) sheet(m.white, f, h - .16, h - .084, x - .501, x + .501, -.076);
      if (!open) {
        sheet(m.glass, f, lo, h, l, r, z - .042);
        for (const s of pair) sheet(m.trim, f, lo, h, x + s * .501 - .031, x + s * .501 + .031, z + .008);
        sheet(m.metal, f, h - .096, h, l, r, z);
      }
      if (level === 1) {
        for (let j = 0; j <= 11; j++) {
          const u = l + j * (r - l) / 11;
          sheet(m.metal, f, y + .069, h, u - .022, u + .022, z + .106);
        }
        for (let j = 0; j < 3; j++) box(m.metal, f, x, y + .108 + 1.157 * j, z + .113, 3.13, .052, .056);
      }
      box(m.trim, f, x, lo, z, 3.007, .084, .141);
      if (level === 5) box(m.metal, f, x, h + .084, .614, 3.23, .139, 1.42);
      if (code % 3 !== 0 && level > 0) condenser(f, x + (code % 2 ? .924 : -.924), y + .428, z, code % 4 === 2);
      if (level > 0 && code % 4 === 0) {
        for (const s of pair) m.metal.strut(f(x + s * 1.22, h - .39, z), f(x + s * 1.22, h - .17, z + .84), .037);
        m.metal.strut(f(x - 1.27, h - .17, z + .84), f(x + 1.27, h - .17, z + .84), .034);
      }
    }

    // Jiyang Road faces the stepped west wall. The narrow stair lights,
    // guarded second-floor bays and drying racks are visible across the road.
    for (let i = 0; i < ring.length; i++) {
      const f = edge(i);
      const span = length(ring[i], ring[(i + 1) % ring.length]), half = span / 2;
      const road = [12, 14, 16, 18].includes(i), yard = [1, 3, 6, 9].includes(i);
      const side = [4, 7, 10, 13, 15, 17].includes(i);
      box(m.trim, f, 0, eaves - .062, .072, span + .14, .174, .248);
      sheet(m.metal, f, eaves - .214, eaves - .146, -half, half, .194);
      for (let j = 0; j < 6; j++) {
        const y = floor + j * pitch, high = y + pitch, code = i * 7 + j;
        const coat = j === 0 ? m.base : m.wall;
        const panel = (l: number, r: number, bottom = y, top = high) => {
          if (j === 1 && bottom < y + 1.43) {
            sheet(m.base, f, bottom, Math.min(top, y + 1.43), l, r, 0);
            sheet(coat, f, Math.max(bottom, y + 1.43), top, l, r, 0);
          } else sheet(coat, f, bottom, top, l, r, 0);
        };
        const opening = (x: number, w: number, sill: number, h: number) => {
          panel(x - w / 2, x + w / 2, y, y + sill);
          panel(x - w / 2, x + w / 2, y + sill + h, high);
          sash(f, x, y + sill, w, h, code + Math.round(30 + x * 4));
        };
        if (road) {
          const u = half - 2.08, slit = -half + 1.41;
          panel(-half, slit - .57);
          opening(slit, 1.14, 1.54, .44);
          panel(slit + .57, u - 1.475);
          corner(f, u, y, code, j);
          panel(u + 1.475, half);
          if (i === 12) {
            const x = -.56;
            sheet(m.dark, f, y + 1.1, y + 1.62, x - .68, x + .68, .047);
            sheet(m.glass, f, y + 1.1, y + 1.62, x - .666, x + .666, .088);
          }
        } else if (yard) {
          const x = -half + 2.05;
          panel(-half, x - 1.475);
          corner(f, x, y, code, j);
          panel(x + 1.475, half - 2.46);
          if (j) opening(half - 1.58, 1.76, .89, 1.51);
          else {
            const u = half - 1.58;
            reveal(m.metal, f, u - .88, u + .88, y, y + 2.28, -.474);
            sheet(m.warm, f, y, y + 2.28, u - .88, u + .88, -.474);
            sheet(m.glass, f, y, y + 2.28, u - .88, u + .88, -.23);
            box(m.metal, f, u, y + 1.14, -.201, .071, 2.28, .091);
            panel(u - .88, u + .88, y + 2.28, high);
            box(m.base, f, u, y + 2.435, .636, 2.476, .172, 1.39);
            box(m.white, f, u, y + 2.336, .605, .787, .046, .17);
            for (let k = 0; k < 4; k++) {
              const h = .89 - k * .175;
              box(m.base, f, u, -.54 + h / 2, .169 + k * .346, 2.307, h, .347);
            }
          }
          panel(half - .7, half);
        } else if (side || i === 0 || i === 11) {
          const x = i === 0 ? 1.8 : 0;
          panel(-half, x - .833);
          opening(x, 1.666, .93, 1.49);
          panel(x + .833, half);
          if (side && j > 0 && code % 4 === 1) condenser(f, x + 1.423, y + .697, 0, false);
        } else panel(-half, half);
      }
      if (yard) {
        const x = -half + 2.05;
        const panel = (l: number, r: number, top: number, bottom: number) => {
          m.trim.quad(f(x + l, top, -.14), f(x + l, bottom, 1.43),
            f(x + r, bottom, 1.43), f(x + r, top, -.14));
        };
        panel(-1.66, 1.66, eaves + .418, eaves - .136);
        for (let j = 0; j < 7; j++) {
          const u = x - 1.582 + j * .526;
          m.base.strut(f(u, eaves + .423, -.14), f(u, eaves - .132, 1.43), .056);
        }
        for (const s of pair) {
          const u = x + s * 1.66;
          m.trim.triangle(f(u, eaves + .418, -.14), f(u, eaves - .136, 1.43), f(u, eaves - .136, -.14));
        }
      }
      if (road || yard) {
        const u = -half + .25;
        m.trim.chain([f(u, eaves - .15, .153), f(u, eaves - .51, .084), f(u, .12, .084), f(u, -.13, .317)], .105);
        for (let j = 0; j < 6; j++) {
          const y = floor + j * pitch + .42;
          sheet(m.metal, f, y - .031, y + .031, u - .082, u + .082, .158);
        }
      }
    }
    // The ground-floor courts retain their grey screen walls below the
    // barred balconies, set back from the separate railing at the kerb.
    for (const i of [12, 14, 16, 18]) {
      const f = edge(i);
      const half = length(ring[i], ring[(i + 1) % ring.length]) / 2;
      const l = -half + .33, r = half - .08, u = (l + r) / 2;
      const d = i === 18 ? 1.95 : 2.22, top = i === 14 ? 1.66 : 1.48;
      box(m.base, f, u, (top - .53) / 2, d, r - l + .17, top + .53, .169);
      box(m.base, f, u, top + .052, d, r - l + .23, .119, .296);
      for (const x of [l, r]) {
        box(m.base, f, x, (top - .51) / 2, d / 2, .16, top + .51, d);
        box(m.base, f, x, top + .054, d / 2, .218, .111, d);
      }
      m.metal.chain([f(u - 1.8, 2.324, .053), f(u + .63, 2.324, .053), f(u + .63, .165, .053)], .045);
      for (const x of [u - 1.8, u + .63]) box(m.trim, f, x, 2.32, .081, .125, .163, .134);
    }
    for (const mtl of Object.values(m)) mtl.flush();
    return group();
  },
};
