import * as THREE from 'three';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { between, block, front, length, panel, scaled, sides, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import { sheet } from './space-shanghai-residential';

// Baowu Tower 1. The mapped 24-storey shaft sits entirely inside the
// T-shaped base. Split along their shared northern edge, retaining both axes.
// SIADR, facade close-up and views 6, 10, 12, plus actual entrance photos:
// https://www.siadr.com/projectdetails/5da80e7de4d1cc023d2cc690/
// https://www.quanhuaoffice.com/office/1093.html
// 120 m per Shanghai BIM report. Bay pitch, recesses and garden estimated.
// https://www.shgbc.org/Attach/Attaches/201706/201706010318173791.pdf#page=82
export const bankH10: ShanghaiSite = {
  key: 'bankH10',
  ways: [594098948, 524011553],
  build(lots, material) {
    const { g, outline, finish, group } = block('Baowu Tower 1', [-1606, 7588], lots, material);
    const tower = outline(594098948);
    const base = outline(524011553);
    const wing = [base[0], base[2], base[3], tower[1], tower[0], base[8]];
    const stone = exteriorFinish(finish('pale granite', 0xd2d1cb, .095, .565, .086), 'cladding');
    const silver = finish('stainless brise soleil', 0xacb8be, .62, .315, .064);
    const joint = finish('window reveals', 0x394854, .43, .399, .035);
    const lights = finish('recessed lights', 0xffdea1, .16, .33, 1.44);
    const garden = finish('terrace planting', 0x718556, .04, .88, .02);
    const ceiling = finish('oak soffit', 0xb89c79, .12, .54, .235);
    const glass = new Members(g, curtain(finish('office glass', 0x75919e, .459, .183, .002), 'laminate'));
    const hall = new Members(g, curtain(finish('hall glazing', 0xa3a89f, .32, .198, .003), 'entrance'));
    const clear = new Members(g, architecturalGlass(finish('lobby screen', 0x9dbcc4, .4, .158)));
    const blades = new Members(g, silver);
    const hoods = new Members(g, joint);
    const granite = new Members(g, stone);
    const grade = .21;
    const lobby = 7.45, pitch = 4.66, sky = lobby + pitch * 21, roof = 115.25;
    const wingTop = lobby + pitch * 4;
    g.extrude({ points: base }, -.54, grade + .54, stone);

    // One deep reveal and one projecting perforated blade per opening.
    // The plates share their top edges with the slim projecting sun hoods.
    function sill(f: Face, l: number, r: number, y: number) {
      const lo = y - .565, hi = y + .565;
      sheet(granite, f, lo, hi, l, r, .155);
      granite.quad(f(l, hi, -.21), f(l, hi, .155), f(r, hi, .155), f(r, hi, -.21));
      granite.quad(f(r, lo, -.21), f(r, lo, .155), f(l, lo, .155), f(l, lo, -.21));
    }
    function grid(f: Face, x0: number, x1: number, low: number, rows: number, count: number, start: number, podium = false) {
      const top = low + rows * pitch;
      const w = (x1 - x0) / count;
      sheet(glass, f, low, top, x0, x1, -.172, start, 0, start + count, rows);
      for (let j = 0; j <= count; j++) {
        const u = x0 + w * j;
        const l = u - .197 * w, r = u + .197 * w;
        sheet(granite, f, low, top, l, r, .132);
        granite.quad(f(r, low, -.192), f(r, top, -.192), f(r, top, .132), f(r, low, .132));
        granite.quad(f(l, low, .132), f(l, top, .132), f(l, top, -.192), f(l, low, -.192));
        if (j === count) continue;
        const a = u + .197 * w, b = u + .803 * w;
        for (let r = 0; r < rows; r++) {
          const y = low + r * pitch + .61, h = y + 3.47;
          const p = f(b, y, .095), q = f(b, h, .095);
          const s = f(b - .036, h, .763), t = f(b - .036, y, .763);
          blades.quad(p, q, s, t);
          blades.quad(t, s, f(b + .064, h, .095), f(b + .064, y, .095));
          hoods.quad(f(a, h, -.17), f(a, h - .13, .394), f(b, h - .13, .394), f(b, h, -.17));
        }
      }
      for (let i = podium ? 1 : 0; i <= (podium ? rows - 1 : rows); i++)
        sill(f, x0 - .197 * w, x1 + .197 * w, low + pitch * i);
    }

    // At street level the granite screen lifts off the glass, exposing
    // freestanding cylindrical columns, the warm ceiling and the inner wall.
    function ground(f: Face, w: number, entry: boolean) {
      const n = Math.max(2, Math.round(w / 3.13));
      sheet(hall, f, grade, lobby, -w / 2, w / 2, -1.51, 37, 3, 37 + n, 5);
      sheet(clear, f, grade, lobby, -w / 2, w / 2, -.31);
      panel(g, f, [w, .32, 2.06], [0, lobby - .43, -.89], ceiling);
      panel(g, f, [w, .084, .123], [0, lobby - .61, -.23], lights);
      for (let j = 0; j <= n; j++) {
        const x = w * (j / n - .5);
        if (j % 3 === 0 && j < n) {
          g.add(new THREE.CylinderGeometry(.345, .345, lobby - grade, 10, 1, true), silver, f(x, (lobby + grade) / 2, -.91));
        }
        blades.strut(f(x, grade, -.29), f(x, lobby, -.29), .109);
      }
      if (!entry) return;
      panel(g, f, [17.1, .24, 4.26], [0, 4.36, 1.75], silver);
      panel(g, f, [16.73, .085, 3.95], [0, 4.214, 1.78], ceiling);
      for (let j = -4; j <= 4; j++) {
        const x = j * 1.894;
        blades.strut(f(x, 6.63, .04), f(x, 4.48, 3.47), .068, 6);
        panel(g, f, [1.21, .041, .086], [x, 4.162, 3.4], lights);
        if (Math.abs(j) <= 2) {
          panel(g, f, [.13, 3.9, .214], [x, 2.15, -.124], silver);
          panel(g, f, [.059, .893, .109], [x + .23, 1.46, .04], silver);
        }
      }
      for (let i = 0; i < 3; i++) {
        const h = .63 + .077 * i;
        panel(g, f, [16.86, h, 4.44 - .43 * i], [0, -.54 + .5 * h, 1.85 - .215 * i], stone);
      }
    }

    sides(tower, (a, b, side, w) => {
      const f = front(a, b);
      const half = w / 2 - 1.7;
      const north = side === 0;
      const n = side % 2 === 1 ? 16 : 11;
      const low = north ? wingTop : lobby;
      if (!north) ground(f, w, side === 2);
      if (north) {
        // Deeply recessed short elevation with stacked loggias, a tall
        // shared glass hall and a bowed balcony immediately above it.
        const r = half * .415;
        grid(f, -half, -r, low, 17, 3, 2);
        grid(f, r, half, low, 17, 3, 10);
        sheet(glass, f, low, sky - 4 * pitch, -r, r, -2.45, 5, 4, 11, 17);
        sheet(hall, f, sky - 4 * pitch, sky, -r, r, -2.45, 5, 17, 12, 21);
        for (const sign of [-1, 1]) {
          panel(g, f, [.33, sky - low, 2.55], [sign * r, (sky + low) / 2, -1.19], stone);
        }
        for (let i = 0; i <= 13; i++) {
          const y = low + i * pitch;
          panel(g, f, [r * 2, .762, 2.54], [0, y, -1.185], stone);
          if (i === 13) continue;
          sheet(clear, f, y + .38, y + 1.51, -r, r, -.184);
          blades.strut(f(-r, y + 1.54, -.184), f(r, y + 1.54, -.184), .076);
        }
      } else {
        grid(f, -half, half, low, 21, n, 35 * side);
      }

      const span = half * .746;
      for (const sign of [-1, 1]) {
        const x = sign * (span + half) / 2;
        panel(g, f, [half - span, roof - sky, .54], [x, (sky + roof) / 2, -.127], stone);
        for (let i = 0; i < 2; i++) {
          const u = x + (i - .5) * (half - span) * .5;
          sheet(glass, f, sky + .65, roof - .65, u - .66, u + .66, .155, 1 + i, 21, 2 + i, 23);
        }
        panel(g, f, [.27, roof - sky, 2.72], [sign * span, (sky + roof) / 2, -1.31], silver);
      }
      const steps = north ? 14 : 1;
      const bow = (x: number) => north ? -2.63 + 2.18 * (1 - (x / span) ** 2) : -.405;
      for (let i = 0; i < steps; i++) {
        const x = span * (2 * i / steps - 1);
        const q = span * (2 * (i + 1) / steps - 1);
        hall.quad(f(q, sky, bow(q)), f(q, roof, bow(q)), f(x, roof, bow(x)), f(x, sky, bow(x)),
          (i + 1) * 16 / steps, 0, i * 16 / steps, 2);
        if (north) {
          blades.strut(f(x, sky, bow(x)), f(q, sky, bow(q)), .42, 4, 1.08);
          sheet(clear, f, sky, sky + 1.19, x, q, bow((x + q) * .5) + .28);
        }
      }
      panel(g, f, [2 * span, .115, .16], [0, roof - .285, -.244], lights);
      // Open crown. Keep real sky between the projecting granite piers.
      panel(g, f, [w - 1.58, .61, .73], [0, 119.695, -.175], stone);
      for (let i = 0; i <= n; i++) {
        panel(g, f, [1.09, 4.31, .67], [half * (2 * i / n - 1), 117.26, -.152], stone);
      }
      // A narrow curved metallic reveal turns each corner of the shaft.
      const next = tower[(side + 2) % 4];
      const p = between(b, a, 1.94 / w), q = between(b, next, 1.94 / length(b, next));
      const points: Plan = Array.from({ length: 7 }, (_, i) => {
        const t = i / 6;
        return between(between(p, b, t), between(b, q, t), t);
      });
      for (let i = 1; i < points.length; i++) {
        const [x, z] = points[i - 1], [u, v] = points[i];
        blades.quad([x, lobby, z], [x, roof, z], [u, roof, v], [u, lobby, v]);
      }
    });
    const crown = scaled(tower, .978);
    g.extrude({ points: crown }, roof - .2, .51, stone);
    const plant = front(tower[2], tower[3]);
    panel(g, plant, [20.67, 3.08, 28.63], [0, 116.83, -25.64], silver);
    for (const x of [-6.7, 0, 6.7]) {
      panel(g, plant, [5.82, 1.02, 10.63], [x, 118.76, -23.21], joint);
      for (let i = 0; i < 12; i++) panel(g, plant, [5.83, .122, .31], [x, 119.31, -28.06 + i * .88], silver);
    }

    // The low wing follows Bocheng Road. The two-storey picture window
    // wraps the north-west corner and the garden sinks into the roof.
    sides(wing, (a, b, i, w) => {
      if (i === 3) return;
      const f = front(a, b), n = Math.round(w / 3.1);
      ground(f, w, false);
      const lo = -.5 * w + .57, hi = -lo;
      grid(f, lo, hi, lobby, 1, n, 80 + 31 * i, true);
      grid(f, lo, hi, wingTop - pitch, 1, n, 153 + 31 * i, true);
      for (const y of [lobby, lobby + pitch, wingTop - pitch, wingTop]) sill(f, -w / 2, w / 2, y);
      if (i === 0 || i === 5) {
        const cut = i === 0 ? hi - 9 * (hi - lo) / n : lo + 8 * (hi - lo) / n;
        const left = i === 0 ? cut : lo;
        const right = i === 0 ? hi : cut;
        if (i === 0) grid(f, lo, cut, lobby + pitch, 2, n - 9, 237, true);
        else grid(f, cut, hi, lobby + pitch, 2, n - 8, 272, true);
        sheet(hall, f, lobby + pitch, wingTop - pitch, left, right, -.137, 12, 0, 28, 2);
        for (let j = 0; j < 16; j++) {
          const x = left + (right - left) * j / 16;
          blades.strut(f(x, lobby + pitch, -.065), f(x, wingTop - pitch, -.065), .087);
        }
        panel(g, f, [1.25, 2 * pitch, .48], [i === 0 ? hi : lo, lobby + 2 * pitch, -.038], silver);
      } else {
        grid(f, lo, hi, lobby + pitch, 2, n, 310 + 31 * i, true);
      }
      panel(g, f, [w, .87, .41], [0, wingTop + .52, -.128], stone);
    });
    const court: Plan = Array.from({ length: 36 }, (_, i) => {
      const a = 2 * Math.PI * i / 36, x = Math.cos(a);
      return [-15 + 24 * x, -38 - x * 5 + Math.sin(a) * (4.62 + 1.35 * Math.cos(3 * a)) + 1.6 * Math.sin(5 * x)];
    });
    g.extrude({ points: wing, holes: [court] }, wingTop - 2.21, 2.39, garden);
    g.extrude({ points: court }, wingTop - 2.41, .26, ceiling);
    sides(court, (a, b, _, w) => {
      const f = front(a, b);
      panel(g, f, [w + .048, .122, .153], [0, wingTop + .144, -.023], silver);
    });
    for (const x of [-32, -26, -17, -9, 3]) {
      const z = -38 - (x + 15) * .21 + Math.sin(x * .3);
      g.add(new THREE.CylinderGeometry(.094, .14, 2.38, 6), ceiling, [x, wingTop - 1, z]);
      g.add(new THREE.IcosahedronGeometry(1.71, 0).scale(.94, 1.21, 1), garden, [x, wingTop + .88, z]);
    }
    for (const batch of [glass, hall, clear, blades, hoods, granite]) batch.flush();
    return group();
  },
};
