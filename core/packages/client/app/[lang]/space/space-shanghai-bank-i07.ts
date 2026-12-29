import { block, counterclockwise, front, length, offsetPoint, panel, wordmark, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { CityGeometry } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';
import type { Font } from 'three/addons/loaders/FontLoader.js';

// 绿地滨江 CLUB 东翼，云锦路 500 号。东侧折面石材、横窗、屋顶格栅及大屏
// https://www.shnanfang.com/Project/info.aspx?itemid=99
// https://www.shnanfang.com/uploadfiles/2021/01/20210113174530045.jpg
// 开业夜景、内街和天桥 https://www.sohu.com/a/314837456_120044126
// 平面 https://www.openstreetmap.org/way/745536113 。层高、分格、设备和配光估算。
const way = 745536113;
const floors = [.35, 5.6, 10.4, 15.2, 20];
type Span = [number, number];

export const bankI07: ShanghaiSite = {
  key: 'bankI07', ways: [way],
  build(lots, material, font) {
    const { g, outline, finish, group } = block('Greenland Riverside Club east wing', [-4359, 9649], lots, material);
    const wall = new Members(g, exteriorFinish(finish('Ivory rainscreen', 0xcfc2a8, .073, .654, .079), 'cladding'));
    const sill = new Members(g, finish('Pale folded trim', 0xeee6d4, .24, .39, .108));
    const frame = new Members(g, finish('Bronze frames', 0x25282d, .41, .364, .038));
    const vent = new Members(g, exteriorFinish(finish('Dark louvres', 0x544f48, .29, .473, .049), 'louvre'));
    const vision = new Members(g, curtain(finish('Ribbon windows', 0x29495e, .363, .192), 'entrance'));
    const clear = new Members(g, architecturalGlass(finish('Shop glazing', 0x77aeba, .183, .163)));
    const amber = new Members(g, finish('Opaline shop lights', 0xffdcac, .074, .391, 1.415));
    const blue = new Members(g, finish('Pale blue signs', 0xa0dcff, .091, .323, 1.09));
    const rose = new Members(g, outlineLight(finish('Rose inlays', 0xff4071, .092, .312, 1.83)));
    const plan = counterclockwise(outline(way));
    const loop = [plan[plan.length - 1], ...plan, plan[0]];
    const inset = (d: number): Plan => plan.map((_, i) => offsetPoint(loop, i + 1, d));

    // All heights use the same block datum as the covered street (793718871).
    // Its two walls meet ours at the exact mapped edge, including the short
    // segment immediately south of the second bridge.
    g.extrude({ points: plan }, -.52, floors[0] + .52, wall.material);
    g.extrude({ points: inset(3.55) }, floors[0], 19.38, frame.material);
    for (const y of floors.slice(1, 4)) g.extrude({ points: inset(.215) }, y - .24, .24, sill.material);
    g.extrude({ points: inset(.26) }, 19.67, .33, wall.material);
    g.extrude({ points: inset(.114), holes: [inset(.414)] }, 20, .924, wall.material);
    g.extrude({ points: inset(.066), holes: [inset(.46)] }, 20.924, .076, sill.material);

    const unit = inset(1);
    for (let i = 0; i < plan.length; i++) {
      const j = (i + 1) % plan.length;
      const a = plan[i], b = plan[j], f = front(a, b), width = length(a, b);
      const half = width / 2;
      // A mitred rail lies further inboard at one end of the bend than
      // the other. Project the two actual inset corners on the face.
      const along = (k: number) => ((unit[k][0] - plan[k][0]) * (a[0] - b[0])
        + (unit[k][1] - plan[k][1]) * (a[1] - b[1])) / width;
      const left = along(j), right = along(i);
      const bounds = (d: number): Span => [-half + left * d, half + right * d];
      const at = (u: number, y: number, d: number) => f(u, y, -d);
      const plate = (m: Members, u: number, v: number, low: number, high: number, depth: number) =>
        m.quad(at(v, low, depth), at(v, high, depth), at(u, high, depth), at(u, low, depth));
      const post = (m: Members, u: number, y: number, top: number, d: number, w: number, t: number) => {
        const l = u - w / 2, r = u + w / 2;
        plate(m, l, r, y, top, d);
        m.quad(at(l, y, d), at(l, top, d), at(l, top, d + t), at(l, y, d + t));
        m.quad(at(r, y, d + t), at(r, top, d + t), at(r, top, d), at(r, y, d));
      };
      const door = (u: number, y: number, top: number, depth: number) => {
        const rail = y + 2.65;
        for (const t of [-1, 0, 1]) post(frame, u + t * 1.22, y, rail, depth - .115, .082, .145);
        for (const t of [-1, 1]) {
          const x = u + t * .169;
          frame.strut(at(x, y + .72, depth - .186), at(x, y + 1.61, depth - .186), .041);
          for (const h of [.79, 1.54]) frame.strut(at(x, y + h, depth - .186), at(x, y + h, depth), .038);
        }
        panel(g, f, [2.54, .097, .192], [u, rail, .063 - depth], frame.material);
        plate(amber, u - .911, u + .911, top - .227, top - .134, depth - .023);
      };

      for (let n = 0; n < 4; n++) {
        const y = floors[n], next = floors[n + 1];
        const head = next - (n === 3 ? 1.93 : 1.49);
        const bottom = n ? y + .823 : y;
        const depth = n ? .782 : 1.39;
        // North bridge (third floor + terrace) and south bridge (second
        // floor + terrace). The centres are taken along the shared OSM
        // chords, so the doors still meet the glass walks at the bend.
        const center = i === 5 && n >= 2 ? width * .28 :
          i === 4 && (n === 1 || n === 2) ? width * .32 : undefined;
        const spans = (d: number): Span[] => {
          const [l, r] = bounds(d);
          return center == null ? [[l, r]] : [[l, center - 2.8], [center + 2.8, r]];
        };
        const course = (m: Members, lo: number, hi: number, back: number, face: number, gap = false) => {
          const bottomRun = gap ? spans(back) : [bounds(back)];
          const topRun = gap ? spans(face) : [bounds(face)];
          bottomRun.forEach(([l, r], k) => {
            const [a, b] = topRun[k];
            m.quad(at(r, lo, back), at(b, hi, face), at(a, hi, face), at(l, lo, back));
          });
        };
        if (n) {
          course(wall, y, bottom - .102, .232, .082, true);
          course(sill, bottom - .102, bottom, .082, .072, true);
          course(sill, bottom, bottom, .072, depth, true);
        }
        course(vent, head, head, depth, .49);
        if (n === 3) {
          course(wall, head, next, .49, .114);
        } else {
          course(wall, head, next - .843, .49, .241);
          course(vent, next - .843, next - .063, .241, .241);
          course(sill, next - .063, next, .241, .232);
          // The illuminated cuts follow the rake of the tilted stone face.
          // At the mall's south corner they turn continuously onto Longqi Rd.
          if (i <= 2 || i === 4 || i === 5) {
            course(rose, head + .012, head + .061, .478, .459);
            for (let u = -half + 2.5 + n * 1.2; u < half - 2.05; u += 10.64) {
              const dx = ((n + i) % 2 ? 1 : -1) * 1.48;
              rose.quad(at(u + .055, head + .061, .454), at(u + dx + .055, next - .847, .235),
                at(u + dx, next - .847, .235), at(u, head + .061, .454));
            }
          }
        }
        if (center != null) {
          const l = center - 2.8, r = center + 2.8;
          panel(g, f, [5.6, .162, 1.391], [center, y - .081, -.6955], sill.material);
          plate(clear, l, r, y, head, depth);
          plate(vent, l, r, y, head, 3.14);
          for (const x of [l, r]) post(wall, x, y, head, .004, .237, depth);
          door(center, y, head, depth);
        }
        for (const [l, r] of spans(depth)) {
          const w = r - l, count = Math.max(1, Math.round(w / (n ? 1.695 : 1.82)));
          const pitch = w / count, seed = i * 41 + (l > 0 ? 23 : 0);
          if (n) {
            vision.quad(at(r, bottom, depth), at(r, head, depth), at(l, head, depth), at(l, bottom, depth),
              seed + count, n, seed, n + 1);
          } else {
            plate(clear, l, r, bottom, head, depth);
            // Recessed retail units. Glass, partitions, rear display walls,
            // staggered luminous coves and counters occupy distinct planes.
            const [start, end] = bounds(3.21);
            const units = Math.max(1, Math.round(w / 7.75));
            for (let k = 0; k < units; k++) {
              const lo = start + (end - start) * k / units;
              const hi = start + (end - start) * (k + 1) / units;
              const u = (lo + hi) / 2, shop = (i * 7 + k * 3) % 8;
              plate(shop === 4 ? frame : shop < 4 ? vent : wall, lo, hi, y, head, 3.21);
              if (k > 0) panel(g, f, [.174, head - y, 1.804], [lo, (head + y) / 2, -2.302], frame.material);
              if (shop === 4) continue;
              const light = shop === 2 || shop === 6 ? blue : amber;
              plate(light, lo + .4, hi - .4, head - .44, head - .286, 2.944);
              plate(light, u - 1.189, u + .638, y + .843, y + (shop < 4 ? 2.455 : 1.81), 3.168);
              panel(g, f, [(hi - lo) * .54, .84, .56], [u, y + .42, -2.46], shop < 4 ? wall.material : vent.material);
            }
            plate(frame, l, r, head - .681, head - .604, depth - .078);
            for (let k = 2; k <= count - 2; k += 8) door(l + k * pitch, y, head, depth - .022);
          }
          for (let k = 1; k < count; k++) {
            if (!n && k >= 2 && k <= count - 2 && (k - 2) % 8 === 0) continue;
            const pier = !n && k % 4 === 0;
            post(pier ? vent : frame, l + k * pitch, bottom, head, depth - (pier ? .239 : .074),
              pier ? .351 : .063, pier ? .27 : .101);
          }
        }
      }

      if (i === 0) eastScreen(g, f, frame, blue, rose, amber);
      if (i === 1) mallSign(g, f, font, frame, blue);
      if (i < 2) {
        const [l, r] = bounds(1.39);
        const pitch = (r - l) / Math.round((r - l) / 1.82);
        const u = l + pitch * (i ? 10 : 18);
        // Set the entry glazing behind the arcade, with a two-rise apron
        // joining the lower street datum. All steps stay off the west walk.
        panel(g, f, [6.68, .584, .471], [u, -.183, .233], wall.material);
        panel(g, f, [6.68, .066, .523], [u, .142, .259], sill.material);
        panel(g, f, [6.16, .201, 1.317], [u, 3.688, -.694], frame.material);
        panel(g, f, [5.84, .051, 1.21], [u, 3.56, -.689], sill.material);
        for (const t of [-1, 1]) {
          panel(g, f, [.282, 3.19, .862], [u + t * 2.83, 1.945, -.884], wall.material);
          panel(g, f, [.136, 2.989, .063], [u + t * 2.83, 1.955, -.442], amber.material);
          for (const dx of [.584, 1.417, 2.24]) panel(g, f, [.237, .049, .237], [u + t * dx, 3.525, -.648], amber.material);
        }
        // The smaller boxes sit within the window reveals, below the large screen.
        for (const [x, y, w] of (i ? [[-9.09, 7.57, 11.66], [11.69, 12.39, 9.94]] :
          [[-8.57, 7.57, 12.07], [7.22, 12.39, 11.28]])) {
          panel(g, f, [w, 1.865, .264], [x, y, -.543], frame.material);
          const light = y > 10 ? blue : amber;
          plate(light, x - w / 2 + .114, x + w / 2 - .114, y - .823, y + .823, .398);
          for (const t of [-1, 1]) for (let k = 0; k < 3; k++) {
            const s = x + t * (w / 2 - .621 - k * .57);
            frame.quad(at(s, y - .813, .378), at(s + .419, y + .813, .378),
              at(s + .19, y + .813, .378), at(s - .229, y - .813, .378));
          }
        }
      }
    }

    plantDeck(g, frame, sill, vent, wall);
    for (const part of [wall, sill, frame, vent, vision, clear, amber, blue, rose]) part.flush();
    return group();
  },
};

// One continuous, framed lightbox on the north half of the Yunjin Road
// frontage. Keep the changing adverts abstract, without tenant artwork.
function eastScreen(g: CityGeometry, f: Face, frame: Members, blue: Members, rose: Members, amber: Members) {
  const u = -1.86, v = 17.372;
  panel(g, f, [32.28, 4.952, .912], [u, v, -.418], frame.material);
  const p = (x: number, y: number, d = 0) => f(u + x, v + y, .071 + d);
  blue.quad(p(15.87, -2.2), p(15.87, 2.2), p(-15.87, 2.2), p(-15.87, -2.2));
  for (let i = 0; i < 60; i++) {
    const x = (k: number) => -15.87 + .529 * k;
    const wave = (k: number) => .614 + .787 * Math.sin(k * .177) - .41 * Math.sin(k * .327);
    const point = (k: number, h: number) => p(x(k), wave(k) + h, .027);
    const j = i + 1;
    rose.quad(p(x(j), -2.2, .027), point(j, -.22), point(i, -.22), p(x(i), -2.2, .027));
    amber.quad(point(j, -.162), point(j, .114), point(i, .114), point(i, -.162));
  }
  for (let k = 0; k < 20; k++) {
    const t = k * Math.PI / 10;
    const arc = (a: number, r: number) => p(7.83 + Math.cos(a) * r, .633 + Math.sin(a) * r, .04);
    amber.quad(arc(t, 1.19), arc(t + Math.PI / 10, 1.19), arc(t + Math.PI / 10, .994), arc(t, .994));
  }
}

function mallSign(g: CityGeometry, f: Face, font: Font, frame: Members, blue: Members) {
  // The fixed lettering sits clear of the sloping upper cladding. Resolve
  // the four Chinese characters as strokes, including 绿, not in sign-font.
  const logo = (text: string, x: number, y: number, w: number, h: number) =>
    wordmark(g, f, font, text, [x, y, .029], w, h, blue.material,
      { depth: .076, weight: 0, curveSegments: 2, spacing: .03 });
  logo('GRC', -13.32, 19.066, 4.52, 1.589);
  logo('CLUB', -3.19, 19.092, 3.47, 1.066);
  const glyph = (x: number, strokes: number[][]) => {
    const point = (u: number, v: number) => f(x + u * .117, 19.662 - v * .117, .094);
    for (const s of strokes) for (let j = 2; j < s.length; j += 2) {
      const a = s[j - 2], b = s[j - 1], c = s[j], d = s[j + 1];
      const r = .324 / Math.hypot(c - a, d - b), dx = (d - b) * r, dy = (a - c) * r;
      blue.quad(point(a - dx, b - dy), point(c - dx, d - dy), point(c + dx, d + dy), point(a + dx, b + dy));
    }
  };
  const water = [[.3, .2, 2.1, 1.6], [0, 3.4, 2, 4.8], [.1, 9.6, 2.3, 6.5]];
  glyph(-10.62, [[2.5, 0, .1, 3.6, 2.3, 3.3], [3, 2.1, .3, 6.5, 3.4, 5.9], [0, 9, 3.5, 8.1],
    [4, .6, 9, .6, 9, 4.1], [4.4, 2.4, 9, 2.4], [3.3, 4.1, 10.3, 4.1],
    [6.9, 4.1, 6.9, 9.9, 5.4, 9.7], [4, 5, 5.4, 6.5], [3.7, 9.1, 6.7, 7],
    [9.9, 5.1, 8.4, 6.6], [7, 5.6, 8.5, 7.8, 10.5, 9.3]]);
  glyph(-9.22, [[1.5, .6, 1.5, 8.1], [0, 3.3, 3.2, 3.3], [0, 8.7, 3.7, 7.5],
    [3, 4.8, 9.8, 2.4, 9.6, 6.5, 8.3, 6.3], [6.9, 0, 6.9, 8.1], [4.4, 1.6, 4.4, 9.6, 10.1, 9.6, 10.4, 8]]);
  glyph(-7.82, [...water, [6, 0, 6.8, 1.1], [3.2, 3.2, 3.2, 1.5, 10, 1.5, 10, 3.2],
    [8.6, 2.7, 4.3, 3.5, 4.3, 7.3], [4.3, 5, 10, 5], [8.2, 5, 8.2, 7.3],
    [2.8, 7.3, 10.5, 7.3], [5.4, 8, 3, 10], [7.7, 8, 10.2, 10]]);
  glyph(-6.42, [...water, [3.3, 1.4, 9.8, 1.4], [6.6, 1.4, 6.6, 9], [2.7, 9, 10.3, 9]]);
  for (const x of [-13.9, -10.33, -7.24, -3.63]) {
    panel(g, f, [.117, .134, .561], [x, 18.306, -.271], frame.material);
    panel(g, f, [.067, .927, .132], [x, 18.765, -.033], frame.material);
  }
  panel(g, f, [13.63, .056, .11], [-8.396, 18.283, .058], blue.material);
}

// Two groups of rooftop equipment follow the north and south halves of the
// folded plan. Keep a clear perimeter around the atrium canopy and parapet.
function plantDeck(g: CityGeometry, frame: Members, sill: Members, vent: Members, wall: Members) {
  for (const [cx, cz, w, d] of [[-.41, -23.4, 16.7, 28.7], [5.91, 13.91, 15.36, 32.33]]) {
    const left = cx - w / 2, right = cx + w / 2, north = cz - d / 2, south = cz + d / 2;
    g.box([w, .27, d], [cx, 20.135, cz], vent.material);
    const screen: Plan = [[left, north], [right, north], [right, south], [left, south]];
    screen.forEach((a, i) => {
      const b = screen[(i + 1) % 4], width = length(a, b), f = front(a, b);
      const count = Math.ceil(width / 2.62), pitch = width / count;
      for (const y of [20.31, 21.674, 23.04]) frame.strut(f(-width / 2, y), f(width / 2, y), .117);
      for (let row = 0; row < 8; row++) {
        const y = 20.52 + row * .33;
        vent.quad(f(width / 2, y, -.103), f(width / 2, y + .186, -.061),
          f(-width / 2, y + .186, -.061), f(-width / 2, y, -.103));
      }
      for (let j = 0; j < count; j++) {
        const u = j * pitch - width / 2;
        frame.strut(f(u, 20.27), f(u, 23.04), .107);
        frame.strut(f(u, 20.31), f(u + pitch, 23.04), .073);
        frame.strut(f(u, 23.04), f(u + pitch, 20.31), .073);
      }
    });
    g.box([w * .57, 2.712, 5.42], [cx + 1.04, 21.626, north + 4.1], wall.material);
    g.box([w * .57 + .24, .128, 5.66], [cx + 1.04, 23.046, north + 4.1], sill.material);
    for (let i = 0; i < 3; i++) {
      const z = north + 9.82 + i * 3.63;
      g.box([5.43, 1.295, 2.86], [cx + 1.08, 20.9175, z], sill.material);
      g.box([5.47, .709, 2.877], [cx + 1.08, 21.046, z], vent.material);
      for (const x of [cx - .133, cx + 2.29]) {
        const at = (j: number, r: number) => [x + Math.cos(j * Math.PI / 6) * r, 21.59, z + Math.sin(j * Math.PI / 6) * r] as [number, number, number];
        for (let j = 0; j < 12; j++) {
          frame.triangle(at(j, .954), at(0, 0), at(j + 1, .954));
          if (j % 2 === 0) sill.triangle([x, 21.615, z], [at(j + 1, .836)[0], 21.615, at(j + 1, .836)[2]],
            [at(j, .666)[0], 21.615, at(j, .666)[2]]);
        }
      }
      sill.strut([cx - 1.62, 21.12, z], [left + 1.483, 21.12, z], .46);
    }
    sill.strut([left + 1.483, 21.12, north + 4], [left + 1.483, 21.12, north + 17.3], .46);
    sill.strut([left + 1.252, 21.12, north + 4], [cx, 21.12, north + 4], .46);
    g.box([w - 4, 1.14, 4.183], [cx, 20.84, south - 3.65], wall.material);
    for (let i = 0; i < 7; i++) {
      g.box([w - 4.6, .237, .193], [cx, 21.512, south - 5.17 + i * .493], vent.material);
    }
  }
}
