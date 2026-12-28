import type { Members } from './space-shanghai-tower-members';
import {
  bar, jambs, lip, pair, pitch, plane, roof, run, second, strip, third, type Edge, type Kit,
} from './space-shanghai-yinbo-building-kit';

// Use the same recessed lights on all four elevations. The front rank has a
// narrow opening sash beneath a fixed transom. The two service elevations
// keep the larger masonry piers and simpler divisions of the side wing.
function casement(k: Kit, e: Edge, bay: number, level: number, low: number, high: number) {
  const { m } = k, { width, bays, face: f, name } = e;
  const back = name === 'east' || name === 'fude';
  const arc = name === 'bend', pitch = width / bays;
  const mid = pitch * (bay + .5);
  const pier = back ? .79 : arc ? .346 : .41;
  const l = mid - (pitch - pier) * .5, r = mid + (pitch - pier) * .5;
  const height = high - low;
  const code = (bay * 37 + level * 13 + bays * 7 + (arc ? 5 : 0)) % 29;
  const glass = code < 5 ? m.occupied : code % 3 === 0 ? m.blind : m.window;
  const sill = level === 2 ? .137 : .085;
  const at = -.174;
  // The drips span the piers. The recessed glazing closes the individual
  // openings, including the deep side returns and the full-depth head.
  strip(m.wall, e, bay * pitch, l, low, high, 0);
  strip(m.wall, e, r, (bay + 1) * pitch, low, high, 0);
  jambs(m.lining, f, l, r, low, high, at);
  strip(m.lining, e, l, r, high, high, at, 0);
  strip(m.lining, e, l, r, low, low, 0, sill);
  strip(m.stone, e, l, r, low, low + .045, sill);
  strip(m.stone, e, l, r, low + .045, low + .062, sill, at);
  const transom = high - (level === 2 ? .521 : .387);
  const count = back ? 3 : 4;
  const step = (r - l) / count;
  for (const i of run(count)) {
    const x = l + step * i, end = x + step;
    const open = !back && i === 1 && (code === 11 || code === 25 || code === 6);
    const blind = !back && !open && code % 7 === 1 && i <= 1;
    plane(open ? m.shadow : glass, f, x, end, low + .042, high, at - .009);
    if (open) {
      // Top-hung vent. Both arms meet the lower rail and the jambs.
      const bottom = low + .128, top = transom - .042, out = .11;
      plane(m.stair, f, x + .042, end - .042, bottom, top, out, -.124);
      for (const a of [x + .048, end - .048]) {
        m.alloy.strut(f(a, bottom, out), f(a, top, -.124), .048);
        m.frame.strut(f(a, bottom + .17, at), f(a, bottom + .103, out - .023), .018);
      }
      bar(m.alloy, f, x + step / 2, bottom, out, step - .049, .055, .053);
    }
    if (blind) {
      const b = high - .399 - .065 * (code % 9);
      plane(m.shade, f, x + .022, end - .022, b, high - .033, at + .003);
      plane(m.frame, f, x + .018, end - .018, b, b + .032, at + .006);
    }
  }
  for (const i of run(count + 1)) {
    const x = i === 0 ? l + .032 : i === count ? r - .032 : l + step * i;
    bar(m.alloy, f, x, (high + low) / 2, -.148, i === 2 ? .077 : .057, height - .052, .084);
  }
  const rail = (y: number, h: number, material: Members) => {
    if (arc) lip(material, e, l, r, y - .5 * h, y + .5 * h, -.096, at);
    else bar(material, f, mid, y, -.144, r - l - .032, h, .094);
  };
  rail(low + .085, .063, m.alloy);
  rail(transom, .053, m.alloy);
  rail(high - .039, .055, m.alloy);
  if (!back) {
    strip(m.frame, e, l, r, high - .092, high - .068, -.114);
    if (level <= 3) for (const s of pair) {
      const x = mid + s * .074;
      bar(m.frame, f, mid + s * .045, low + .699, -.093, .076, .037, .039);
      bar(m.frame, f, x, low + .64, -.082, .023, .142, .035);
    }
  }
}

function stairBay(k: Kit, e: Edge, level: number, bottom: number, top: number) {
  const { m } = k, { face: f, width, bays } = e;
  const span = width / bays, a = .154, b = span - .141;
  const floor = bottom + .22;
  strip(m.wall, e, 0, a, bottom, top, 0);
  strip(m.wall, e, b, span, bottom, top, 0);
  jambs(m.lining, f, a, b, bottom, top, -.559);
  plane(m.stair, f, a, b, bottom, top, -.568);
  const mid = (a + b) * .5;
  bar(m.frame, f, mid, floor + .21, -.463, b - a, .497, .216);
  bar(m.stone, f, mid, floor + .45, -.289, b - a - .012, .106, .57);
  bar(m.strip, f, mid, floor + .41, -.01, b - a - .104, .024, .044);
  for (const u of [a, mid, b]) bar(m.frame, f, u, (bottom + top) / 2, -.514, .086, top - bottom - .023, .127);
  for (const y of [floor + 1.613, top - .256]) {
    bar(m.frame, f, mid, y, -.51, b - a - .061, .076, .147);
  }
  if (level % 2 === 0) plane(m.blind, f, a + .061, mid - .061, floor + .55, floor + 1.56, -.556);
}

// Fold the landing lights into the return immediately to the right of the
// rounded bank of windows, as seen from Tiantong Road. At level two the
// taller picture windows sit below the first continuous drip course.
export function storeys(k: Kit, e: Edge) {
  const { m } = k;
  const back = e.name === 'east' || e.name === 'fude';
  const start = e.name === 'wusong' ? 1 : 0;
  const a = start * e.width / e.bays, b = e.width;
  for (let level = 2; level <= 10; level++) {
    const base = level === 2 ? second : third + pitch * (level - 3);
    const top = level === 2 ? third : base + pitch;
    const bottom = base + (level === 2 ? .48 : back ? .787 : .704);
    const head = top - (level === 2 ? .486 : back ? .541 : .537);
    if (start) stairBay(k, e, level, base, top);
    strip(m.wall, e, a, b, base, bottom, 0);
    strip(m.wall, e, a, b, head, top, 0);
    for (let i = start; i < e.bays; i++) casement(k, e, i, level, bottom, head);
    if (back) {
      strip(m.lining, e, a, b, base + .065, base + .108, .008);
      continue;
    }
    const at = base + .296;
    lip(m.stone, e, a, b, at, at + .098, .097);
    strip(m.lining, e, a, b, at - .043, at, .013);
    lip(m.stone, e, a, b, head + .034, head + .12, .142);
    strip(m.frame, e, a, b, head + .018, head + .049, .102);
    strip(m.strip, e, a, b, head + .07, head + .106, .147);
    for (let i = start + 1; i < e.bays; i++) {
      const x = (i / e.bays) * b;
      for (const y of [head + .078, at + .054]) {
        bar(m.lining, e.face, x, y, .092, .084, .156, .142);
      }
    }
  }
  strip(m.wall, e, 0, b, roof, roof + .808, 0);
  lip(m.stone, e, 0, b, roof + .808, roof + .896, .091);
  strip(m.frame, e, 0, b, roof + .756, roof + .79, .014);
}
