import { front, length, planPoint, type Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { frontFlats, serviceWall, utility } from './space-shanghai-banks31-shiliupu-gongheyuan-flats';
import { eaves, flats, jamb, key, pitch, recess, restaurantWidth, shop, way,
  type Estate } from './space-shanghai-banks31-shiliupu-gongheyuan-kit';
import { roof } from './space-shanghai-banks31-shiliupu-gongheyuan-roof';

// The west edge has a visible sawtooth silhouette. Split each projecting
// bay along its central mullion rather than wrapping a flat pane over it.
function zigzag(k: Estate, f: Face, w: number) {
  const step = w / 9;
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * step;
    const a = planPoint(f, x - step * .452, -.019);
    const b = planPoint(f, x + step * .134, 1.231);
    const c = planPoint(f, x + step * .45, -.019);
    k.slab([a, b, c], shop - .017, eaves - shop + .118, k.pier);
    for (const [l, r] of [[a, b], [b, c]]) {
      const g = front(r, l), h = length(l, r) * .476;
      for (let j = 0; j < 6; j++) {
        const y = shop + pitch * j;
        sheet(k.dark, g, y + .713, y + 2.542, -h, h, .044);
        const m = Math.cos(i * 1.182 + j * 2.981) < -.62 ? k.glass : k.enclosed;
        sheet(m, g, y + .819, y + 2.446, .067 - h, h - .067, .074, 0, 0, h > 1 ? 3 : 2, 1);
        sheet(k.frame, g, y + 1.914, y + 1.992, -h, h, .107);
        sheet(k.rail, g, y + .58, y + .707, -h, h, .094);
      }
    }
    box(f, k.rail, x + step * .133, (shop + eaves) / 2, 1.214, .134, eaves - shop, .171);
  }
}

function storefront(k: Estate, f: Face, w: number, i: number) {
  const high = i === 1 || i === 2 ? 3.549 : 3.875;
  const shopfront = i === 9 || i === 2 || i === 1;
  const n = Math.max(1, Math.round(w / (shopfront ? 3.869 : 5.496)));
  const step = w / n;
  for (let m = 0; m < n; m++) {
    const x = step * (m + .5 - n / 2);
    const entry = (i === 4 || i === 6) && m % 3 === 2;
    if (entry) {
      k.entrance(f, x, .102, 3.427);
      box(f, k.rail, x, 3.976, .681, 3.955, .293, 1.438);
      continue;
    }
    const left = x - step * .456, right = x + step * .456;
    const lo = shopfront ? .461 : 1.119;
    sheet(k.lobby, f, lo, high, left, right, .038, 0, 0, 4, 1);
    box(f, k.rail, x, lo / 2, .113, step * .955, lo + .067, .307);
    cap(f, k.frame, x, (lo + high) / 2, .081, .084, high - lo, .123);
    box(f, k.dark, x, high - .604, .081, step * .934, .081, .169);
  }
  for (let j = 0; j <= n; j++) {
    const x = (w - .213) * (j / n - .5);
    box(f, k.pier, x, high / 2, .081, .221, high + .074, .249);
    box(f, k.rail, x, .446, .105, .274, .565, .284);
  }
  box(f, k.rail, 0, shop - .097, .137, w + .113, .208, .467);
}

const lane: ShanghaiSite = {
  key, ways: [way],
  build(lots, material, font) {
    const k = flats(lots, material, font);
    const p = k.outline(way);
    // The renovated frontage is set back from the original upper floors.
    const alley = front(p[3], p[2]), w = length(p[2], p[3]);
    const l = -w / 2 + restaurantWidth, r = w / 2 - jamb;
    const recessed = [...p.slice(0, 3), planPoint(alley, l, 0), planPoint(alley, l, -recess),
      planPoint(alley, r, -recess), planPoint(alley, r, 0), ...p.slice(3)];
    k.foundation(recessed, eaves, k.pier);
    // Only the three exposed faces of the overhang. A second capped
    // extrusion would duplicate the slab over all three connected wings.
    const a = alley(l, shop), b = alley(r, shop), c = alley(r, eaves), d = alley(l, eaves);
    k.pier.quad(a, b, c, d, 0, 0, r - l, eaves - shop);
    k.pier.quad(b, a, alley(l, shop, -recess), alley(r, shop, -recess), 0, 0, r - l, recess);
    k.pier.quad(d, c, alley(r, eaves, -recess), alley(l, eaves, -recess), 0, 0, r - l, recess);
    storefront(k, shift(alley, (l - w / 2) / 2, 0), restaurantWidth, 2);
    sheet(k.lobby, alley, .511, 3.816, l + .043, r - .033, .034 - recess, 0, 0, 24, 1);
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], f = front(b, a), w = length(a, b);
      if (i !== 2) storefront(k, f, w, i);
      if (i === 2 || i === 6) frontFlats(k, f, w, i === 2);
      else if (i === 9) zigzag(k, f, w);
      else if (i === 1) serviceWall(k, f, w);
      else if (i === 3 || i === 7) utility(k, f, w * .591, 2);
      else utility(k, f, w, Math.round(w / 3.193));
    });
    roof(k, p);
    return k.complete();
  },
};

export const shiliupuGongheyuanSites: ShanghaiSite[] = [lane];
