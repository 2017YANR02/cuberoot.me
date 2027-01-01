import { both, count, first, type MaoxingKit } from './space-shanghai-banks31-laobaidu-maoxing-kit';
import { cooler, windowBay } from './space-shanghai-banks31-laobaidu-windows';
import type { Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';

// The two end quarters return to a deep, flat front. The glazing and the
// balustrade share this profile so a low view cannot see into the wall.
export function bay(k: MaoxingKit, f: Face, x: number, w: number, pitch: number, phase: number) {
  const { gray, pane, charcoal, ivory, aluminium } = k;
  const base = first - .157, top = base + count * pitch, w2 = w / 2, r = Math.min(.852, w * .269);
  const profile: Face = (u, y, d = 0) => f(x + u, y, d + .096 + Math.sqrt(Math.max(0, r * r -
    Math.max(0, r - w2 + Math.abs(u)) ** 2)));
  const lip = w2 - r;
  const a = [-w2, -lip - .866 * r, -lip - .5 * r, -lip, -lip / 3, lip / 3, lip,
    lip + .5 * r, lip + .866 * r, w2];
  for (let j = 1; j < a.length; j++) {
    const l = a[j - 1], b = a[j];
    sheet(pane, profile, base, top, l, b, 0, phase + j, 0, phase + j + 1, count);
    if (j !== 2 && j !== 9) aluminium.strut(profile(l, base, .045), profile(l, top, .045), .065);
    for (let i = 0; i < count; i++) {
      const y = base + i * pitch;
      sheet(gray, profile, y, y + 1.341, l, b, .077);
      sheet(i % 5 === 2 ? ivory : charcoal, profile, y + 1.325, y + 1.393, l, b, .105);
      if (i < 4) {
        sheet(aluminium, profile, y + pitch - .399, y + pitch - .334, l, b, .063);
        gray.quad(profile(l, y, .098), profile(l, y, .002), profile(b, y, .002), profile(b, y, .098));
      }
    }
    gray.quad(profile(l, base, .087), f(x + l, base), f(x + b, base), profile(b, base, .087));
    gray.quad(profile(l, top, .093), profile(b, top, .093), f(x + b, top), f(x + l, top));
    sheet(gray, profile, top - .061, top + .218, l, b, .086);
  }
  for (const s of both) {
    k.box(gray, f, x + w2 * s, base - .035, .098, .142, top - base + .166, .229);
  }
}

// Air conditioning racks are irregular. Only some units have a cover.
// Reserve the continuous strip alongside each rack for the small windows.
export function racks(k: MaoxingKit, f: Face, x: number, w: number, pitch: number, phase: number) {
  const { box, aluminium, pane, ivory, charcoal, gray } = k;
  const shift = w > 2.134 ? -.407 : .023;
  const top = first + count * pitch;
  box(aluminium, f, x + shift - .622, .137, .149, .109, top - .137, .129);
  const u = x + shift;
  for (let i = 0; i < count; i++) {
    const y = first + pitch * i, style = (phase + i * 11) % 17;
    if (w > 2.134) {
      const a = x + .28;
      sheet(pane, f, y + .898, y + 2.28, a, x + w / 2 - .159, .034, phase + i, 0, phase + i + 1, 1);
      sheet(ivory, f, y + 1.843, y + 1.919, a, x + w / 2 - .159, .096);
    }
    if (style === 3 || style === 7) continue;
    if (i < 3) cooler(k, f, u, y + .479, style, .993);
    else {
      const a = y + .361 + .073 * (style % 3);
      box(style % 5 === 2 ? gray : ivory, f, u, a, .282, .969, .673, .561);
      sheet(charcoal, f, a + .095, a + .552, u - .402, u + .031, .581);
      sheet(aluminium, f, a - .076, a + .058, u - .573, u + .551, .596);
    }
  }
}

export function flats(k: MaoxingKit, f: Face, x: number, w: number, pitch: number, phase: number) {
  const panels = w > 3.776 ? 3 : 2, width = w - (w < 2.78 ? .811 : 1.184);
  for (let i = 0; i < count; i++) {
    const y = first + i * pitch;
    if (i < 2) {
      windowBay(k, f, x, y + .866, width, 1.532, panels, phase + i, k.aluminium, true);
      continue;
    }
    const a = x - width / 2, b = x + width / 2;
    sheet(k.pane, f, y + .884, y + 2.382, a, b, .04, phase + i, 0, phase + i + panels, 1);
    sheet(k.aluminium, f, y + .812, y + .919, a - .083, b + .083, .085);
    for (let j = 1; j < panels; j++) {
      const u = a + j * width / panels;
      sheet(k.ivory, f, y + .884, y + 2.382, u - .026, u + .026, .071);
    }
  }
}
