import type { Material } from 'three';
import { block, front, length, offsetPoint, panel, wall, type Face, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Jiyang No. 1, fourth slab north of the waterway in Lane 170.
// https://www.openstreetmap.org/way/862247321
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214334/439060
// The locator in the No. 19 notice shows this row and its six storeys.
// The 2.8 m section and two red storeys refer to the neighbouring building.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
// https://www.fang.com/xiaoqu/sh-1210764776/
// Retain the surveyed jog. The aerial suggests a projecting pale cap on
// the north, but does not establish the use of the shaft underneath it.
const way = 862247321;
export const bankZ10: ShanghaiSite = {
  key: 'bankZ10', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Jiyang No. 1 north row', [-1924, 9647], lots, material);
    const cream = exteriorFinish(finish('Warm roughcast', 0xe4d8bd, .015, .84, .052), 'dash');
    const red = exteriorFinish(finish('Iron oxide base', 0x98524c, .02, .78, .041), 'dash');
    const grit = finish('Granite sills', 0xaba69b, .035, .75, .05);
    const tile = exteriorFinish(finish('Maroon pantiles', 0x8d4233, .04, .74, .039), 'tile');
    const chalk = finish('Pale aluminium', 0xe6e4da, .27, .41, .08);
    const metal = finish('Zinc and shadow', 0x464c4e, .3, .48, .026);
    const glazing = curtain(finish('Apartment windows', 0x556975, .39, .31, .002), 'apartment');
    const lamp = finish('Drawn cotton and porch lights', 0xffd7a0, .035, .57, .7);
    const roof = new Members(g, tile), trim = new Members(g, chalk), dark = new Members(g, metal);
    const grey = new Members(g, grit), windows = new Members(g, glazing), glow = new Members(g, lamp);
    const linen = new Members(g, finish('Closed muslin behind glass', 0x9f9e92, .12, .51, .092));
    const ring = outline(way), wrap = [ring[7], ...ring, ring[0]];
    const outset = (d: number) => ring.map((_, i) => offsetPoint(wrap, i + 1, -d));
    const edge = (i: number) => front(ring[i], ring[(i + 1) % ring.length]);
    const span = (i: number) => length(ring[i], ring[(i + 1) % ring.length]);
    const box = (f: Face, m: Material, x: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [x, y, z], m);
    const grade = .21, entry = grade + .45, floor = 2.8, split = entry + 2 * floor, eaves = entry + 6 * floor;
    g.extrude({ points: outset(.69) }, -.48, grade + .48, grit);
    g.extrude({ points: outset(.108) }, grade, entry - grade, metal);
    wall(g, ring, entry, split, red);
    wall(g, ring, split, eaves - .113, cream);
    const lip = outset(.43);
    g.extrude({ points: lip }, eaves - .155, .155, chalk);

    // Connect the two hips along the oblique ridge over the stepped joint.
    // Valleys terminate at the re-entrant corners instead of cutting across
    // the rooms under the eaves.
    const at = ([x, z]: Point, y: number): Vec3 => [x, y, z];
    const hip = (i: number) => {
      const f = front(lip[i], lip[i + 1]), run = length(lip[i + 1], lip[i + 2]) / 2;
      const half = length(lip[i], lip[i + 1]) / 2 - run;
      return [f(-half, grade + 19.4, -run), f(half, grade + 19.4, -run)];
    };
    const [a, b] = hip(5), [d, c] = hip(1);
    const peaks = [b, c, d, d, c, b, a, a];
    const rim = lip.map(p => at(p, eaves));
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length;
      if (peaks[i] === peaks[j]) roof.triangle(rim[i], peaks[i], rim[j]);
      else roof.quad(rim[i], peaks[i], peaks[j], rim[j]);
      roof.strut(rim[i], peaks[i], .137);
      dark.strut(rim[i], rim[j], .125);
      const f = edge(i), half = span(i) / 2;
      for (const y of [entry + floor, split, split + 2 * floor, split + 3 * floor]) {
        grey.strut(f(-half, y, .016), f(half, y, .016), .086, 4, y === split ? .175 : .087);
      }
    }
    roof.chain([a, b, c, d], .202);

    // White-cheeked roof ventilators break through the tiled slopes. Each
    // front triangle is joined to the ridge of a small pitched hood.
    function dormer(f: Face, x: number) {
      const v = (u: number, y: number, depth = 1.04) => f(x + u, eaves + y, -depth);
      trim.quad(v(-.75, .37), v(.75, .37), v(.75, 1.21), v(-.75, 1.21));
      trim.triangle(v(-.75, 1.21), v(.75, 1.21), v(0, 1.61));
      trim.triangle(v(.75, .37), v(.75, 1.21, 3.27), v(.75, 1.21));
      trim.triangle(v(-.75, .37), v(-.75, 1.21), v(-.75, 1.21, 3.27));
      const tip = v(0, 1.66, .87), rear = v(0, 1.66, 4.51);
      roof.quad(tip, rear, v(-.86, 1.21, 4.51), v(-.86, 1.21, .87));
      roof.quad(tip, v(.86, 1.21, .87), v(.86, 1.21, 4.51), rear);
      trim.chain([v(-.86, 1.19, .86), tip, v(.86, 1.19, .86)], .092);
      sheet(dark, f, eaves + .61, eaves + 1.19, x - .54, x + .54, -1.02);
      for (const h of [.75, .91, 1.07]) {
        grey.strut(v(-.54, h, .997), v(.54, h, .997), .06);
      }
    }
    for (const x of [-14.46, 13.92]) dormer(edge(1), x);
    for (const x of [-12.65, .92, 14.1]) dormer(edge(3), x);
    dormer(edge(7), .24);
    dormer(edge(5), -1.54);

    // Pane coordinates in this shader are counted in rooms, not metres.
    // Keep both halves of a room on the same floor at the corners.
    function window(f: Face, x: number, y: number, z: number, w: number, h: number, seed: number, level: number) {
      const l = x - w / 2, r = x + w / 2;
      const blind = (seed * 13 + level * 41 + level * seed + 3 * level * level) % 29;
      sheet(dark, f, y - .059, y + h + .059, l - .058, r + .058, z + .018);
      sheet(blind < 3 ? glow : blind < 7 ? linen : windows, f, y, y + h, l, r, z + .032, seed * 4, level, seed * 4 + 2, level + 1);
      trim.strut(f(x, y, z + .055), f(x, y + h, z + .055), .063);
      grey.strut(f(l - .113, y - .055, z + .065), f(r + .113, y - .055, z + .065), .23, 4, .103);
      if (w > 1.62) trim.strut(f(l, y + h - .366, z + .047), f(r, y + h - .366, z + .047), .062);
    }
    function condenser(f: Face, x: number, y: number) {
      box(f, grit, x, y, .215, .806, .507, .456);
      sheet(dark, f, y - .189, y + .189, x - .317, x + .126, .45);
    }
    function drain(f: Face, x: number) {
      grey.chain([f(x, .22, .38), f(x, .57, .145), f(x, eaves - .36, .145), f(x, eaves, .43)], .126, 6);
    }

    // The south fronts have paired projecting sunrooms. Some remain open
    // above their solid parapets, with the sliding doors set back inside.
    for (const i of [3, 5]) {
      const f = edge(i), count = i === 3 ? 12 : 5, bay = span(i) / count;
      for (let j = 0; j < count; j++) {
        const x = bay * (j + .5 - count / 2), id = i * 17 + j;
        const balcony = i === 3 ? j % 4 === 1 || j % 4 === 2 : j === 1 || j === 3;
        if (balcony) {
          for (const sign of [-1, 1]) box(f, cream, x + sign * (bay / 2 - .107), entry + 3.5 * floor, .524, .146, 5 * floor, 1.052);
          box(f, chalk, x, eaves - .17, .51, bay - .025, .23, 1.31);
        }
        // The flat-roofed ground-floor additions follow the south facades
        // in the district plan. Some open directly towards the shared lane.
        const porch = j % 4 === 0, depth = [3.48, 2.67, 2.79, 3.35][j % 4];
        const cap = entry + floor - .272;
        box(f, j % 3 === 0 ? cream : red, x, (cap - .13) / 2, depth / 2, bay - .033, cap + .13, depth);
        box(f, grit, x, cap + .068, depth / 2 + .043, bay - .008, .149, depth + .156);
        if (porch) {
          box(f, metal, x + .932, entry + .964, depth + .047, .903, 2.245, .104);
          sheet(windows, f, entry + .815, entry + 1.938, x + .564, x + 1.301, depth + .106, id, 0, id + 1, 1);
        }
        window(f, x - (porch ? .504 : 0), entry + .721, depth, porch ? 1.532 : 2.437, 1.381, id, 0);
        for (let k = 1; k < 6; k++) {
          const y = entry + k * floor;
          if (!balcony) {
            window(f, x, y + .839, 0, 1.953, 1.537, id, k);
            if ((id + 2 * k) % 4 !== 0) condenser(f, x + .47, y + .41);
            continue;
          }
          const opened = (3 * j + 5 * k + i) % 7 === 2;
          const l = x - bay / 2 + .183, r = x + bay / 2 - .183;
          box(f, k < 2 ? red : cream, x, y + .456, .96, bay - .294, .923, .157);
          box(f, grit, x, y + .037, .51, bay - .071, .136, 1.233);
          trim.strut(f(l - .14, y + .942, 1.00), f(r + .14, y + .942, 1.00), .194, 4, .093);
          const out = opened ? .059 : .973;
          const u = id * 4, blind = (k * k * 3 + j * 7 + k * id) % 17;
          const part = !opened && blind < 8 ? 1 + blind % 3 : 0;
          const seam = l + part * (r - l) / 4;
          if (part) sheet(blind < 3 ? glow : linen, f, y + .969, y + 2.747, l, seam, out);
          sheet(windows, f, y + .969, y + 2.747, seam, r, out, u + part, k, u + 4, k + 1);
          for (let bar = 1; bar < 4; bar++) {
            const s = l + bar * (r - l) / 4;
            trim.strut(f(s, y + .951, out + .026), f(s, y + 2.738, out + .026), .056);
          }
          if (!opened) trim.strut(f(l, y + 2.378, out + .027), f(r, y + 2.378, out + .027), .064);
          else dark.strut(f(l, y + 1.141, .98), f(r, y + 1.141, .98), .04);
          if ((k + j * 3) % 4 === 1) {
            const h = y + 1.006;
            dark.chain([f(l + .19, h, 1.04), f(l + .19, h, 1.76), f(r - .19, h, 1.76), f(r - .19, h, 1.04)], .048);
            trim.strut(f(l + .19, h, 1.422), f(r - .19, h, 1.422), .041);
          }
        }
      }
      drain(f, -span(i) / 2 + .28);
      drain(f, span(i) / 2 - .28);
    }

    // Three entrances off the north lane and one in the short west wing.
    // The centre projection has a pale flat cap, visible above the plane trees.
    for (const i of [1, 7]) {
      const count = i === 1 ? 3 : 1, f = edge(i), pitch = span(i) / count;
      for (let j = 0; j < count; j++) {
        const x = (j + .5 - count / 2) * pitch, id = 100 + i * 4 + j;
        const tower = i === 1 && j === 1, depth = tower ? 2.86 : .55;
        const top = tower ? grade + 18.78 : eaves - .2;
        box(f, metal, x, .136, depth / 2, 2.71, 1.048, depth + .083);
        box(f, red, x, (split + entry) / 2, depth / 2, 2.62, split - entry, depth);
        box(f, cream, x, (top + split) / 2, depth / 2, 2.62, top - split, depth);
        box(f, chalk, x, top + .083, depth / 2, 2.97, .166, depth + .236);
        for (let k = 0; k < 6; k++) {
          const y = entry + k * floor;
          if (k) window(f, x, y + .233, depth, 1.43, 1.64, id, k);
          for (const sign of [-1, 1]) {
            const seed = 2 * id + sign;
            window(f, x + sign * 2.873, y + 1.104, 0, 1.051, 1.202, seed, k);
            window(f, x + sign * 5.127, y + .851, 0, 1.543, 1.455, seed + 67, k);
            if ((k + seed) % 4 === 1) condenser(f, x + sign * 4.532, y + .434);
          }
        }
        const out = depth + .03;
        box(f, metal, x, entry + 1.116, out, 1.83, 2.236, .11);
        sheet(windows, f, entry + .33, entry + 2.088, x - .793, x + .793, out + .062, id, 0, id + 2, 1);
        box(f, grit, x, entry + 1.144, out + .11, .097, 2.173, .077);
        box(f, chalk, x, entry + 2.414, out + .643, 2.935, .194, 1.651);
        box(f, lamp, x, entry + 2.295, out + .785, 1.04, .063, .186);
        box(f, grit, x, .216, out + .815, 2.66, .888, 1.87);
        box(f, grit, x, .127, out + 1.936, 2.66, .682, .388);
        box(f, grit, x, .026, out + 2.301, 2.66, .582, .355);
        const turn = j === 2 ? -1 : 1;
        const start = x + turn * 1.29, end = start + turn * 4.66;
        const z = out + .962;
        grey.strut(f(start, entry - .145, z), f(end, grade - .137, z), 1.28, 4, .275);
        box(f, grit, end, .006, z, .146, .406, 1.29);
        for (const side of [-.565, .565]) {
          dark.chain([f(start, entry, z + side), f(start, entry + .85, z + side),
            f(end, grade + .85, z + side), f(end, grade, z + side)], .055);
        }
        drain(f, x - 1.747);
      }
    }
    for (const i of [0, 2, 4, 6]) {
      const f = edge(i), end = span(i) > 7;
      for (const x of end ? [-2.588, 2.635] : [0]) {
        for (let k = i === 4 ? 1 : 0; k < 6; k++) {
          window(f, x, entry + k * floor + .919, 0, end ? 1.438 : 1.087, 1.412, 202 + i * 2 + Math.sign(x), k);
          if (end && (i + k + Math.sign(x)) % 3 === 0) condenser(f, x, entry + k * floor + .448);
        }
      }
      if (end) drain(f, span(i) / 2 - .422);
    }
    for (const batch of [roof, trim, dark, grey, windows, glow, linen]) batch.flush();
    return group();
  },
};
