import { printSign } from './space-bund-chen-square-inscriptions';
import { arc } from './space-shanghai-banks31-dongjiadu-hall';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { streetBlock, type StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import { between, front, localFace, scaled, sides, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, loft, panel, plain, top } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// The insurer's older Zhongshan Nan Lu building and A1 are two distinct
// sites. The chamfered pink tower carries a round lantern, not a flat roof.
const lobby = 8.89;
const eave = 58.41;
const drum = 66.64;
const pi = Math.PI;

function portico(k: StreetBlock, e: Face) {
  const { m } = k;
  const steps = 7;
  box(m.stone, 0, .36, .979, 12.34, 1.511, 2.03, e);
  for (let i = 0; i < steps; i++) {
    const z = 2.14 + i * .321, h = 1.061 - i * .145;
    box(m.trim, 0, h / 2 - .197, z, 10.26, h + .394, .329, e);
    panel(m.iron, 0, h - .072, z + .172, 10.25, .024, e);
  }
  box(m.stone, 0, 6.714, 1.073, 12.38, 2.1, 2.278, e);
  box(m.trim, 0, 5.713, 1.132, 12.64, .18, 2.441, e);
  box(m.iron, 0, 7.808, 1.077, 12.57, .186, 2.481, e);
  box(m.trim, 0, 7.987, 1.18, 12.78, .205, 2.447, e);
  for (let i = -10; i <= 10; i++) panel(m.trim, i * .57, 5.954, 2.291, .303, .272, e);
  printSign(k.g, e, k.font, 'PICC', [-2.98, 6.855, 2.35], 3.21, 1.04, m.lamp.material, .075);
  printSign(k.g, e, k.font, '中国人保', [1.948, 6.866, 2.356], 4.671, .821, m.lamp.material);
  sheet(m.door, e, 1.095, 5.629, -4.72, 4.72, .177, 0, 0, 6, 1);
  for (let i = -3; i <= 3; i++) jamb(m.bronze, e, i * 1.554, 1.114, 5.66, .134, .346, .153);
  box(m.bronze, 0, 4.587, .229, 9.412, .259, .28, e);
  for (const side of both) {
    const u = side * 5.416;
    box(m.stone, u, 3.376, 1.056, 1.32, 4.659, 2.114, e);
    for (let j = 0; j < 8; j++) panel(m.iron, u, 1.393 + j * .513, 2.139, 1.31, .034, e);
    box(m.trim, u, 5.334, 1.033, 1.462, .32, 2.351, e);
    box(m.lamp, side * 2.306, 5.572, 1.623, 3.891, .119, .087, e);
    for (const x of [-3.108, 0, 3.108])
      box(m.bronze, x + side * .19, 2.434, .343, .043, .975, .195, e);
  }
}

function entrance(k: StreetBlock, p: Plan) {
  const { m } = k;
  k.footing(p, .576);
  sides(p, (a, b, i, w) => {
    const f = front(a, b), n = Math.ceil(w / 3.57);
    sheet(m.door, f, .576, lobby, -w / 2, w / 2, 0, 0, 0, n * 2, 2);
    for (let j = 0; j <= n; j++) {
      const u = (j / n - .5) * (w - .812);
      if (i !== 2 || Math.abs(u) > 6.92) jamb(m.stone, f, u, .55, lobby, .869, .358);
    }
    const band = (u: number, span: number) => {
      panel(m.stone, u, 4.569, .14, span, 1.386, f);
      panel(m.trim, u, 4.213, .425, span, .256, f);
      panel(m.iron, u, 4.936, .384, span, .129, f);
    };
    if (i === 2) {
      const halfDoor = 5.41;
      for (const side of both) band(side * (w / 2 + halfDoor) / 2, w / 2 - halfDoor);
    } else band(0, w);
    if (i === 2) portico(k, f);
  });
  k.slab(scaled(p, 1.033), lobby - .597, .592, m.stone);
}

function offices(k: StreetBlock, p: Plan, back: boolean) {
  const { m } = k;
  const rows = back ? 8 : 15, lo = back ? 4.57 : lobby;
  const hi = back ? 32.14 : eave - 2.14, pitch = (hi - lo) / rows;
  sides(p, (a, b, i, w) => {
    const f = front(a, b), n = Math.max(1, Math.floor(w / 3.24)), bay = w / n;
    sheet(m.glass, f, lo, hi, -w / 2, w / 2, 0, i * 31, 0, i * 31 + n, rows);
    for (let j = 0; j <= n; j++) {
      const edge = j === 0 || j === n;
      const u = (j / n - .5) * (w - bay * .376);
      jamb(m.stone, f, u, lo, hi, bay * (edge ? .411 : .344), edge ? .428 : .243);
    }
    for (let j = 0; j < rows; j++) {
      const y = lo + pitch * j;
      const belt = j === rows - 2 && !back;
      panel(belt ? m.iron : m.stone, 0, y + .564, belt ? .49 : .169, w, 1.244, f);
      panel(belt ? m.roof : m.trim, 0, y + 1.118, belt ? .53 : .304, w, .192, f);
      panel(m.stone, 0, y + pitch - .122, .151, w, .26, f);
    }
    if (back) return;
    panel(m.stone, 0, eave - 1.044, .095, w, 2.21, f);
    if (i === 2 || i === 4 || i === 6) {
      printSign(k.g, f, k.font, '中国人保', [0, eave - .986, .773], 10.51, 1.957, m.letter.material);
    } else if (i === 1 || i === 3 || i === 5) {
      printSign(k.g, f, k.font, 'PICC', [0, eave - .981, .775], Math.min(w - .31, 6.14), 1.682, m.letter.material, .045);
    }
  });
  if (back) return;
  k.slab(scaled(p, 1.051), hi - .226, .497, m.iron);
  k.slab(scaled(p, 1.064), eave - .092, .291, m.roof);
  k.slab(scaled(p, 1.041), eave + .194, .32, m.trim);
}

function lantern(k: StreetBlock) {
  const { m } = k;
  const ring = ellipse(19.5, 19.5, 10);
  k.slab(ring, eave + .497, drum - eave - .442, m.stone);
  sides(ring, (a, b) => {
    const f = front(a, b), spring = drum - 2.891;
    const pt = (i: number) => f(1.281 * Math.cos(pi * i / 9), spring + 1.586 * Math.sin(pi * i / 9), .097);
    sheet(m.glass, f, 59.627, spring, -1.287, 1.287, .091, 0, 0, 2, 1);
    for (let j = 0; j < 9; j++) m.glass.triangle(f(0, spring, .097), pt(j), pt(j + 1));
    arc(m.iron, f, 0, spring, .154, 1.22, 1.519, .145, 9);
    for (const side of both) {
      jamb(m.trim, f, side * 1.403, 59.594, spring, .268, .22);
      jamb(m.iron, f, side * .476, 59.632, spring + 1.469, .103, .173);
    }
    for (const y of [61.733, spring]) panel(m.iron, 0, y, .161, 2.649, .112, f);
    panel(m.trim, 0, 59.594, .204, 3.088, .195, f);
    panel(m.iron, 0, drum - .584, .134, 6.143, .17, f);
  });
  k.slab(ellipse(20.46, 20.46, 20), drum, .681, m.roof);
  k.slab(ellipse(19.74, 19.74, 20), drum + .665, .44, m.bronze);
  const y = drum + 1.093, r = 9.138;
  const cap = (t: number, angle: number, radius = r) =>
    plain(radius * Math.cos(t) * Math.cos(angle), y + 7.218 * Math.sin(t), radius * Math.cos(t) * Math.sin(angle));
  const n = 20;
  for (let i = 0; i < n; i++) {
    const a = 2 * pi * i / n, b = 2 * pi * (i + 1) / n;
    for (let j = 0; j < 6; j++) {
      const t = pi * j / 14, next = pi * (j + 1) / 14;
      m.copper.quad(cap(t, a), cap(next, a), cap(next, b), cap(t, b));
    }
    m.copper.triangle(cap(3 * pi / 7, a), plain(0, y + 7.218), cap(3 * pi / 7, b));
    if (!(i % 2)) m.bronze.chain(Array.from({ length: 8 }, (_, j) => cap(pi * j / 14, a, r + .051)), .126, 3);
  }
  loft(m.bronze, plain, 0, 0, ellipse(2.14, 2.14, 10), [[74.704, 1], [75.22, .79], [75.713, .33]]);
  m.iron.strut(plain(0, 75.646), plain(0, 79.728), .203, 6);
  box(m.lamp, 0, 79.762, 0, .242, .233, .242);
}

function rear(k: StreetBlock, p: Plan) {
  const { m } = k;
  k.footing(p, 4.571);
  sides(p, (a, b, i, w) => {
    const f = front(a, b);
    sheet(m.door, f, .312, 3.912, 1.04 - w / 2, w / 2 - 1.04, .076, 0, 0, Math.round(w / 1.75), 1);
    if (i === 2) box(m.bronze, 0, 3.77, 1.061, 9.09, .346, 2.379, f);
  });
  offices(k, p, true);
  k.slab(scaled(p, 1.019), 32.13, .376, m.trim);
  const [x, z] = between(p[0], p[2], .5);
  const f = localFace(x, z, Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]));
  box(m.plant, 0, 33.964, 0, 24.3, 3.072, 11.93, f);
  top(m.roof, -12.23, 12.23, -6.012, 6.012, 35.524, f);
  for (let j = -1; j <= 1; j++) box(m.iron, 7.41 * j, 35.583, 0, 5.77, .121, 8.33, f);
}

export const insuranceSite: ShanghaiSite = {
  key: 'dongjiaduPICC',
  ways: [369549537, 369549508],
  build(lots, material, font) {
    const k = streetBlock('Zhongshan Nan Lu 700', [239, 4013], lots, material, font);
    const p = k.outline(369549537);
    entrance(k, p);
    offices(k, p, false);
    lantern(k);
    rear(k, k.outline(369549508));
    return k.complete();
  },
};
