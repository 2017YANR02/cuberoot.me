import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { tau } from './space-xuhui-kit';
import { plot } from './space-xuhui-plot';
import { deg, drums, polar3, tankWays } from './space-xuhui-survey';

// OPEN's circular openings and SFAP's garden views of the painted drums.
// https://www.gooood.cn/tank-shanghai-china-by-open-architecture.htm
// https://www.sfap.com.cn/4697.html
// Only the garden elevation of Tank 1. Match the 660 mm developed openings
// and glass at -152 mm in space-xuhui-drum. The recessed 37 mm section,
// gasket and fixing spacing are estimates, not a measured window schedule.
const windows = [
  [-65, 1.6], [-50, 2.2], [-43, 4.8], [-31, 7.6], [-22, 1.3],
  [-5, 3.4], [10, 5.9], [25, 8.3], [41, 3.1], [56, 4.7],
] as const;
const tank = drums[0];

export const westEdgeOne: ShanghaiSite = {
  key: 'westBundTankOneGlazing', ways: [], requires: tankWays,
  build: plot('TANK 1 garden porthole glazing beads', [tank.x, tank.z], p => {
    const { x, z, r, base } = tank;
    // Follow the same 22 chords as the existing lining. Turn the bead
    // back onto the glass, leaving the original outer rolled edge clear.
    const profile: [finish: string, radius: number, depth: number][] = [
      ['liner', .325, -.143], ['zinc', .318, -.111],
      ['chalk', .312, -.105], ['chalk', .296, -.105],
      ['zinc', .292, -.113], ['liner', .288, -.119],
      ['liner', .288, -.155],
    ];
    for (const [angle, height] of windows) {
      const point = (u: number, h: number, depth: number) =>
        polar3(x, z, r + depth, angle * deg + u / r, base + height + h);
      const rim = (i: number, j: number) => {
        const [, radius, depth] = profile[j];
        const a = i * tau / 22;
        return point(radius * Math.sin(a), -radius * Math.cos(a), depth);
      };
      for (let i = 0; i < 22; i++) {
        for (let j = 1; j < profile.length; j++) {
          p.quad(profile[j][0], rim(i, j - 1), rim(i + 1, j - 1), rim(i + 1, j), rim(i, j));
        }
        if (i % 2) continue;
        // Flush fixing heads on alternate flats, inside the reveal.
        const a = (i + .5) * tau / 22;
        const u = .304 * Math.cos(Math.PI / 22) * Math.sin(a);
        const h = -.304 * Math.cos(Math.PI / 22) * Math.cos(a);
        const head = (k: number, radius: number, d: number) =>
          point(u + radius * Math.sin(k * tau / 6), h - radius * Math.cos(k * tau / 6), d);
        for (let k = 0; k < 6; k++) {
          p.quad('zinc', head(k, .0065, -.106), head(k + 1, .0065, -.106),
            head(k + 1, .005, -.102), head(k, .005, -.102));
          p.tri('zinc', point(u, h, -.102), head(k, .005, -.102), head(k + 1, .005, -.102));
        }
      }
    }
  }),
};
