import { between, front, length, scaled, sides, type Face } from './space-shanghai-block';
import { box, cap } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { grade, office, riverLot, type Office } from './space-shanghai-banks31-shiliupu-kit';

const way = 185831247;
const hall = 6.52, pitch = 3.41;
const terrace = hall + 6 * pitch, lintel = terrace + 2 * pitch, cornice = lintel + 9 * pitch;

// The roof at 99 Zhongshan South Road is recognisable from the river:
// a dark flared drum behind four pale, outward-canting stone returns.
function crown(k: Office, f: Face, span: number, depth: number) {
  const { dark, frame, pier, roof } = k;
  const lining = k.add(k.finish('Brushed silver funnel', 0x9ba1ab, .44, .42, .061));
  const center = -depth / 2;
  const y = cornice;
  const point = (i: number, r: number, h: number) => {
    const t = Math.PI * i / 16;
    return f(r * Math.cos(t), h, center + r * Math.sin(t));
  };
  for (let i = 0; i < 32; i++) {
    // Outside, inside, and the dark lip of the shallow bowl.
    const lo = point(i, 8.14, 73.64), hi = point(i, 11.47, 79.73);
    const nextLo = point(i + 1, 8.14, 73.64), nextHi = point(i + 1, 11.47, 79.73);
    lining.quad(lo, hi, nextHi, nextLo);
    dark.quad(point(i + 1, 7.98, 73.64), point(i + 1, 11.31, 79.73),
      point(i, 11.31, 79.73), point(i, 7.98, 73.64));
    dark.strut(hi, nextHi, .45);
    frame.strut(lo, hi, .114);
    pier.quad(point(i, 8.21, y), point(i, 8.21, 73.69), point(i + 1, 8.21, 73.69), point(i + 1, 8.21, y));
    if (i % 2 === 0)
      dark.quad(point(i, 8.32, 67.45), point(i, 8.32, 71.4), point(i + 1.51, 8.32, 71.4), point(i + 1.51, 8.32, 67.45));
    roof.triangle(f(0, 73.65, center), nextLo, lo);
    if (i % 2 === 0) frame.strut(point(i, 1.52, 74.38), hi, .128);
  }
  for (const h of [67.02, 70.65, 73.56])
    frame.chain(Array.from({ length: 32 }, (_, i) => point(i, 8.38, h)), .235, 4, true);
  for (const r of [1.52, 5.32, 9.61])
    frame.chain(Array.from({ length: 32 }, (_, i) => point(i, r, 74.38 + .538 * (r - 1.52))), .169, 4, true);
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const x = s * (span / 2 - 6.42), z = center + t * (depth / 2 - 5.8);
    const w = 9.73, h = 6.24;
    box(f, pier, x, (y + 74) / 2, z, w, 74 - y, h);
    for (let j = -1; j <= 1; j++) {
      const u = x + j * 2.36;
      box(f, dark, u, 71.13, z + t * h / 2, 1.34, 2.86, .11);
      box(f, frame, u, 71.14, z + t * (h / 2 + .092), .074, 2.84, .12);
    }
    // The white shrouds splay at the top. A separate cap closes the
    // return, so the cooling equipment is still visible from above.
    const lean: Face = (u, height, d = 0) =>
      f(x + u, height, z + d + t * Math.max(0, height - 74) * .397);
    box(lean, pier, 0, 76.28, 0, w, 4.62, h);
    box(lean, roof, 0, 78.63, 0, w + .13, .166, h + .11);
    box(lean, dark, s * (w / 2 + .021), 76.46, 0, .121, .91, 1.68);
  }
  for (const s of [-1, 1]) {
    k.cooling(f, 0, center + s * 14.62, y, 3, 2.93);
    k.cooling(f, s * 14.39, center, y, 2, 2.82);
  }
}

// Gold ornaments in the open double-height recess above the granite base.
function urn(f: Face, m: Members, x: number) {
  const profile: [number, number][] = [[1.07, .64], [1.86, .82], [1.97, 1.59], [1.72, 2.41], [1.13, 2.69]];
  const p = (i: number, r: number, h: number) =>
    f(x + r * Math.cos(i * Math.PI / 6), terrace + h, -5.63 + r * Math.sin(i * Math.PI / 6));
  for (let i = 0; i < 12; i++) {
    for (let j = 1; j < profile.length; j++)
      m.quad(p(i, ...profile[j - 1]), p(i, ...profile[j]), p(i + 1, ...profile[j]), p(i + 1, ...profile[j - 1]));
    m.triangle(p(i, 1.13, 2.69), p(i, 0, 2.69), p(i + 1, 1.13, 2.69));
  }
}

function officeFloors(k: Office, f: Face, w: number, side: number, base: number, count: number) {
  const { glass, dark, frame, pier } = k;
  const bank = (side % 2 === 0);
  const lo = base + .074, hi = base + pitch * count - .058;
  const half = w / 2 - 2.22;
  const n = bank ? 12 : 9;
  sheet(glass, f, lo, hi, -half, half, .047, 0, 0, n, count);
  // The street elevation has narrow horizontal slots. The short end
  // has near-square punched windows, with blind panels at the edges.
  for (let i = 0; i <= n; i++) {
    const u = half * (2 * i / n - 1);
    const edge = i === n || i === 0;
    const width = edge ? 1.84 : bank ? .931 : 2.46;
    cap(f, pier, u, (lo + hi) / 2, .145, width, hi - lo, .247);
    if (edge) continue;
    if (bank && i > 1 && i < n - 1) {
      sheet(frame, f, lo, hi, u + width * .52, u + width * .59, .12);
    } else if (!bank) {
      sheet(dark, f, lo, hi, u - width / 2, u - width / 2 + .071, .267);
    }
  }
  for (let j = 0; j < count; j++) {
    const y = base + pitch * j;
    box(f, pier, 0, y + .636, .17, w, 1.32, .351);
    const top = y + pitch;
    sheet(pier, f, top - (bank ? .39 : 1.16), top + .037, -half, half, .294);
    if (bank) {
      sheet(dark, f, y + 1.268, y + 1.369, -half, half, .257);
      if (j >= count - 2) for (let a = 0; a < n; a++) {
        const u = half * ((2 * a + 1) / n - 1);
        sheet(k.roof, f, y + 1.28, top - .38, u - .994, u + .994, .158);
      }
    } else {
      sheet(dark, f, top - .41, top - .286, -w / 2 + .55, w / 2 - .55, .379);
    }
  }
  box(f, pier, 0, hi - .149, .183, w, .39, .412);
}

export const jiaoyin: ShanghaiSite = {
  key: 'shiliupuJiaoyin',
  ways: [way],
  build(lots, material, font) {
    const k = office('Jiaoyin Building 99', [-146.7, 3021.95], lots, material, font, 0xc6bcb0, 0x283b4d);
    const { pier, frame, warm, roof, dark, lobby } = k;
    const gilt = k.add(k.finish('Gold ornament', 0xd9a047, .62, .29, .121));
    const letters = k.add(k.finish('Ivory bank lettering', 0xeee8de, .33, .39, .916));
    const blue = k.add(k.finish('Blue sign backing', 0x193c78, .22, .37, .127));
    const [nw, ne, se, sw] = riverLot(k.outline(way));
    // Road 745677071 already overlaps the southeast side of the old
    // placeholder by 1.84 m. Set only this return back off the roadway.
    const ring = [nw, ne, between(se, ne, 2.83 / length(ne, se)), between(sw, nw, 2.83 / length(nw, sw))];
    const centre = between(ring[0], ring[2], .5);
    const road = front(ring[3], ring[0]);
    const w = length(ring[0], ring[3]), d = length(ring[0], ring[1]);
    k.foundation(ring, grade + .047, pier);
    k.slab(ring, hall, terrace - hall, pier);
    k.slab(ring, lintel, cornice - lintel, pier);
    k.slab(ring, terrace - .33, .36, roof);
    k.slab(ring, cornice - .16, .174, roof);
    const base = scaled(ring, .878, centre);
    sides(base, (a, b, i, span) => {
      const f = front(a, b);
      sheet(lobby, f, grade, hall, -span / 2, span / 2, 0, 0, 0, 15, 2);
      for (let j = 1; j < 15; j++) {
        const u = span * (j / 15 - .5);
        k.transom(f, u, 0, hall, i === 3 && Math.abs(u) < 4.42);
      }
      if (i === 3) k.entrance(f, 0, 0, 8.39);
    });
    sides(ring, (a, b, i, span) => {
      const f = front(a, b);
      for (const s of [-1, 1]) {
        box(f, pier, s * (span / 2 - 3.78), terrace / 2, -1.264, 7.48, terrace, 3.421);
        box(f, roof, s * (span / 2 - 3.78), terrace + .226, -.986, 7.55, .46, 3.12);
        box(f, pier, s * 7.12, hall / 2 + .1, -.183, 1.04, hall, 1.21);
      }
      box(f, pier, 0, hall - .21, -.25, span, .54, 1.134);
      officeFloors(k, f, span, i, hall, 6);
      officeFloors(k, f, span, i, lintel, 9);
      box(f, pier, 0, lintel - .292, .057, span, .655, .676);
      const band = span * .418;
      box(f, pier, 0, terrace + pitch, -4.16, band, 2 * pitch, 8.71);
      sheet(lobby, f, terrace, lintel, -band / 2 + .6, band / 2 - .6, .251, 0, 0, 7, 2);
      box(f, dark, 0, cornice + .09, -.085, span, .187, .553);
      if (i === 2 || i === 3) {
        for (let j = -4; j <= 4; j++)
          frame.strut(f(2.73 * j, cornice, -.38), f(2.73 * j, cornice + 3.31, -.38), .147);
        box(f, dark, 0, cornice + 1.42, -.412, 22.58, .264, .214);
        k.sign(f, letters, '交通银行', 0, cornice + 2.05, -.193, 21.18, 3.69);
      }
    });
    k.slab(scaled(ring, .429, centre), terrace, lintel - terrace, k.plant);
    for (const s of [-1, 1]) {
      box(road, pier, s * 13.14, terrace + .36, -5.63, 5.79, .724, 6.14);
      urn(road, gilt, s * 13.14);
    }
    box(road, frame, 0, 4.63, .531, 11.62, .27, 6.31);
    box(road, blue, 0, 4.79, 3.53, 11.697, .84, .379);
    box(road, warm, 0, 4.37, 3.43, 11.54, .092, .163);
    k.sign(road, letters, '交通银行', 0, 4.79, 3.73, 3.71, .587);
    crown(k, road, w, d);
    return k.complete();
  },
};
