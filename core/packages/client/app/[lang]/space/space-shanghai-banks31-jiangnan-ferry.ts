import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { landing } from './space-shanghai-banks31-nanmatou-docks';
import { ferryAxis, ferryKey, ferryOrigin } from './space-shanghai-banks31-jiangnan-plan';
import { station } from './space-shanghai-banks31-jiangnan-station';
import { signs } from './space-shanghai-banks31-jiangnan-kit';

// Lujiabang Road, the west end of the Nanlu crossing. The two one-way
// ferry paths fix the centres of the covered gangways. There is no
// building polygon here. Preserve both paths and the public skywalk.
// https://www.xinminweekly.com.cn/fengmian/2016/11/24/7975.html
export const lujiaFerry: ShanghaiSite = {
  key: ferryKey, ways: [], requires: [700246824],
  build(lots, material, font) {
    const k = landing('Lujiabang Road Ferry', lots, material, ...ferryAxis, ferryOrigin, true);
    const { frame, g, m, box, guard, bridge, pontoon } = k;
    const span = Math.hypot(ferryAxis[0][0] - ferryAxis[1][0], ferryAxis[0][1] - ferryAxis[1][1]);

    // One long red deck and four articulated linkspans. The canopies
    // stop at the water's edge, clear of the existing public footbridge.
    pontoon(span / 2, -25.27, 53.61, 9.723);
    const rust = new Members(g, k.finish('Oxide red deck', 0x9c5743, .114, .713, .076));
    box(rust, span / 2, -25.27, 1.025, 53.04, 8.62, .026);
    rust.flush();
    for (const [u, width, roof, drift] of [
      [-16.78, 4.169, undefined, .171],
      [0, 6.23, m.white, .09],
      [span, 6.184, m.blue, .46],
      [26.71, 4.386, undefined, .314],
    ] as const) {
      bridge(u, width, -20.63, .165, roof, drift);
      for (const side of signs) {
        const post = (t: number, h: number) =>
          frame(u + width * side / 2 + drift * t, .165 + t * .849 + h, -20.63 * t);
        for (let i = 0; i < 10; i++)
          m.trim.strut(post(i / 10, i % 2 ? .19 : 1.06), post((i + 1) / 10, i % 2 ? 1.06 : .19), .069);
        if (roof) {
          for (let j = 1; j < 5; j++)
            m.trim.strut(post(j / 5, 1.13), post(j / 5, 2.794), .079);
        }
      }
    }
    box(m.deck, span / 2, .016, -.427, 53.767, 1.047, 1.172);
    for (const [a, b] of [[-21.24, -18.87], [-14.66, -3.13], [3.18, 7.99], [14.22, 24.49], [28.92, 32.09]])
      guard(a, .432, b, .432, .138);
    for (const u of [-20.29, -9.97, 5.38, 19.031, 30.87]) {
      m.dark.strut(frame(u, -1.73, -30.149), frame(u, 2.211, -30.149), .341, 8);
      m.white.strut(frame(u, 2.198, -30.149), frame(u, 2.758, -30.149), .358, 8);
      m.edge.strut(frame(u, 2.758, -30.149), frame(u, 2.96, -30.149), .359, 8);
    }
    for (const [a, b] of [[-9.88, -4.32], [3.84, 7.32], [15.41, 21.48]])
      guard(a, -21.327, b, -21.327, 1.036);

    station(k, font);
    return k.group();
  },
};
