import { length } from './space-shanghai-block';
import { banyanSite, deck, line } from './space-shanghai-bund-banyan-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// TOTO's dusk elevation (p. 1) shows the separate lit blades on the
// two dark tower caps: https://www.toto.com/en/project/pdf/reference28.pdf
// Match tower() in the original envelope. Size the returns and shoes
// from the existing 168 mm diffuser and 123 mm front-to-back spacing.
export const banyanFinish: ShanghaiSite = {
  key: 'banyanCrownReturns',
  ways: [],
  requires: [534041279],
  build(lots, material, font) {
    const { g, m, p, post, box, finishHotel } = banyanSite(lots, material, font);
    g.group.name = 'Banyan Tree twin tower crown fittings';
    m.brass.name = 'Banyan Tree crown folded brass returns';
    m.bronze.name = 'Banyan Tree crown bronze mounting shoes';
    const foot = deck + 3.35 + .244;
    for (const [variant, index, depth] of [[0, 16, 4.48], [1, 9, 4.52]]) {
      const face = line(p[index], p[index + 1]);
      const width = length(p[index], p[index + 1]);
      const count = Math.round(width / .479);
      for (const z of [.037, -depth]) {
        for (let i = 0; i < count; i++) {
          const x = (i + .5) * width / count;
          const height = .926 + .417 * Math.sin(2.19 * i + variant);
          // The host provides the left jamb, both skins and the top fold.
          // Seat the open right edge in a shoe straddling the light rail.
          post(face, x + .071, foot + height / 2, z + .001, .026, height, .132, m.brass);
          box(face, x, foot + .044, z, .204, .068, .169, m.bronze);
        }
      }
    }
    return finishHotel();
  },
};
