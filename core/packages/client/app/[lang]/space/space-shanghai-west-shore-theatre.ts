import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { facade } from './space-xuhui-elements';
import { plot } from './space-xuhui-plot';
import { plaza } from './space-xuhui-survey';
import { centre, perimeter } from './space-xuhui-theatre-shell';

// W2 below the plaza screen, exterior photograph in The Paper:
// https://www.thepaper.cn/newsDetail_forward_30203610
// The W and smaller baseline-aligned 2 span about 25 px above a 94 px
// silver edge. The 6 m foyer reads as roughly 90 px. Position on the
// nearest mullion, folded profile and supports are visual estimates.
export const westShoreTheatre: ShanghaiSite = {
  key: 'westShoreTheatre', ways: [], requires: [863990759],
  build: plot('West Bund Grand Theatre W2', centre, p => {
    const south = perimeter()[3];
    // The eighth mullion is the left jamb of the second pair of doors
    // in theatre-glazing. Keep the exit indicator above the leaves clear.
    const jamb = 8;
    const f = facade(p, ...south.point(jamb, -.864), south.angle(jamb));
    const span = 5.94;
    // Carry the thin fascia past the existing short zinc door head.
    // The return laps the top of that head, above the door light.
    f.box('ink', 0, plaza + 3.34, .301, span, .062, .46);
    f.box('silver', 0, plaza + 3.306, .585, span + .03, .16, .14);
    f.box('steel', 0, plaza + 3.236, .557, span, .043, .222);
    for (const u of [jamb - 1, jamb]) {
      p.beam('steel', south.at(u, 3.29, -.864), south.at(u, 3.29, -.39), .084);
    }
    const baseline = plaza + 3.56;
    for (const x of [-.536, .046, .632]) {
      f.box('steel', x, baseline - .092, .445, .041, .225, .051);
    }
    p.paint('opal-letter', 0xe0e5e7, .16, .31, .84);
    f.label('opal-letter', 'W', -.252, baseline + .55, .414, 1.266, 1.1, .072);
    f.label('opal-letter', '2', .638, baseline + .36, .414, .54, .72, .072);
  }),
};
