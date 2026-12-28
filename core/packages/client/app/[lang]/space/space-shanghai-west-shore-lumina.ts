import type { Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { channel } from './space-xuhui-dome-mall-common';
import { facade } from './space-xuhui-elements';
import { officeCentre, officeYaw } from './space-xuhui-lumina-tower';
import { plot } from './space-xuhui-plot';
import { plaza, right } from './space-xuhui-survey';

// Lumina Shanghai office tower, 175 Longyao Road. Arup and Kingkay's
// tower photographs document alternating vertical aluminium sunshades.
// https://www.gooood.cn/structure-analysis-of-lumina-shanghai-china-by-arup.htm
// https://www.shlumina.com/project/55.html
// The lobby sections and splice gaps are estimates on the existing 10 m grid.
export const westShoreLumina: ShanghaiSite = {
  key: 'westBundLuminaLobbyFins',
  ways: [],
  requires: [863990736],
  build: plot('Lumina west lobby aluminium fins', officeCentre, p => {
    const west = facade(p, ...officeCentre, officeYaw - 3 * right);
    // radius(0) and half(0) of the tower. The recessed lobby mullions
    // remain plumb even though the corner wings flare towards the sky.
    const depth = 26.804615;
    const pitch = (depth * .837 - .14) / 12;
    for (const side of [-1, 1]) {
      // Bays 1–4 carry the portico, 6 the wide pier and 12 the corner wing.
      for (const bay of [5, 7, 8, 9, 10, 11]) {
        const u = side * bay * pitch;
        const tip = bay % 2 ? .232 : .343;
        const section: Point[] = [
          [-.041, .141], [-.041, tip - .024], [-.018, tip],
          [.018, tip], [.041, tip - .024], [.041, .141],
        ];
        // The dark rail engages the 118 mm steel cover of the original joint.
        channel(p, west, 'liner', u, plaza + 4.96, depth + .131, .102, 9.424, .031);
        for (const [bottom, top] of [[.271, 3.59], [3.756, 6.448], [6.614, 9.608]]) {
          const ring = (h: number) => section.map(([x, z]) => west.at(u + x, plaza + h, depth + z));
          const low = ring(bottom), high = ring(top);
          for (let i = 1; i < section.length; i++) {
            p.quad(i === 1 || i === 5 ? 'zinc' : 'silver', low[i-1], low[i], high[i], high[i-1]);
            if (i > 1) {
              p.tri('zinc', high[0], high[i-1], high[i]);
              p.tri('zinc', low[0], low[i], low[i-1]);
            }
          }
        }
      }
    }
  }),
};
