import { front, length, type Face, type Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { courtyard } from './space-shanghai-banks31-shiliupu-danfeng-lane-court';
import { highSash, laneDoor } from './space-shanghai-banks31-shiliupu-danfeng-lane-sash';
import { backLane, returnWall, roof } from './space-shanghai-banks31-shiliupu-kangjia-houses';
import { neighbourhood, type Lane } from './space-shanghai-banks31-shiliupu-lane-kit';
import { casement, closedShop, drain } from './space-shanghai-banks31-shiliupu-lane-windows';
import { jukui, parcel, zhonghua } from './space-shanghai-banks31-shiliupu-xueyuan-plan';
import { meter } from './space-shanghai-banks31-shiliupu-xueyuan-services';

function shop(k: Lane, f: Face, w: number, n: number, side: number) {
  const main = side === 0, rear = side === 2;
  const step = w / n;
  box(f, k.brick, 0, .262, .015, w, .784, .089);
  for (const y of [3.327, 6.477, 9.496]) {
    box(f, k.shutter, 0, y, .054, w + .102, .195, .19);
    box(f, k.lime, 0, y + .146, .091, w + .182, .111, .277);
  }
  for (let i = 0; i < n; i++) {
    const x = (i + .5 - n / 2) * step, g = shift(f, x, 0);
    if (main) {
      closedShop(k, g, step - .696, i + 4);
      box(g, k.brick, 0, 2.951, .086, step - .362, .318, .261);
      for (const s of [-1, 1]) {
        cap(g, k.shutter, s * step * .442, 1.519, .088, .167, 3.457, .217);
        k.iron.strut(g(s * step * .42, 2.66, .112), g(s * step * .42, 3.213, .753), .054);
      }
      box(g, i === 2 || i === 3 ? k.red : k.roof, 0, 3.211, .399, step - .117, .106, .888);
    } else if ((i + side) % 4 === 1) {
      laneDoor(k, g, 1.287, true);
      meter(k, shift(g, 1.146, 0), 3.167);
    } else casement(k, g, 1.549, .958, 1.581, i % 2 ? 'blank' : 'bars', true);
    if (rear) {
      highSash(k, g, 1.427, 4.301, i + 14);
      casement(k, g, 1.592, 7.36, 1.59, i % 4 ? 'glass' : 'board');
    } else {
      const style = (i + side) % 3 === 0 ? 'board' : 'glass';
      casement(k, g, 1.728, 4.441, 1.479, style, true);
      casement(k, g, 1.768, 7.376, 1.563, i % 4 ? 'glass' : 'blank', true);
    }
    if (i === n - 1 || (n >= 6 && i === 2)) drain(k, g, step * .474, 9.796, .231);
  }
}

export const xueyuanShops: ShanghaiSite[] = [jukui, zhonghua].map(plot => ({
  key: plot.key, ways: [plot.way],
  build(lots, material, font) {
    const { key, way, pin, height } = plot;
    const k = neighbourhood(key, [0, 0, 0], pin, lots, material, font);
    const p: Plan = parcel(plot, lots.get('way/' + way)!.points).map(([x, z]) => [x - pin[0], z - pin[1]]);
    if (plot === jukui) {
      const y = 6.533, [a, b, c, d] = p;
      k.foundation(p, y, k.brick);
      roof(k, p, y, height - y, true, 1, .739);
      courtyard(k, front(c, d), length(c, d), y, 5, 13, 'short');
      backLane(k, front(a, b), length(a, b), y, 5, 6);
      returnWall(k, front(b, c), length(b, c), y, 3);
      returnWall(k, front(d, a), length(d, a), y, 6, true);
    } else {
      const y = 9.831;
      k.foundation(p, y, k.lime);
      roof(k, p, y, height - y, true, 0, 0);
      p.forEach((a, i) => {
        const b = p[(i + 1) % 4];
        shop(k, front(a, b), length(a, b), [7, 4, 6, 4][i], i);
      });
    }
    return k.complete();
  },
}));
