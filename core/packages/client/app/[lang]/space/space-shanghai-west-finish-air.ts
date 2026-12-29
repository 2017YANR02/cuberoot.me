import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { towerAngle, towerOrigin } from './space-xuhui-airfield-layout';
import { facade } from './space-xuhui-elements';
import { plot } from './space-xuhui-plot';

// 龙华直升机场塔楼南侧。原楼采用的西岸照片和同一立面的近照用于核对红砖门垛。
// https://www.westbund.com/cn/index/NEWS-CENTER/20250416.html
// https://news.ifeng.com/c/8iajrnBbGac
// 沿用 airfield-skin 的 298 × 81 mm 错缝模数。砖面起伏、倒角和拉手座按原门框估算。
export const westFinishAir: ShanghaiSite = {
  key: 'westFinishAir', ways: [], requires: [863990760, 863990761],
  build: plot('Longhua heliport south door', [185, -96], p => {
    const { at, box } = facade(p, ...towerOrigin, towerAngle);
    p.paint('clay', 0x9e584d, .047, .832, .014);
    p.paint('kiln', 0x925047, .046, .85, .012);

    // The entrance jambs step back by different amounts from the oxide
    // frame. Each bevel returns into its own pier, leaving the joint open.
    for (const [left, right, face] of [[2.808, 3.732, 14.0675], [9.522, 10.408, 14.0815]]) {
      for (let row = 1; row < 39; row++) {
        const low = row * .081 - .34 + .003, high = low + .075;
        const shift = row % 2 * .5;
        for (let i = Math.floor(left / .298 + shift); (i - shift) * .298 < right; i++) {
          const start = (i - shift) * .298;
          const a = Math.max(left, start) + .003, b = Math.min(right, start + .298) - .003;
          if (b - a < .018) continue;
          const material = (row * 3 + i) % 5 === 0 ? 'kiln' : 'clay';
          const depth = face + .008 + ((row + i * 3) % 4) * .001;
          const back = [at(a, low, face - .002), at(b, low, face - .002),
            at(b, high, face - .002), at(a, high, face - .002)];
          const front = [at(a + .004, low + .004, depth), at(b - .004, low + .004, depth),
            at(b - .004, high - .004, depth), at(a + .004, high - .004, depth)] as const;
          p.quad(material, ...front);
          for (let j = 0; j < 4; j++) {
            const next = (j + 1) % 4;
            p.quad(material, back[j], back[next], front[next], front[j]);
          }
        }
      }
    }

    // Bridge the gap from the glass face to the two existing pull stems.
    const pane = 14.095 - .226;
    for (const side of [-1, 1]) {
      const x = (3.772 + 9.48) / 2 + side * .113;
      for (const h of [.746, 1.478]) {
        const y = h - .246;
        box('liner', x, y, pane + .022, .086, .104, .015);
        box('zinc', x, y, pane + .039, .073, .089, .027);
      }
    }
  }),
};
