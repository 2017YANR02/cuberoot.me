import { between, block, counterclockwise, front, panel, scaled, sides, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Crystal Plaza T5, Pingjiaqiao Road. CBRE's labelled aerial and floor
// schedule distinguish the 20 office floors of T5 from T7 to the south.
// https://f.tlcollect.com/fr2/420/31851/CRYSTAL_PLAZA_E-FLYER_20200615.pdf
// https://www.kpf.com/project/crystal-plaza
const way = 862246973;
const grade = .21, podium = 16.8, floors = 20, pitch = 4.36;
const plant = podium + floors * pitch, eave = 108.4, ridge = 119.94;
const at = ([x, z]: Point, y: number): Vec3 => [x, y, z];

export const bankE10: ShanghaiSite = {
  key: 'bankE10', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Crystal Plaza T5', [-2427, 11027], lots, material);
    const blue = new Members(g, curtain(finish('Recessed office glass', 0x284e66, .35, .18, .001), 'bluecap'));
    const sky = new Members(g, curtain(finish('Silver office glass', 0x7996a8, .32, .21, .001), 'bluecap'));
    const shop = new Members(g, curtain(finish('Retail bays', 0x496578, .31, .19, .001), 'entrance'));
    const clear = new Members(g, regentGlass(finish('Lobby glass', 0xaac6cf, .24, .19)));
    const blade = new Members(g, finish('Anodised fins', 0xc1ccd2, .48, .25, .057));
    const frame = new Members(g, finish('Window reveals', 0x283b48, .37, .35, .032));
    const stone = new Members(g, finish('Pale stone', 0xe2e0d9, .069, .54, .145));
    const light = new Members(g, finish('Warm soffit lights', 0xffe6ba, .05, .33, 1.1));
    const sedum = finish('Roof planting', 0x637a3d, .016, .92, .025);

    // Choose the northern edge from the map, independently of the initial
    // OSM vertex. The long axis of the pitched roof runs NE to SW.
    const ring = counterclockwise(outline(way));
    const north = ring.findIndex(p => p[1] === Math.min(...ring.map(v => v[1])));
    const plan = ring.slice(north).concat(ring.slice(0, north));
    const crown = plan.map((p, i) => between([0, 0], p, i % 2 ? 1.161 : 1.045));
    const height = (i: number) => i % 2 ? ridge : eave;
    const edge = (i: number, y: number) => between(plan[i], crown[i], (y - podium) / (height(i) - podium));

    // Each facade has a narrow low corner and a projecting high one.
    // Slice both triangular planes together at each slab. Continuous UVs
    // keep the floor lights level where the two curtain systems meet.
    sides(plan, (a, b, i, width) => {
      const j = (i + 1) % 4, reverse = i % 2 === 1;
      const lo = reverse ? j : i, hi = reverse ? i : j;
      const bays = Math.round(width / 1.46);
      const split = (q: number) => between(plan[lo], crown[hi], q);
      const peak = (q: number) => between(crown[lo], crown[hi], q);
      const bottom = (q: number) => between(plan[lo], plan[hi], q);
      const end = (p: Point, y: number, d: number): Vec3 => at(between([0, 0], p, 1 + d / Math.hypot(...p)), y);
      const slice = (y: number) => {
        const q = (y - podium) / (ridge - podium);
        return { low: at(edge(lo, y), y), joint: at(split(q), y), high: at(edge(hi, y), y), cut: q * bays };
      };
      for (let n = 0; n <= floors; n++) {
        const y = podium + n * pitch;
        const s = slice(y), t = slice(n === floors ? eave : y + pitch);
        const outer = n === floors ? blade : sky, inner = n === floors ? frame : blue;
        // The outer triangle starts at a single vertex at the podium.
        const band = (m: Members, l: Vec3, r: Vec3, u: Vec3, v: Vec3,
          x0: number, x1: number, x2: number, x3: number) => {
          if (reverse) {
            m.triangle(l, v, u, x0, n, x3, n + 1, x2, n + 1);
            if (x1 > x0) m.triangle(l, r, v, x0, n, x1, n, x3, n + 1);
          } else {
            m.triangle(l, u, v, x0, n, x2, n + 1, x3, n + 1);
            if (x1 > x0) m.triangle(l, v, r, x0, n, x3, n + 1, x1, n);
          }
        };
        band(outer, s.low, s.joint, t.low, t.joint, 0, s.cut, 0, t.cut);
        band(inner, s.joint, s.high, t.joint, t.high, s.cut, bays, t.cut, bays);
        if (n > 0) {
          const reveal = n === floors ? .37 : .097;
          frame.chain([s.low, s.joint, s.high], .102, 4, false, reveal);
        }
      }
      const top = slice(eave), tip = at(crown[hi], ridge);
      if (reverse) {
        blade.triangle(top.low, top.joint, tip);
        frame.triangle(top.joint, top.high, tip);
      } else {
        blade.triangle(top.low, tip, top.joint);
        frame.triangle(top.joint, tip, top.high);
      }

      // Fins stop at the raking mullion, turn through the dihedral and
      // continue to the sloping coping. The return is deeper on the silver face.
      for (let k = 1; k < bays; k++) {
        const q = k / bays, cut = podium + (ridge - podium) * q;
        const foot = bottom(q), fold = split(q), cap = peak(q);
        frame.strut(end(foot, podium, .058), end(fold, cut, .058), .16);
        blade.strut(end(foot, podium, .126), end(fold, cut, .126), .082);
        blade.strut(end(fold, cut, .115), end(cap, eave + (ridge - eave) * q, .115), .303);
      }
      blade.strut(at(a, podium), at(crown[i], height(i)), .31);
      frame.strut(end(plan[lo], podium, .14), end(crown[hi], ridge, .14), .54);
      blade.strut(end(plan[lo], podium, .38), end(crown[hi], ridge, .38), .305);
      blade.strut(at(crown[i], height(i)), at(crown[j], height(j)), .48);
      blade.strut(at(a, podium), at(b, podium), .54);
    });

    // A service deck lies under an open grille, folded on its diagonal.
    // Both halves share the same ridge stations so no blades end in air.
    g.extrude({ points: scaled(plan, 1.026) }, plant - .22, .3, frame.material);
    const axis = front(plan[2], plan[3]);
    for (const side of [-1, 1]) {
      panel(g, axis, [8.7, 3.23, 18], [side * 6.68, plant + 1.67, -19.8], frame.material);
      for (let j = 0; j < 8; j++) {
        panel(g, axis, [8.99, .16, 1.16], [side * 6.68, plant + 3.33, -27.5 + j * 2.2], blade.material);
      }
    }
    const crest = (q: number) => at(between(crown[3], crown[1], q), ridge);
    blade.strut(crest(0), crest(1), .55);
    for (let k = 1; k < 66; k++) {
      const q = k / 66;
      const left = at(between(crown[3], crown[0], q), ridge + (eave - ridge) * q);
      const right = at(between(crown[2], crown[1], q), eave + (ridge - eave) * q);
      blade.chain([left, crest(q), right], .228, 4, false, .54);
    }

    // Recess the double-height east lobby behind the office transfer slab.
    // The east drop-off follows the short service drive off Pingjiaqiao Road.
    const base = scaled(plan, .928);
    g.extrude({ points: scaled(plan, 1.09) }, -.41, grade + .41, stone.material);
    g.extrude({ points: plan }, podium - .68, .68, frame.material);
    sides(base, (a, b, i, width) => {
      const f = front(a, b), bays = Math.round(width / 2.25);
      const panes = i === 1 ? clear : shop;
      panes.quad(at(a, grade), at(a, podium - .65), at(b, podium - .65), at(b, grade), 0, 0, bays, 3);
      for (let k = 0; k < bays; k++) {
        const p = between(a, b, k / bays);
        blade.strut(at(p, grade), at(p, podium - .6), .119);
      }
      for (const y of [grade + .135, 4.41, 9.17, 13.85, 16.08]) {
        frame.strut(at(a, y), at(b, y), .182);
      }
      if (i !== 1) return;
      const surface = (w: number, h: number, d: number, x: number, y: number, z: number, m: Members) =>
        panel(g, f, [w, h, d], [x, y, z], m.material);
      surface(29, grade + .42, 7.37, 0, (grade - .42) / 2 - .012, 3.62, stone);
      for (let step = 0; step < 3; step++) {
        const y = grade - .012 - (step + 1) * .137;
        surface(29.08 + step * .18, y + .395, .361, 0, (y - .395) / 2, 7.477 + .355 * step, stone);
      }
      for (const side of [-1, 1]) {
        // Lobby side returns prevent views through the backs of the
        // opaque shop windows. Bring the low planters up to the end bays.
        surface(7, 15.96, .33, side * 18.92, 8.18, -3.8, frame);
        surface(.27, 15.96, 11.33, side * 15.49, 8.18, -9.33, stone);
        surface(5.64, 1.06, 3.98, side * 17.69, .14, 3.62, stone);
        panel(g, f, [5.24, .15, 3.6], [side * 17.69, .69, 3.62], sedum);
        for (let k = 0; k < 11; k++) {
          const x = side * (15.39 + k * .46);
          for (let r = 0; r < 3; r++) {
            const z = 2.43 + r * 1.15;
            const h = .29 + .18 * Math.sin(29 * r + 5 * k);
            panel(g, f, [.41, h, 1.11], [x, .74 + h / 2, z], sedum);
          }
        }
      }
      surface(25, .42, 6.36, 0, 4.49, 3.1, stone);
      surface(24.8, .16, 6.25, 0, 4.235, 3.1, frame);
      for (let k = -11; k <= 11; k++) {
        surface(.048, .096, 5.89, k, 4.16, 3.12, blade);
        if (k % 2 === 0) surface(.18, .075, .48, k, 4.114, 4.93, light);
      }
      for (const side of [-1, 1]) {
        const u = 10.8 * side;
        frame.strut(f(u, 4.52, 5.57), f(u, 8.32, 0), .107, 8);
        surface(.31, .43, .51, u, 8.32, .064, blade);
        surface(.24, 3.93, .33, 4.88 * side, 2.17, .29, frame);
        for (const k of [-1, 1]) {
          const center = side * 2.44 + k * 1.16;
          clear.quad(f(center + 1.15, grade, .28), f(center + 1.15, 4.16, .28),
            f(center - 1.15, 4.16, .28), f(center - 1.15, grade, .28));
          surface(.092, 4, .14, center - 1.16, 2.19, .29, blade);
          surface(.047, .95, .066, center - k * .97, 1.55, .415, blade);
          for (const y of [1.14, 1.95]) surface(.05, .05, .137, center - k * .97, y, .35, blade);
        }
        for (const z of [-3.5, -12.5]) surface(.94, 15.96, .97, side * 13, 8.18, z, stone);
      }
      // The angular stone backdrop and folded concierge desk are seen
      // through the street glass, following KPF's published lobby photograph.
      surface(31, 15.96, .39, 0, 8.18, -15, frame);
      const wallPoint = (u: number, y: number) => f(u, y, -14.76);
      stone.triangle(wallPoint(-15.4, .21), wallPoint(4.8, 6.65), wallPoint(-15.4, 16.14));
      stone.triangle(wallPoint(-15.4, 16.14), wallPoint(4.8, 6.65), wallPoint(15.4, 16.14));
      stone.triangle(wallPoint(4.8, 6.65), wallPoint(15.4, .21), wallPoint(15.4, 16.14));
      surface(9.55, .91, 1.05, -4.1, .66, -9, frame);
      surface(9.91, .16, 1.41, -4.1, 1.18, -9, stone);
      stone.quad(f(-8.76, .27, -8.43), f(.53, .27, -8.43), f(.79, 1.18, -8.31), f(-9, 1.18, -8.31));
      for (const z of [-2, -6, -10, -14]) surface(29, .093, .167, 0, 16.104, z, light);
      for (const side of [-1, 1]) {
        for (let row = 0; row < 4; row++) {
          const z = -4.4 - row * 2.66, x = side * 10.05;
          surface(1.36, .52, 1.35, x, .48, z, frame);
          surface(1.47, .21, 1.4, x, .8, z, stone);
          surface(.27, .91, 1.38, x + side * .61, .91, z, stone);
        }
        for (const y of [1.4, 4.31, 7.22, 10.13, 13.04]) {
          surface(.039, .022, 11.06, side * 15.35, y, -9.33, frame);
        }
      }
      for (const side of [-1, 1]) {
        for (let j = 0; j < 6; j++) {
          const x = side * (6.71 + j * 1.08);
          surface(.174, .985, .174, x, .69, 6.81, frame);
          surface(.187, .139, .187, x, 1.113, 6.81, light);
          surface(.209, .065, .209, x, 1.211, 6.81, blade);
        }
      }
    });

    // Only the contiguous northern retail podium is included. Its diagonal
    // green roof stops short of the service lane and the neighbouring T3.
    const wing: Plan = [[-28, -51], [-19.6, -65.7], [35.8, -48.5], [28.7, -25], base[1], base[0], [-21, -29.5]];
    const garden = scaled(wing, .92, [1, -41]);
    g.extrude({ points: wing }, -.38, .57, stone.material);
    g.extrude({ points: wing }, podium - .6, .55, stone.material);
    g.extrude({ points: garden }, podium - .09, .15, sedum);
    sides(wing, (a, b, i, width) => {
      if (i === 4) return;
      const bays = Math.max(2, Math.round(width / 1.97));
      const f = front(a, b);
      shop.quad(at(a, .18), at(a, podium - .54), at(b, podium - .54), at(b, .18), 0, 0, bays, 3);
      for (let k = 0; k < bays; k++) {
        const x = width * (.5 - k / bays);
        blade.strut(f(x, .18), f(x, 16.5), .115);
        if (i < 3) {
          const step = width / bays;
          // Deep vertical returns alternate with the finer perforated veil.
          for (let s = 0; s < 4; s++) {
            const u = x - (s + .5) * step / 4;
            const y = 5.15 + Math.abs(2 * u / width) * 1.48;
            blade.strut(f(u, y, .31), f(u, 16.59, .31), s ? .133 : .217, 4, .29);
          }
          blade.strut(f(x, 16.43), f(x, 16.43, .4), .155);
        }
      }
      for (const y of [5.1, 10.58, 16.52]) {
        panel(g, f, [width, .22, .72], [0, y, .111], blade.material);
      }
      if (i < 3) {
        // Raking lower rails follow the bottom of the deep sun screen.
        for (const s of [-1, 1]) {
          blade.strut(f(s * width / 2, 6.63, .31), f(0, 5.15, .31), .18);
        }
        for (let k = 0; k < bays; k += 3) {
          const x = width * (.5 - (k + .5) / bays);
          panel(g, f, [.23, 4.97, .35], [x, 2.62, .13], frame.material);
          panel(g, f, [.18, 4.92, .26], [x, 2.62, .34], blade.material);
        }
      }
      panel(g, f, [width, .063, .086], [0, 4.99, .412], light.material);
    });
    const fold = at([2, -38.6], podium + .087);
    for (const i of [0, 1, 2, 3, 5]) stone.strut(fold, at(garden[i], podium + .087), .31, 4, .16);
    for (const m of [blue, sky, shop, clear, blade, frame, stone, light]) m.flush();
    return group();
  },
};
