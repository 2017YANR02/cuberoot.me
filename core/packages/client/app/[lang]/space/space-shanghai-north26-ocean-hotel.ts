import {
  centreRing, dining, eaves, hands, lobby, oceanStudio, pitch, rooms, span, wing, type Hotel,
} from './space-shanghai-bund-ocean-hotel-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Jin Yikai, Shanghai's first high-rise revolving restaurant. The original
// account gives 960 aluminium panels, 96 windows and 24 trusses per level.
// https://yangtze.silkroadinfo.org.cn/2016/8/8/2008814151054101.pdf
// The 3/4/3 distribution of courses is inferred from the present shell.
const bays = 96, step = Math.PI * 2 / bays;
const cap = lobby + 98.34;

function cladding(k: Hotel, r: number, y: number, topRadius: number, top: number) {
  const { parts, m } = k;
  const dr = topRadius - r, dy = top - y, length = Math.hypot(dr, dy);
  // Work in the plane of each tapered panel. The short hems meet the
  // standing seams of the next bay without covering its blue light strip.
  const frame = (i: number) => {
    const f = centreRing(i * step, r);
    return (u: number, rise: number, out: number) =>
      f(u, y + (rise * dy - out * dr) / length, (rise * dr + out * dy) / length);
  };
  for (let i = 0; i < bays; i++) {
    const a = frame(i), b = frame(i + 1);
    // Each fourth seam is the projecting steel rib of the host building.
    if (i % 4) {
      const lo = .038, hi = length - .038;
      parts(m.steel).quad(a(-.032, lo, 0), a(0, lo, .029), a(0, hi, .029), a(-.032, hi, 0));
      parts(m.dark).quad(a(0, lo, .029), a(.032, lo, 0), a(.032, hi, 0), a(0, hi, .029));
    }
    const left = i % 4 ? .031 : .075, right = (i + 1) % 4 ? -.031 : -.075;
    for (let row = 1; row < 3; row++) {
      const h = row * length / 3;
      const p = a(left, h, .039), q = b(right, h, .039);
      parts(m.dark).quad(a(left, h - .024, 0), b(right, h - .024, 0), q, p);
      parts(m.steel).quad(p, q, b(right, h + .031, 0), a(left, h + .031, 0));
    }
  }
}

function roof(k: Hotel) {
  const { parts, m, plane } = k;
  cladding(k, 13.321, lobby + 90.024, 13.813, dining - .18);
  cladding(k, 13.94, cap + .18, 12.048, cap + 2.89);
  // Three rails above the windows divide the fascia in four. Recess
  // the short joints into their gaps instead of crossing the bright rails.
  for (let i = 0; i < bays; i++) {
    if (i % 4 === 0) continue;
    const f = centreRing(i * step, 14.994);
    let foot = dining + 3.216;
    for (let j = 0; j < 4; j++) {
      const head = j === 3 ? cap - .41 : dining + 3.422 + j * .399;
      const z0 = j === 0 ? -.037 : 0, z1 = j === 3 ? -.03 : 0;
      parts(m.steel).quad(f(-.017, foot, z0), f(.017, foot, z0),
        f(.017, head, z1), f(-.017, head, z1));
      foot = head + .11;
    }
  }
  // Turn a shallow cowl over each of the existing service intakes.
  for (let i = 3; i < bays; i += 6) {
    const f = centreRing(i * step, 8.934);
    const w = 1.365, top = cap + 5.398, foot = cap + 3.634;
    parts(m.steel).quad(f(-w, top, .236), f(w, top, .236),
      f(w, top + .058, -.172), f(-w, top + .058, -.172));
    plane(f, m.dark, -w, w, top - .056, top, .236);
    for (const s of hands) {
      const a = s * 1.303, b = s * w;
      plane(f, m.steel, Math.min(a, b), Math.max(a, b), foot, top, .104);
      const outside = s > 0 ? .104 : -.172, inside = s > 0 ? -.172 : .104;
      parts(m.dark).quad(f(b, foot, outside), f(b, foot, inside),
        f(b, top, inside), f(b, top, outside));
    }
    parts(m.steel).quad(f(-w, foot - .053, .191), f(w, foot - .053, .191),
      f(w, foot, -.172), f(-w, foot, -.172));
  }
}

function steppedWings(k: Hotel) {
  const { parts, m } = k;
  const gap = (j: number) => j === 0 || j === 8 ? .112 : j % 2 ? .102 : .152;
  for (const side of hands) {
    const f = wing(side);
    // The lamp faces terminate where the individual fins step back.
    // Give the shallow fins a real housing behind the projecting light.
    for (let i = 0; i < 8; i++) {
      const inset = i === 0 ? .052 : 0;
      const x = side * (span - pitch * i / 2 - inset);
      const w = (inset || (i % 2 ? .094 : .144)) + .1;
      const h = eaves - 3 * Math.max(0, 4 - Math.floor(i / 1.56));
      if (h >= eaves) continue;
      // The existing light is at .292. Only its four edges receive a
      // return, leaving no second face behind the light at long range.
      const front = (s: number, top: boolean) => f(x + s * w, top ? h : h - .126, .292);
      const back = (s: number, top: boolean) => f(x + s * w, top ? h + .035 : h - .162, .009);
      parts(m.steel).quad(front(-1, true), front(1, true), back(1, true), back(-1, true));
      parts(m.dark).quad(back(-1, false), back(1, false), front(1, false), front(-1, false));
      for (const s of hands) {
        parts(m.steel).quad(front(s, s < 0), back(s, s < 0), back(s, s > 0), front(s, s > 0));
      }
    }
    // Folded sill aprons stay below the guest glazing. The two parts
    // start in the same wall and break around the alternating narrow fins.
    for (let i = 0; i < 8; i++) {
      const a = side * (pitch * i / 2 + gap(i));
      const b = side * (pitch * (i + 1) / 2 - gap(i + 1));
      const l = Math.min(a, b), r = Math.max(a, b);
      for (let j = 0; j < 20; j++) {
        const y = rooms + 3 * j + .885;
        const p = f(l, y - .066, .126), q = f(r, y - .066, .126);
        parts(m.copper).quad(f(l, y - .126), f(r, y - .126), q, p);
        parts(m.steel).quad(p, q, f(r, y - .008), f(l, y - .008));
      }
    }
  }
}

export const oceanHotel26: ShanghaiSite = {
  key: 'oceanHotelCrownPanels26',
  ways: [],
  requires: [310766269],
  build(lots, material, font) {
    const k = oceanStudio(lots, material, font);
    const { g, m } = k;
    const name = 'Ocean Hotel Shanghai folded metalwork';
    for (const mat of [m.steel, m.dark, m.copper]) mat.name = mat.name.replace(g.group.name, name);
    g.group.name = name;
    roof(k);
    steppedWings(k);
    return k.complete();
  },
};
