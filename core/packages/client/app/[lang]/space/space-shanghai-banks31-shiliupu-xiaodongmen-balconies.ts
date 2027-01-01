import type { Face } from './space-shanghai-block';
import { lianyiPlan } from './space-shanghai-banks31-shiliupu-xiaodongmen-plan';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { arch, disk, type Historic } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';

export const gallery = 5.503, cornice = lianyiPlan.top;
const second = 9.858;

function rail(k: Historic, f: Face, w: number, base: number, count: number) {
  const { trim, relief } = k;
  box(f, trim, 0, base + .07, 0, w, .141, .172);
  box(f, relief, 0, base + .872, 0, w + .095, .14, .214);
  box(f, trim, 0, base + .961, 0, w + .129, .061, .273);
  for (let i = 0; i <= count; i++) {
    const x = w * (i / count - .5);
    box(f, relief, x, base + .478, 0, .099, .742, .149);
    if (i === count) continue;
    for (const s of [-1, 1]) relief.strut(f(x, base + .461 + s * .342), f(x + w / count,
      base + .461 - s * .342), .083, 4, .124);
  }
}

function volute(k: Historic, f: Face) {
  const { relief, trim } = k;
  const a = f(0, second - .91, .081), b = f(0, second - .333, .702);
  trim.strut(a, b, .203, 4, .298);
  box(f, trim, 0, second - .667, .123, .294, .715, .214);
  box(f, relief, 0, second - .312, .446, .317, .125, .74);
  for (const s of [-1, 1]) {
    const g = shift(f, .097 * s, .559, -Math.PI / 2 * s);
    disk(g, trim, second - .492, .054, .151, 10);
    arch(g, relief, second - .492, .045, .178, .089, .057, .051, 9, true);
  }
}

function upper(k: Historic, f: Face, centre: boolean) {
  const width = centre ? 2.482 : 1.849;
  box(f, k.trim, 0, second - .132, .457, width + .141, .219, .993);
  box(f, k.relief, 0, second - .016, .461, width + .203, .074, 1.036);
  for (const s of [-1, 1]) {
    volute(k, shift(f, s * width * .384, 0));
    const g = shift(f, s * width / 2, .436, -Math.PI / 2 * s);
    rail(k, g, .841, second, 1);
  }
  rail(k, shift(f, 0, .871), width, second, centre ? 3 : 2);
}

function pilaster(k: Historic, f: Face, w: number) {
  const { relief, trim, plinth } = k;
  const rise = 6.645, base = 6.108;
  cap(f, plinth, 0, base + rise / 2, .043, w, rise, .143);
  for (let i = 0; i < 20; i++) {
    const y = base + rise * (i + .5) / 20;
    box(f, relief, 0, y, .126, w + .032, .306, .241);
  }
  box(f, trim, 0, 13.755, .139, w * 1.21, .212, .399);
  box(f, relief, 0, 13.142, .089, w, 1.015, .272);
  for (const s of [-1, 1]) {
    const g = shift(f, s * .232, .224);
    disk(g, trim, 13.342, .039, .137, 12);
    arch(g, relief, 13.342, .052, .131, .065, .041, .044, 10, true);
    trim.strut(g(0, 13.214, .034), g(-s * .14, 12.721, .068), .088);
  }
  box(f, trim, 0, 12.774, .238, .339, .129, .126);
  box(f, trim, 0, 13.117, .251, .132, .708, .146);
}

// The central bay is wider than its neighbours. The short balconies at
// the second floor have returns, the gallery underneath is continuous.
export function balconies(k: Historic, f: Face, w: number) {
  const step = w / 7;
  box(f, k.trim, 0, gallery - .127, .341, w + .079, .269, .821);
  box(f, k.relief, 0, gallery - .029, .411, w + .165, .114, .8);
  for (let i = -3; i <= 3; i++) {
    const g = shift(f, step * i, 0);
    const width = i === 0 ? 1.769 : 1.25;
    k.window(g, 0, 6.609, width, 2.184, i === 0 ? 3 : 2);
    k.window(g, 0, 10.037, width, 2.694, 2);
    if (Math.abs(i) === 3) for (let j = -3; j <= 3; j++)
      cap(g, k.plinth, j * .153, 7.447, .16, .032, 1.732, .053);
    upper(k, g, !i);
    if (!i || Math.abs(i) === 3) {
      box(g, k.trim, 0, gallery + .489, .636, step - .553, .939, .414);
      box(g, k.relief, 0, gallery + .501, .827, step - .92, .697, .137);
      box(g, k.trim, 0, gallery + .951, .662, step - .507, .147, .538);
      if (!i) {
        sheet(k.plinth, g, gallery + .236, gallery + .765, -1.141, 1.141, .914);
        for (const s of [-1, 1]) {
          const h = shift(g, s * .244, .691);
          disk(h, k.trim, 6.556, .124, .174, 10);
          arch(h, k.relief, 6.556, .144, .178, .089, .06, .034, 10, true);
        }
      }
    } else rail(k, shift(g, 0, .674), step - .681, gallery, 4);
  }
  for (let i = 0; i <= 7; i++) {
    const edge = i === 0 || i === 7;
    const x = (i - 3.5) * step * (edge ? .967 : 1);
    const g = shift(f, x, 0);
    box(g, k.relief, 0, gallery + .459, .435, edge ? .686 : .759, .973, .862);
    box(g, k.trim, 0, gallery + .984, .403, .846, .116, .993);
    box(g, k.trim, 0, gallery - .243, .221, .379, .387, .828);
    pilaster(k, g, edge ? .811 : .724);
    if (i === 3 || i === 4) k.plinth.strut(g(-.49, gallery + .91, .205), g(-.49, 14.29, .205), .079, 6);
  }
  k.eaves(f, w, cornice, true);
  box(f, k.trim, 0, 13.993, .117, w, .314, .298);
}
