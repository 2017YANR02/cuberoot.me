import { DoubleSide } from 'three';
import type { Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { eaves, pitch, shop, type Estate } from './space-shanghai-banks31-shiliupu-gongheyuan-kit';

// A different condenser, rails and clothesline in each bay keep the
// individual enclosed verandahs legible from Laotaiping Lane.
function condenser(k: Estate, f: Face, u: number, y: number, screened = false) {
  box(f, k.frame, u, y, .311, 1.063, .081, .716);
  box(f, k.pier, u, y + .375, .341, .918, .686, .467);
  sheet(k.plant, f, y + .092, y + .667, u - .384, u + .181, .609);
  sheet(k.frame, f, y + .523, y + .601, u + .254, u + .339, .613);
  for (let i = -2; i <= 2; i++)
    sheet(k.frame, f, y + .119, y + .638, u - .11 + i * .114, u - .089 + i * .114, .622);
  k.rail.strut(f(u + .465, y + .383, .364), f(u + .564, y + .198, .053), .069);
  if (screened) {
    for (let j = 0; j < 6; j++)
      box(f, k.frame, u, y + .115 + j * .109, .653, 1.031, .076, .11);
    for (const s of [-1, 1])
      box(f, k.frame, u + .501 * s, y + .373, .326, .063, .716, .704);
  }
}

function line(k: Estate, f: Face, y: number, reach: number, seed: number, arm: number) {
  for (const s of [-1, 1])
    k.frame.strut(f(.977 * s, y, reach), f(.977 * s, y + .315, reach + arm), .058);
  k.frame.strut(f(-1.251, y + .305, reach + arm), f(1.267, y + .305, reach + arm), .044);
  k.shirt.material.side = k.cotton.material.side = DoubleSide;
  for (const s of [-1, 1]) {
    const angle = Math.sin(seed * 1.717 + s);
    const lo = y - .408 + .197 * angle;
    const x = s * .444, d = reach + arm;
    const m = angle < -.582 ? k.cotton : angle > .738 ? k.pier : s < 0 ? k.frame : k.shirt;
    const a = f(x - .307, y + .344, d), b = f(x + .316, y + .344, d);
    const q = f(x + .043 * angle, lo, d + .177);
    const v = f(x, y + .342, d);
    m.quad(a, f(x - .319, lo + .048, d + .118), q, v);
    m.quad(v, q, f(x + .313, lo - .029, d + .043), b);
  }
}

function windowUnit(k: Estate, f: Face, x: number, y: number, w: number, angle: number) {
  const l = x - w / 2, r = x + w / 2;
  sheet(k.dark, f, y + .723, y + 2.563, l - .066, r + .066, .039);
  sheet(angle > .573 ? k.glass : k.enclosed, f, y + .803, y + 2.503, l, r, .09, 0, 0, 2, 1);
  sheet(k.frame, f, y + 2.106, y + 2.171, l, r, .124);
  sheet(k.frame, f, y + .768, y + 2.532, x - .029, x + .027, .126);
}

function veranda(k: Estate, f: Face, bay: number, y: number, seed: number, outer: boolean, index: number) {
  const { frame, rail, dark, pier } = k;
  const close = Math.cos(seed * 1.578);
  // The lane converges with the east end of the building. Reduce the
  // projection of each successive verandah and its drying rack.
  const left = -bay / 2, right = bay / 2, reach = outer ? .972 - .034 * index : .784;
  const lo = y + .841, hi = y + pitch - .123;
  box(f, pier, 0, y + .013, reach * .431, bay + .136, .219, reach + .289);
  cap(f, close < -.55 ? rail : pier, 0, y + .453, reach - .045, bay, .784, .174);
  const glazed = close < .79;
  const faces = [f, shift(f, left, reach / 2, Math.PI / 2), shift(f, right, reach / 2, -Math.PI / 2)];
  for (let i = 0; i < faces.length; i++) {
    const g = faces[i], w = i === 0 ? bay : reach, d = i === 0 ? reach : 0;
    if (i) sheet(rail, g, y, lo, -w / 2, w / 2, .022);
    if (glazed) {
      sheet(close < -.367 ? k.enclosed : k.glass, g, lo, hi, -w / 2, w / 2, d + .039, 0, 0, i ? 1 : 4, 1);
      sheet(frame, g, hi - .359, hi - .301, -w / 2, w / 2, d + .065);
      sheet(frame, g, hi - .039, hi + .046, -w / 2, w / 2, d + .076);
    } else {
      sheet(dark, g, y + 1.076, y + 1.147, -w / 2, w / 2, d + .088);
      if (!i) windowUnit(k, g, 0, y, w - .21, seed);
    }
  }
  for (let j = 0; j <= 4; j++) {
    const x = left + j * bay / 4;
    sheet(frame, f, lo, glazed ? hi : y + 1.114, x - .037, x + .037, reach + .089);
  }
  for (const x of [left, right]) {
    const h = glazed ? hi : y + 1.127;
    box(f, dark, x, (lo + h) / 2, reach + .057, .067, h - lo, .114);
  }
  // Older cast panels at the exposed corners have rows of small slots.
  if (outer && close < .23)
    for (let i = -5; i <= 5; i++) {
      const x = i * .264;
      sheet(rail, f, y + .363, y + .684, x - .041, x + .041, reach + .068);
    }
  if (outer && Math.cos(seed) > .491) line(k, f, y + 1.211, reach, seed, .809 - .064 * index);
  if (outer && (y < shop + 3 || close < -.788)) {
    for (let j = -5; j <= 5; j++) {
      const x = bay * j * .094;
      sheet(dark, f, lo, hi, x - .012, x + .012, reach + .185);
    }
    for (const h of [lo + .031, hi - .06])
      box(f, frame, 0, h, reach + .079, bay, .059, .251);
  }
}

export function frontFlats(k: Estate, f: Face, w: number, outer: boolean) {
  const step = w / 8;
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * step, side = i % 2 ? -1 : 1;
    const u = x - side * step * .146;
    const v = x + side * step * .332;
    for (let j = 0; j < 6; j++) {
      const y = shop + j * pitch;
      const seed = (i + .237) * 4.362 + j * 7.067 + (outer ? .872 : .127);
      veranda(k, shift(f, u, 0), step * .577, y, seed, outer, i);
      windowUnit(k, f, v, y, step * .24, Math.sin(seed));
      const screened = outer && j === 0;
      if (screened || Math.sin(seed * 2.007) < .412) condenser(k, f, v, y + .071, screened);
    }
    box(f, k.rail, u, eaves - .061, .383, step * .64, .219, outer ? 1.446 : 1.091);
    if (i % 2 === 0) {
      const a = x + step / 2;
      k.frame.strut(f(a, shop - .128, .194), f(a, eaves, .194), .094, 6);
      for (let j = 0; j < 6; j++) {
        const y = shop + pitch * j;
        box(f, k.rail, a, y + .242, .124, .164, .105, .271);
        if (j % 3 === 2)
          k.frame.strut(f(a, y + .899, .19), f(a + .806, y + .807, .036), .037);
      }
    }
  }
}

export function utility(k: Estate, f: Face, w: number, n: number) {
  const step = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i + .5 - n / 2) * step;
    for (let j = 0; j < 6; j++) {
      const y = shop + j * pitch, seed = Math.cos(i * 6.674 + j * 1.377);
      windowUnit(k, f, x, y, Math.min(1.816, .693 * step), seed);
      if (seed < -.716 && i % 2) condenser(k, f, x, y + .056);
    }
    if (i % 4 === 0)
      box(f, k.rail, x, (eaves + shop) / 2, .014, step * .913, eaves - shop, .032);
  }
}

// Recessed kitchen windows and the narrow run of AC units above the
// restaurant. Keep the long wall between them unglazed.
export function serviceWall(k: Estate, f: Face, w: number) {
  const x = w * .38, side = -.369 * w;
  utility(k, shift(f, side, 0), 1.498, 1);
  k.rail.strut(f(x - .842, shop, .125), f(x - .842, eaves, .125), .108, 7);
  k.frame.strut(f(x + .967, shop, .084), f(x + .967, eaves, .084), .072, 7);
  for (let i = 0; i < 6; i++) {
    const y = shop + i * pitch;
    box(f, k.rail, side, y + .737, .107, 1.887, .083, .415);
    box(f, k.frame, x - .842, y + .985, .068, .138, .137, .244);
    if (i === 0 || i === 3) continue;
    condenser(k, f, x, y + .467);
    k.rail.strut(f(x - .381, y + .737, .25), f(x - .848, y + .508, .124), .064);
  }
}
