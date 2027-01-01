import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, length, localFace, type Lot, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Members } from './space-shanghai-tower-members';
import { danfengAxis, type Surface } from './space-shanghai-banks31-shiliupu-gucheng-levels';
import { office } from './space-shanghai-banks31-shiliupu-kit';

export type Pavilion = ReturnType<typeof pavilion>;

export function pavilion(lots: Lot, material: MaterialFactory, font: Font) {
  const [x, z, angle] = danfengAxis;
  const f = localFace(0, 0, angle);
  const k = office('Danfeng terrace', [x, z], lots, material, font, 0xe2d0ae, 0x788e97);
  const brick = k.add(exteriorFinish(k.finish('Grey walls', 0x858482, .034, .756, .068), 'brick'));
  const red = k.add(k.finish('Vermilion girder', 0xad3436, .232, .464, .117));
  const iron = k.add(k.finish('Oxblood railing', 0x6c262a, .416, .368, .113));
  const timber = k.add(exteriorFinish(k.finish('Red cedar', 0x995444, .043, .643, .115), 'timber'));
  const limestone = k.add(exteriorFinish(k.finish('Stone stair', 0xb1aba1, .043, .631, .102), 'ashlar'));
  const pane = k.clear();

  function layer([a, b, lo, hi, y]: Surface, m: Members, h: number, inset = 0) {
    box(f, m, (a + b) / 2, y - h / 2, (lo + hi) / 2, b - a - 2 * inset, h, hi - lo - 2 * inset);
  }

  // Separate the perimeter stringer from the plank floor. Thin saw lines
  // follow the deck's long side and stop at the edge trim.
  function platform(q: Surface, depth: number) {
    const [a, b, lo, hi, y] = q;
    layer([a, b, lo, hi, y - .071], red, depth - .071);
    layer(q, timber, .081, .027);
    layer([a, b, lo, hi, y - depth], iron, .047, .162);
    const n = Math.ceil((b - a - .112) / .204);
    for (let i = 1; i < n; i++) {
      const u = a + .056 + i * (b - a - .112) / n;
      const p = f(u - .005, y + .003, lo + .061), r = f(u + .005, y + .003, hi - .061);
      iron.quad(p, f(u - .005, y + .003, hi - .061), r, f(u + .005, y + .003, lo + .061));
    }
  }

  function rail(a: Point, b: Point, y: number, top = y, h = 1.119, gap = 1.64) {
    const w = length(a, b), n = Math.max(1, Math.round(w / gap));
    const middle = between(a, b, .5);
    const g = shift(f, ...middle, Math.atan2(b[1] - a[1], b[0] - a[0]));
    for (let i = 0; i <= n; i++) {
      const u = w * (i / n - .5) + (i === 0 ? .061 : i === n ? -.061 : 0);
      const base = y + (top - y) * i / n;
      box(g, iron, u, base + h / 2 - .027, 0, .108, h + .164, .117);
      box(g, red, u, base + h + .044, 0, .136, .059, .142);
      box(g, iron, u, base + .023, 0, .154, .106, .172);
    }
    const strand = (m: Members, dy: number, r: number, sides: number) =>
      m.strut(g(-w / 2, y + dy), g(w / 2, top + dy), r, sides);
    strand(red, h, .084, 6);
    strand(iron, h - .211, .059, 4);
    strand(iron, .164, .049, 4);
    for (const dy of [.371, .581, .777]) strand(k.dark, dy * h / 1.119, .017, 3);
  }

  function crenels([a, b, lo, hi, top]: Surface, base: number, count: number, h: number) {
    const whole = top - h, w = b - a, d = (hi - lo) / (count * 2 - 1);
    layer([a, b, lo, hi, whole], brick, whole - base);
    layer([a, b, lo, hi, whole + .029], limestone, .105, -.032);
    for (let i = 0; i < count; i++) {
      const z = lo + d * (2 * i + .5);
      box(f, brick, (a + b) / 2, whole + h / 2, z, w, h, d);
      box(f, limestone, (a + b) / 2, top, z, w + .061, .091, d + .044);
    }
  }
  return { ...k, f, brick, limestone, red, iron, timber, pane, layer, platform, rail, crenels };
}
