import { DoubleSide } from 'three';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { facade } from './space-xuhui-elements';
import { plot } from './space-xuhui-plot';
import { plaza, tankWays } from './space-xuhui-survey';

// OPEN, TANK Project Space. INSAW's aerial 15 and Wu Qingshan's lawn
// photograph 16 show short, continuous grass and a clear paved apron.
// https://www.archdaily.com/935196/tank-shanghai-open-architecture
// Match the wall and grass borders in space-xuhui-pavilion. The folded
// base flashing, grass height and density are estimates for the close view.
export const westEdgeCourt: ShanghaiSite = {
  key: 'westBundPumpLawnEdge', ways: [], requires: tankWays,
  build: plot('TANK Project Space lawn and wall foot', [188, 41], p => {
    const f = facade(p, 176.53, 17.83, Math.atan2(46.1, 11.4));
    const pitch = 4.741;
    for (let i = 0; i < 10; i++) {
      // Fold under the existing vertical fins between downpipe shoes.
      // Both legs sit inside the 356 mm wide stone projecting toe.
      const u = (i + .5) * pitch + .055;
      f.box('graphite', u, plaza + .002, .068, pitch - .32, .076, .164);
      f.box('zinc', u, plaza + .041, .118, pitch - .337, .014, .116);
    }

    // The second lawn follows the oblique edge from survey point
    // [177.1, 33.6] to station 45.64. Leave the cross path at its north tip.
    const edge = (u: number) => 3.232374 - .065374 * (u - 15.445697) / (45.64 - 15.445697);
    const floor = plaza - .021;
    for (const [name, color] of [['green', 0x748e42], ['straw', 0xa5ab57], ['deep', 0x536d31]] as const) {
      p.paint(name, color, 0, .93, .014).side = DoubleSide;
    }
    for (let i = 0; i < 820; i++) {
      const u = 16.87 + (i + p.random()) / 820 * 28.54;
      const v = edge(u) + .021 + .36 * p.random() ** 2;
      const h = .041 + .033 * p.random();
      for (let j = 0; j < 4; j++) {
        const t = 2.4 * j + p.random(), c = Math.cos(t), s = Math.sin(t);
        const x = u + .017 * c, z = v + .017 * s;
        const foot = f.at(x, floor - .008, z);
        const tip = f.at(x + .029 * c, floor + h * (.71 + .43 * p.random()), z + .029 * s);
        const bend = (w: number) => f.at(x + .008 * c + w * s, floor + .014, z + .008 * s - w * c);
        const left = bend(-.008), right = bend(.008);
        const finish = j === 0 ? 'deep' : j === 2 && p.random() < .43 ? 'straw' : 'green';
        p.tri(finish, foot, right, left);
        p.tri(finish, left, right, tip);
      }
    }
  }),
};
