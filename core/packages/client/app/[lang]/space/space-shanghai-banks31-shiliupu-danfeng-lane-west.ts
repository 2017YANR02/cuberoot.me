import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { courtyard } from './space-shanghai-banks31-shiliupu-danfeng-lane-court';
import {
  laneAxis, west, westEaves, westKey, westLots,
} from './space-shanghai-banks31-shiliupu-danfeng-lane-plan';
import { rear } from './space-shanghai-banks31-shiliupu-lane-front';
import { neighbourhood, row, type Lane, type Terrace } from './space-shanghai-banks31-shiliupu-lane-kit';
import { stack, tiledRoof } from './space-shanghai-banks31-shiliupu-lane-roof';
import { drain } from './space-shanghai-banks31-shiliupu-lane-windows';
import { arch } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';

// The front gates are set at alternate bays on the sunny side. Keep
// the gap at ground clear on both sides of the narrowest mouse lane.
function stoneFrames(k: Lane, t: Terrace, n: number) {
  const step = t.w / n;
  for (let i = 1; i < n; i += 3) {
    const f = shift(t.back, step * (i + .5 - n / 2), .061);
    for (const s of [-1, 1]) {
      const x = .975 * s;
      k.pavingBlock(f, k.brick, x, 2.921, .059, .224, .263);
      k.pavingBlock(f, k.shutter, x, .515, .081, .256, .314);
      box(f, k.lime, x, 2.884, .084, .308, .211, .276);
      box(f, k.brick, x, 3.031, .079, .359, .096, .32);
    }
    box(f, k.lime, 0, 3.082, .091, 2.351, .149, .348);
    arch(f, k.brick, 3.146, -.079, 1.728, .339, .128, .371, 10);
    arch(f, k.lime, 3.215, .243, 1.856, .353, .067, .077, 10);
  }
}

export const danfengWest: ShanghaiSite = {
  key: westKey, ways: westLots,
  build(lots, material, font) {
    const k = neighbourhood('Danfeng Road Fuyou Li', laneAxis, [-852.24, 2705.04], lots, material, font);
    west.forEach((span, i) => {
      const t = row(k, span, true), n = [9, 10, 6][i], y = westEaves[i];
      t.body(y, i === 2 ? k.shutter : k.brick);
      const rise = i === 0 ? 1.569 : i === 1 ? 1.362 : 1.195;
      tiledRoof(k, t, y, rise, i === 1, .264, [2, 3, 1][i]);
      rear(k, t.back, t.w, y, n, 3, true);
      rear(k, t.face, t.w, y, n - 1, 4 + i);
      courtyard(k, t.left, t.d, y, 2, i + 3, 'gable');
      rear(k, t.right, t.d, y, 2, i + 2);
      stoneFrames(k, t, n);
      for (let j = 0; j < n; j += 3) {
        const x = t.w * ((j + .851) / n - .5);
        stack(k, t, x, .817, y + rise + .174);
      }
      for (const u of [-.439, .411]) drain(k, t.face, u * t.w, y, .273);
    });
    return k.complete();
  },
};
