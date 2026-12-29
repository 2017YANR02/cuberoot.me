import { CylinderGeometry, IcosahedronGeometry, type Mesh } from 'three';
import { block, front, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { bedding } from './space-shanghai-garden';
import { exteriorFinish } from './space-shanghai-finishes';
import { Members } from './space-shanghai-tower-members';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// North side of Chuanyang River. DLR's photograph from Huili School
// shows two storeys, groups of three tall lights and an arcaded porte-cochere.
// The Vantor image (2025-04-07) confirms the roof, drive and circular marking.
// https://www.openstreetmap.org/way/862247248
// https://www.dlrgroup.com/media/2022/01/80_16106_00_N31_weblg-aspect-ratio-820-615.jpg
// https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107168/219525
const way = 862247248;
const floor = .24, eaves = 8.52, ridge = 10.72;
const mid = 51.53, half = 51, back = .58, river = 15.72, spine = 8.15;

export const bankZ02: ShanghaiSite = {
  key: 'bankZ02', ways: [way],
  build(lots, material) {
    const anchor = lots.get('way/' + way)!.points[0];
    const { g, outline, finish, group } = block('Chuanyang River north bank white hall', anchor, lots, material);
    const ring = outline(way);
    const yaw = Math.atan2(-ring[1][1], ring[1][0]), c = Math.cos(yaw), s = Math.sin(yaw);
    const plinth: Plan = ring.map(([x, z]) => [x * c - z * s, x * s + z * c]);
    const footing = -1.11 - g.group.position.y;
    const white = new Members(g, finish('Lime render', 0xeff1ee, .04, .78, .056));
    const roof = new Members(g, finish('Folded grey roof', 0x77848f, .24, .57, .023));
    const dark = new Members(g, finish('Slate base and sashes', 0x353e47, .18, .57, .013));
    const pier = new Members(g, exteriorFinish(finish('Stone piers', 0xa09786, .04, .68, .046), 'ashlar'));
    const rooms = new Members(g, curtain(finish('Recessed casements', 0x263e52, .16, .38), 'crease'));
    const light = new Members(g, finish('Canopy downlights', 0xffdbac, .03, .48, 1.74));
    const pave = new Members(g, exteriorFinish(finish('Forecourt', 0xccc3b2, .08, .73, .042), 'promenade'));
    const grass = new Members(g, bedding(finish('River lawn', 0x74984d, .02, .88, .018)));
    const leaf = new Members(g, bedding(finish('Riverside planting', 0x405c36, .03, .88, .021)));

    const box = (m: Members, x: number, z: number, w: number, d: number, low: number, top: number) =>
      g.box([w, top - low, d], [mid + x, (low + top) / 2, z], m.material);
    const flat = (m: Members, f: Face, l: number, r: number, y: number, top: number, d: number,
      u = 0, v = 0, count = 1) =>
      m.quad(f(r, y, d), f(r, top, d), f(l, top, d), f(l, y, d), u + count, v, u, v + 1);
    const south = front([mid + half, river], [mid - half, river]);
    const north = front([mid - half, back], [mid + half, back]);
    // Keep the drive above the generic green mesh (world y = -.75).
    const footingTop = -.022;
    box(grass, -.97, 32.65, 114.8, 81.5, footing, footingTop);
    g.extrude({ points: plinth }, footing, floor - footing, dark.material);
    box(dark, 0, spine, 2 * half - .69, river - back - .69, floor, eaves - .05);

    // Leave actual holes between piers. Each reveal ends at its own window,
    // with a sloping stone sill, a transom and occasional lowered blinds.
    function window(f: Face, x: number, y: number, code: number, level: number) {
      const l = x - .4, r = x + .4, high = y + 2.11, d = -.246;
      white.quad(f(l, y, d), f(l, high, d), f(l, high), f(l, y));
      white.quad(f(r, y), f(r, high), f(r, high, d), f(r, y, d));
      dark.quad(f(l, high, d), f(r, high, d), f(r, high), f(l, high));
      pier.quad(f(l, y, d), f(l, y - .04, .125), f(r, y - .04, .125), f(r, y, d));
      flat(pier, f, l - .065, r + .065, y - .14, y - .04, .125);
      // Choose two non-adjacent rows of the shared occupancy pattern.
      flat(rooms, f, l, r, y, high, d, code, 10 - 3 * level);
      flat(dark, f, l, r, high - .56, high - .49, d + .053);
      flat(dark, f, l, r, high - .074, high, d + .051);
      if ((code + level * 11) % 13 < 2) {
        const bottom = high - .51 - ((code * 5 + level) % 4) * .223;
        flat(pave, f, l + .053, r - .053, bottom, high - .05, d + .027);
      }
    }

    function elevation(f: Face, w: number, side: number) {
      const extent = w / 2, long = side < 2;
      flat(dark, f, -extent, extent, floor, .8, 0);
      for (const [a, b] of [[.8, 1.09], [3.2, 5.24], [7.35, eaves]]) {
        flat(white, f, -extent, extent, a, b, 0);
      }
      for (const y of [.84, 4.17, 8.1]) {
        white.strut(f(-extent - .06, y, .04), f(extent + .06, y, .04), .16, 4, .127);
      }
      const windows: number[] = [];
      for (let j = long ? -8 : -1; j <= (long ? 8 : 1); j++) {
        if (long && j === 0) continue;
        for (const k of [-1, 0, 1]) windows.push(j * (long ? 6 : 4.74) + k * (long ? 1.59 : 1.33));
      }
      for (let level = 0; level < 2; level++) {
        const y = level ? 5.24 : 1.09;
        let edge = -extent;
        windows.forEach((x, i) => {
          flat(white, f, edge, x - .4, y, y + 2.11, 0);
          window(f, x, y, 53 * side + i, level);
          edge = x + .4;
        });
        flat(white, f, edge, extent, y, y + 2.11, 0);
      }
      if (long) {
        for (const u of [-50.62, -26.95, -15.05, 15.05, 26.95, 50.62]) {
          white.strut(f(u, .81, .07), f(u, eaves, .07), .325, 4, .3);
          roof.chain([f(u + .31, .65, .41), f(u + .31, .97, .195),
            f(u + .31, eaves - .52, .195), f(u + .31, eaves - .18, .73)], .135);
        }
      } else {
        white.triangle(f(8.43, eaves), f(0, ridge), f(-8.43, eaves));
        for (let i = 0; i < 6; i++) flat(dark, f, -1.5, 1.5, 8.75 + .16 * i, 8.83 + .16 * i, .041);
      }
    }
    elevation(south, 102, 0);
    elevation(north, 102, 1);
    elevation(front([mid - half, river], [mid - half, back]), river - back, 2);
    elevation(front([mid + half, back], [mid + half, river]), river - back, 3);

    // Twin roof planes, raised folds, ridge cap and coping on both gables.
    for (const sign of [-1, 1]) {
      const edge = spine + sign * 8.43, l = mid - 51.53 * sign, r = mid + 51.53 * sign;
      roof.quad([r, eaves, edge], [r, ridge, spine], [l, ridge, spine], [l, eaves, edge]);
      box(dark, 0, edge, 103.14, .32, eaves - .31, eaves + .03);
      box(white, 0, (edge + spine) / 2, 103.08, 8.45, eaves - .29, eaves - .1);
      for (let i = -41; i <= 41; i++) {
        const x = mid + i * 1.24;
        if (sign > 0 && Math.abs(i) < 8) continue;
        const toe = .052 * sign;
        roof.quad([x + toe, eaves, edge], [x + toe, ridge, spine], [x, ridge + .067, spine], [x, eaves + .067, edge]);
        roof.quad([x, eaves + .067, edge], [x, ridge + .067, spine], [x - toe, ridge, spine], [x - toe, eaves, edge]);
      }
      for (const x of [mid - 51.44, mid + 51.44]) {
        white.strut([x, eaves, edge], [x, ridge + .14, spine], .24, 4, .35);
      }
    }
    box(roof, 0, spine, 103.29, .42, ridge - .092, ridge + .138);

    // The recessed entry lies a full vehicle width behind the three arches.
    for (const f of [north, south]) {
      const span = f === south ? 3.88 : 2.31, panels = f === south ? 8 : 4;
      flat(dark, f, -span - .18, span + .18, floor, 4.17, .238);
      flat(rooms, f, -span, span, floor + .08, 4.03, .284, 113, 18, panels);
      for (let j = 0; j <= panels; j++) {
        const u = (2 * j / panels - 1) * span;
        dark.strut(f(u, floor, .345), f(u, 4.05, .345), .131);
      }
      for (const y of [floor + .12, 2.99, 4.04]) dark.strut(f(-span, y, .343), f(span, y, .343), .146);
      for (const x of [-.143, .143]) pier.strut(f(x, .91, .422), f(x, 1.91, .422), .053);
      for (const x of [-1, 1]) {
        flat(light, f, x * span * .5 - .66, x * span * .5 + .66, 3.79, 3.864, .299);
      }
    }
    box(pave, 0, -1.13, 6.36, 3.45, footing, floor + .014);
    box(roof, 0, -.81, 6.53, 2.99, 4.24, 4.46);
    box(pave, 0, 21.36, 19.74, 11.3, footing, floor + .021);
    for (let j = 0; j < 3; j++) {
      box(pier, 0, 27.23 + .45 * j, 19.72 - .28 * j, .46, footing, floor - .033 - j * .055);
      box(pier, 0, -3.03 - .34 * j, 6.32 - .055 * j, .36, footing, floor - .044 - j * .064);
    }

    const portico = front([mid + 9.3, 26.11], [mid - 9.3, 26.11]);
    const head = 6.39, archDepth = 1.04;
    for (const sign of [-1, 1]) {
      for (const x of [5.1 * sign, 8.64 * sign]) {
        box(pier, x, 25.59, 1.36, archDepth, floor + .02, head + .041);
        box(dark, x, 25.59, 1.65, 1.49, floor + .021, .49);
        box(pier, x, 25.59, 1.54, 1.37, .483, .97);
        box(pier, x, 25.59, 1.5, 1.26, head - .34, head + .092);
        box(pier, x, 25.59, 1.62, 1.38, head + .092, head + .257);
        box(dark, x, 26.15, .226, .124, 2.33, 2.96);
        box(light, x, 26.232, .142, .061, 2.4, 2.91);
        box(pier, x, 20.26, 1.03, 9.63, head - .33, head + .233);
        for (const z of [16.91, 20.27, 23.57]) box(light, x, z, .29, .49, head - .366, head - .325);
      }
    }

    function arcade(x: number, radius: number, spring: number, rise: number, n: number) {
      const point = (i: number, out: number): Vec3 => {
        const a = Math.PI * i / n;
        return portico(x + radius * Math.cos(a), spring + rise * Math.sin(a), out);
      };
      for (let i = 0; i < n; i++) {
        const p = point(i, 0), q = point(i + 1, 0), a = point(i, -archDepth), b = point(i + 1, -archDepth);
        white.quad(p, [p[0], head, p[2]], [q[0], head, q[2]], q);
        white.quad(b, [b[0], head, b[2]], [a[0], head, a[2]], a);
        pier.quad(p, q, b, a);
        pier.strut(p, q, x === 0 ? .279 : .178, 4, .206);
        light.strut(a, b, .062);
      }
    }
    arcade(0, 4.42, 2.19, 3.5, 24);
    for (const x of [-6.87, 6.87]) arcade(x, 1.09, 3.6, .94, 12);

    // The central oculus is let into the gable. Keep a true round reveal
    // and build the surrounding masonry out to a square in the tympanum.
    const square = .869, centre = 7.68, apex = 10.95, base = 7.15;
    const arc = (i: number, out: number, outer = false): Vec3 => {
      const t = i * Math.PI / 12, dx = Math.cos(t), dy = Math.sin(t);
      const radius = outer ? square / Math.max(Math.abs(dx), Math.abs(dy)) : .49;
      return portico(radius * dx, centre + radius * dy, out);
    };
    for (let j = 0; j < 24; j++) {
      const a = arc(j, 0), b = arc(j + 1, 0), u = arc(j, -.32), v = arc(j + 1, -.32);
      white.quad(a, arc(j, 0, true), arc(j + 1, 0, true), b);
      pier.quad(a, b, v, u);
      pier.strut(a, b, .12);
      dark.triangle(u, v, portico(0, centre, -.32));
    }
    const edgeY = apex - square * (apex - base) / 9.32;
    flat(white, portico, -square, square, head, centre - square, 0);
    flat(white, portico, -square, square, centre + square, edgeY, 0);
    white.triangle(portico(square, edgeY), portico(0, apex), portico(-square, edgeY));
    white.quad(portico(-square, head), portico(-square, edgeY), portico(-9.32, base), portico(-9.32, head));
    white.quad(portico(9.32, head), portico(9.32, base), portico(square, edgeY), portico(square, head));
    flat(white, portico, 9.32, -9.32, head, base, -archDepth);
    white.triangle(portico(-9.32, base, -archDepth), portico(0, apex, -archDepth), portico(9.32, base, -archDepth));
    box(white, 0, 20.41, 18.58, 9.54, head + .019, base);
    // Fold the underside down to meet the front face on both roof slopes.
    for (const side of [-1, 1]) {
      const x = mid + 9.32 * side;
      const a: Vec3 = [mid, apex - .014, 26.085], b: Vec3 = [x, base - .014, 26.085];
      const d: Vec3 = [mid, 11.19, 27.12], e: Vec3 = [mid + side * 9.92, 7.11, 27.12];
      if (side > 0) white.quad(a, b, e, d);
      else white.quad(d, e, b, a);
      const top = 11.37 - 9.32 * 4.08 / 9.92;
      const left: Vec3 = [x, base - .055, 15.63], right: Vec3 = [x, base - .055, 26.11];
      const highLeft: Vec3 = [x, top, 15.63], highRight: Vec3 = [x, top, 26.11];
      if (side > 0) white.quad(left, highLeft, highRight, right);
      else white.quad(right, highRight, highLeft, left);
    }
    for (const sign of [-1, 1]) {
      const x = sign * 9.92;
      const peak: Vec3 = [mid, 11.37, 27.13], edge: Vec3 = [mid + x, 7.29, 27.13];
      const end: Vec3 = [mid + x, 7.29, spine], crown: Vec3 = [mid, 11.37, spine];
      if (sign > 0) roof.quad(peak, edge, end, crown);
      else roof.quad(crown, end, edge, peak);
      dark.strut(edge, end, .294);
      dark.strut(peak, edge, .49, 4, .382);
      pier.strut([mid, 11.14, 27.19], [mid + x, 7.06, 27.19], .245);
      for (let i = 0; i < 13; i++) {
        const z = 26.75 - i * .825;
        roof.strut([mid, 11.39, z], [mid + x, 7.31, z], .081, 3);
      }
    }
    const tail = (11.37 - ridge) * (9.92 / 4.08);
    roof.triangle([mid - tail, ridge, spine], [mid, 11.37, spine], [mid + tail, ridge, spine]);
    box(dark, 0, 17.62, .36, 19.32, 11.235, 11.49);

    // Two arcs of different radii enclose the lawn. The rear verge stops
    // short of Yaojiang Road, the riverside trees about 7 m off the water.
    function surface(m: Members, path: Plan, top: number) {
      g.extrude({ points: path.map(([x, z]) => [mid + x, z]) }, footing, top - footing, m.material);
    }
    const path: Plan = [], inside: Plan = [], drive: Plan = [], lower: Plan = [];
    for (let j = 0; j <= 28; j++) {
      const a = j * Math.PI / 28;
      path.push([41.5 * Math.cos(a), 40.5 - 19.3 * Math.sin(a)]);
      inside.push([35.1 * Math.cos(a), 40.5 - 13.27 * Math.sin(a)]);
      const t = j / 14 - 1;
      drive.push([40.1 * t, 36.8 + 15.88 * (1 - t * t)]);
      lower.push([39.9 * t, 43.96 + 15.51 * (1 - t * t)]);
    }
    surface(pave, [...path, ...inside.reverse()], .055);
    surface(roof, [[-58, 29.3], [-48.7, 30.2], ...drive, [49.61, 30.5], [56.3, 30.08],
      [56.3, 37.1], [50.3, 37.06], ...lower.reverse(), [-49.33, 37.23], [-58, 36.71]], .024);
    surface(pave, [[-2.83, 25.5], [2.83, 25.5], [3.04, 41.04], [-3.04, 41.04]], .084);
    box(pave, 0, -5.44, 6.26, 4.96, footing, .045);
    const disc = (m: Members, radius: number, top: number) =>
      g.add(new CylinderGeometry(radius, radius, top - footing, 32), m.material, [mid, (top + footing) / 2, 45.35]);
    disc(pave, 7.68, .109);
    disc(roof, 7.197, .137);
    const cross: Plan = [[-1.39, -4.52], [1.39, -4.52], [1.39, -1.39], [4.52, -1.39],
      [4.52, 1.39], [1.39, 1.39], [1.39, 4.52], [-1.39, 4.52],
      [-1.39, 1.39], [-4.52, 1.39], [-4.52, -1.39], [-1.39, -1.39]];
    surface(white, cross.map(([x, z]) => [x, z + 45.35]), .161);

    function crown(m: Members, x: number, y: number, z: number, r: number, h: number) {
      const shape = new IcosahedronGeometry(1).rotateY(x * 3.326).scale(r, h, r * .886);
      g.add(shape, m.material, [mid + x, y, z]);
    }
    function tree(x: number, z: number, h: number, k: number) {
      const sway = Math.sin(x * 2.35), spread = h * k;
      dark.strut([mid + x, footing, z], [mid + x + sway * .33, h * .69, z], h * .037, 5);
      crown(leaf, x, h * .668, z, spread, h * .387);
      crown(k > .38 ? grass : leaf, x + sway * .64 * spread, h * .78, z - .59, spread * .74, h * .28);
      crown(leaf, x - sway * .54 * spread, h * .583, z + spread * .42, spread * .79, h * .244);
    }
    for (let j = 1; j < 28; j++) {
      const a = j * Math.PI / 28;
      if (Math.abs(Math.cos(a)) < .297) continue;
      crown(leaf, 34.64 * Math.cos(a), .419, 40.23 - 12.57 * Math.sin(a), .852, .72);
    }
    for (let j = 0; j < 11; j++) {
      const x = -49.4 + 9.8 * j + 1.51 * Math.sin(j * 2.1);
      tree(x, 65.29 + 3.09 * Math.cos(j * 3.47), 3.11 + 2.89 * Math.abs(Math.sin(j * .81)), .42);
      if (j !== 5) tree(x + .62, -4.36, 5.37 + 1.96 * Math.sin(j * 1.83), .376);
      crown(leaf, x + 4, .823, 68.84 + Math.sin(j) * 1.85, 2.57 + .84 * Math.sin(2.5 * j), 1.4);
      crown(leaf, x + .77, .814, 69.18 - 1.89 * Math.cos(j), 3.69 + .55 * Math.cos(j * 2.4), 1.31);
    }
    for (const [x, z, h, k] of [[-48, 23.2, 8.39, .32], [-40.3, 21.1, 7.23, .41],
      [-30.6, 25.62, 5.61, .48], [31.62, 22.21, 7.12, .36], [36.5, 24.9, 5.74, .42],
      [46.15, 20.51, 8.57, .29], [51.69, 23.4, 7.88, .36]]) tree(x, z, h, k);

    for (const sign of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const x = sign * (22.6 + 8.33 * i);
        crown(leaf, x, .65, 17.98 + .54 * Math.cos(i), 2.38 + .19 * i, 1.005);
      }
    }
    for (const m of [white, roof, dark, pier, rooms, light, pave, grass, leaf]) m.flush();
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(yaw);
    return result;
  },
};
