import { IcosahedronGeometry } from 'three';
import { between, block, front, length, panel, scaled, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Jiyang No. 1 Estate, second slab from the north in the southwest group.
// https://www.openstreetmap.org/way/862247301
// https://www.openstreetmap.org/way/1431116171
// https://m.fang.com/xiaoqu/sh/1210764776.html (render, white dormers, inset windows)
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
// The three white south-facing roof projections and the tree strips are
// visible on Esri World Imagery at 121.477622 E, 31.166345 N. Approximate
// the floor spacing from the six-storey section at 170 Xiying Road.
const way = 862247301, grade = .26, pitch = 2.8, levels = 6;
const waist = grade + 2 * pitch, roof = grade + levels * pitch, peak = grade + 19.26;

export const bankAG03: ShanghaiSite = {
  key: 'bankAG03',
  ways: [way],
  build(lots, material) {
    const corners = lots.get('way/' + way)!.points;
    const { g, outline, group, finish } = block('Jiyang west row, three entrances',
      between(corners[0], corners[2], .5), lots, material);
    const plan = outline(way);
    const [sw, nw, ne, se] = plan;
    const north = front(nw, ne), south = front(se, sw), east = front(ne, se), west = front(sw, nw);
    const span = length(sw, se) / 3;
    const cream = new Members(g, exteriorFinish(finish('cream stucco', 0xe6d6b5, .04, .82, .026), 'dash'));
    const rose = new Members(g, exteriorFinish(finish('burnt sienna base', 0xac614d, .04, .81, .019), 'dash'));
    const terra = new Members(g, exteriorFinish(finish('oxide tiles', 0x903d31, .05, .67, .023), 'tile'));
    const metal = new Members(g, finish('ivory aluminium', 0xdad8cd, .31, .43, .025));
    const iron = new Members(g, finish('ironwork', 0x383e3b, .31, .48, .007));
    const windows = new Members(g, curtain(finish('apartment glass', 0x495e71, .29, .24, .001), 'apartment'));
    const warm = new Members(g, finish('drawn curtains', 0xffd49d, .03, .62, .54));
    const leaves = new Members(g, finish('evergreen canopy', 0x435938, .02, .92, .019));
    const lime = new Members(g, finish('fresh leaves', 0x738341, .03, .91, .022));
    function box(m: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) {
      panel(g, f, [w, h, d], [x, y, z], m.material);
    }
    // Keep the foundation at the exact surveyed corners, retracting the
    // walls behind the stair landings and the enclosed south balconies.
    const shell = [between(sw, nw, .079), between(nw, sw, .021), between(ne, se, .021), between(se, ne, .079)];
    g.extrude({ points: plan }, -.598, grade + .598, iron.material);
    g.extrude({ points: shell }, grade, waist - grade, rose.material);
    g.extrude({ points: shell }, waist, roof - waist, cream.material);

    function sash(f: Face, x: number, y: number, z: number, w: number, h: number, n: number, bay: number, row: number) {
      const l = x - w / 2, r = x + w / 2, hi = y + h;
      const seed = (29 * bay + 13 * row * bay + 17 * row * row + 37) % 101;
      const spacing = (w - .112) / n;
      sheet(iron, f, y, hi, l, r, z + .018);
      const pane = (a: number, b: number) => sheet(windows, f, y + .054, hi - .055,
        l + .056 + a * spacing, l + .056 + b * spacing, z + .065, bay + a, row, bay + b, row + 1);
      if (seed < 29) {
        const a = seed % n, b = Math.min(n, a + (seed % 3 ? 1 : 2));
        pane(0, a);
        pane(b, n);
        const start = l + .056 + a * spacing, end = l + .056 + b * spacing;
        sheet(warm, f, y + .099, hi - .09, start, end, z + .033);
        sheet(iron, f, y + .061, y + h * (.17 + seed * .007), start, end, z + .049);
      } else pane(0, n);
      for (let i = 0; i <= n; i++) {
        const u = l + .056 + spacing * i;
        sheet(metal, f, y, hi, u - .031, u + .031, z + .095);
      }
      if (n > 2) sheet(metal, f, hi - .425, hi - .378, l, r, z + .105);
      metal.strut(f(l - .063, y, z + .06), f(r + .063, y, z + .06), .153, 4, .083);
      iron.quad(f(l, y, z + .146), f(l, y, z), f(l, hi, z), f(l, hi, z + .146));
      iron.quad(f(r, y, z), f(r, y, z + .146), f(r, hi, z + .146), f(r, hi, z));
      iron.quad(f(l, hi, z), f(r, hi, z), f(r, hi, z + .191), f(l, hi, z + .191));
      if (seed > 77) {
        const edge = l + .056 + (seed % n) * spacing;
        const hem = hi - h * (.262 + .046 * (seed % 9));
        sheet(metal, f, hem, hi - .063, edge, edge + spacing, z + .075);
      }
      if (!row && n === 2) {
        for (let j = 1; j <= 7; j++) {
          const u = l + j * w / 8;
          sheet(iron, f, y, hi, u - .016, u + .016, z + .146);
        }
      }
    }

    function ac(f: Face, x: number, y: number, z: number) {
      box(metal, f, x, y, z + .224, .797, .509, .352);
      const fan = x - .097;
      for (let j = 0; j < 8; j++) {
        const a = j * Math.PI / 4, b = (j + 1) * Math.PI / 4;
        iron.triangle(f(fan, y, z + .409), f(fan + .202 * Math.cos(a), y + .202 * Math.sin(a), z + .409),
          f(fan + .202 * Math.cos(b), y + .202 * Math.sin(b), z + .409));
      }
      for (let j = -1; j <= 1; j++) {
        const h = y + j * .1;
        sheet(metal, f, h - .013, h + .013, fan - .194, fan + .194, z + .419);
      }
      for (const s of [-1, 1]) {
        const u = x + .271 * s;
        iron.strut(f(u, y - .274, z), f(u, y - .274, z + .44), .055);
      }
    }

    function landing(x: number, index: number) {
      box(rose, north, x, (waist + grade) / 2, -.055, 2.41, waist - grade, .465);
      box(cream, north, x, (roof + waist) / 2, -.055, 2.41, roof - waist, .465);
      for (const s of [-1, 1]) {
        box(metal, north, x + 1.239 * s, (roof + grade) / 2, -.022, .096, roof - grade, .494);
      }
      for (let i = 1; i < levels; i++) {
        sash(north, x, grade + i * pitch + .192, .174, 1.519, 1.252, 3, 149 + index * 7, i);
      }
      box(iron, north, x, grade + 1.127, .198, 1.739, 2.254, .096);
      for (const s of [-1, 1]) {
        const u = x + s * .411;
        sheet(windows, north, grade + .248, grade + 2.127, u - .378, u + .378, .264, 195 + s, 0, 196 + s, 1);
        metal.strut(north(x + s * .14, .964, .328), north(x + s * .14, 1.636, .328), .044);
        iron.strut(north(x + s * 1.027, 3.15, .167), north(x + s * 1.027, 2.698, 1.147), .043);
      }
      box(cream, north, x, 2.66, .619, 2.562, .168, 1.338);
      box(iron, north, x, 2.776, .629, 2.617, .072, 1.399);
      box(warm, north, x, 2.543, .863, .841, .059, .132);
      box(metal, north, x, .058, 1.093, 2.594, .15, 1.862);
      box(cream, north, x, .182, .773, 2.352, .156, 1.218);
    }

    // Three stacks of paired sunrooms. Narrower kitchen sashes flank each
    // stair on the service side. Some balconies still have projecting rails.
    for (let index = 0; index < 3; index++) {
      const x = (index - 1) * span;
      landing(x, index);
      for (const dx of [-3.19, 0, 3.19]) {
        box(cream, south, x + dx, (roof + grade) / 2, -.336, .196, roof - grade, 1.055);
      }
      for (const dx of [-3.49, 3.49]) {
        const u = x + dx;
        metal.chain([south(u, grade, -.128), south(u, grade + .41, -.617),
          south(u, roof - .377, -.617), south(u, roof, .137)], .11, 5);
      }
      for (let i = 0; i < levels; i++) {
        const y = grade + i * pitch, paint = i < 2 ? rose : cream;
        box(paint, south, x, y + .431, -.377, 6.31, .862, .942);
        box(paint, south, x, y + 2.664, -.373, 6.31, .284, .957);
        for (const side of [-1, 1]) {
          const key = index * 41 + (side < 0 ? 1 : 20), u = x + side * 1.592;
          sash(south, u, y + .871, .032, 2.971, 1.633, 4, key, i);
          sash(south, x + side * 4.94, y + .972, -.816, 1.953, 1.433, 3, key + 6, i);
          sash(north, x + side * 2.976, y + 1.177, -.209, 1.697, 1.189, 2, key + 10, i);
          sash(north, x + side * 5.312, y + .984, -.209, 1.787, 1.386, 3, key + 14, i);
          if ((i * 5 + index * 7 + side) % 4 === 1) ac(south, u - side * .644, y + .432, .09);
          if ((i * 3 + index + side) % 5 === 2) {
            const h = y + 2.546;
            const a = south(u - 1.482, h - .166, .704), b = south(u + 1.482, h - .166, .704);
            metal.quad(a, b, south(u + 1.482, h, .041), south(u - 1.482, h, .041));
            iron.strut(a, b, .046);
          }
          if ((i + index * 3 + side) % 3 === 1) {
            const h = y + 1.188;
            for (const dx of [-1.04, 1.04]) iron.strut(south(u + dx, h - .091, .074), south(u + dx, h, .981), .045);
            for (const d of [.568, .891]) metal.strut(south(u - 1.224, h + .022, d), south(u + 1.224, h + .022, d), .037);
          }
        }
      }
    }

    // Service runs at the two exposed ends. The short west elevation and
    // its pipes form the silhouette viewed obliquely from across the river.
    for (const f of [west, east]) {
      const s = f === west ? 1 : -1;
      for (let i = 0; i < levels; i++) {
        const y = grade + i * pitch;
        sash(f, -s * 2.587, y + 1.145, .004, 1.196, 1.26, 2, s > 0 ? 207 : 215, i);
        if (i) sheet(metal, f, y - .022, y + .021, -4.367, 4.367, .018);
        if (i === 1 || i === (s > 0 ? 5 : 4)) ac(f, -s * 1.249, y + .867, .027);
      }
      for (const u of [-4.49, 3.827]) {
        const t = s * u;
        metal.chain([f(t, grade, .264), f(t, grade + .32, .122), f(t, roof - .201, .122), f(t, roof + .056, .301)], .121, 5);
        for (let i = 0; i < levels; i++) {
          const y = grade + .767 + i * pitch;
          iron.strut(f(t - .117, y, .163), f(t + .117, y, .163), .035);
        }
      }
    }

    // A low, continuous red gable roof, closed at the west and east ends.
    // Shape all three dormers into the south pitch and retain pale cheeks.
    const rim = scaled(plan, 1.041);
    const [a, b, c, d] = rim;
    const left = between(a, b, .5), right = between(c, d, .5);
    const start = roof + .132;
    g.extrude({ points: rim }, roof - .061, start - roof + .061, metal.material);
    const l: Vec3 = [left[0], peak, left[1]], r: Vec3 = [right[0], peak, right[1]];
    const swLip: Vec3 = [a[0], start, a[1]], nwLip: Vec3 = [b[0], start, b[1]];
    const neLip: Vec3 = [c[0], start, c[1]], seLip: Vec3 = [d[0], start, d[1]];
    cream.triangle(nwLip, swLip, l);
    cream.triangle(seLip, neLip, r);
    // Each pitch carries overlapping courses so the exported mesh keeps
    // its shallow ridges independently of the real-time tile shader.
    function pitchSurface(a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
      const courses = 17;
      const edge = (from: Vec3, to: Vec3, i: number, lip = 0): Vec3 => {
        const t = i / courses;
        return [from[0] + (to[0] - from[0]) * t, start + (peak - start) * t + lip,
          from[2] + (to[2] - from[2]) * t];
      };
      for (let i = 0; i < courses; i++) {
        const u = edge(a, d, i, .032), v = edge(b, c, i, .032);
        rose.quad(edge(a, d, i), edge(b, c, i), v, u);
        terra.quad(u, v, edge(b, c, i + 1), edge(a, d, i + 1));
      }
    }
    pitchSurface(swLip, seLip, r, l);
    pitchSurface(neLip, nwLip, l, r);
    rose.strut(l, r, .154, 6);
    metal.chain([swLip, l, nwLip], .126);
    metal.chain([seLip, r, neLip], .126);
    for (const x of [-span, 0, span]) {
      const gable = (u: number, y: number, out = .357) => south(x + u, start + y, out);
      const apex = gable(0, 1.689), p = gable(-1.933, .915), q = gable(1.933, .915);
      box(metal, south, x, start + .432, -.867, 3.866, .966, 2.448);
      metal.triangle(p, q, apex);
      const back = gable(0, 1.689, -4.377);
      terra.quad(p, apex, back, gable(-1.933, .915, -4.377));
      terra.quad(apex, q, gable(1.933, .915, -4.377), back);
      metal.chain([p, apex, q], .143);
      sheet(iron, south, start + .153, start + .807, x - .692, x + .692, .372);
      for (let i = 0; i < 5; i++) {
        const y = start + .197 + i * .124;
        sheet(metal, south, y, y + .072, x - .661, x + .661, .397);
      }
    }

    // Keep the planting close to the slab. The paths between parallel
    // buildings remain open, including the three entrance approaches.
    function planting(f: Face, x: number, z: number, height: number, offset: number) {
      box(cream, f, x, .085, z, 3.67, .486, 1.567);
      for (const s of [-1, 1]) {
        const shrub = new IcosahedronGeometry(1, 0).scale(1.181, .456, .772);
        g.add(shrub, leaves.material, f(x + .771 * s, .387, z));
      }
      iron.strut(f(x, -.148, z), f(x + .171, height * .82, z), .251, 6);
      for (let i = 0; i < 6; i++) {
        const t = offset + i * 2.4, u = x + Math.cos(t) * 1.133, d = z + Math.sin(t) * .934;
        const y = height * (.688 + i * .048), radius = 1.18 + .298 * Math.cos(t);
        iron.strut(f(x, height * .482, z), f(u, y, d), .101);
        const crown = new IcosahedronGeometry(radius, 0).scale(1.1, 1.198, .935).rotateY(t);
        g.add(crown, (i < 3 ? leaves : lime).material, f(u, y, d));
        if (i % 2 === 1) {
          const tip = new IcosahedronGeometry(.869, 0).rotateX(t);
          g.add(tip, leaves.material, f(u + Math.cos(t) * .611, y + .529, d + Math.sin(t) * .523));
        }
      }
    }
    planting(south, -17.89, 2.43, 5.791, 1.12);
    planting(south, -6.36, 2.757, 7.467, .336);
    planting(south, 12.289, 2.461, 6.903, 2.57);
    planting(north, -6.69, 2.859, 6.122, .859);
    for (const m of [cream, rose, terra, metal, iron, windows, warm, leaves, lime]) m.flush();
    return group();
  },
};
