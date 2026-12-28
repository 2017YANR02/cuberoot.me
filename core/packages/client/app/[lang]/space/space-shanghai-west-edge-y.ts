import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { exterior } from './space-shanghai-west-campus-detail';

// Fangfang Tian's two courtyard views in design/space/references/alibaba-xuhui.md
// show low, dense planting beneath the silver facade.
// https://www.archdaily.com/1020980/alibaba-shanghai-campus-foster-plus-partners
// Follow the eight 1.62 m entrance troughs in alibabaYTerraces. The paired
// leaves, spacing and shoot heights are estimates, without a species ID.
export const westEdgeY: ShanghaiSite = {
  key: 'alibabaYEntranceHedges',
  ways: [],
  requires: [792384120],
  build(lots, material) {
    const { finish, complete } = exterior('Alibaba Y entrance hedge fronts',
      [-3980.2, 9594], -Math.atan2(15.7, 105.8), lots, material);
    const branch = finish('hedge shoots', 0x615736, .01, .87);
    const deep = finish('inner leaves', 0x375a34, .01, .81, .011, undefined, true);
    const leaf = finish('outer leaves', 0x63833e, .01, .74, .012, undefined, true);
    const tip = finish('young leaves', 0x99aa59, .01, .73, .014, undefined, true);

    function edge(at: Face, offset: number, seed: number) {
      // The original blades occupy the centre line. Root these shoots in
      // the exposed front strip, 18 mm below the soil at +0.616 m.
      for (let k = 0; k < 10; k++) {
        const phase = k * 2.39996 + seed;
        const u = offset + (k - 4.5) * .14 + .009 * Math.sin(phase);
        const d = .319 + .019 * Math.cos(phase);
        for (const side of [-1, 1]) {
          const rise = .316 + .049 * Math.sin(phase * 1.58) + side * .047;
          const drift = side * .073, reach = .104 + .048 * Math.cos(phase + side);
          const shoot = (t: number) => at(u + drift * t, .598 + rise * t, d + reach * t);
          branch.strut(shoot(0), shoot(1), .009, 4);

          // Each node carries two opposing leaves. Twist successive pairs
          // around the stem and lift the centre vein above both margins.
          for (let i = 0; i < 5; i++) {
            const t = .28 + .18 * i, angle = phase + i * 1.48 + side;
            const batch = i < 2 ? deep : i === 4 && k % 3 ? tip : leaf;
            for (const sign of [-1, 1]) {
              const c = sign * Math.cos(angle), s = sign * Math.sin(angle);
              const length = .117 + .014 * Math.cos(angle * 2) - .009 * i;
              const lift = .017 + .016 * i + .013 * sign;
              const point = (along: number, across: number, arch: number) => at(
                u + drift * t + length * (along * c - across * s),
                .598 + rise * t + lift * along + arch,
                d + reach * t + length * (along * s + across * c),
              );
              const base = shoot(t), vein = point(.54, 0, .024), end = point(1, 0, 0);
              const left = point(.52, -.275, .011), right = point(.52, .275, .011);
              batch.triangle(base, vein, left);
              batch.triangle(left, vein, end);
              batch.triangle(base, right, vein);
              batch.triangle(vein, right, end);
            }
          }
        }
      }
    }

    for (const side of [-1, 1]) for (const offset of [-2.72, 2.72]) {
      edge(localFace(side * 20.25, 42, 0), offset, side * 5 + offset);
      edge(localFace(side * 13.5, 26.25, side * Math.PI / 2), offset, side * 3 + offset);
    }
    return complete();
  },
};
