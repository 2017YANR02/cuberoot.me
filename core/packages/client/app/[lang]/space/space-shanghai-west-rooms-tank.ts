import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { third, threeFront } from './space-shanghai-west-tank-plan';
import { facade } from './space-xuhui-elements';
import { plot } from './space-xuhui-plot';
import { polar } from './space-xuhui-survey';

// OPEN's Tank 3 ramp and portal, looking up from the sunken foyer.
// https://www.gooood.cn/tank-shanghai-china-by-open-architecture.htm
// https://oss.gooood.cn/uploads/2020/03/017-tank-shanghai-china-by-open-architecture-960x642.jpg
// Match the existing welded pipe blind in tank-lining.portal exactly.
// Flange folds and the 16 fasteners are estimates scaled to its 1.04 m
// face. The photographs establish the setting, not a hardware schedule.
export const westRoomsTank: ShanghaiSite = {
  key: 'westBundTankThreeFlange', ways: [], requires: [third.way],
  build: plot('TANK 3 south portal blind flange', [third.x, third.z], p => {
    const t = threeFront.half + .048;
    const [x, z] = polar(third.x, third.z, third.r, t);
    const { at } = facade(p, x, z, -t);
    const axis = threeFront.y + .582;

    // Revolve the edge profile in the plate's tangent plane. Keep the
    // gallery's three face disks and their original 40-sided nickel rims.
    type Step = [radius: number, depth: number];
    function edge(k: string, a: Step, b: Step, u = 0, v = 0, n = 40) {
      const point = ([r, d]: Step, i: number) => {
        const angle = 2 * Math.PI * i / n;
        return at(u + r * Math.sin(angle), axis + v + r * Math.cos(angle), d);
      };
      for (let i = 0; i < n; i++) {
        if (b[0] === 0) p.tri(k, point(b, i), point(a, i + 1), point(a, i));
        else p.quad(k, point(a, i), point(b, i), point(b, i + 1), point(a, i + 1));
      }
    }

    // The rear lip runs through the curved shell even at its widest chord.
    edge('zinc', [.54, -.022], [.54, .013]);
    edge('chalk', [.54, .013], [.525, .03]);
    edge('zinc', [.525, .03], [.516, .03]);
    edge('liner', [.39, .026], [.39, .046]);
    edge('zinc', [.39, .046], [.376, .06]);
    edge('chalk', [.358, .057], [.347, .072]);

    // Recess the washer into the painted plate. The outside face of each
    // hexagonal head stays behind the adjacent ramp's handrail.
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      const u = .448 * Math.sin(a), v = .448 * Math.cos(a);
      edge('liner', [.037, .026], [.037, .036], u, v, 12);
      edge('zinc', [.037, .036], [.021, .041], u, v, 12);
      edge('chalk', [.026, .038], [.026, .059], u, v, 6);
      edge('zinc', [.026, .059], [.021, .064], u, v, 6);
      edge('chalk', [.021, .064], [0, .064], u, v, 6);
    }
  }),
};
