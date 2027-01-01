import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { courtyard } from './space-shanghai-banks31-shiliupu-danfeng-lane-court';
import {
  arcade, arcadeEaves, arcadeKey, arcadeWay, beamDrop, bridgeBottom, laneAxis, openings,
} from './space-shanghai-banks31-shiliupu-danfeng-lane-plan';
import { frontage, rear } from './space-shanghai-banks31-shiliupu-lane-front';
import { neighbourhood, row, type Lane } from './space-shanghai-banks31-shiliupu-lane-kit';
import { stack, tiledRoof } from './space-shanghai-banks31-shiliupu-lane-roof';
import { portal } from './space-shanghai-banks31-shiliupu-danfeng-lane-arch';
import { casement } from './space-shanghai-banks31-shiliupu-lane-windows';

function bridge(k: Lane, i: number) {
  const t = row(k, openings[i]);
  const { centre: f, w, d } = t;
  t.body(6.925, k.shutter, bridgeBottom);
  tiledRoof(k, t, 6.925, 1.207, false, .432, 0, .04);
  portal(k, t.back, w, i ? '120' : '102');
  portal(k, t.face, w);
  for (let j = 0; j < 5; j++) {
    const v = (j - 2) * .21 * d;
    box(f, k.stain, 0, bridgeBottom - beamDrop + .094, v, w + .019, .188, .152);
    for (const s of [-1, 1]) {
      const u = (w / 2 + .011) * s;
      k.stain.strut(f(u, bridgeBottom - .535, v), f(u - .491 * s, bridgeBottom - .119, v), .092);
      box(f, k.brick, u - .043 * s, 2.581, v, .139, 4.004, .237);
      box(f, k.stain, u - .048 * s, 4.223, v, .167, .141, .282);
    }
  }
  for (const end of [t.left, t.right]) {
    const side = shift(end, 0, 0, Math.PI);
    box(side, k.brick, 0, .174, .027, d - .063, .906, .121);
    box(side, k.shutter, 0, 1.324, .018, d - .282, 1.384, .063);
    box(side, k.brick, 0, 2.051, .014, d - .181, .086, .111);
    box(side, k.stain, 0, 3.885, .076, d - .194, .137, .144);
    for (const s of [-1, 1]) {
      const g = shift(side, s * d * .311, .029);
      casement(k, g, d * .127, 2.322, 1.043, 'bars');
    }
    // The short casts at the mouths turn back into the plastered passage.
    for (const s of [-1, 1]) cap(side, k.lime, s * (d / 2 - .138), 1.863, .034, .292, 4.148, .137);
  }
}

export const danfengArcade: ShanghaiSite = {
  key: arcadeKey, ways: [arcadeWay],
  build(lots, material, font) {
    const k = neighbourhood('Danfeng Road passage houses', laneAxis, [-828.59, 2678.56], lots, material, font);
    arcade.forEach((span, i) => {
      const t = row(k, span), y = arcadeEaves[i];
      t.body(y, i === 1 ? k.shutter : k.lime);
      tiledRoof(k, t, y, 1.371 - .159 * i, false, .681, [2, 1, 0][i]);
      frontage(k, t.back, t.w, y, [10, 5, 2][i], 4 + i * 7, i ? 'timber' : 'white', .442);
      courtyard(k, t.face, t.w, y, [8, 5, 2][i], i + 2, 'wide');
      if (i === 0) {
        rear(k, t.left, t.d, y, 2, 3, true);
        stack(k, t, -8.254, .814, y + 1.641);
      }
      if (i === 1) stack(k, t, 5.228, .743, y + 1.398);
      if (i === 2) rear(k, t.right, t.d, y, 2, 5, true);
    });
    openings.forEach((_, i) => bridge(k, i));
    return k.complete();
  },
};
