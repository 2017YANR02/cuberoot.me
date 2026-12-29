import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { facade } from './space-xuhui-elements';
import { plot } from './space-xuhui-plot';
import { plaza, tankWays } from './space-xuhui-survey';

// Former fire pump house, TANK Project Space. JJY Photo shows the deep
// folded returns running up to the sawtooth edge on the lawn elevation.
// https://images.adsttc.com/media/images/5e66/16c0/6ee6/7ebb/0a00/012b/medium_jpg/18_Project_Space_Partial_View_Credit_JJY_Photo.jpg?1583748794
// Estimate the folds from the 12 upright joints in each 4.741 m bay of
// pumpGallery. Keep its existing dark panels, glazing and downpipes.
const pitch = 4.741, crest = pitch * .364;
const eave = (s: number) => 4.641 + (6.83 - 4.641) *
  (s < crest ? s / crest : (pitch - s) / (pitch - crest));

export const westFinishPump: ShanghaiSite = {
  key: 'westBundPumpFolds', ways: [], requires: tankWays,
  build: plot('TANK Project Space folded lawn seams', [188, 41], p => {
    const { at } = facade(p, 176.53, 17.83, Math.atan2(46.1, 11.4));
    p.paint('return', 0x46505e, .56, .43, .017);
    p.paint('fold-edge', 0x697482, .62, .36, .026);
    for (let bay = 0; bay < 10; bay++) {
      for (let i = 1; i < 12; i++) {
        const s = i * pitch / 12, u = bay * pitch + s;
        // Leave both reveals and the TANK sign alone. Joint zero in
        // each bay is already occupied by a pipe and its four brackets.
        if (Math.abs(u - 3.6 * pitch) < .95 || Math.abs(u - (10 * pitch - 2.51)) < 2.13) continue;
        const section = (head: boolean) => {
          const point = (x: number, d: number) =>
            at(u + x, head ? eave(s + x) - .227 : plaza + .057, d);
          // The rear legs bite into the charcoal cladding behind the
          // graphite seam, and the two lips follow the same roof slope.
          return [point(-.033, -.016), point(.128, -.016), point(.006, .142), point(-.014, .142)];
        };
        const [a, b, c, d] = section(false), [A, B, C, D] = section(true);
        p.quad('return', a, b, c, d);
        p.quad('fold-edge', A, D, C, B);
        p.quad('return', a, A, B, b);
        p.quad('return', b, B, C, c);
        p.quad('fold-edge', c, C, D, d);
        p.quad('return', d, D, A, a);
      }
    }
  }),
};
