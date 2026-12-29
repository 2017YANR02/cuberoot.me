import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, length, localFace, offsetPoint, panel, type Face, type Point } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Hong Kong Garden, on the Tongzhou Road side of the shared two-storey base.
// https://www.openstreetmap.org/way/1193997109 (residential estate)
// https://www.openstreetmap.org/way/611106092 (19 corners, apartments, 22 floors, 66 m)
// https://www.fang.com/xiaoqu/sh-1210011119/ (west gate and stepped corner windows)
// https://sh.jiwu.com/loupan/173254.html (pool side, sill bands, projecting roof trellises)
// The sizes and distribution of the bays, roof screens, entry and lit rooms
// are estimates from estate photos. No individual building number is assigned.
const way = 611106092;
export const bankL07: ShanghaiSite = {
  key: 'bankL07', ways: [way],
  build(lots, material) {
    const { g, group, finish, outline } = block('Tongzhou garden stepped tower', [-611, -657], lots, material);
    const plan = outline(way);
    const parcel = lots.get('way/' + way)!;
    if (plan.length !== 19 || parcel.height !== 66 || Math.abs(length(plan[7], plan[8]) - 16.2) > .07) {
      throw Error('Check the Tongzhou stepped frontage and shared podium');
    }
    const clay = heritageFinish(finish('terracotta podium', 0xbe796a, .062, .78, .069), 'granite');
    const rose = finish('salmon render', 0xd3a497, .037, .81, .085);
    const slate = finish('blue grey belts', 0x526e79, .094, .69, .068);
    const cream = finish('cream crown', 0xe6dbca, .048, .74, .105);
    const trim = finish('ivory ledges', 0xf2e7d6, .085, .52, .143);
    const metal = finish('louvre shadow', 0x36464c, .34, .434, .027);
    const jade = heritageFinish(finish('jade bay glass', 0x416573, .266, .246, .031), 'window');
    const deep = heritageFinish(finish('recessed lights', 0x2c4550, .184, .278, .009), 'window');
    const drape = heritageFinish(finish('drawn curtains', 0x8a9d9c, .096, .395, .482), 'window');
    const lamp = heritageFinish(finish('evening rooms', 0x6d888b, .122, .318, .918), 'window');
    const random = (row: number, bay: number) => {
      const h = Math.sin(5.194 * row + 19.738 * bay + 2.717 * bay * row) * 1931.77;
      return h - Math.floor(h);
    };
    const room = (row: number, bay: number) => {
      const h = random(row, bay + 1);
      return h < .168 ? lamp : h < .36 ? drape : h < .594 ? deep : jade;
    };
    const level = (n: number) => n < 2 ? n * 3.24 : 6.48 + (n - 2) * 2.815;
    const roof = level(22);
    const paint = (row: number) => row < 5 ? clay : row < 8 ? slate : row < 15 ? rose : row < 18 ? slate : cream;
    const edges = plan.map(([x, z], i) => {
      const b = plan[(i + 1) % plan.length];
      return { f: localFace(x, z, Math.atan2(b[1] - z, b[0] - x)), w: length(plan[i], b) };
    });
    const loop = [plan[18], ...plan, plan[0]];
    const corner = (i: number, d: number) => offsetPoint(loop, i + 1, d);
    const point = ([x, z]: Point, h: number): Vec3 => [x, h, z];

    // A single mesh per finish. Independent UV rectangles give each angled
    // pane its own frame, reveal and room behind it in the day/night shader.
    const batches = new Map<THREE.Material, { xyz: number[], uv: number[] }>();
    function face(m: THREE.Material, a: Vec3, b: Vec3, c: Vec3, d?: Vec3) {
      let batch = batches.get(m);
      if (!batch) batches.set(m, batch = { xyz: [], uv: [] });
      batch.xyz.push(...a, ...b, ...c);
      batch.uv.push(0, 0, 1, 0, 1, 1);
      if (d) {
        batch.xyz.push(...a, ...c, ...d);
        batch.uv.push(0, 0, 1, 1, 0, 1);
      }
    }

    // Ground in the city mesh lies at local -0.352. Extend the shell below
    // it, omitting only the three walls already shared with way/611106094.
    const bands = [0, 5, 8, 15, 18, 22];
    for (const [i, { f, w }] of edges.entries()) {
      for (let k = 0; k < bands.length - 1; k++) {
        const y = k ? level(bands[k]) : i >= 8 && i <= 10 ? 6 : -.433;
        const top = level(bands[k + 1]);
        face(paint(bands[k]), f(0, y), f(w, y), f(w, top), f(0, top));
      }
    }
    g.add(new THREE.ShapeGeometry(shanghaiShape({ points: plan })).rotateX(-Math.PI / 2), cream, [0, roof, 0]);
    function belt(profile: Point[]) {
      let lower = plan.map((_, i) => point(corner(i, profile[0][0]), profile[0][1]));
      for (const [d, y] of profile.slice(1)) {
        const upper = plan.map((_, i) => point(corner(i, d), y));
        for (let i = 0; i < lower.length; i++) {
          const j = (i + 1) % lower.length;
          face(trim, lower[i], lower[j], upper[j], upper[i]);
        }
        lower = upper;
      }
    }
    for (const row of [5, 8, 15, 18]) {
      const y = level(row);
      belt([[-.024, y - .177], [.294, y - .069], [.294, y + .088], [-.016, y + .125]]);
    }
    belt([[-.058, roof - .254], [.42, roof - .157], [.42, roof + .145],
      [.12, roof + .18], [.12, roof + .676], [-.177, roof + .676], [-.177, roof - .12]]);

    // A folded corner follows both actual street bearings. Its sill and
    // soffit close against the building, including the oblique cheek.
    function bay(path: Vec3[], origin: Vec3, row: number, id: number, balcony: boolean) {
      const y = level(row), h = level(row + 1) - y;
      const base = balcony ? .137 : .39, top = h - (balcony ? .15 : .264);
      const heights = balcony ? [base, base + .219, 1.096, top] : [base, base + .172, top];
      const glass = room(row, id);
      const guard = random(row, id + 214) < .24 ? metal : paint(row);
      const at = (p: Vec3, dz: number): Vec3 => [p[0], y + dz, p[2]];
      for (let j = 1; j < path.length; j++) {
        const a = path[j - 1], b = path[j];
        face(metal, at(origin, base), at(b, base), at(a, base));
        for (let k = 1; k < heights.length; k++) {
          const l = heights[k - 1], u = heights[k];
          const m = k === 1 ? trim : k === heights.length - 1 ? glass : guard;
          face(m, at(a, l), at(b, l), at(b, u), at(a, u));
        }
        face(trim, at(origin, top), at(a, top), at(b, top));
      }
    }
    function folded(i: number, left: number, right: number, depth: number, bevel: number) {
      const { f: before, w } = edges[i - 1], { f: after } = edges[i];
      const [x, z] = corner(i, depth);
      const path: Vec3[] = [before(w - left, 0, -.065), before(w - left, 0, depth)];
      if (bevel) {
        const p = before(w - bevel, 0), q = after(bevel, 0);
        path.push([x + p[0] - plan[i][0], 0, z + p[2] - plan[i][1]],
          [x + q[0] - plan[i][0], 0, z + q[2] - plan[i][1]]);
      } else path.push([x, 0, z]);
      path.push(after(right, 0, depth), after(right, 0, -.065));
      const origin = point(corner(i, -.065), 0);
      for (let row = i === 8 || i === 10 ? 2 : 1; row < 22; row++) {
        bay(path, origin, row, i, !!bevel);
      }
    }
    // Two narrow square corners at the gate, then the larger cut-back
    // living-room bays as the south frontage steps out towards the pool.
    folded(1, 1.427, 1.412, .385, 0);
    folded(3, 1.243, 1.34, .367, 0);
    folded(5, 2.883, 3.617, .84, .913);
    folded(7, 3.192, 3.356, 1.075, 1.069);
    folded(8, 2.957, 3.167, .813, .879);
    folded(10, 2.014, 1.817, .49, 0);
    folded(18, 2.773, 3.374, .878, .982);

    function projectingWindow(f: Face, u: number, width: number, depth: number, bevel: number, row: number, id: number) {
      const l = u - width / 2, r = u + width / 2;
      const path = [f(l, 0, -.062)];
      if (bevel) path.push(f(l, 0, depth - bevel), f(l + bevel, 0, depth),
        f(r - bevel, 0, depth), f(r, 0, depth - bevel));
      else path.push(f(l, 0, depth), f(r, 0, depth));
      path.push(f(r, 0, -.062));
      bay(path, f(u, 0, -.062), row, id, !!bevel);
    }
    function light(f: Face, x: number, w: number, y: number, h: number, m: THREE.Material, d = .083) {
      const l = x - w / 2, r = x + w / 2;
      const a = f(l, y, d), b = f(r, y, d);
      face(m, a, b, f(r, y + h, d), f(l, y + h, d));
      face(trim, f(l, y - .113, -.043), f(r, y - .113, -.043), b, a);
    }
    // Large south windows flank a recessed stack of narrow utility lights.
    // The balcony positions are measured separately along each folded wall.
    const projecting: [number, number, number, number, number][] = [
      [5, 5.573, 2.284, .629, 0], [5, 9.014, 2.311, .629, 0], [5, 12.897, 4.066, 1.09, .557],
      [6, 4.615, 2.033, .544, 0], [6, 7.767, 2.038, .544, 0],
      [7, 5.235, 2.407, .672, 0], [7, 11.211, 2.463, .672, 0],
      [10, 3.534, 1.95, .533, 0], [10, 6.825, 1.957, .533, 0],
      [12, 2.755, 4.371, 1.115, .614], [17, 4.293, 4.185, .962, .527],
      [18, 6.255, 2.145, .517, 0], [18, 9.965, 2.145, .517, 0],
      [18, 14.833, 4.942, 1.065, .593],
    ];
    for (const [j, [i, u, width, depth, bevel]] of projecting.entries()) {
      const { f } = edges[i];
      for (let row = i === 10 ? 2 : 0; row < 22; row++) {
        if (row === 0) light(f, u, width * .855, .68, 1.936, room(row, 31 + j));
        else projectingWindow(f, u, width, depth, bevel, row, 31 + j);
      }
    }
    const lights: [number, number, number][] = [
      [0, 1.771, 1.493], [0, 4.53, .923], [0, 7.079, .874],
      [1, 3.159, .793], [3, 3.197, .843], [4, 1.556, .879], [4, 3.982, 1.993],
      [5, 7.314, .523], [6, 1.986, .859], [7, 8.211, 2.279],
      [8, 4.563, .725], [8, 6.746, 1.691], [9, 1.855, 1.131], [10, 8.975, 1.062],
      [11, 1.653, .726], [12, 6.934, 1.939], [13, 2.238, 1.226],
      [15, 1.438, .867], [16, 1.543, 1.292], [16, 4.376, 1.529],
      [17, 8.563, 1.988], [18, 8.127, .811],
    ];
    for (const [j, [i, u, width]] of lights.entries()) {
      const { f } = edges[i];
      for (let row = i >= 8 && i <= 10 ? 2 : 0; row < 22; row++) {
        const service = i === 5 || i === 18;
        const y = level(row) + (service ? 1.121 : .652);
        light(f, u, width, y, width < 1 ? 1.424 : 1.819, room(row, 61 + j));
      }
    }

    // Paired bay sills are linked by small condenser shelves. The narrow
    // utility lights behind them start above the outdoor units.
    for (const [i, u] of [[5, 7.314], [10, 5.14], [18, 8.127]]) {
      const { f } = edges[i];
      for (let row = i === 10 ? 2 : 1; row < 22; row++) {
        const y = level(row);
        panel(g, f, [1.682, .15, .709], [u, y + .433, .278], trim);
        if (random(row, 110 + i) < .414) continue;
        panel(g, f, [.868, .539, .412], [u, y + .759, .312], cream);
        const l = u - .322, r = u + .169;
        face(metal, f(l, y + .583, .514), f(r, y + .583, .514),
          f(r, y + .952, .539), f(l, y + .952, .539));
      }
    }
    const south = edges[7].f;
    for (const sign of [-1, 1]) {
      panel(g, south, [.169, roof - .411, .391], [8.211 + sign * 1.436, roof / 2 + .217, .147], cream);
    }

    // Continuous glazed stair landing on the garden side, over the entry.
    const { f: stair, w } = edges[14], x = w / 2;
    for (const sign of [-1, 1]) {
      panel(g, stair, [.321, roof - 2.94, .576], [x + sign * 1.771, roof / 2 + 1.62, .215], cream);
      for (let row = 1; row < 22; row++) {
        const y = level(row);
        light(stair, x + sign * .806, 1.525, y + .116, 2.539, row % 3 === 0 ? drape : jade, .168);
        light(stair, x + sign * 3.113, 1.358, y + .531, 1.853, room(row, 94 + sign));
      }
    }
    panel(g, stair, [4.418, 2.979, .238], [x, 1.336, .08], metal);
    for (const sign of [-1, 1]) {
      panel(g, stair, [1.976, 2.387, .189], [x + sign * 1.068, 1.307, .183], lamp);
      panel(g, stair, [.261, 3.329, .254], [x + sign * 2.351, 1.245, 1.827], cream);
    }
    panel(g, stair, [5.845, .265, 2.442], [x, 2.976, 1.174], trim);
    panel(g, stair, [5.62, .522, 2.226], [x, -.201, 1.054], slate);
    panel(g, stair, [6.015, .361, .614], [x, -.255, 2.447], clay);
    panel(g, stair, [6.302, .179, .551], [x, -.329, 2.714], clay);

    // The roof is read in silhouette. Two slatted caps step diagonally
    // across the wings. Their curved side beams bear on the lift rooms.
    function trellis(f: Face, u: number, back: number, half: number) {
      const crest = (a: number) => 65.296 + .704 * Math.sin(a * Math.PI / (2 * half)) ** 2;
      panel(g, f, [6.658, 2.488, 5.022], [u, roof + 1.152, back], cream);
      panel(g, f, [6.856, .194, 5.308], [u, roof + 2.418, back], trim);
      for (const sign of [-1, 1]) {
        for (let k = 0; k < 4; k++) {
          panel(g, f, [3.61, .12, .146], [u, roof + .845 + k * .24, back + sign * 2.531], metal);
        }
        for (const a of [-.7, .7]) {
          panel(g, f, [.303, 3.058, .369], [u + half * a, roof + 1.419, back + sign * 2.537], cream);
        }
        const p = (a: number, high: boolean, out: boolean) =>
          f(u + a, crest(a) - (high ? 0 : .417), back + sign * 2.541 + (out ? .19 : -.19));
        for (let k = 0; k < 12; k++) {
          const a = (k / 6 - 1) * half, b = ((k + 1) / 6 - 1) * half;
          face(trim, p(a, false, true), p(b, false, true), p(b, true, true), p(a, true, true));
          face(trim, p(b, false, false), p(a, false, false), p(a, true, false), p(b, true, false));
          face(trim, p(a, true, true), p(b, true, true), p(b, true, false), p(a, true, false));
          face(cream, p(a, false, false), p(b, false, false), p(b, false, true), p(a, false, true));
        }
        for (const a of [-half, half]) {
          const reverse = a > 0;
          face(trim, p(a, false, reverse), p(a, false, !reverse), p(a, true, !reverse), p(a, true, reverse));
        }
      }
      for (let j = -6; j <= 6; j++) {
        const a = half * j / 6.21;
        panel(g, f, [.214, .257, 5.212], [u + a, crest(a) - .201, back], trim);
      }
    }
    trellis(edges[7].f, 8.091, -8.154, 8.476);
    trellis(edges[18].f, 9.24, -5.036, 8.995);

    for (const [m, { xyz, uv }] of batches) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geometry.computeVertexNormals();
      g.add(geometry, m);
    }
    return group();
  },
};
