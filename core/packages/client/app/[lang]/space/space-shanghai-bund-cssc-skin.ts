import { front, sides } from './space-shanghai-block';
import {
  axis, box, drum, eastRows, headRows, pair, pane, pavement, pi, pitch, roof, storey,
  upper, westRows, type Cssc, type Face, type Plan,
} from './space-shanghai-bund-cssc-kit';

export const mainWidth = 18.04, mainDepth = 17.29;
export const westFront = -2.34, eastFront = 9.66;
export const westClear = 9.2, eastClear = 7.02;
export const under = upper - .36;
const mainPlan: Plan = [
  [-mainWidth, mainDepth], [-mainWidth, -mainDepth],
  [mainWidth, -mainDepth], [mainWidth, mainDepth],
];
// The short west elevation comprises two wings separated by an actual
// inset. The north and east edges taper with the surveyed six-sided lot.
const westPlan: Plan = [
  [-27.6, westFront], [-27.54, -15.48], [-24.88, -15.48],
  [-24.88, -18.07], [-27.49, -18.07], [-27.09, -35.49],
  [-4.36, -39.23], [12.4, -39.13], [34.13, -31.17], [27.6, westFront],
];
const eastPlan: Plan = [[-14.04, eastFront], [-14.04, -eastFront], [14.04, -eastFront], [14.04, eastFront]];

type Gallery = { level: number; half: number };
function screen(k: Cssc, f: Face, width: number, bays: number, rows: number, seed: number, gallery?: Gallery) {
  const { m } = k, half = width / 2, step = width / bays, top = roof(rows);
  function field(l: number, r: number, start: number, stop: number) {
    pane(m.glass, f, l, r, upper + pitch * start, upper + pitch * stop, 0,
      seed + (half - r) / step, start, (r - l) / step, stop - start);
  }
  if (gallery) {
    const a = gallery.level - 2;
    field(-half, half, 0, a);
    field(-half, -gallery.half, a, a + 1);
    field(gallery.half, half, a, a + 1);
    field(-half, half, a + 1, rows);
    const y = storey(gallery.level);
    pane(m.clear, f, -gallery.half, gallery.half, y, y + 3.22);
    pane(m.glassBand, f, -gallery.half, gallery.half, y + 3.22, y + pitch, .004);
    for (let i = 1; i < 2 * gallery.half / step - .1; i++) {
      box(m.graphite, f, -gallery.half + i * step, y + 1.6, -.048, .098, 3.23, .16);
    }
    box(m.graphite, f, 0, y + 3.11, -.034, gallery.half * 2, .103, .12);
  } else field(-half, half, 0, rows);

  // A third of the modules have a centre stile and a short top light.
  // Keep the office glass behind these strips. None of it crosses the
  // clear viewing bays at the two furnished floors.
  for (let i = 0; i < rows; i++) {
    const y = upper + i * pitch;
    pane(m.glassBand, f, -half, half, y - .23, y + .31, .017);
    pane(m.graphite, f, -half, half, y - .114, y - .031, .034);
    pane(m.metal, f, -half, half, y + .317, y + .354, .025);
    for (let j = 0; j < bays; j++) {
      if ((j - Math.floor(bays / 2)) % 3) continue;
      const u = -half + step * (j + .5);
      pane(m.graphite, f, u - .041, u + .041, y + .304, y + pitch - .222, .04);
      pane(m.graphite, f, u - step / 2, u + step / 2, y + 2.66, y + 2.75, .044);
      if (i > 4 || seed > 70 || j % 2 === 0) continue;
      const p = f(u - step * .415, y + 2.75, .048), q = f(u + step * .415, y + 2.75, .048);
      const a = f(u - step * .415, y + 2.19, .225), b = f(u + step * .415, y + 2.19, .225);
      m.glassBand.quad(b, q, p, a);
      m.graphite.chain([p, a, b, q], .035);
    }
  }
  box(m.graphite, f, 0, upper - .267, .052, width - .012, .183, .162);
  box(m.glassBand, f, 0, top + .295, -.067, width - .018, .87, .231);
  box(m.metal, f, 0, top + .746, -.054, width - .012, .064, .27);

  // Each cover is a folded section with a champagne face, stainless
  // chamfers and black side channels. These continue past the coping.
  for (let i = 0; i <= bays; i++) {
    const end = i === 0 || i === bays, u = -half + step * i + (i === 0 ? .117 : i === bays ? -.117 : 0);
    const lo = upper - .204, hi = top + 1.11;
    const w = end ? .117 : .208;
    const profile: Plan = [[-w, -.029], [-w, .18], [-w * .74, .411], [w * .74, .411], [w, .18], [w, -.029]];
    for (let n = 1; n < profile.length; n++) {
      const [ax, az] = profile[n - 1], [bx, bz] = profile[n];
      const b = n === 3 ? m.stone : n === 1 || n === 5 ? m.graphite : m.metal;
      b.quad(f(u + bx, lo, bz), f(u + bx, hi, bz), f(u + ax, hi, az), f(u + ax, lo, az));
    }
    // Fold top and bottom of the blade back over the mounting rail.
    for (let j = 0; j < 2; j++) {
      const [a, z] = profile[j], [b, d] = profile[j + 1];
      m.metal.quad(f(u + b, hi, d), f(u - b, hi, d), f(u - a, hi, z), f(u + a, hi, z));
      m.graphite.quad(f(u + a, lo, z), f(u - a, lo, z), f(u - b, lo, d), f(u + b, lo, d));
    }
    pane(m.graphite, f, u - w, u + w, hi, top + .671, -.027);
    if (!end && width > 8) {
      box(m.graphite, f, u, lo - .058, .395, .282, .101, .147);
      pane(m.lamp, f, u - .097, u + .097, lo - .071, lo - .026, .473);
      // Only illuminate the base of selected fins, as in the night
      // photograph. This material has no visible daytime face or shadow.
      if (i % 3 !== 1) m.wash.quad(
        f(u + .092, lo + .018, .425), f(u + .146, lo + 3.88, .425),
        f(u - .146, lo + 3.88, .425), f(u - .092, lo + .018, .425));
    }
  }
}

function upperSkin(k: Cssc, frame: Face, plan: Plan, levels: number, divisions: number[], gallery?: Gallery) {
  const { m, slab } = k;
  slab(m.graphite, frame, plan, under, upper);
  slab(m.vents, frame, plan, roof(levels) - .17, roof(levels) + .031);
  sides(plan, (a, b, i, w) => {
    const edge = front(a, b);
    const f: Face = (u, y, d) => {
      const [x, , z] = edge(u, y, d);
      return frame(x, y, z);
    };
    screen(k, f, w, divisions[i], levels, i * 31 + levels, i === plan.length - 1 ? gallery : undefined);
  });
}

// The adjoining office blocks have closed vestibules. Their transparent
// outer layer only covers the entry recess, with a second line of framed
// glass behind it. The accessible HQ lobby is built independently.
function annex(k: Cssc, frame: Face, plan: Plan, address: string) {
  const { m, slab, script } = k;
  const outside = address === '899' ? westFront : eastFront;
  slab(m.court, frame, plan, .014, pavement);
  sides(plan, (a, b, i, w) => {
    const edge = front(a, b);
    const f: Face = (u, y, d) => {
      const [x, , z] = edge(u, y, d);
      return frame(x, y, z);
    };
    const n = Math.max(1, Math.round(w / 1.91)), main = i === plan.length - 1;
    const half = w / 2, bay = w / n;
    const entry = address === '899' ? 6.2 : 4.61;
    const panes = (l: number, r: number, z: number, count: number) => {
      pane(m.glass, f, l, r, pavement, under, z, 61 + i * 9, 18, count, 1);
      for (let j = 0; j <= count; j++) {
        box(m.graphite, f, l + j * (r - l) / count, (pavement + under) / 2, z + .025, .115, under - pavement, .154);
      }
      box(m.metal, f, (r + l) / 2, 4.76, z + .055, r - l, .107, .135);
    };
    if (!main) {
      panes(-half, half, 0, n);
      if (w > 7) for (let j = 1; j < n; j += 4) box(m.stone, f, -half + bay * j, 3.65, .066, .64, 6.9, .247);
      return;
    }
    const count = Math.round((half - entry) / 1.89);
    panes(-half, -entry, 0, count);
    panes(entry, half, 0, count);
    panes(-entry, entry, -2.21, 7);
    pane(m.clear, f, -entry, entry, .245, under, -.015);
    box(m.graphite, f, 0, 4.47, -.006, 2 * entry, .42, .26);
    for (const side of pair) {
      box(m.stone, f, side * (entry - .211), 3.646, -1.068, .47, 6.902, 2.28);
      box(m.metal, f, side * (entry + .096), 3.66, .114, .125, 6.87, .084);
      for (let t = 0; t < 3; t++) {
        const x = side * (t + .5) * (entry - .48) / 3;
        box(m.bronze, f, x, 2.26, .027, .111, 4.2, .135);
        box(m.graphite, f, x, 5.82, .01, .091, 2.58, .14);
        if (t !== 1) continue;
        box(m.chrome, f, x + .19, 1.41, .175, .041, 1.19, .042);
        for (const y of [.94, 1.89]) box(m.chrome, f, x + .19, y, .114, .045, .045, .14);
      }
    }
    box(m.graphite, f, 0, 4.94, 1.72, 2 * entry + 1.38, .24, 3.68);
    for (let i = -3; i <= 3; i++) box(m.lamp, f, i * (entry / 3.5), 4.802, 2.96, .148, .037, .148);
    box(m.bronze, f, 0, 4.94, 3.59, 2 * entry + 1.49, .214, .09);
    script(m.ivory, f, address, [entry - .21, 2.04, .093], .425, .214, .028);
  });
  if (address === '869') box(m.court, frame, 0, .11, outside + 2.65, 28.08, .2, 5.32);
  else box(m.court, frame, 0, .108, outside + .51, 54.98, .204, 1.021);
}

function crown(k: Cssc, f: Face, rows: number, w: number, d: number, ducts: number) {
  const { m } = k, y = roof(rows) + .031;
  box(m.graphite, f, 0, y + .207, 0, w + .46, .414, d + .45);
  box(m.vents, f, 0, y + 1.735, 0, w, 2.76, d);
  box(m.metal, f, 0, y + 3.16, 0, w + .22, .116, d + .22);
  for (const side of pair) {
    for (let j = -2; j <= 2; j++) box(m.graphite, f, j * w / 4, y + 1.756, side * d / 2, .116, 2.69, .142);
    box(m.metal, f, side * (w / 2 - .3), y + 3.68, -d / 2 + .51, .092, 1.01, .089);
    drum(m.red, f, side * (w / 2 - .3), -d / 2 + .51, y + 4.16, y + 4.31, .086, .064, 8);
  }
  for (let i = 0; i < ducts; i++) {
    const x = (i - (ducts - 1) / 2) * 2.71, z = d / 2 + 2.79;
    box(m.graphite, f, x, y + .151, z, 2.35, .302, 2.438);
    box(m.vents, f, x, y + .862, z, 2.168, 1.166, 2.231);
    drum(m.metal, f, x, z, y + 1.39, y + 1.58, .974, .914, 12);
    drum(m.graphite, f, x, z, y + 1.567, y + 1.593, .821, .821, 12);
    drum(m.metal, f, x, z, y + 1.587, y + 1.686, .143, .121, 8);
    for (let c = 0; c < 5; c++) {
      const a = c * pi * .4;
      m.metal.strut(f(x + .093 * Math.cos(a), y + 1.636, z + .093 * Math.sin(a)),
        f(x + .82 * Math.cos(a - .27), y + 1.605, z + .82 * Math.sin(a - .27)), .081, 4, .031);
    }
  }
}

export function csscSkin(k: Cssc) {
  const { hq, east, west } = k;
  upperSkin(k, hq, mainPlan, headRows, [16, 17, 16, 17]);
  upperSkin(k, west, westPlan, westRows, [6, 1, 1, 1, 8, 10, 7, 10, 13, 24], { level: 7, half: westClear });
  upperSkin(k, east, eastPlan, eastRows, [9, 12, 9, 12], { level: 5, half: eastClear });
  annex(k, west, westPlan, '899');
  annex(k, east, eastPlan, '869');
  crown(k, axis(hq, 0, -1.52), headRows, 15.8, 10.22, 5);
  crown(k, axis(west, 1.2, -21.84), westRows, 19.48, 9.1, 6);
  crown(k, axis(east, .2, -2.04), eastRows, 11.2, 6.83, 4);
}
