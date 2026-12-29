import * as THREE from 'three';
import { between, block, length, localFace, onFace, panel, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// North bank at the Yangsi lock. The 20 April 2026 photo shows the six
// remaining sign characters, the enclosed link and the projecting gallery.
// https://export.shobserver.com/baijiahao/html/1099807.html
// https://images.shobserver.com/img/2026/04/20/l_CB20260420202004748018.jpg
// DLR's older north-facing aerial shows the two wings and west stair head.
// https://www.dlrgroup.com/work/huili-international-school-ch/
// The two footprints and roof breaks were checked against Esri imagery.
// https://livingatlas.arcgis.com/wayback/#mapCenter=121.47400%2C31.1650%2C19
// Rear openings, floor heights, roof pitch and lights are approximations.
const main = 862247246, annex = 862247247;

export const bankZ03: ShanghaiSite = {
  key: 'bankZ03',
  ways: [main, annex],
  build(lots, material) {
    const { g, outline, group, finish } = block('Houtan air rescue buildings', [-2388, 9846], lots, material);
    const ivory = exteriorFinish(finish('weathered facade panels', 0xded7c7, .034, .81, .101), 'cladding');
    const white = finish('painted aluminium and render', 0xeeeae0, .225, .54, .106);
    const planting = bedding(finish('riverbank planting', 0x618346, .021, .91, .018));
    const slate = finish('graphite folded metal', 0x51565c, .364, .526, .045);
    const dark = finish('shaded interiors', 0x24323c, .149, .622, .021);
    const glass = architecturalGlass(finish('river reflections', 0x7595a7, .17, .135, .008));
    const red = finish('red channel letters', 0xb3483e, .24, .56, .278);
    const amber = finish('warm entrance lighting', 0xffc384, .047, .562, .691);
    const silver = finish('occupied offices', 0xc4dce5, .036, .543, .817);
    const skin = new Members(g, ivory), trim = new Members(g, white);
    const roof = new Members(g, slate), recess = new Members(g, dark), panes = new Members(g, glass);
    const lamps = new Members(g, amber), cool = new Members(g, silver);
    const grade = -.55;
    const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, m: THREE.Material) =>
      panel(g, f, [w, h, d], [x, y, z], m);
    const fill = (m: Members, f: Face, left: number, right: number, low: number, high: number, z = 0) => {
      if (right - left < .001 || high - low < .001) return;
      m.quad(f(right, low, z), f(right, high, z), f(left, high, z), f(left, low, z));
    };
    function plot(way: number) {
      const ring = outline(way);
      const angle = Math.atan2(ring[2][1] - ring[1][1], ring[2][0] - ring[1][0]);
      const w = length(ring[1], ring[2]), d = length(ring[0], ring[1]);
      const plan = localFace(...between(ring[0], ring[2], .5), angle);
      const front: Face = (x, y, z = 0) => plan(x, y, z + d / 2);
      const rear: Face = (x, y, z = 0) => plan(-x, y, -z - d / 2);
      const side = (sign: number): Face => (x, y, z = 0) => plan(sign * (w / 2 + z), y, -sign * x);
      return { w, d, plan, front, rear, side };
    }
    const hall = plot(main);
    type WindowType = 'office' | 'hall' | 'wide' | 'door' | 'link';
    // The wall stops at each opening. Glass is set in front of a deeper
    // backing so the sash, interior and side returns separate at oblique views.
    function light(f: Face, l: number, r: number, b: number, t: number, seed: number,
      kind: WindowType, wall: Members, z = 0) {
      const deep = z - (kind === 'hall' ? .64 : .36), face = z - .108;
      const door = kind === 'door', tall = kind === 'hall';
      const room = door || seed % 19 < 2 ? lamps : seed % 13 < 2 ? cool : recess;
      fill(room, f, l, r, b, t, deep);
      wall.quad(f(l, b, deep), f(l, t, deep), f(l, t, z), f(l, b, z));
      wall.quad(f(r, b, z), f(r, t, z), f(r, t, deep), f(r, b, deep));
      roof.quad(f(l, t, deep), f(r, t, deep), f(r, t, z), f(l, t, z));
      trim.quad(f(l, b, z), f(r, b, z), f(r, b, deep), f(l, b, deep));
      if (!door && (seed % 5 === 1 || (tall && seed % 9 < 4))) {
        const blind = (t - b) * (.22 + .155 * (seed % 5));
        fill(seed % 3 === 0 ? trim : skin, f, l, r, t - blind, t, deep + .088);
        fill(roof, f, l, r, t - blind, t - blind + .049, deep + .106);
      }
      fill(panes, f, l, r, b, t, face);
      const n = kind === 'wide' || kind === 'office' ? 3 : 2;
      for (let i = 0; i <= n; i++) {
        const x = l + .034 + (r - l - .068) * i / n;
        fill(trim, f, x - .034, x + .034, b, t, face + .043);
      }
      const lines = tall ? [.014, .398, .717, .989] : door ? [.024, .768, .989] : [.019, .784, .979];
      for (const v of lines) {
        const y = b + (t - b) * v;
        fill(trim, f, l, r, y - .035, y + .035, face + .052);
      }
      if (door) for (const s of [-1, 1]) {
        const x = (l + r) / 2 + s * .144;
        roof.strut(f(x, b + .76, z + .018), f(x, b + 1.44, z + .018), .045);
      }
    }
    function course(f: Face, l: number, r: number, low: number, high: number, b: number, t: number,
      n: number, w: number, seed: number, kind: WindowType = 'office', wall = skin, door = -1) {
      const pitch = (r - l) / n;
      fill(wall, f, l, r, t, high);
      let from = l;
      for (let i = 0; i < n; i++) {
        const x = l + (i + .5) * pitch;
        const start = i === door ? .061 : b;
        const a = x - w / 2, c = x + w / 2;
        fill(wall, f, from, a, low, t);
        fill(wall, f, a, c, low, start);
        light(f, a, c, start, t, seed + i * 7, i === door ? 'door' : kind, wall);
        from = c;
      }
      fill(wall, f, from, r, low, t);
    }
    function landing(f: Face, x: number, w: number, h: number, d: number) {
      const rise = .141;
      for (let i = 0; i < 3; i++) {
        const top = .061 - rise * i;
        box(f, x, (top + grade) / 2, .59 + i * .385, w + .62 * i, top - grade, 1.18 - i * .383, ivory);
      }
      box(f, x, h, d / 2, w + .48, .167, d, slate);
      box(f, x, h - .091, d / 2, w + .31, .09, d - .09, white);
      for (const s of [-1, 1]) {
        const u = x + s * w * .43;
        trim.strut(f(u, h + .09, d * .8), f(u, h + .885, .014), .049);
        box(f, x + s * w * .29, h - .155, d * .76, .57, .047, .128, amber);
      }
    }
    // Shallow gable over the high hall. Its crown just clears the south
    // fascia. The end blocks have separate flat terraces and raised copings.
    function folded(f: Face, x: number, w: number, d: number, y: number, rise: number) {
      const pitch = Math.atan2(rise, d / 2), run = Math.hypot(d / 2, rise);
      for (const s of [-1, 1]) {
        const plane = new THREE.BoxGeometry(w, .145, run + .042);
        onFace(g, f, plane.rotateX(s * pitch).translate(x, y + rise / 2, s * d / 4), slate);
        for (let j = 1; j < w / .705; j++) {
          const u = x - w / 2 + j * .705;
          recess.quad(f(u + s * .02, y + .079, s * d / 2), f(u + s * .02, y + rise + .079),
            f(u - s * .02, y + rise + .079), f(u - s * .02, y + .079, s * d / 2));
        }
      }
      box(f, x, y + rise + .088, 0, w + .048, .076, .245, slate);
    }
    // Draw the actual six-character 2026 sign. Two characters are absent
    // from the shared city font. Each polyline is one raised painted stroke.
    function sign(f: Face, x: number, y: number) {
      const text = [
        // 金
        [[5,10,3,7.8,.3,6.5],[5,10,7.2,7.9,9.7,6.5],[2,6.65,8,6.65],[5,6.6,5,.65],[.9,4.56,9.1,4.56],
          [1.64,3.6,2.8,1.8],[8.45,3.7,7.12,1.8],[.42,.68,9.58,.68]],
        // 汇
        [[.66,9.29,2.34,8.01],[.25,6.4,2.02,5.19],[.73,.5,2.5,3.85],[3.72,9.02,9.61,9.02],[3.72,9,3.72,.87,9.65,.87]],
        // 航
        [[2.6,9.8,1.95,8.33],[1.08,8.3,1.08,2.25,.49,.42],[1.08,8.3,4.04,8.3,4.04,.65,2.96,.49],
          [2.09,7.34,2.89,6.09],[.2,4.95,4.71,5.33],[2.09,4.15,2.92,2.76],[6.4,9.64,7.29,8.04],
          [4.88,7.72,9.68,7.72],[4.92,.52,5.78,1.77,5.78,5.81,8.22,5.81,8.22,.82,9.52,.82,9.66,2.22]],
        // 空
        [[4.43,9.81,5.33,8.34],[.74,6.74,.74,8.23,9.24,8.23,9.24,6.74],[3.61,7.26,.94,5.31],
          [6.22,7.29,8.99,5.35],[1.63,4.3,8.39,4.3],[5,4.3,5,.67],[.56,.67,9.47,.67]],
        // 救
        [[.38,7.48,5.2,7.48],[2.89,9.68,2.89,.66,1.77,.59],[3.93,9.58,4.88,8.55],[.44,6.13,1.62,4.48],
          [5.06,6.03,3.21,4.41,5.22,2.36],[.33,1.66,2.66,3.9],[6.84,9.7,6.1,7.04,5.25,5.72],[6.2,7.06,9.79,7.06],
          [8.84,7.01,8.04,3.9,6.72,1.83,4.92,.41],[6.11,6.37,6.91,3.82,8.06,1.91,9.62,.47]],
        // 援
        [[.26,7,3.35,7],[1.87,9.76,1.87,.6,.63,.55],[.24,3.72,3.4,5.04],[3.83,8.87,9.35,9.53],
          [4.08,7.97,4.71,6.79],[6.11,8.17,6.61,6.93],[8.93,8.36,8.05,6.8],[3.8,6.3,9.27,6.3],[3.53,4.91,9.68,4.91],
          [5.9,6.34,5.12,3.5,3.21,.74],[5.26,3.49,8.91,3.49,7.31,1.6,5.03,.38],[5.71,3.26,7.24,1.45,9.57,.51]],
      ];
      text.forEach((letter, i) => letter.forEach((line, j) => {
        for (let k = 2; k < line.length; k += 2) {
          const a = line[k - 2], b = line[k - 1], dx = line[k] - a, dy = line[k + 1] - b;
          const segment = new THREE.BoxGeometry(.141 * Math.hypot(dx, dy) + .071, .115, .117);
          // Omit the back of each stroke embedded against the fascia.
          segment.setIndex(Array.from(segment.index!.array.slice(0, -6)));
          segment.rotateZ(Math.atan2(dy, dx)).translate(x + (i - 2.5) * 1.715 + (a + dx / 2 - 5) * .141,
            y + (b + dy / 2 - 5) * .141, .0465 + .00073 * j + .00023 * k);
          onFace(g, f, segment, red);
        }
      }));
    }

    function rescueHall() {
      const { plan, front, rear, side, w, d } = hall;
      const half = w / 2, end = d / 2;
      const left = -half + 5.68, right = left + 30.4, mid = (left + right) / 2;
      const sill = 4.17, crown = 10.43, eastRoof = 8.88;
      // The podium turns the corner under a pair of narrow west windows.
      box(plan, 0, (grade - .098) / 2, 0, w + .15, -.098 - grade, d + .15, slate);
      const core = eastRoof - .913;
      box(plan, 0, (grade + core) / 2, 0, w - 1.5, core - grade, d - 1.5, dark);
      course(front, -half, left, -.098, sill, .83, 3.39, 1, 3.36, 91, 'wide');
      course(front, left, right, -.098, sill, .77, 3.47, 6, 3.58, 170, 'wide', skin, 4);
      course(front, right, half, -.098, sill, .87, 3.38, 5, 2.74, 237, 'wide');
      course(front, -half, left, sill, crown, 5.16, 7.24, 2, 1.28, 261, 'link');
      course(front, left, right, sill, crown, 5.02, 8.47, 15, 1.836, 358, 'hall');
      course(front, right, half, sill, eastRoof, 5.27, 7.58, 5, 2.69, 421, 'wide');
      box(front, left - 2.84, 7.95, .009, 3.92, .103, .203, ivory);
      box(front, right + (half - right) / 2, 7.91, .048, half - right, .157, .152, white);
      for (let i = 0; i <= 15; i++) {
        const u = left + i * (right - left) / 15;
        box(front, u, 6.564, .112, .214, 3.976, .278, ivory);
        fill(trim, front, u - .079, u + .079, 4.614, 8.532, .254);
      }
      for (const u of [left - .21, right + .21]) {
        box(front, u, 7.324, .079, .386, 6.29, .236, ivory);
      }
      // The sign sits slightly right of centre, where the old prefix ended.
      sign(front, mid + 1.967, 9.445);
      landing(front, left + 4.5 * (right - left) / 6, 11.68, 3.751, 2.03);
      box(front, left - 2.84, 4.081, .49, 5.76, .117, 1.054, slate);
      box(front, mid, 4.201, .097, 30.42, .179, .236, ivory);
      box(front, (right + half) / 2, sill, .095, half - right, .145, .223, ivory);
      for (let i = 0; i < 2; i++) {
        const base = i * sill, high = i ? eastRoof : sill;
        course(rear, -half, -right, i ? sill : -.098, high, base + 1.16, base + 3.35, 6, 2.218, 64 * i + 14);
        course(rear, -right, -left, i ? sill : -.098, i ? crown : sill, base + .88, base + 3.57,
          8, 2.493, 57 * i + 242, 'wide', skin, i ? -1 : 4);
        course(rear, -left, half, i ? sill : -.098, i ? crown : sill, base + 1.247, base + 3.28, 2, 1.274, 31 * i + 81, 'link');
        course(side(1), -end, end, i ? sill : -.098, high, base + .974, base + 3.25, 3, 2.18, 22 + 42 * i);
        fill(skin, side(-1), -end, end, i ? sill : -.098, i ? crown : sill);
      }
      landing(rear, -right + 4.5 * (right - left) / 8, 5.62, 3.864, 2.41);
      // Recessed roof edges, folded seams and parapets on the two low wings.
      folded(plan, mid, right - left, d, crown - .31, .68);
      for (const [l, r, h] of [[-half, left, crown], [right, half, eastRoof]]) {
        box(plan, (l + r) / 2, h - .614, 0, r - l, .166, d - .024, ivory);
        for (const s of [-1, 1]) {
          box(plan, (l + r) / 2, h - .239, s * (end - .114), r - l, .517, .219, ivory);
          box(plan, s === -1 ? l + .103 : r - .103, h - .235, 0, .201, .586, d - .35, ivory);
        }
      }
      for (const x of [left, right]) {
        box(plan, x, crown - 1.179, 0, .172, 2.373, d - .007, ivory);
        box(plan, x, crown - .134, 0, .215, .359, d + .024, white);
      }
      box(plan, left - 2.781, 9.091, 0, 5.5, 1.286, d - .57, ivory);
      // Taller stair cap set behind the east edge of the sign.
      const stair = right + 2.11;
      box(plan, stair, 9.814, -end + 2.442, 4.383, 3.096, 4.294, ivory);
      box(plan, stair, 11.396, -end + 2.442, 4.604, .187, 4.486, slate);
      box(plan, right + 10.553, 8.517, -1.238, 10.659, .527, 5.026, ivory);
      box(plan, right + 10.553, 8.818, -1.238, 10.914, .107, 5.204, slate);
      for (let j = 0; j < 14; j++) {
        const x = right + 5.653 + .75 * j;
        trim.quad(plan(x + .027, 8.903, 1.3), plan(x + .027, 8.903, -3.792),
          plan(x - .027, 8.903, -3.792), plan(x - .027, 8.903, 1.3));
      }
      for (const f of [front, rear]) {
        for (const s of [-1, 1]) {
          const x = (half - .27) * s, h = (f === front ? s : -s) === 1 ? eastRoof : crown;
          trim.strut(f(x, -.188, .144), f(x, h, .144), .128, 7);
          for (const y of [.49, 4.416, 8.114]) box(f, x, y, .121, .192, .075, .203, slate);
        }
      }
    }

    // Third-storey enclosed gallery: eight structural spans across the
    // middle eight of fourteen office bays. Keep the returns transparent.
    function gallery(f: Face, width: number) {
      const bay = width / 8, half = width / 2;
      const low = 6.998, high = 10.194, run = 1.751;
      box(f, 0, low, run / 2, width + .32, .279, run + .15, ivory);
      box(f, 0, high, run / 2, width + .39, .262, run + .212, slate);
      box(f, 0, high + .202, run / 2, width + .33, .168, run + .147, ivory);
      for (let i = 0; i <= 8; i++) {
        const x = -half + bay * i;
        trim.strut(f(x, low, run), f(x, high, run), .194);
        box(f, x, low - .206, run * .48, .298, .234, run * 1.008, ivory);
        trim.strut(f(x, low - .78, .005), f(x, low - .172, 1.189), .118);
        if (i === 8) continue;
        const l = x + .091, r = x + bay - .091;
        fill(panes, f, l, r, low + .113, high - .092, run - .094);
        for (const u of [l + .536, r - .536]) {
          trim.strut(f(u, low + .107, run - .046), f(u, high - .107, run - .046), .097);
        }
        for (const h of [low + .246, low + 1.208, high - .316]) {
          fill(trim, f, l, r, h - .049, h + .049, run + .023);
        }
        if (i === 3 || i === 5) box(f, x + bay / 2, high - .178, .694, 1.26, .094, .184, silver);
        if (i % 3 === 0) {
          const louvre = i === 3 ? .924 : 1.48;
          fill(skin, f, l, r, high - louvre, high - .121, run - .211);
          fill(roof, f, l, r, high - louvre, high - louvre + .061, run - .205);
        }
      }
      for (const s of [-1, 1]) {
        const edge: Face = (u, y, z = 0) => f(s * (half + z), y, run * .5 - s * u);
        fill(panes, edge, -run / 2, run / 2, low + .124, high - .113, -.053);
        for (const h of [low + .246, low + 1.208, high - .316]) fill(trim, edge, -run / 2, run / 2, h - .049, h + .049);
        trim.strut(edge(0, low + .088, -.022), edge(0, high - .088, -.022), .098);
      }
    }

    function officeBlock() {
      const office = plot(annex);
      const { w, d, plan, front, rear, side } = office;
      const half = w / 2, end = d / 2, bay = w / 14, pitch = 3.417, parapet = 14.606;
      box(plan, 0, (grade - .066) / 2, 0, w + .108, -.066 - grade, d + .122, slate);
      box(plan, 0, 6.61, 0, w - .881, 13.39, d - .889, dark);
      for (let i = 0; i < 4; i++) {
        const base = i * pitch, low = i === 0 ? -.066 : base, high = i === 3 ? parapet : base + pitch;
        const b = base + .825, t = base + 2.674;
        course(front, -half, half, low, high, b, t, 14, 1.994, 34 * i + 73);
        course(rear, -half, half, low, high, b, t, 14, 2.013, 48 * i + 23, 'office', skin, i === 0 ? 6 : -1);
        course(side(-1), -end, end, low, high, b, t, 2, 1.909, 31 * i + 17);
        if (i < 2) fill(skin, side(1), -end, end, low, high);
        else course(side(1), -end, end, low, high, b, t, 2, 1.89, 51 * i + 179);
        for (const f of [front, rear]) {
          const y = base + .672;
          fill(roof, f, -half, half, y, y + .046, .007);
          for (let j = 0; j < 14; j++) {
            const x = (j - 6.5) * bay;
            trim.quad(f(x - 1.07, b, .109), f(x + 1.07, b, .109), f(x + 1.07, b, .003), f(x - 1.07, b, .003));
            fill(trim, f, x - 1.07, x + 1.07, b - .071, b, .109);
          }
        }
      }
      gallery(front, bay * 8);
      landing(rear, -bay / 2, 4.7, 3.015, 1.89);
      for (const x of [-4 * bay, 0, 4 * bay]) {
        const bottom = x === 0 ? 10.445 : .027;
        box(front, x, (bottom + parapet) / 2, .088, .216, parapet - bottom + .044, .259, ivory);
        trim.strut(front(x + .192, bottom, .157), front(x + .192, parapet, .157), .091, 6);
      }
      for (const x of [-half + .246, -2 * bay, 3 * bay, half - .27]) {
        trim.strut(rear(x, -.082, .123), rear(x, parapet, .123), .115, 6);
        for (let i = 0; i < 4; i++) box(rear, x, i * pitch + .642, .097, .199, .065, .204, slate);
      }
      box(plan, 0, 13.792, 0, w - .027, .228, d - .031, ivory);
      for (const s of [-1, 1]) {
        box(plan, 0, 14.264, s * (end - .124), w - .036, .705, .222, ivory);
        box(plan, 0, parapet + .034, s * (end - .118), w + .12, .083, .318, white);
        box(plan, s * (half - .119), 14.26, 0, .205, .71, d - .446, ivory);
        box(plan, s * (half - .115), parapet + .034, 0, .304, .083, d - .564, white);
      }
      const head = -half + 4.71;
      box(plan, head, 15.572, -1.034, 5.963, 3.436, 7.862, ivory);
      box(plan, head, 17.303, -1.034, 6.128, .142, 8.069, slate);
      box(plan, head - .923, 15.448, 2.914, .77, 1.941, .06, dark);
      box(plan, head - .923, 15.448, 2.969, .126, 1.982, .082, white);
      box(plan, head + 3.013, 15.124, -.631, .109, 2.388, 1.292, slate);
      for (let i = 0; i < 9; i++) {
        const h = 15.438 + i * .077;
        recess.strut(plan(head + 3.091, h, -1.189), plan(head + 3.091, h, -.073), .046);
      }
      const mast = half - 4.8;
      box(plan, mast, 14.129, -3.406, .53, .495, .547, ivory);
      roof.strut(plan(mast, 14.32, -3.406), plan(mast, 16.742, -3.406), .103, 6);
      roof.strut(plan(mast, 16.44, -3.406), plan(mast, 18.391, -3.406), .041, 5);
      for (const s of [-1, 1]) {
        roof.strut(plan(mast, 16.388, -3.406), plan(mast + 1.66 * s, 13.907, -2.309), .025);
      }
      return office;
    }

    // The 2026 view shows a six-window link replacing the older low canopy.
    // Bind its west end to the office wall and its east end to the high hall.
    function link(office: ReturnType<typeof plot>) {
      const a = office.plan(office.w / 2, 0), b = hall.plan(-hall.w / 2, 0);
      const w = Math.hypot(b[0] - a[0], b[2] - a[2]) + .264, half = w / 2;
      const plan = localFace((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, Math.atan2(b[2] - a[2], b[0] - a[0]));
      const end = 4.95, height = 8.706;
      const front: Face = (u, y, z = 0) => plan(u, y, end + z);
      const rear: Face = (u, y, z = 0) => plan(-u, y, -end - z);
      box(plan, 0, (grade - .126) / 2, 0, w, -.126 - grade, end * 2 + .182, slate);
      box(plan, 0, 4.148, 0, w, 8.534, 2 * end - .99, dark);
      course(front, -half, half, -.126, 3.94, 1.389, 3.014, 6, 1.651, 93, 'link', trim);
      course(front, -half, half, 3.94, height, 5.768, 7.454, 6, 1.597, 115, 'link', trim);
      course(rear, -half, half, -.126, 3.94, .88, 3.29, 6, 2.318, 382, 'wide', trim, 2);
      course(rear, -half, half, 3.94, height, 5.53, 7.416, 6, 1.714, 71, 'link', trim);
      landing(rear, -w / 12, 4.37, 3.552, 1.896);
      folded(plan, 0, w, 2 * end + .523, height - .071, .694);
      for (const f of [front, rear]) {
        box(f, 0, height - .124, .168, w + .012, .189, .358, slate);
        for (const s of [-1, 1]) trim.strut(f(s * (half - .392), -.153, .184), f(s * (half - .392), height, .184), .114, 6);
      }
    }
    // Paving stays within the narrow strip of land above the lock. The
    // lawn stops short of the mapped water and the west service lane.
    function grounds() {
      const { plan } = hall;
      const pad = (x: number, z: number, w: number, d: number, top: number, m: Members) => {
        const l = x - w / 2, r = x + w / 2, a = z - d / 2, b = z + d / 2;
        m.quad(plan(r, top, b), plan(r, top, a), plan(l, top, a), plan(l, top, b));
      };
      box(plan, -38.69, (grade - .233) / 2, -2.64, 141.26, -.233 - grade, 41.48, planting);
      pad(-38.77, 7.714, 140.8, 5.208, -.196, skin);
      pad(-38.79, -7.754, 140.83, 5.618, -.192, skin);
      pad(-60.97, -14.13, 72.59, 7.241, -.198, skin);
      pad(-48.06, -20.109, 97.746, 5.681, -.155, roof);
      pad(-71.52, -14.23, 32.42, 5.133, -.142, roof);
      for (let i = 0; i <= 12; i++) {
        const x = -87.55 + 2.668 * i;
        trim.quad(plan(x + .041, -.129, -11.8), plan(x + .041, -.129, -16.63),
          plan(x - .041, -.129, -16.63), plan(x - .041, -.129, -11.8));
      }
      const shrub = (x: number, y: number, z: number, w: number, h: number) => {
        const crown = new THREE.IcosahedronGeometry(1).rotateY(x * .52).scale(w, h, w * .81);
        onFace(g, plan, crown.translate(x, y, z), planting);
      };
      for (let i = 0; i < 16; i++) {
        const x = -103.55 + i * 8.48 + 1.63 * Math.sin(1.55 * i);
        const z = 13.065 + Math.sin(.98 * i) * 1.17;
        const h = 1.235 + Math.cos(i) * .288;
        shrub(x, .546, z, h * 1.24, .798 * h);
      }
      for (const [x, z, h] of [[-99, -17, 6.98], [-45.67, -14.06, 5.37],
        [-14.42, -14.23, 6.869], [7.38, -14.02, 7.56], [26.73, -15.4, 6.71],
        [-68.84, 15.1, 5.28], [-38.52, 14.33, 4.72], [17.42, 14.47, 4.12]]) {
        recess.strut(plan(x, -.271, z), plan(x - .24, .64 * h, z), .226, 5);
        shrub(x, .618 * h, z, .377 * h, .399 * h);
        shrub(x - .173 * h, .769 * h, z + .57, .262 * h, .294 * h);
      }
    }
    grounds();
    rescueHall();
    link(officeBlock());
    for (const m of [skin, trim, roof, recess, panes, lamps, cool]) m.flush();
    return group();
  },
};
