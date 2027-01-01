import { printSign } from './space-bund-chen-square-inscriptions';
import { lundaCourt } from './space-shanghai-banks31-dongjiadu-lunda-rear';
import { lundaBays, lundaWay, pedestalX, pedestalZ } from './space-shanghai-banks31-dongjiadu-waima-plan';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { streetBlock, type StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import { front, length, localFace, planPoint, scaled, sides, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// Waima Road at Laiyi Wharf Street. A projecting window band above the
// entrance carries a cylindrical glazed corner between full-height fins.
const lobby = 5.671, base = 23.68, shoulder = 27.286;
const eave = 78.167, pitch = (eave - shoulder) / 12;

function entry(k: StreetBlock, f: Face) {
  const { m } = k;
  const width = 9.281;
  box(m.stone, 0, 6.317, .73, width + 1.729, 4.132, 1.61, f);
  box(m.trim, 0, 8.387, .864, width + 2.042, .273, 1.937, f);
  box(m.bronze, 0, 4.621, 1.839, width + .587, .267, 3.861, f);
  box(m.iron, 0, 4.814, 1.84, width + .35, .122, 3.627, f);
  printSign(k.g, f, k.font, '974', [0, 6.595, 1.715], 3.145, 1.214, m.bronze.material);
  sheet(m.door, f, .182, 4.56, -3.854, 3.854, .669, 0, 0, 6, 1);
  for (let j = -3; j <= 3; j++)
    jamb(m.bronze, f, j * 1.286, .182, 4.512, .114, .862, .632);
  for (const side of both) {
    const u = side * pedestalX;
    box(m.stone, u, 2.237, .812, 1.462, 4.597, 1.784, f);
    box(m.trim, u, .461, 1.075, 1.769, 1.116, 2.414, f);
    box(m.iron, u, .194, pedestalZ, 1.412, 1.216, 2.357, f);
    box(m.roof, u, .859, pedestalZ, 1.475, .134, 2.429, f);
    box(m.trim, u, 1.014, pedestalZ, 1.291, .216, 2.265, f);
    m.bronze.strut(f(u, 4.804, 3.278), f(u, 7.125, 1.397), .106, 6);
    box(m.lamp, 1.941 * side, 4.454, 3.258, 3.556, .082, .157, f);
    for (const x of [-2.57, 0, 2.57]) box(m.bronze, x + side * .169, 1.566, .938, .04, .956, .119, f);
  }
  box(m.trim, 0, -.113, 1.141, width + .128, .576, 2.379, f);
  box(m.roof, 0, -.178, 2.551, width + .682, .434, .497, f);
}

function facade(k: StreetBlock, f: Face, w: number, i: number) {
  const { m } = k;
  const n = i === 2 ? lundaBays : Math.ceil(w / 4.581);
  const walk = i === 2, main = walk || !i, span = w / n;
  sheet(m.door, f, .18, lobby, -w / 2, w / 2, 0, 0, 0, n * 3, 1);
  sheet(m.glass, f, lobby, eave, -w / 2, w / 2, 0, 26 * i, 0, 26 * i + n * 3, 17);
  for (let j = 0; j <= n; j++) {
    const u = (j / n - .5) * (w - .867), edge = !j || j === n;
    const cap = edge ? eave + .923 : eave + .217;
    jamb(m.stone, f, u, .168, cap, edge ? 1.02 : .841, edge ? .845 : .561);
    if (main) {
      panel(m.trim, u, cap / 2, edge ? .863 : .581, .257, cap, f);
      panel(m.lamp, u + .238, cap - .953, edge ? .886 : .614, .072, 1.064, f);
    }
    if (j === n) continue;
    for (const t of [-.154, .154]) {
      const x = (j + .5 + t - n / 2) * span;
      panel(m.iron, x, eave / 2, .072, .106, eave - .38, f);
    }
  }
  for (let j = 0; j < 17; j++) {
    const y = j < 4 ? lobby + (base - lobby) * j / 4 : j === 4 ? base : shoulder + (j - 5) * pitch;
    panel(m.stone, 0, y + .207, .251, w, .914, f);
    panel(m.trim, 0, y + .639, .324, w, .136, f);
    panel(m.iron, 0, y + 1.396, .104, w, .13, f);
    panel(m.iron, 0, y + 3.125, .092, w, .075, f);
  }
  box(m.stone, 0, eave - .326, .222, w, .751, .556, f);
  if (walk) entry(k, turn(f, -span, 0, 0));
}

function corner(k: StreetBlock, f: Face, w: number) {
  const { m } = k;
  const half = w / 2;
  sheet(m.glass, f, .182, base, -half, half, 0, 0, 0, 12, 5);
  for (let i = 1; i < 12; i++) panel(m.iron, (.5 - i / 12) * w, base / 2, .093, .149, base - .42, f);
  const floors = [0, lobby, lobby + 4.502, lobby + 9.004, lobby + 13.505];
  for (const y of floors) {
    panel(m.iron, 0, y + 1.762, .147, w, .144, f);
    panel(m.iron, 0, y + 3.679, .147, w, .142, f);
    if (y) box(m.stone, 0, y + .338, .269, w, .721, .685, f);
  }
  box(m.stone, 0, base / 2, .582, 1.29, base, 1.302, f);
  for (const side of both) {
    const u = (half - 1.322) * side;
    jamb(m.stone, f, u, .158, eave + 1.013, 2.742, 1.155);
    const x = side * 3.766;
    box(m.stone, x, 14.978, .527, 6.536, .938, .621, f);
    for (let j = -9; j <= 9; j++) panel(m.trim, x + j * .324, 14.976, .873, .119, .888, f);
  }
  for (const y of [base, shoulder - .289]) box(m.trim, 0, y, 1.194, 15.683, .343, 2.632, f);
  box(m.stone, 0, (base + shoulder) / 2, 1.125, 15.538, shoulder - base, 2.487, f);
  for (let i = 0; i < 6; i++) {
    const u = (i - 2.5) * 2.248;
    sheet(m.glass, f, base + .691, shoulder - .945, u - .61, u + .61, 2.443);
    panel(m.iron, u, base + 1.456, 2.493, 1.238, .116, f);
  }
  const r = 6.342;
  const point = (i: number) => {
    const a = (i / 10 - .5) * 1.783;
    return planPoint(f, r * Math.sin(a), r * Math.cos(a) - 4.056);
  };
  for (let i = 0; i < 10; i++) {
    const a = point(i), b = point(i + 1), g = front(b, a), span = length(a, b);
    m.roof.triangle(f(0, eave + .156, -.42), [a[0], eave + .156, a[1]], [b[0], eave + .156, b[1]]);
    sheet(m.glass, g, shoulder, eave + .06, -span / 2, span / 2, 0, i, 0, i + 1, 12);
    panel(m.iron, -span / 2, (shoulder + eave) / 2, .094, .084, eave - shoulder, g);
    for (let j = 0; j < 12; j++) {
      const y = shoulder + j * pitch;
      panel(m.stone, 0, y + .383, .133, span + .026, .861, g);
      panel(m.iron, 0, y + 1.611, .111, span + .022, .124, g);
      panel(m.iron, 0, y + 3.097, .111, span + .022, .093, g);
    }
    box(m.stone, 0, eave - .294, .041, span + .057, .844, .412, g);
  }
  for (const side of both) {
    const u = side * 5.68;
    jamb(m.stone, f, u, shoulder - .482, eave + .753, 1.676, 1.295, -.173);
    panel(m.trim, u - side * .762, (shoulder + eave) / 2, 1.343, .214, eave - shoulder, f);
    box(m.lamp, u, eave + .703, 1.211, 1.354, .076, .123, f);
  }
}

export const lundaSite: ShanghaiSite = {
  key: 'dongjiaduLunda', ways: [lundaWay],
  build(lots, material, font) {
    const k = streetBlock('Lunda Financial Tower', [316, 4351], lots, material, font, 0xb3aca2);
    const { m } = k, p = k.outline(lundaWay);
    k.footing(p, .189, m.roof);
    sides(p, (a, b, i, w) => {
      if (i === 4 || i === 5) return;
      const f = front(a, b);
      if (i === 1) corner(k, f, w);
      else facade(k, f, w, i);
    });
    lundaCourt(k, p, base, pitch, eave);
    k.slab(scaled(p, 1.015), eave - .22, .332, m.roof);
    const f = localFace(.807, -3.058, .334);
    box(m.plant, 0, 79.418, 0, 17.72, 2.342, 22.44, f);
    box(m.trim, 0, 80.685, 0, 17.893, .284, 22.63, f);
    for (const side of both) {
      const u = side * 4.259;
      for (const z of [-6, 0, 6]) top(m.iron, u - 3.516, u + 3.516, z - 2.523, z + 2.523, 80.857, f);
      m.roof.strut(f(u, 80.873, -10.436), f(u, 80.873, 10.436), .254);
    }
    return k.complete();
  },
};
