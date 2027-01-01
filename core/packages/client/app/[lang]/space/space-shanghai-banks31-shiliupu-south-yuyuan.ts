import {
  front, length, offsetPoint, planPoint, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { grade, office, type Office } from './space-shanghai-banks31-shiliupu-kit';

const lot = 858838998;
const lobby = 5.64, pitch = 3.75;
const terrace = lobby + pitch * 11;

// The 13th floor is a glazed drum with flared sides. The adjacent vertical
// screen tops the western stair core, not the middle of the round wing.
function rotunda(k: Office, f: Face) {
  const { roof, frame, glass, pier } = k;
  const n = 42;
  const point = (i: number, r: number, y: number) => f(29.29 + r * Math.cos(i * 2 * Math.PI / n), y,
    -19.04 + r * Math.sin(i * 2 * Math.PI / n));
  const y = terrace + 4.436;
  for (let i = 0; i < n; i++) {
    const a = point(i, 13.747, terrace), b = point(i + 1, 13.747, terrace);
    const c = point(i, 15.203, y), d = point(i + 1, 15.203, y);
    glass.quad(a, c, d, b, 0, 0, 2, 1);
    frame.strut(a, c, .129);
    pier.quad(c, point(i, 15.203, y + .368), point(i + 1, 15.203, y + .368), d);
    roof.triangle(f(29.29, y + .368, -19.04), point(i + 1, 15.203, y + .368), point(i, 15.203, y + .368));
    frame.strut(point(i, 14.923, y - .91), point(i + 1, 14.923, y - .91), .095);
  }
  for (const r of [6.7, 9.61]) for (let i = 0; i < n; i++)
    frame.strut(point(i, r, y + .433), point(i + 1, r, y + .433), .136);
  box(f, roof, 28.89, y + .82, -19.04, 7.463, .948, 6.831);
  box(f, k.plant, 28.89, y + 1.467, -19.04, 6.821, .382, 6.116);
  k.cooling(f, 26.777, -.26, terrace + .199, 4);
}

function stairCrown(k: Office, f: Face) {
  const { plant, frame, glass, pier } = k;
  box(f, pier, 7.226, terrace + 1.739, -5.603, 12.874, 3.552, 9.514);
  const x = 4.159, z = -5.668;
  box(f, plant, x, terrace + 5.442, z, 6.23, 4.924, 10.112);
  for (let j = 0; j < 4; j++) {
    const wide = j % 2, w = wide ? 10.51 : 6.78;
    const side = shift(shift(f, x, z, Math.PI / 2 * j), 0, wide ? 3.39 : 5.255);
    const count = wide ? 7 : 4;
    sheet(glass, side, terrace + 3.378, terrace + 8.192, -w / 2, w / 2, .042, 0, 0, count, 3);
    for (let i = 0; i <= count; i++) cap(side, frame, w * (i / count - .5), terrace + 5.84, .064, .087, 4.842, .144);
    for (const dy of [3.488, 5.062, 6.645, 8.213]) box(side, frame, 0, terrace + dy, .032, w + .176, .145, .198);
  }
}

function inscription(k: Office, f: Face) {
  // The current address uses vertical characters. Keep the lettering on
  // its own tangent plane, with small shadow returns on the joint covers.
  const { frame, dark, warm } = k;
  const seal = k.add(k.finish('Ochre roundel', 0xc75738, .18, .45, .317));
  const p = (i: number, r: number, d: number) =>
    f(3.521 + r * Math.cos(i * Math.PI / 16), 47.513 + r * Math.sin(i * Math.PI / 16), d);
  for (let i = 0; i < 32; i++) {
    seal.triangle(f(3.521, 47.513, .337), p(i, 1.703, .337), p(i + 1, 1.703, .337));
    frame.quad(p(i, 1.703, .337), p(i, 1.703, -.122), p(i + 1, 1.703, -.122), p(i + 1, 1.703, .337));
    frame.strut(p(i, 1.492, .357), p(i + 1, 1.492, .357), .041);
  }
  [...'豫园股份'].forEach((ch, i) => {
    const y = 43.612 - 4.064 * i;
    k.sign(f, dark, ch, 3.591, y - .089, .268, 2.94, 3.036);
    k.sign(f, warm, ch, 3.521, y, .358, 2.94, 3.036);
  });
}

// Trace the quarter-turn at the neck, the full north arc and the much
// smaller quarter circle at the southeast corner in the lot's own axes.
function perimeter(axes: Face) {
  const points: Plan = [[0, 0], [-.05, -11.205], [10.38, -11.27]];
  const arc = (x: number, z: number, r: number, a: number, b: number, count: number) => {
    for (let j = 0; j <= count; j++) {
      const t = (a + (b - a) * j / count) * Math.PI / 180;
      points.push([x + r * Math.cos(t), z + r * Math.sin(t)]);
    }
  };
  arc(10.45, -15.3, 4.03, 77, 8, 5);
  arc(29.29, -19.04, 15.31, 164, 390, 30);
  points.push([48.96, -11.3]);
  arc(44.72, -.09, 4.261, 0, 90, 5);
  points.push([7.96, 4.2], [8.06, 0]);
  const loop = [points[points.length - 1], ...points, points[0]];
  return (out: number) => points.map((_, i) => planPoint(axes, ...offsetPoint(loop, i + 1, -out)));
}

function strip(m: Members, a: Point, b: Point, c: Point, d: Point, lo: number, hi: number) {
  m.quad([a[0], lo, a[1]], [c[0], hi, c[1]], [d[0], hi, d[1]], [b[0], lo, b[1]], 0, 0, length(a, b), hi - lo);
}

export const yuyuan: ShanghaiSite = {
  key: 'shiliupuFuxing2', ways: [lot],
  build(lots, material, font) {
    const k = office('Fuxing East Road 2 Yuyuan', [48.3, 3244.8], lots, material, font, 0xada59a, 0x455461);
    const { pier, glass, frame, dark } = k;
    const plan = k.outline(lot);
    const f = shift(front(plan[7], plan[8]), -length(plan[7], plan[8]) / 2, 0);
    const trace = perimeter(f);
    const core = trace(-.873), skin = trace(0), edge = trace(.169);
    const last = skin.length - 1;
    const lip = trace(-.756);
    for (const idx of [last, 0, 1, 2]) edge[idx] = lip[idx];
    k.foundation(core, terrace + .038, pier);
    k.slab(edge, terrace - .106, .308, k.roof);
    skin.forEach((a, i) => {
      const next = (i + 1) % skin.length;
      const b = skin[next];
      const w = length(a, b), face = front(a, b), below = front(core[i], core[next]);
      const bw = length(core[i], core[next]), bays = Math.max(1, Math.round(bw / 1.635));
      const stair = i === 0 || i === 1 || i === last;
      const round = i >= 8 && i <= 37;
      const innerA = core[i], innerB = core[next], outerA = edge[i], outerB = edge[next];
      // Keep the west entrance and its canopy inside the stair core span.
      sheet(k.lobby, below, grade, lobby, -bw / 2, bw / 2, .027, 0, 0, bays, 1);
      if (i === 0) {
        k.entrance(below, 0, .073, 6.63);
        k.canopy(below, 0, -.131, bw - .29, 4.212, 4.535, 8);
      }
      if (round || w > 3.25) {
        cap(below, pier, bw / 2 - .102, (lobby + grade) / 2, .267, .436, lobby - grade, .682);
      }
      if (stair) {
        for (let j = 0; j < 11; j++) {
          const lo = lobby + j * pitch + 1.549;
          if (i === 0) {
            sheet(dark, below, lo + .643, lo + 1.557, -bw / 2, bw / 2, .041);
            sheet(glass, below, lo + .644, lo + 1.55, -.943, 2.234, .069, 0, 0, 3, 1);
          } else if (i === 1) {
            sheet(glass, below, lo, lo + 2.175, -bw / 2, -bw / 2 + 3.515, .055, 0, 0, 3, 1);
          }
        }
      } else {
        sheet(glass, below, lobby, terrace, -bw / 2, bw / 2, .027, 0, 0, bays, 11);
        if (round) cap(below, frame, bw / 2 - .039, (lobby + terrace) / 2, .05, .098, terrace - lobby, .106);
      }
      for (let j = 0; j < 11; j++) {
        const lo = lobby + j * pitch - .218;
        const hi = lo + (stair ? .155 : j > 8 ? 1.205 : 1.805);
        if (stair) {
          box(below, frame, 0, lo + .024, .081, bw + .141, .149, .179);
        } else {
          const c = outerA, d = outerB;
          strip(pier, c, d, c, d, lo, hi);
          strip(pier, innerA, innerB, c, d, lo, lo);
          strip(frame, c, d, innerA, innerB, hi, hi + .035);
          if (i === 2) strip(pier, innerA, c, innerA, c, lo, hi);
          if (i === last - 1) strip(pier, d, innerB, d, innerB, lo, hi);
          if (round && j > 8) {
            frame.strut(face(-w / 2, hi + .464), face(w / 2, hi + .464), .065);
            cap(face, frame, -w / 2, hi + .228, -.013, .066, .525, .094);
          }
        }
      }
    });
    rotunda(k, f);
    stairCrown(k, f);
    inscription(k, shift(f, 7.041, -10.46, Math.PI));
    return k.complete();
  },
};
