import { box } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { courtyard } from './space-shanghai-banks31-shiliupu-danfeng-lane-court';
import {
  cornerKey, cornerLots, laneAxis, north, northEaves, south, southEaves,
} from './space-shanghai-banks31-shiliupu-danfeng-lane-plan';
import { frontage, rear } from './space-shanghai-banks31-shiliupu-lane-front';
import { neighbourhood, row, type Lane } from './space-shanghai-banks31-shiliupu-lane-kit';
import { stack, tiledRoof } from './space-shanghai-banks31-shiliupu-lane-roof';
import { drain } from './space-shanghai-banks31-shiliupu-lane-windows';

// Fuyou Road clips the north side of this plot. The short gables step
// further north as they turn west, following the angle of the old wall.
function fuyou(k: Lane) {
  north.forEach((span, i) => {
    const t = row(k, span), y = northEaves[i];
    t.body(y, i === 1 ? k.brick : k.shutter);
    tiledRoof(k, t, y, 1.472 + .092 * i, i === 1, .127, i ? 2 : 1);
    stack(k, t, i === 1 ? -4.982 : 7.291, .681, y + 1.936);
    frontage(k, t.left, t.d, y, 2, 2 * i + 1, i === 1 ? 'brick' : 'white', .214);
    rear(k, t.right, t.d, y, 2, i);
    if (!i) rear(k, t.back, t.w, y, 7, 4, true);
    if (i === 2) {
      rear(k, t.face, t.w, y, 8, 1);
      drain(k, t.face, -7.674, y, .149);
    }
  });
}

function wutong(k: Lane) {
  const t = row(k, south[0]), y = southEaves[0];
  t.body(y);
  tiledRoof(k, t, y, 1.313, false, .696, 2);
  frontage(k, t.back, t.w, y, 11, 7, 'timber', .484);
  rear(k, t.right, t.d, y, 2, 2, true);
  courtyard(k, t.left, t.d, y, 2, 3, 'gable');
  // The roof field behind the shops is much wider. Smaller paired
  // ridges run across it, with a plaster fire wall dividing each pair.
  for (let i = 1; i < south.length; i++) {
    const [n, s, e, w] = south[i], half = (n + s) / 2;
    const h = southEaves[i];
    const whole = row(k, south[i], true);
    whole.body(h, i === 2 ? k.brick : k.lime);
    const a = row(k, [n, half, e, w], true), b = row(k, [half, s, e, w], true);
    tiledRoof(k, a, h, 1.233, i === 3, .111, 1);
    tiledRoof(k, b, h, 1.451, i === 1, .113, 1);
    box(whole.centre, k.brick, 0, h + .114, 0, whole.w + .219, .463, .261);
    box(whole.centre, k.slate, 0, h + .377, 0, whole.w + .368, .072, .343);
    if (i !== 2) stack(k, b, i === 1 ? -4.845 : 5.464, .984, h + 1.757);
    rear(k, whole.right, whole.d, h, 4, 1 + i);
    if (i === 1) courtyard(k, whole.face, whole.w, h, 4, 6, 'short');
    if (i === 3) frontage(k, whole.back, whole.w, h, 4, 7, 'white', .208);
  }
}

export const danfengCorner: ShanghaiSite = {
  key: cornerKey, ways: cornerLots,
  build(lots, material, font) {
    const k = neighbourhood('Fuyou and Wutong corners', laneAxis, [-841.36, 2699.82], lots, material, font);
    fuyou(k);
    wutong(k);
    return k.complete();
  },
};
