import { ExtrudeGeometry, PlaneGeometry, Shape, Vector2 } from 'three';
import { block, front, length, onFace, panel, planPoint, wordmark, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Shanghai General Hospital, Hongkou campus, 100 Haining Road. Building 7
// is the 22-storey clinical tower facing Haining Road.
// TJAD gives 95 m, an equipment floor at 11, brown and cream stone, grey
// glazing, metal louvres and a stepped Art Deco crown.
// https://news.zhuyitai.com/20/0115/48fe4349c41a48be812c690439aef5da.html
// https://www.cn-healthcare.com/articlewm/20230706/wap-content-1574833.html
// The 2026-09-07 OSM ring supplies the unequal wings and three chamfers.
// Pitch, window groups, entrance, setbacks and rooftop plant are estimates.
const hospital = 1296379694;

// Offset the two sides at the re-entrant north corner together. Radial
// scaling would swing the east end off its Haining Road alignment.
function tiers(ring: Plan) {
  const normals = ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length], w = length(a, b);
    return [(b[1] - a[1]) / w, (a[0] - b[0]) / w];
  });
  return (inset: number): Plan => ring.map(([x, z], i) => {
    const [a, b] = normals[(i + ring.length - 1) % ring.length], [c, d] = normals[i];
    const r = inset / (1 + a * c + b * d);
    return [x - (a + c) * r, z - (b + d) * r];
  });
}

export const bankA03: ShanghaiSite = {
  key: 'bankA03',
  ways: [hospital],
  build(lots, material, font) {
    const { g, outline, finish, group } = block('Shanghai General Hospital Hongkou Building 7', [-1383, -139], lots, material);
    const footprint = outline(hospital), ring = tiers(footprint);
    if (footprint.length !== 9 || Math.abs(length(footprint[4], footprint[5]) - 67.26) > .1)
      throw Error('Check Haining Road clinical tower and outpatient link alignment');
    const cream = finish('pale limestone', 0xd7c9b2, .046, .71);
    const warm = finish('warm grey piers', 0xb5a998, .052, .68);
    const brown = finish('brown stone base', 0x655046, .105, .56);
    const bronze = finish('bronze reveals', 0x917559, .49, .392);
    const metal = finish('ventilation screens', 0x45454a, .47, .463);
    const glass = finish('grey glass', 0x465865, .36, .23);
    const cool = finish('clinical rooms', 0x92a6b0, .23, .35, .52);
    const ward = finish('ward lights', 0xe1bd8a, .14, .37, 1.03);
    const opal = finish('entrance lights', 0xffe1aa, .18, .31, 1.69);
    type Finish = typeof cream;

    const slab = (inset: number, lo: number, hi: number, mat: Finish) =>
      g.extrude({ points: ring(inset) }, lo, hi - lo, mat);
    // The backing runs into the slabs at top and bottom. A lighted panel
    // sits behind both the central mullion and the projecting sill.
    const pane = (f: Face, x: number, y: number, out: number, w: number, h: number, mat: Finish) =>
      onFace(g, f, new PlaneGeometry(w, h).translate(x, y, out), mat);

    const lobby = 5.7, podium = 14.4, mechanical = 43.38, upper = 47.92, shoulder = 84.19;
    slab(0, -.43, .63, brown);
    slab(.36, .45, podium + .06, glass);
    slab(.96, podium - .04, shoulder + .046, glass);
    slab(2.17, shoulder - .057, 88.29, glass);
    slab(3.43, 88.18, 92.36, glass);
    // Two clinic levels above the public lobby. The central plant floor
    // interrupts the ward bands between the 10th and 12th storeys.
    const divisions = [lobby, 10.05, ...Array.from({ length: 8 }, (_, i) => podium + i * 4.14),
      ...Array.from({ length: 10 }, (_, i) => upper + i * 4.03), 88.24, 92.32];
    for (const [i, y] of divisions.entries()) {
      const inset = i < 3 ? .36 : i < 20 ? .96 : i === 20 ? 2.17 : 3.43;
      const ledge = i === 2 || i >= 19;
      slab(inset - (ledge ? .53 : .162), y - .58, y + .693, y < podium ? brown : warm);
      slab(inset - (ledge ? .705 : .294), y + .497, y + .726, cream);
      if (ledge) slab(inset - .588, y - .507, y - .301, bronze);
    }
    slab(.777, mechanical + .48, upper - .389, metal);
    for (let i = 0; i < 9; i++) {
      const h = mechanical + .825 + i * .361;
      slab(.594, h, h + .119, i === 0 || i === 8 ? bronze : warm);
    }

    const counts = [8, 14, 4, 2, 15, 9, 3, 1, 2];
    const street = 4;
    const facade = (inset: number, index: number) => {
      const path = ring(inset), a = path[index], b = path[(index + 1) % path.length];
      return { f: front(a, b), width: length(a, b) };
    };
    const hallBay = 5;
    const hall = facade(.36, street);
    const hallPitch = hall.width / counts[street], entrance = (hallBay + .5) * hallPitch - hall.width / 2;

    // Suppress direct light at the theatre levels. The two ward groups
    // have individual illuminated rooms and partly closed blinds.
    for (const [edge, count] of counts.entries()) {
      const haining = edge === street || edge === 5;
      const { f, width } = facade(.96, edge), pitch = width / count;
      for (let j = 0; j < count; j++) {
        const x = pitch * (j + .5) - width / 2;
        const major = j % 3 === 0;
        const post = x - pitch / 2 + (j ? 0 : .265);
        panel(g, f, [major ? .758 : .562, shoulder - podium, .531],
          [post, (shoulder + podium) / 2, .228], cream);
        if (major) {
          panel(g, f, [.272, shoulder - podium - .62, .149], [post, (shoulder + podium) / 2, .516], warm);
          panel(g, f, [.96, 1.233, .639], [post, shoulder - .99, .256], cream);
          if (haining) {
            // Project the central flute beyond the shoulder, with a pair
            // of shorter fillets at the first setback.
            panel(g, f, [.261, 2.886, .203], [post, shoulder - .612, .665], bronze);
            for (const sign of [-1, 1])
              panel(g, f, [.116, 1.926, .197], [post + sign * .248, shoulder - .903, .62], warm);
          }
        }
        panel(g, f, [.118, shoulder - podium - .08, .127], [x, (shoulder + podium) / 2, .061], metal);
        for (let floor = 4; floor <= 20; floor++) {
          if (floor === 11) continue;
          const y = divisions[floor - 2], top = divisions[floor - 1];
          const hash = Math.floor(101 * Math.abs(Math.sin(j * 43 + edge * 29 + floor * 19 + floor * j * 11) * 4783 % 1));
          const bedroom = floor === 7 || floor === 8 || (floor >= 14 && floor <= 19);
          const dark = floor === 9 || floor === 10;
          const shade = !dark && bedroom && hash < 35 ? ward : !dark && hash > 71 ? cool : glass;
          if (shade !== glass) pane(f, x, (y + top) / 2 + .07, .038, pitch - .331, top - y - 1.164, shade);
          if (haining && hash % 4 === 1) {
            const h = .51 + .024 * (hash % 29);
            pane(f, x + pitch * .25, top - .482 - h / 2, .063, pitch / 2 - .045, h, warm);
          }
        }
      }
      // End return at the splayed corner. The vertical lines span the
      // windows, while the horizontal metal transoms stop at the jambs.
      panel(g, f, [.447, shoulder - podium, .506], [width / 2 - .201, (shoulder + podium) / 2, .215], cream);
      for (let floor = 4; floor <= 20; floor++) {
        if (floor !== 11) pane(f, 0, divisions[floor - 1] - 1.246, .089, width - .24, .108, metal);
      }

      const base = facade(.36, edge);
      const step = base.width / count;
      for (let j = 0; j < count; j++) {
        const x = (j + .5) * step - base.width / 2;
        const door = edge === street && Math.abs(j - hallBay) < 2;
        const offset = x - step / 2 + (j ? 0 : .348);
        const low = door && j > hallBay - 1 ? lobby - .27 : 0;
        panel(g, base.f, [.754, podium - low, .683], [offset, (podium + low) / 2, .307], brown);
        panel(g, base.f, [.455, podium - low - .463, .176], [offset, (podium + low) / 2 + .126, .662], cream);
        for (let floor = 1; floor <= 3; floor++) {
          if (door && floor === 1) continue;
          const y = floor === 1 ? 0 : divisions[floor - 2], top = divisions[floor - 1];
          const lit = (j + floor * 2 + edge) % 5;
          pane(base.f, x, (y + top) / 2 + .096, .044, step - .523, top - y - .968,
            lit === 0 ? ward : lit <= 2 ? cool : glass);
          pane(base.f, x, top - 1.364, .107, step - .48, .112, bronze);
        }
        panel(g, base.f, [.139, podium - low - .48, .181], [x, (podium + low) / 2, .085], metal);
      }
      panel(g, base.f, [.516, podium, .601], [base.width / 2 - .225, podium / 2, .28], brown);

      for (const [inset, y, top] of [[2.17, shoulder, 88.24], [3.43, 88.24, 92.32]]) {
        const cap = facade(inset, edge), n = Math.max(1, Math.round(cap.width / 5.16));
        const spacing = cap.width / n;
        for (let i = 0; i < n; i++) {
          const u = (i + .5) * spacing - cap.width / 2;
          panel(g, cap.f, [.874, top - y, .543], [u - spacing / 2 + (i ? 0 : .371), (y + top) / 2, .253], cream);
          if ((edge + i * 3) % 4 === 0) pane(cap.f, u, (y + top) / 2, .052, spacing - .603, top - y - .938, cool);
          pane(cap.f, u, (y + top) / 2, .118, .121, top - y - .919, bronze);
        }
      }
    }

    const f = hall.f, wide = hallPitch * 3;
    const axis: Face = (x, y, d) => f(entrance + x, y, d);
    // Haining Road entrance. The two side frames enclose the glazed
    // entrance screen and carry a ribbed metal and glass rain hood.
    panel(g, axis, [wide + .72, .473, 5.017], [0, -.185, 2.373], warm);
    // The hospital sill sits above the city plane at Y=-1.
    // Keep the central arrival continuous. Three side treads flank it.
    const section: Face = (d, y, u = 0) => axis(-u, y, d);
    const ramp = new Shape([new Vector2(4.84, -.428), new Vector2(10.78, -.428),
      new Vector2(10.78, -.366), new Vector2(4.84, .05)]);
    onFace(g, section, new ExtrudeGeometry(ramp, { depth: 5.34, bevelEnabled: false }).translate(0, 0, -2.67), warm);
    for (const side of [-1, 1]) {
      const w = (wide + .72) / 2 - 2.673, x = side * (2.673 + w / 2);
      for (let j = 0; j < 3; j++) {
        const top = -.052 - j * .103, d = 5.042 + .408 * j;
        panel(g, axis, [w - j * .008, top + .433 + j * .003, .433],
          [x, (top - .433 - j * .003) / 2, d], warm);
        panel(g, axis, [w - .039, .033, .076], [x, top - .009, d + .174], cream);
      }
    }
    panel(g, axis, [wide - .44, 4.502, .321], [0, 2.284, .574], metal);
    panel(g, axis, [wide - .86, .109, .182], [0, 3.164, .765], bronze);
    for (let i = -4; i <= 4; i++) {
      const s = (wide - .86) / 9, x = i * s;
      panel(g, axis, [s - .081, 3.982, .093], [x, 2.193, .736], i % 3 ? cool : glass);
      panel(g, axis, [s - .083, .044, .057], [x, 1.263, .786], warm);
      panel(g, axis, [s - .094, .106, .103], [x, .199, .769], bronze);
      if (Math.abs(i) === 1 || Math.abs(i) === 3)
        panel(g, axis, [.068, .88, .181], [x - Math.sign(i) * s * .371, 1.211, .842], bronze);
    }
    panel(g, axis, [wide + .48, .413, 4.81], [0, 4.256, 2.297], brown);
    panel(g, axis, [wide + .616, .135, 4.865], [0, 4.477, 2.319], bronze);
    panel(g, axis, [wide + .401, .104, .103], [0, 4.282, 4.713], opal);
    for (let i = -5; i <= 5; i++) {
      const x = i * wide / 11;
      panel(g, axis, [.145, .162, 3.702], [x, 3.988, 2.726], bronze);
      if (i % 2 === 0) panel(g, axis, [.208, .051, 1.56], [x, 3.903, 2.644], opal);
    }
    for (const sign of [-1, 1]) {
      const u = sign * wide / 2;
      panel(g, axis, [1.054, 8.698, 1.341], [u, 4.349, .601], cream);
      panel(g, axis, [.605, 8.117, .256], [u, 4.344, 1.228], bronze);
      panel(g, axis, [.23, 5.934, .078], [u, 4.069, 1.367], opal);
      panel(g, axis, [1.258, .793, 1.536], [u, .404, .734], brown);
      g.beam(axis(sign * (wide / 2 - .737), 6.288, .169), axis(sign * (wide / 2 - .737), 4.431, 4.209),
        .092, bronze, .092, true);
    }
    // The number clears the rain hood when seen from Haining Road.
    panel(g, axis, [2.217, 2.577, .427], [0, 6.548, .479], brown);
    panel(g, axis, [1.211, .247, .118], [0, 7.201, .722], opal);
    g.beam(axis(.482, 7.137, .715), axis(-.263, 5.734, .715), .246, opal, .112);

    // Bilingual illuminated campus name, with the sign position estimated.
    // https://www.shhk.gov.cn/xwzx/002008/002008040/20241027/3535ffff-f681-4c37-9ffb-50d2d07f5bf6.html
    panel(g, axis, [wide + 1.218, 2.157, .728], [0, 10.06, .528], brown);
    for (const y of [9.064, 11.056]) panel(g, axis, [wide + 1.271, .079, .17], [0, y, .865], bronze);
    const lettering = { depth: .087, weight: 0, spacing: .185, curveSegments: 2 };
    wordmark(g, axis, font, '上海市第一人民', [-1.413, 10.345, .867], 9.689, .993, opal, lettering);
    wordmark(g, axis, font, '院', [5.64, 10.345, .867], 1.136, .993, opal, lettering);
    wordmark(g, axis, font, 'SHANGHAI GENERAL HOSPITAL', [0, 9.498, .867], 11.862, .32, cool,
      { ...lettering, curveSegments: 1 });
    // The shared sign font omits 医. Cut the enclosing 匚 and inner 矢
    // as two solid strokes, at the same depth as their neighbours.
    for (const stroke of [
      [[0, 0], [1, 0], [1, .092], [.096, .092], [.096, .908], [.972, .908], [.972, 1], [0, 1]],
      [[.167, .556], [.279, .714], [.331, .878], [.426, .858], [.391, .758],
       [.899, .758], [.899, .678], [.615, .678], [.604, .524], [.931, .524],
       [.931, .44], [.647, .44], [.776, .302], [.948, .221], [.886, .132],
       [.699, .229], [.559, .378], [.443, .244], [.236, .125], [.168, .211],
       [.361, .303], [.487, .44], [.166, .44], [.166, .524], [.507, .524],
       [.517, .678], [.353, .678], [.254, .528]],
    ]) {
      const contour = new Shape(stroke.map(([x, y]) => new Vector2(x + 3.73, y + 9.844)));
      onFace(g, axis, new ExtrudeGeometry(contour, { depth: .087, bevelEnabled: false }).translate(0, 0, .867), opal);
    }

    // The outpatient link at levels 2 and 3 belongs to this building.
    // Only bridge the gap when both original OSM walls are present.
    if (lots.has('way/177597473')) {
      const outpatient = outline(177597473);
      const cx = -1398 - g.group.position.x;
      const sectionZ = (path: Plan, edge: number) => {
        const [x, z] = path[edge], [u, v] = path[edge + 1];
        return (at: number) => z + (at - x) * (v - z) / (u - x);
      };
      const south = sectionZ(footprint, 0), north = sectionZ(outpatient, 5);
      const link = (width: number, bottom: number, top: number, m: Finish) => {
        const a = cx - width / 2, b = cx + width / 2;
        g.extrude({ points: [[a, north(a) - .4], [b, north(b) - .4],
          [b, south(b) + .61], [a, south(a) + .61]] }, bottom, top - bottom, m);
      };
      link(3.66, 5.829, 13.601, glass);
      link(3.94, 5.55, 6.279, warm);
      link(3.89, 9.48, 10.485, cream);
      link(3.94, 13.454, 13.85, cream);
      for (const side of [-1, 1]) {
        const x = cx + 1.83 * side;
        const a = north(x) + .12, b = south(x) - .117, pitch = (b - a) / 8;
        const screen = side === 1 ? front([x, a], [x, b]) : front([x, b], [x, a]);
        for (let i = 0; i <= 8; i++) {
          const u = (i - 4) * pitch;
          panel(g, screen, [.132, 7.581, .169], [u, 9.873, .036], bronze);
          if (i === 8) break;
          if (i % 3) pane(screen, u + pitch / 2, 7.86, .029, pitch - .073, 3.409, cool);
          if (i % 3 !== 2) pane(screen, u + pitch / 2, 11.94, .033, pitch - .057, 3.271, cool);
        }
        for (const y of [8.618, 12.426])
          panel(g, screen, [b - a, .107, .168], [0, y, .056], metal);
      }
    }

    // The rooftop plant follows the differing axes of the two wings.
    for (const [edge, span, depth] of [[4, 24.36, 10.3], [5, 14.78, 8.3]]) {
      const roof = facade(3.43, edge).f;
      const d = edge === 4 ? -9.13 : -7.98;
      const points = (extra: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1]]
        .map(([sx, sz]) => planPoint(roof, sx * (span / 2 + extra), d + sz * (depth / 2 + extra)));
      g.extrude({ points: points(0) }, 92.28, 2.527, warm);
      g.extrude({ points: points(.17) }, 94.756, .244, cream);
      for (const side of [-1, 1]) {
        const back = d + side * depth / 2;
        panel(g, roof, [span - 1.67, 1.28, .103], [0, 93.807, back], metal);
        for (let i = 0; i < 6; i++) panel(g, roof, [span - 1.816, .078, .136],
          [0, 93.332 + i * .194, back + side * .071], bronze);
      }
    }
    return group();
  },
};
