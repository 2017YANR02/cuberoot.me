import { cooler, windowBay } from './space-shanghai-banks31-laobaidu-windows';
import { both, edge, ground, type Tower, type YanlordKit } from './space-shanghai-banks31-laobaidu-yanlord-kit';
import { crown } from './space-shanghai-banks31-laobaidu-yanlord-roof';
import { length, type Face, type Plan } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';

// Sweep each vertical mullion and glazed segment once. Short opaque
// spandrels sit outside the glass, preserving the stepped pink cornice.
function curvedStack(k: YanlordKit, f: Face, x: number, w: number, t: Tower, count: number, phase: number) {
  const { ivory, pane, charcoal, aluminium } = k;
  const base = t.first, top = base + count * t.pitch - .218;
  const profile: Face = (u, h, d = 0) => f(x + u, h, .137 + d + Math.min(.931, w * .184) * (1 - 4 * u * u / w ** 2));
  const n = w > 3.943 ? 4 : 3;
  for (let j = 0; j < n; j++) {
    const a = (j / n - .5) * w, b = a + w / n;
    sheet(pane, profile, base, top, a, b, 0, phase + j, 0, phase + j + 1, count);
    sheet(aluminium, profile, base, top, a, a + .059, .031);
    for (let i = 0; i < count; i++) {
      const y = base + i * t.pitch;
      sheet(i >= count - t.pink ? k.pink : ivory, profile, y - .218, y + .857, a, b, .055);
      sheet(charcoal, profile, y + .791, y + .888, a, b, .087);
      if (y < 13) sheet(charcoal, profile, y + t.pitch - .597, y + t.pitch - .529, a, b, .067);
    }
  }
  for (const s of both) {
    const u = w / 2 * s;
    sheet(aluminium, f, base, top, x + u - .076, x + u + .076, .211);
    k.box(k.ivory, f, x + u, base, .071, .113, top - base, .173);
  }
}

function windowStrip(k: YanlordKit, f: Face, x: number, y: number, w: number, h: number, n: number, i: number) {
  const { pane, charcoal, aluminium } = k;
  const a = x - w / 2, b = x + w / 2;
  sheet(pane, f, y, y + h, a, b, .038, i, 0, i + n, 1);
  if (y < 15) sheet(charcoal, f, y + h - .373, y + h - .322, a, b, .071);
  sheet(aluminium, f, y - .074, y + .022, a - .036, b + .036, .107);
  for (let j = 1; j < n; j++) {
    const u = a + j * w / n;
    sheet(charcoal, f, y, y + h, u - .029, u + .029, .075);
  }
}

// Weathered cages and exposed condensers alternate in the open shafts.
function stack(k: YanlordKit, f: Face, y: number, w: number, i: number) {
  if (i % 7 === 0) return;
  const x = Math.min(.593, (w - 1.104) * .45);
  if (i < 3) {
    cooler(k, f, x, y + .52, i + 1, .953);
    return;
  }
  const { box, ivory, charcoal, aluminium } = k;
  box(i % 5 === 0 ? aluminium : ivory, f, x, y + .477, .272, .934, .694, .564);
  for (let j = 0; j < 2; j++) {
    const a = y + .62 + j * .212;
    sheet(charcoal, f, a, a + .106, x - .351, x + .351, .577);
  }
  sheet(aluminium, f, y + .401, y + .533, x - .532, x + .532, .58);
}

function balcony(k: YanlordKit, f: Face, u: number, y: number, w: number, h: number, i: number) {
  const { box, paint, pane, charcoal, aluminium } = k;
  box(paint, f, u, y, .419, w, .236, .896);
  sheet(charcoal, f, y + .243, y + h - .362, u - w / 2 + .185, u + w / 2 - .185, .036);
  sheet(pane, f, y + .323, y + h - .468, u - w / 2 + .251, u + w / 2 - .251, .053, i, 0, i + 3, 1);
  sheet(aluminium, f, y + .77, y + .926, u - w / 2, u + w / 2, .902);
  sheet(charcoal, f, y + 1.152, y + 1.239, u - w / 2, u + w / 2, .912);
  for (let j = 0; j <= 6; j++) {
    const x = u + (j / 6 - .5) * w;
    sheet(aluminium, f, y + .211, y + 1.185, x - .024, x + .024, .891);
  }
}

function entry(k: YanlordKit, f: Face, high: number, western: boolean) {
  const { box, paint, red, glass, aluminium, charcoal, light, ivory } = k;
  const w = western ? 8.003 : 7.247;
  box(red, f, 0, .026, .08, w, high, .173);
  sheet(charcoal, f, ground, 3.066, -2.486, 2.486, .193);
  sheet(glass, f, ground + .073, 2.967, -2.368, 2.368, .217, 0, 0, 4, 1);
  for (let i = -2; i <= 2; i++) box(aluminium, f, i * 1.164, ground, .256, .092, 2.822, .081);
  for (const s of both) {
    box(ivory, f, 2.855 * s, .027, .228, .421, 3.438, .461);
    box(light, f, s * 2.855, 1.641, .504, .124, .739, .105);
    for (const y of [.913, 1.613]) box(ivory, f, s * .21, y, .314, .042, .062, .155);
    box(aluminium, f, s * .21, .913, .376, .044, .744, .058);
  }
  for (let j = 0; j < 2; j++) box(k.stone, f, 0, .014 + j * .095, .834 - .149 * j,
    w - j * .617, .098, 1.7 - j * .341);
  box(paint, f, 0, 3.159, 1.001, w + .512, .777, 2.088);
  box(ivory, f, 0, 3.887, 1.037, w + .574, .159, 2.209);
  box(light, f, 0, 3.113, 1.774, 4.534, .052, .086);
  for (let i = 0; i < 3; i++) box(aluminium, f, 0, 3.342 + i * .157, 2.052, w + .531, .034, .026);
}

function serviceStack(k: YanlordKit, f: Face, x: number, w: number, t: Tower, count: number) {
  const top = t.first + count * t.pitch, step = top - (t.pink + 3) * t.pitch;
  const u = x - .22 * w;
  sheet(k.paint, f, t.first, step, x - w / 2, x + w / 2, .028);
  sheet(k.pink, f, step, top, x - w / 2, x + w / 2, .034);
  k.box(k.aluminium, f, u - .603, t.first, .124, .104, top - t.first, .117);
  for (let i = 0; i < count; i++) {
    const y = t.first + i * t.pitch;
    sheet(k.pane, f, y + .878, y + 2.314, x + .132, x + w / 2 - .428, .08);
    if (i < 3) cooler(k, f, u, y + .336, i, .939);
    else if (i % 5 !== 0) {
      const a = y + .316 + .083 * (i % 3);
      sheet(k.aluminium, f, a - .056, a + .691, u - .472, u + .472, .396);
      sheet(k.ivory, f, a, a + .594, u - .432, u + .432, .411);
      sheet(k.charcoal, f, a + .137, a + .439, u - .352, u + .083, .432);
      k.aluminium.quad(f(u - .416, a, .401), f(u + .416, a, .401), f(u + .416, a, .033), f(u - .416, a, .033));
    }
  }
}

export function tower(k: YanlordKit, ring: Plan, t: Tower) {
  const south = t.name === 'SW' || t.name === 'SE';
  const count = t.levels - (south ? 1 : 4), top = t.first + count * t.pitch, split = top - t.pitch * t.pink;
  const area = ring.reduce((s, [x, z], j) => {
    const [u, v] = ring[(j + 1) % ring.length];
    return s + x * v - z * u;
  }, 0);
  const { box, paint, pink, ivory, stone, aluminium } = k;
  if (south) k.slab(stone, ring, -.37, ground);
  k.slab(paint, ring, south ? ground : t.first, split);
  k.slab(pink, ring, split, top);
  k.slab(stone, ring, top, top + .151);
  ring.forEach((a, j) => {
    const b = ring[(j + 1) % ring.length], f = area > 0 ? edge(b, a) : edge(a, b);
    const w = length(a, b), vent = t.vents.includes(j), curvedBay = t.bays.includes(j);
    const countX = Math.max(1, Math.round(w / (curvedBay ? 4.962 : 3.771)));
    const pitch = w / countX;
    box(ivory, f, 0, top + .112, -.013, w + .106, .485, .209);
    if (w > 2.171) {
      box(pink, f, 0, split - .207, .027, w + .028, .215, .104);
      box(k.red, f, 0, top - .232, .037, w + .044, .234, .134);
    }
    if (w < 1.114) return;
    if (south) {
      const door = t.hall === j;
      if (door) entry(k, f, t.first, t.name === 'SW');
      for (let ix = 0; ix < countX; ix++) {
        const x = (ix + .5 - countX / 2) * pitch;
        if ((door && Math.abs(x) < 4.387 + pitch / 2) || pitch < 2.106) continue;
        windowBay(k, f, x, 1.029, pitch - .883, 1.875, 3, ix + j, aluminium, true);
      }
    }
    if (j === t.side) {
      const left = -4.375, right = 4.062;
      sheet(k.glass, f, t.first, top, left, right, .125, 0, 0, 5, count);
      for (let i = 0; i < count; i++) {
        const y = t.first + i * t.pitch;
        box(k.aluminium, f, -.146, y, .18, 8.636, .199, .279);
        for (const s of both) {
          const u = s * (w / 2 - 2.079);
          windowStrip(k, f, u, y + .847, 2.28, 1.64, 2, 5 * i + s);
        }
      }
      for (let i = 0; i <= 5; i++) box(aluminium, f, left + i * 1.687, t.first, .213, .112, top - t.first, .219);
      return;
    }
    if (vent) {
      for (let i = 0; i < count; i++) stack(k, f, t.first + i * t.pitch, w, i);
      k.aluminium.strut(f(-.338, t.first - .014, .149), f(-.338, top, .149), .101);
      return;
    }
    if (w < 1.667) return;
    for (let ix = 0; ix < countX; ix++) {
      const x = (ix + .5 - countX / 2) * pitch, mark = (j * 11 + ix) % 17;
      const service = !curvedBay && pitch >= 3.01 && (countX >= 4 && ix === countX - 2 ||
        south && j === t.hall && ix === 0 || t.name === 'SW' && j === 14 && ix === 1);
      if (service) serviceStack(k, f, x, pitch - .117, t, count);
      else if (curvedBay) curvedStack(k, f, x, pitch - .211, t, count, mark);
      else for (let i = 0; i < count; i++) {
        const y = t.first + t.pitch * i;
        if (t.balcony.includes(j) && ix === 0) balcony(k, f, x, y, pitch - .247, t.pitch, i + mark);
        else windowStrip(k, f, x, y + .871, pitch * (pitch < 2.41 ? .564 : .702), 1.551,
          pitch < 2.734 ? 1 : 2, mark + i);
      }
      if (ix === 0 || curvedBay) {
        const q = x - pitch / 2;
        box(ivory, f, q, t.first - .053, .064, .174, split - t.first, .228);
        box(pink, f, q, split - .053, .073, .192, top - split, .246);
      }
    }
  });
  crown(k, t, top);
}
