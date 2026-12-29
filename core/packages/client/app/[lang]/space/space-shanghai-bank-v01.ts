import { block, front, localFace, panel, planPoint, scaled, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Dingli Dasha, 235–245 Changyang Road. The OSM outline is the shared
// podium, with no measured height. It also contains both tower footprints.
// https://www.openstreetmap.org/way/1332558458
// 28 office floors (3.4 m typical), 25 residential, three of retail:
// https://www.lezubangong.com/loupan/l2690
// https://www.caomeiheqiezi.com/bangonglou/1617.html
// Roof court, bowed screens, corner radius and the separate apartment wing:
// https://www.caomeiheqiezi.com/uploads/allimg/20250220/1740051546553_1.jpg
// https://cdn.vanshidc.com/wm/ding-li-tower/exterior-07-wm.jpg
// https://cdn.vanshidc.com/wm/ding-li-tower/exterior-08-wm.jpg
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214177/439100
// The roof setbacks, rear bays, 3 m residential pitch and lights are estimates.
// Count the podium in both totals, so the mixed-use block does not gain
// another three storeys on top of the towers.
const lot = 1332558458;
const base = 12.4, officeTop = base + 25 * 3.4, homeTop = base + 22 * 3;
const heading = -42 * Math.PI / 180;

// Transcribe the four large bronze characters on the street photograph.
// Stroke centre lines run left-to-right in a 10 by 10 grid from the top.
const letters = [
  // 鼎
  [[2.95,.65,7.05,.65,7.05,5.14,2.95,5.14,2.95,.65], [3,2.14,7,2.14], [3,3.63,7,3.63],
   [1.32,3.8,1.32,6.42,4,6.42], [4,5.2,4,9.68], [.58,7.88,4,7.88], [1.78,7.88,1.3,9.55],
   [6,5.2,6,9.68], [6,6.42,8.75,6.42,8.75,3.8], [6,7.88,9.26,7.88], [8.32,7.88,8.32,9.56]],
  // 立
  [[4.31,.68,5.39,2.62], [1,3.1,9,3.1], [2.36,4,3.62,8.14], [7.52,3.87,5.86,8.76], [.56,9.06,9.42,9.06]],
  // 大
  [[.87,3.46,9.2,3.46], [5.32,.37,4.79,4.5,3.8,6.78,2.1,8.58,.61,9.41],
   [5.15,3.72,6.11,6.03,7.69,8.06,9.46,9.34]],
  // 厦
  [[9.52,.72,1.8,.72,1.72,5.53,1.36,7.74,.5,9.49], [2.83,1.97,9.42,1.97], [5.96,2,5.26,2.97],
   [3.75,3,8.54,3,8.54,5.96,3.75,5.96,3.75,3], [3.78,3.96,8.53,3.96], [3.78,4.96,8.53,4.96],
   [5.11,5.98,4,7.08,2.68,7.74], [4.38,6.93,8.2,6.93,6.33,8.45,4.74,9.05,2.45,9.65],
   [4.39,7.25,5.88,8.42,7.4,9.13,9.56,9.55]],
];

function nameplate(f: Face, brass: Members) {
  letters.forEach((glyph, j) => {
    const x = -6.14 + (j - 1.5) * 5.44;
    let depth = .892;
    for (const line of glyph) {
      for (let i = 2; i < line.length; i += 2) {
        const ax = x + (line[i - 2] - 5) * .352, ay = 9.38 + (5 - line[i - 1]) * .352;
        const bx = x + (line[i] - 5) * .352, by = 9.38 + (5 - line[i + 1]) * .352;
        const scale = (j === 3 ? .084 : .115) / Math.hypot(bx - ax, by - ay);
        const dx = (bx - ax) * scale, dy = (by - ay) * scale;
        const a = (s: number, d: number) => f(ax - dx * .56 - s * dy, ay - dy * .56 + s * dx, d);
        const b = (s: number, d: number) => f(bx + dx * .56 - s * dy, by + dy * .56 + s * dx, d);
        depth += .0025;
        brass.quad(a(-1, depth), b(-1, depth), b(1, depth), a(1, depth));
        brass.quad(a(-1, .771), b(-1, .771), b(-1, depth), a(-1, depth));
        brass.quad(a(1, depth), b(1, depth), b(1, .771), a(1, .771));
      }
    }
  });
}

export const bankV01: ShanghaiSite = {
  key: 'bankV01',
  ways: [lot],
  build(lots, material) {
    const { g, outline, finish, group } = block('Dingli Dasha', [719, -603], lots, material);
    g.group.position.y = -1.002;
    const p = outline(lot);
    if (p.length !== 20 || lots.get('way/' + lot)?.minHeight !== 0) throw Error('Check Dingli shared podium');
    const batch = (name: string, tint: number, metal: number, rough: number, night: number) =>
      new Members(g, finish(name, tint, metal, rough, night));
    const clay = batch('honey granite', 0xc99f76, .072, .59, .124);
    const pale = batch('limestone', 0xe3d3b8, .053, .68, .103);
    const dark = batch('charcoal reveals', 0x343a45, .33, .42, .047);
    const blue = batch('central curtain wall', 0x5386ab, .42, .236, .263);
    const grey = batch('smoke grey windows', 0x526678, .44, .205, .103);
    const sky = batch('sky reflections', 0x8aa5b6, .46, .198, .313);
    const jade = batch('green balcony panes', 0x367775, .36, .265, .138);
    const amber = batch('occupied rooms', 0xd4b992, .26, .304, .972);
    const gold = batch('brass and warm lamps', 0xffdda0, .32, .276, 1.16);
    const site = localFace(0, 0, heading);
    const point = (u: number, v: number) => planPoint(site, u, v);
    const box = (f: Face, m: Members, size: Vec3, at: Vec3) => panel(g, f, size, at, m.material);
    const pane = (f: Face, m: Members, l: number, r: number, lo: number, hi: number, d: number) =>
      m.quad(f(l, lo, d), f(r, lo, d), f(r, hi, d), f(l, hi, d));
    function band(f: Face, m: Members, l: number, r: number, y: number, h: number, d: number) {
      pane(f, m, l, r, y, y + h, d);
      m.quad(f(l, y, -.018), f(r, y, -.018), f(r, y, d), f(l, y, d));
      m.quad(f(l, y + h, d), f(r, y + h, d), f(r, y + h, -.018), f(l, y + h, -.018));
    }
    const shade = (seed: number) => {
      const h = (seed * 137 + seed * seed * 31) % 101;
      return h < 17 ? amber : h < 51 ? sky : grey;
    };

    // Original shared podium. Dark fascia on the Changyang office entry,
    // cream and tan courses on the lower commercial return to Baoding Road.
    g.extrude({ points: p }, -.082, base + .082, pale.material);
    sides(p, (a, b, i, w) => {
      const f = front(a, b), edge = w / 2 - .163;
      const main = i === 11;
      const n = Math.max(1, Math.round(w / 3.44)), span = edge * 2 / n;
      if (main) {
        nameplate(f, gold);
        box(f, dark, [29.3, 4.92, .85], [-6.13, 9.46, .37]);
        box(f, clay, [28.6, 3.56, .43], [-6.12, 5.26, .167]);
        box(f, dark, [29.62, .37, 1.09], [-6.14, 11.96, .502]);
        for (let j = -6; j <= 6; j++) {
          box(f, grey, [.102, 3.52, .125], [-6.12 + 2.11 * j, 5.252, .358]);
        }
      }
      for (let j = 0; j < n; j++) {
        const x = -edge + (j + .5) * span;
        const entry = main && Math.abs(x + 6.12) < 4.6;
        const sill = entry || j % 3 === 1 ? .031 : .326;
        const start = x - span / 2 + .098, end = x + span / 2 - .098;
        pane(f, entry ? blue : j % 3 === 0 ? grey : dark, start, end, sill, 2.82, .189);
        pane(f, entry ? gold : amber, start, end, 2.82, 3.028, .189);
        pane(f, dark, start, end, 3.028, 3.46, .189);
        dark.quad(f(start, sill, -.013), f(start, sill, .189), f(start, 3.46, .189), f(start, 3.46, -.013));
        dark.quad(f(end, sill, .189), f(end, sill, -.013), f(end, 3.46, -.013), f(end, 3.46, .189));
        if (main && x < 8.85) continue;
        for (let k = 0; k < 2; k++) {
          const y = 5.24 + 3.72 * k;
          const l = x - span * .34, r = x + span * .34;
          pane(f, shade(i * 41 + j * 5 + k), l, r, y - .9, y + .9, .152);
          dark.quad(f(l, y - .9, -.011), f(r, y - .9, -.011), f(r, y - .9, .152), f(l, y - .9, .152));
        }
      }
      if (!main) {
        for (const y of [3.427, 7.26, 11.48]) band(f, clay, .26 - edge, edge - .26, y, .67, .241);
      } else {
        box(f, dark, [9.95, .37, 1.88], [-6.26, 3.42, .89]);
        box(f, gold, [9.75, .124, .135], [-6.26, 3.414, 1.828]);
      }
    });

    // Four radiused corners carry the spandrels past the flush blue
    // centre. Keep each ribbon and return continuous at long range.
    const centre = point(-20.75, 17.16);
    const office = localFace(...centre, heading);
    const radius = 3.55, half = 15.03, flat = half - radius;
    const round: Plan = [];
    for (let side = 0; side < 4; side++) {
      const a = side * Math.PI / 2;
      const u = side === 0 || side === 3 ? flat : -flat;
      const v = side < 2 ? flat : -flat;
      for (let j = 0; j <= 5; j++) {
        const t = a + j * Math.PI / 10;
        round.push(planPoint(office, u + Math.cos(t) * radius, v + Math.sin(t) * radius));
      }
    }
    g.extrude({ points: round }, base - .035, officeTop - base + .035, clay.material);
    const screen = officeTop + 5.9;
    const roofRing: Plan = [];
    sides(round, (a, b, side, w) => {
      if (w < 8) {
        roofRing.push(a);
        return;
      }
      const f = front(a, b);
      const stripe = 3.96;
      for (const dir of [-1, 1]) {
        for (let j = 1; j < 3; j++) {
          const x = dir * (stripe + .66 + (w / 2 - stripe - .66) * j / 3);
          box(f, dark, [.11, officeTop - base - .24, .231], [x, (base + officeTop) / 2, .092]);
        }
        box(f, clay, [1.01, officeTop - base + .22, .533], [dir * (stripe + .391), (base + officeTop) / 2, .216]);
      }
      // Central panes extend to the floor. The outer two window runs sit
      // between projecting full-width granite spandrels.
      for (let j = 0; j < 25; j++) {
        const y = base + j * 3.4;
        for (const dir of [-1, 1]) {
          const min = dir < 0 ? -w / 2 : stripe + .66;
          const max = dir < 0 ? -stripe - .66 : w / 2;
          const offset = j === 0 ? .035 : 0;
          band(f, clay, min, max, y + offset, 1.364 - offset, .403);
          for (let k = 0; k < 3; k++) {
            const x = min + k * (max - min) / 3;
            pane(f, shade(j * 19 + side * 37 + k + 5 * dir + 19), x, x + (max - min) / 3, y + 1.36, y + 3.4, .123);
          }
        }
        pane(f, j % 4 ? blue : grey, -stripe, stripe, y, y + .89, .146);
        for (let k = 0; k < 2; k++) {
          const x = -stripe + k * stripe;
          const glass = (j * 7 + k + side) % 13 === 2 ? sky : blue;
          pane(f, glass, x, x + stripe, y + .89, y + 3.4, .146);
        }
        pane(f, dark, -stripe, stripe, y + .89, y + .985, .186);
      }
      for (const x of [-stripe / 2, 0, stripe / 2]) {
        box(f, dark, [.115, officeTop - base + .017, .276], [x, (base + officeTop) / 2, .108]);
      }

      // The roof screen curves inward at the middle of each elevation.
      // Its central vent faces the street, with a recessed open court above.
      const curve: Plan = [];
      for (let j = 0; j <= 8; j++) {
        const u = j / 4 - 1;
        curve.push(planPoint(f, -u * w / 2, -1.18 * (1 - u * u)));
      }
      roofRing.push(...curve.slice(0, 8));
      for (let j = 2; j <= 5; j++) {
        const face = front(curve[j], curve[j + 1]);
        const extent = j === 2 || j === 5 ? .49 : 1.411;
        const x = j === 2 ? -.931 : j === 5 ? .931 : 0;
        box(face, dark, [extent * 2, 2.28, .36], [x, screen - 2.97, .003]);
        for (let level = 0; level < 3; level++) {
          const y = screen - 3.81 + level * .673;
          band(face, grey, x - extent + .021, x + extent - .021, y, .116, .249);
        }
      }
    });
    g.extrude({ points: scaled(roofRing, .998, centre), holes: [scaled(roofRing, .873, centre).reverse()] }, officeTop - .14, 6.04, clay.material);
    box(office, dark, [13.6, 3.85, 8.8], [0, officeTop + 1.91, -1.04]);
    box(office, pale, [13.85, .43, 9.1], [0, officeTop + 3.97, -1.04]);
    for (const x of [-4.08, 0, 4.08]) {
      box(office, grey, [3.46, 1.32, 3.22], [x, officeTop + 4.742, -.98]);
    }

    // Offset apartment wing. The rear corner is clipped to follow the
    // oblique parcel. Deep green polygonal balconies flank paired windows.
    const flats: Plan = [
      [-7.54, -28.02], [4.66, -37.62], [23.6, -37.62], [23.6, -10.88], [-7.54, -10.88],
    ].map(([u, v]) => point(u, v));
    const inner = point(9, -23.6);
    g.extrude({ points: flats }, base - .073, homeTop - base + .073, pale.material);
    sides(flats, (a, b, side, w) => {
      const f = front(a, b);
      const n = side === 3 ? 8 : side === 2 ? 7 : 4;
      const step = (w - 1.22) / n;
      for (let j = 0; j < n; j++) {
        const x = (j - (n - 1) / 2) * step;
        const bay = side >= 2 && (j === 1 || j === n - 2);
        const shaft = side === 2 && j === 3;
        if (shaft) {
          box(f, dark, [step - .73, homeTop - base - .4, .226], [x, (base + homeTop) / 2, .082]);
        }
        if (j === 0 || bay || shaft) {
          box(f, pale, [.488, homeTop - base + .92, .868], [x - step / 2 + .041, (base + homeTop) / 2 + .37, .33]);
        }
        if (!bay && !shaft && (side === 2 || side === 3)) {
          for (let k = 0; k < 22; k++) {
            const y = base + k * 3;
            pane(f, dark, x - .046, x + .046, y + .88, y + 2.736, .16);
            if (j % 3 || (k + 3 * j + side) % 6 > 1) continue;
            box(f, grey, [.94, .64, .51], [x + .57, y + .37, .217]);
          }
        }
        if (bay) {
          const edge = step / 2 - .251;
          const bow: Point[] = [[-edge, -.012], [-edge, .714], [-edge * .61, 1.349], [edge * .61, 1.349], [edge, .714], [edge, -.012]];
          for (const dir of [-1, 1]) {
            const end = x + dir * edge;
            const low = dir > 0 ? homeTop : base, high = dir > 0 ? base : homeTop;
            grey.quad(f(end, low, .714), f(end, high, .714), f(end, high, -.012), f(end, low, -.012));
          }
          for (let k = 0; k < 22; k++) {
            const y = base + k * 3;
            for (let s = 2; s < bow.length - 1; s++) {
              const [l, dl] = bow[s - 1], [r, dr] = bow[s];
              const skin = (m: Members, lo: number, hi: number) =>
                m.quad(f(x + l, lo, dl), f(x + r, lo, dr), f(x + r, hi, dr), f(x + l, hi, dl));
              skin(clay, y, y + 1.075);
              skin((k + j) % 9 === 0 ? amber : s === 3 ? jade : grey, y + 1.075, y + 3);
            }
          }
          const cap = bow.map(([u, v]) => planPoint(f, x + u, Math.max(.021, v)));
          g.extrude({ points: cap }, homeTop, .32, pale.material);
          continue;
        }
        for (let k = 0; k < 22; k++) {
          const y = base + k * 3;
          const room = shade(side * 433 + k * 13 + j * 17);
          if (!shaft) pane(f, room, x - step * .35, x + step * .35, y + .89, y + 2.731, .124);
          if (side === 2 || side === 3) {
            band(f, side === 2 ? clay : pale, x - step * .402, x + step * .402, y + .64, .271, shaft ? .461 : .272);
          } else {
            const l = x - step * .35, r = x + step * .35;
            grey.quad(f(l, y + .89, -.017), f(r, y + .89, -.017), f(r, y + .89, .124), f(l, y + .89, .124));
          }
        }
      }
      // Rising parapets at alternate corners break up the residential roofline.
      box(f, pale, [w - .83, .97, .45], [0, homeTop + .383, -.071]);
      if (side === 2 || side === 3) {
        box(f, pale, [w * .475, 2.036, .613], [w * .246, homeTop + .923, -.104]);
      }
    });
    g.extrude({ points: scaled(flats, .438, inner) }, homeTop - .037, 3.084, pale.material);
    box(site, grey, [7.2, .318, 6.43], [8.97, homeTop + 3.147, -22.85]);
    for (const m of [clay, pale, dark, blue, grey, sky, jade, amber, gold]) m.flush();
    return group();
  },
};
