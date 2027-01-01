import type { Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { first, pitch, top, type School } from './space-shanghai-banks31-shiliupu-zixia-kit';

function glassBand(k: School, f: Face, y: number, w: number, colour: Members | undefined, grilles: boolean) {
  const h = (w - .171) / 2;
  const low = y + .884, high = y + 2.818;
  sheet(k.dark, f, low - .043, high + .071, -h, h, .038);
  sheet(k.glass, f, low, high, -h + .073, h - .073, .056, 0, 0, 6, 1);
  if (colour) {
    // The coloured film crosses the glass only. Leave the white frames
    // and mullions uninterrupted where the diagonal meets each pane.
    const a = .859 * h, b = .253 * h;
    colour.quad(f(-a, low, .081), f(-b, low, .081), f(a, high, .081), f(b, high, .081));
  }
  for (let j = -3; j <= 3; j++) {
    const x = j * (h - .013) / 3;
    cap(f, k.frame, x, (low + high) / 2, .118, .071, high - low, .115);
    if (grilles && j !== 3) {
      const z = low + .364, l = x + .043, r = x + (h - .013) / 3 - .043;
      k.frame.strut(f(l, low, .192), f(r, z, .192), .029);
      k.frame.strut(f(r, low, .192), f(l, z, .192), .029);
    }
  }
  for (const height of [low, high - .506, high]) box(f, k.frame, 0, height, .128, h * 2, .074, .121);
  if (grilles) box(f, k.frame, 0, low + .374, .176, h * 2, .066, .102);
  box(f, k.pier, 0, low - .101, .107, w - .011, .11, .329);
  if (colour) {
    const lo = high + .173, hi = Math.min(y + pitch + .69, top + .407);
    for (let i = -1; i <= 1; i++) {
      const x = i * .345;
      k.frame.strut(f(x - h * .628, hi, .038), f(x + h * .621, lo, .038), .04);
    }
  }
}

function condensers(k: School, f: Face, total: number) {
  const { frame, pier, plant } = k;
  frame.strut(f(0, first, .172), f(0, top, .172), .111, 7);
  for (let i = 0; i < total; i++) {
    const y = first + .468 + i * 1.126 + (i >= 4 ? .859 : 0);
    box(f, frame, 0, y, .31, 1.014, .083, .704);
    box(f, pier, 0, y + .363, .316, .937, .67, .535);
    sheet(plant, f, y + .074, y + .651, -.412, .249, .596);
    for (let n = -2; n <= 2; n++) {
      const x = n * .122 - .076;
      sheet(frame, f, y + .087, y + .638, x - .021, x + .021, .617);
    }
    frame.strut(f(.425, y + .226, .355), f(.677, y + .104, .109), .057, 6);
  }
}

export function classrooms(k: School, f: Face, w: number, wing: boolean) {
  const { pink, lime, blue, pier, frame } = k;
  const palette = wing ? [pink, pink, lime, lime] : [blue, blue, lime, undefined, pink];
  const n = palette.length, step = w / n;
  const offset = .771;
  if (wing) {
    k.pavingBlock(f, pier, -w / 4, top, offset * .487, w / 2, offset * 1.026);
    condensers(k, shift(f, .417, .015), 8);
  }
  for (let j = 0; j < n; j++) {
    const x = (j + .5 - n / 2) * step, d = wing && j < 2 ? offset : 0;
    const g = shift(f, x, d);
    for (let i = 0; i < 3; i++) {
      const m = wing && j === 1 && i === 0 ? undefined : palette[j];
      glassBand(k, g, first + i * pitch, step, m, wing);
    }
    if (wing) {
      box(g, pier, step / 2 - .037, (first + top) / 2, .052, .264, top - first + 1.256, .434);
      box(g, frame, step / 2 - .103, (first + top) / 2, .26, .061, top - first + 1.289, .063);
    }
    box(g, pier, 0, first + .096, .082, step + .014, .381, .434);
    box(g, frame, 0, first - .146, .092, step + .022, .15, .462);
  }
  if (wing) {
    box(f, pier, -w * .489, (first + top) / 2, .806, .273, top - first + 1.241, .381);
    box(f, pier, -w / 4, top + .224, .331, w / 2 + .065, .501, .881);
  }
}

export function sideWall(k: School, f: Face, w: number, end: boolean, gallery: boolean) {
  const n = Math.floor(w / 3.899), step = w / n;
  for (let i = 0; i < n; i++) {
    const x = step * (i + .5 - n / 2), gap = end && i === 1;
    for (let j = 0; j < 4; j++) {
      if (gallery && !i && !j) continue;
      const y = j === 0 ? .69 : first + (j - 1) * pitch;
      const lo = y + (gap ? 1.638 : .963), hi = y + 2.707, h = step * (gap ? .211 : .36);
      sheet(k.dark, f, lo - .043, hi + .049, x - h - .048, x + h + .048, .039);
      sheet(k.glass, f, lo, hi, x - h, x + h, .073, 0, 0, 4, 1);
      box(f, k.frame, x, hi - .413, .119, h * 2, .062, .122);
      for (let t = -1; t <= 1; t++)
        box(f, k.frame, x + t * h / 2, (lo + hi) / 2, .118, .064, hi - lo, .107);
      cap(f, k.pier, x, lo - .077, .096, 2 * h + .217, .118, .314);
    }
  }
  const offset = gallery ? .93 : 0;
  box(f, k.roof, offset, .252, .013, w - 2 * offset, .484, .247);
}
