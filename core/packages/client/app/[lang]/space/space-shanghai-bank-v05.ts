import { ExtrudeGeometry, Path, Shape, type Material } from 'three';
import {
  block, front, length, offsetPoint, onFace, panel, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Shidong Experimental School, primary section. This is the L-shaped range
// on Huimin Road, not the long balcony block on the far side of the court.
// https://www.openstreetmap.org/way/1353921890
// https://www.openstreetmap.org/way/1275817663
// The school illustration provides the plan of the roofs and the paired
// window rhythm. The strips are much darker in aerial imagery. The amount
// of planting, service equipment and number of lit rooms are estimates.
// https://www.sohu.com/a/382819616_700531
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214176/439111
// South and west elevations, February 2020: low arches, a projecting
// stone course, two storeys of recessed sashes and pink reveals.
// https://map.baidu.com/?panotype=street&pid=0900030012200217101224678HH&heading=329&pitch=13
// https://map.baidu.com/?panotype=street&pid=0900030012200217101228493HH&heading=348&pitch=12
// https://map.baidu.com/?panotype=street&pid=0900030012200217101229922HH&heading=9&pitch=12
const way = 1353921890;
const anchor: Point = [1408, -653];
const deck = 11.834;
type Opening = [centre: number, width: number];

export const bankV05: ShanghaiSite = {
  key: 'bankV05', ways: [way],
  build(lots, material) {
    const { g, outline, group, finish } = block('Shidong Huimin Road wing', anchor, lots, material);
    const ring = outline(way);
    if (ring.length !== 10 || Math.abs(length(ring[1], ring[2]) - 40.32) > .07 ||
      Math.abs(length(ring[0], ring[1]) - 36.46) > .07 || ring[1][1] < 25) {
      throw new Error('Recheck the foot of the Huimin Road arcade');
    }
    const lime = finish('Warm render', 0xe3dfd7, .062, .738, .047);
    const base = exteriorFinish(finish('Arcade stone', 0xc4bfb4, .057, .755, .046), 'ashlar');
    const pink = finish('Terracotta reveals', 0xc59482, .088, .646, .056);
    const steel = finish('Dark frames', 0x384346, .422, .411, .031);
    const zinc = finish('Coping and guards', 0xadb5b4, .45, .362, .078);
    const asphalt = finish('Roof paths', 0x565958, .056, .799, .036);
    const green = finish('Low roof cover', 0x49543c, .014, .894, .029);
    const glass = new Members(g, curtain(finish('Courtyard reflections', 0x47606c, .446, .22, .001), 'laminate'));
    const light = new Members(g, finish('Lit panes', 0xcdb991, .237, .369, .948));
    const bars = new Members(g, steel);
    const guards = new Members(g, zinc);
    const shade = new Members(g, base);
    const wrapped = [ring[9], ...ring, ring[0]];
    const inset = (d: number) => ring.map((_, i) => offsetPoint(wrapped, i + 1, -d));
    const face = (i: number) => front(ring[(i + 1) % ring.length], ring[i]);
    const span = (i: number) => length(ring[i], ring[(i + 1) % ring.length]);
    const slab = (points: Plan, lo: number, hi: number, m: Material) =>
      g.extrude({ points }, lo, hi - lo, m);
    const skin = (f: Face, path: Shape, depth: number, z: number, material: Material) => {
      const geo = new ExtrudeGeometry(path, { depth, bevelEnabled: false });
      onFace(g, f, geo.translate(0, 0, z - depth), material);
    };

    // Work in the original ten-corner survey. The inside corner and its
    // short stair return are preserved all the way down to the foundation.
    slab(ring, -.454, -.286, base);
    slab(inset(1.962), -.394, 4.497, asphalt);
    slab(inset(.035), 4.177, 4.585, base);
    slab(inset(-.131), 4.508, 4.698, lime);
    slab(inset(-.164), 4.684, 4.751, zinc);
    slab(inset(.418), 4.62, deck - .069, lime);
    slab(inset(.038), deck - .223, deck, asphalt);

    // The visible intrados is a continuous arch cut out of each front.
    // A second plane of doors and windows sits nearly two metres behind it.
    function arcade(i: number, n: number) {
      const f = face(i), width = span(i), r = width / 2;
      const wall = new Shape();
      const spring = n ? 2.319 : -.36;
      const lintel = 3.377;
      let previous = -r;
      // Piers continue behind the arch right up to the lintel. Keeping
      // the rectangular bearings intact preserves the distant silhouette.
      const pier = (until: number) => {
        panel(g, f, [until - previous, lintel + .398, .556],
          [(until + previous) / 2, (lintel - .331) / 2, -.294], base);
      };
      wall.moveTo(-r, spring);
      const step = (width - 1.35) / Math.max(1, n);
      for (let j = 0; j < n; j++) {
        const x = step * (j - (n - 1) / 2), half = step * .388;
        const rise = Math.min(1.024, half * .568);
        pier(x - half);
        previous = x + half;
        // A single vertex at the crown prevents adjacent flat crests
        // generating slivers when triangulating a long run of arches.
        for (let k = 0; k <= 12; k++) {
          const t = Math.PI * k / 12;
          wall.lineTo(x - half * Math.cos(t), spring + rise * Math.sin(t));
        }
        const door = (i === 1 && j === 4) || (i === 5 && j === 2);
        const inner = half * .831, sill = door ? -.284 : .469;
        const x0 = x - inner, x1 = x + inner;
        panel(g, f, [2 * inner + .183, 2.924 - sill, .2], [x, (2.87 + sill) / 2, -1.921], steel);
        sheet(door ? light : glass, f, sill, 2.802, x0, x1, -1.817, 2*j, 0, 2*j + 2, 1);
        guards.strut(f(x, sill - .013, -1.793), f(x, 2.826, -1.793), .09);
        guards.strut(f(x0 - .012, 2.171, -1.792), f(x1 + .012, 2.171, -1.792), .101, 4, .092);
        if (door) {
          for (const sign of [-1, 1]) panel(g, f, [.043, .888, .112], [x + sign * .147, 1.056, -1.779], steel);
        }
        if (i === 0 || i === 1 || door) {
          panel(g, f, [step * .394, .099, .291], [x, 4.157, -1.264], zinc);
          const a = x - step * .179, b = x + step * .179;
          light.quad(f(a, 4.129, -1.129), f(a, 4.083, -1.077),
            f(b, 4.083, -1.077), f(b, 4.129, -1.129));
          light.quad(f(a, 4.083, -1.077), f(a, 4.121, -1.367),
            f(b, 4.121, -1.367), f(b, 4.083, -1.077));
        }
      }
      if (n) pier(r);
      wall.lineTo(r, spring);
      wall.lineTo(r, 4.528);
      wall.lineTo(-r, 4.528);
      wall.closePath();
      skin(f, wall, .587, -.006, base);
      if (n) panel(g, f, [width - .127, 1.02, .829], [0, lintel + .51, -.522], base);
    }
    // Along the street, eight pairs are bookended by narrower singles.
    // The playing-field side instead has three broad pairs, a single
    // upright by the street corner, and a separate group on the return.
    const pairs = (n: number, pitch: number, dx: number, width: number, centre = 0): Opening[] => {
      const windows: Opening[] = [];
      for (let j = 0; j < n; ++j) {
        const x = centre + (j - (n - 1) / 2) * pitch;
        windows.push([x - dx, width], [x + dx, width]);
      }
      return windows;
    };
    const windows: Opening[][] = [
      [[-15.494, 1.65], [-11.972, 1.65], [-8.451, 1.65],
        ...pairs(3, 6.02, 1.329, 2.226, 4.62), [15.536, .935]],
      [[-16.987, .958], ...pairs(8, 3.985, .86, 1.368), [16.987, .958]],
      [[-4.773, 1.388], [-1.424, 1.391], [1.866, 1.391], [5.111, 1.391]],
      [], [],
      pairs(5, 5.246, 1.106, 1.781),
      [[-.644, .822], [.644, .822]],
      [],
      [[-4.496, 1.398], [-1.523, 1.398], [1.523, 1.398], [4.496, 1.398]],
      [[-3.64, 1.93], [.032, 1.93], [3.704, 1.93]],
    ];

    function opening(f: Face, path: Shape, aperture: Opening, row: number, index: number, i: number) {
      const [x, width] = aperture;
      const field = i === 0, street = i === 1;
      const lo = 5.071 + row * 3.519, hi = lo + (field ? 2.194 : 2.329);
      const a = x - width / 2, b = x + width / 2;
      const border = new Path();
      border.moveTo(a, lo);
      border.lineTo(a, hi);
      border.lineTo(b, hi);
      border.lineTo(b, lo);
      border.closePath();
      path.holes.push(border);

      const lit = (i * 5 + Math.floor((index + 1) / 2) * 7 + row * 13) % 17 < 3;
      const bay = 61 * i + 3 * index;
      sheet(lit ? light : glass, f, lo - .011, hi + .011, a - .017, b + .017, -.224, bay, row, bay + 1, row + 1);
      // Between the glazing line and the face are dark recessed frames
      // and a horizontal transom across the smaller top panes.
      const head = hi - .59;
      for (const u of [a, b]) sheet(bars, f, lo, hi, u - .052, u + .052, -.199);
      if (width > 1.89) {
        for (const sign of [-1, 1]) {
          const u = x + sign * width / 6;
          bars.strut(f(u, lo - .012, -.201), f(u, hi + .014, -.201), .056);
        }
      } else if (width > 1) {
        bars.strut(f(x, lo - .01, -.203), f(x, head + .021, -.203), .06);
      }
      sheet(bars, f, head - .048, head + .048, a - .006, b + .006, -.179);
      sheet(bars, f, hi - .059, hi + .009, a, b, -.177);
      const trimY = row ? lo - .055 : hi + .059;
      panel(g, f, [width + .062, .153, .207], [x, trimY, -.059], pink);
      if (width < 1) {
        for (const u of [a, b]) panel(g, f, [.124, hi - lo + .241, .197], [u, (hi + lo) / 2, -.065], pink);
      }
      if (field || street) {
        // Alternating textile curtains show the depth of the occupied side.
        if (!lit && (index + 2 * row + i) % 5 < 2) {
          const w = width * ((index + i) % 2 ? .224 : .344);
          for (const sign of [-1, 1]) {
            const u = x + sign * (width - w) / 2;
            sheet(shade, f, lo, head, u - w / 2, u + w / 2, -.205);
          }
        }
        guards.strut(f(a - .014, lo + .473, -.038), f(b + .014, lo + .473, -.038), .047);
        const count = Math.ceil(width / .178);
        for (let j = 1; j < count; ++j) {
          const u = a + j * width / count;
          sheet(guards, f, lo - .004, lo + .488, u - .013, u + .013, -.037);
        }
      }
    }

    for (let i = 0; i < ring.length; i++) {
      const f = face(i), width = span(i), r = width / 2;
      arcade(i, [7, 9, 3, 0, 0, 6, 0, 0, 2, 2][i]);
      const wall = new Shape();
      wall.moveTo(-r, 4.723);
      wall.lineTo(r, 4.723);
      wall.lineTo(r, 11.782);
      wall.lineTo(-r, 11.782);
      wall.closePath();
      for (let row = 0; row < 2; row++) {
        windows[i].forEach((slot, j) => opening(f, wall, slot, row, j, i));
      }
      skin(f, wall, .453, 0, lime);
      // Broad structural piers separate the paired sashes. Each finishes
      // below the raised coping rather than continuing through the roof.
      if (i === 1 || i === 0) {
        const pitch = i === 1 ? 3.985 : 6.02, count = i === 1 ? 9 : 4;
        for (let j = 0; j < count; ++j) {
          const x = (j - (count - 1) / 2) * pitch + (i ? 0 : 4.62);
          panel(g, f, [i === 1 ? .491 : .574, 6.302, .212], [x, 7.861, .042], lime);
        }
      }
      panel(g, f, [width, 1.624, .422], [0, 11.838, -.157], lime);
      panel(g, f, [width, .107, .448], [0, 12.692, -.125], steel);
      panel(g, f, [width + .153, .126, .594], [0, 12.774, -.148], zinc);
    }

    // The east equipment row lies across the dark roof strips, while
    // the far smaller return has its own coping and single service hatch.
    const north = face(9);
    const roof: Face = (u, y, v = 0) => north(span(9) / 2 - u, y, -v);
    const box = (u: number, v: number, y: number, w: number, d: number, h: number, m: Material) =>
      panel(g, roof, [w, h, d], [u, y, v], m);
    function strip(u: number, v: number, w: number, d: number) {
      box(u, v, deck + .038, w + .137, d + .137, .102, steel);
      box(u, v, deck + .102, w, d, .064, green);
    }
    strip(2.754, 18.142, 3.612, 34.3);
    strip(8.652, 5.028, 5.986, 8.075);
    for (let i = 0; i < 4; ++i) strip(19.535, 19.96 + i * 4.215, 27.472, 3.136);
    strip(37.918, 28.109, 2.418, 13.406);
    box(8.008, 11.046, deck + .268, 2.108, 1.669, .557, base);
    box(8.008, 11.046, deck + .557, 2.241, 1.805, .107, zinc);

    box(34.974, 26.615, deck + .128, 1.761, 9.345, .271, steel);
    for (let j = 0; j < 6; j++) {
      const v = 22.872 + j * 1.499;
      box(34.974, v, deck + .667, 1.284, 1.343, .888, zinc);
      box(34.974, v, deck + 1.106, 1.037, 1.063, .081, steel);
      for (let k = -2; k <= 2; k++) box(34.974, v + k * .192, deck + 1.144, 1.043, .076, .044, zinc);
    }
    for (const batch of [glass, light, bars, guards, shade]) batch.flush();
    return group();
  },
};
