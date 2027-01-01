import { blooms } from './space-shanghai-banks31-dongjiadu-planting';
import { frame } from './space-shanghai-banks31-dongjiadu-sino-court';
import { courtWay, gardenKey, walkKey } from './space-shanghai-banks31-dongjiadu-sino-court-plan';
import { avenue, seating, trees, upperGrove } from './space-shanghai-banks31-dongjiadu-sino-grove-plan';
import { centre, ground } from './space-shanghai-banks31-dongjiadu-sino-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, top } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';

function bench(k: Landscape, f: Face) {
  for (const s of both) {
    const x = .886 * s;
    box(k.steel, x, .334, 0, .119, .512, .657, f);
    box(k.steel, x, .181, 0, .241, .157, .741, f);
    box(k.steel, x, .811, -.288, .081, .557, .079, f);
    box(k.steel, x, .653, .192, .081, .259, .069, f);
    box(k.bark, x, .787, 0, .113, .057, .467, f);
  }
  for (let i = -2; i <= 2; i++) box(k.bark, 0, .572, .124 * i, 2.463, .104, .112, f);
  for (const y of [.828, .995]) box(k.bark, 0, y, -.233, 2.414, .136, .062, f);
}

function azaleas(k: Landscape, red: Members, x: number, z: number, h: number, i: number) {
  const n = i % 4 === 0 ? 4 : 6;
  for (let j = 0; j < n; j++) {
    const a = 2 * Math.PI * j / n + i * 1.417;
    const r = h * (.097 + .023 * Math.sin(i * 53 + j * 19));
    const u = x + r * Math.cos(a), v = z + r * Math.sin(a);
    const y = .491 + Math.sin(21.26 * a) * .143;
    k.crown(k.hedge, u, y, v, Math.min(1.35, h * .136), .451 + .33 * Math.cos(a) ** 2);
    if (i % 5 === 1 && j % 2 === 1) blooms(red, u, v, y + .027, .654, a);
  }
}

function grove(key: string, north: boolean): ShanghaiSite {
  return {
    key, ways: [], requires: [courtWay],
    build(lots, material, _font, roads) {
      const k = landscape('Sino Park ' + (north ? 'grove' : 'south walk'), centre, 0, lots, material, roads);
      const red = k.paint('Pink azalea', 0xc66361, .031, .759, .159);
      for (const [i, [x, z, h]] of trees.entries()) {
        if (upperGrove(z) !== north) continue;
        const p = k.project([x, z]);
        k.tree(p, h, ground - .034);
        azaleas(k, red, p[0], p[1], h, i);
      }
      for (const [x, z, h, angle] of avenue) {
        if (upperGrove(z) !== north) continue;
        const p = k.project([x, z]);
        const f = localFace(...p, angle);
        box(k.granite, 0, .137, 0, 2.952, .184, 1.714, f);
        top(k.lawn, -1.345, 1.345, -.743, .743, .241, f);
        k.tree(p, h, .232);
        for (const s of both) {
          const [u, , v] = f(s * .983, .486, 0);
          k.crown(k.hedge, u, .466, v, .838, .531);
        }
      }
      for (const b of seating) {
        if (upperGrove(b.centre[1]) === north) bench(k, frame(k, b));
      }
      return k.build();
    },
  };
}

export const sinoGrove = [grove(gardenKey, true), grove(walkKey, false)];
