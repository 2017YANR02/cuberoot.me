import { fronts, north, pierKit } from './space-shanghai-bund-qin-pier-kit';
import { wings } from './space-shanghai-bund-qin-pier-roof';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// No. 32, street side. Meet in Shanghai, terminal entrance photo:
// https://www.meet-in-shanghai.net/cn/uploads/2025/06/12/1933042969319821313.jpg
// Across the sign bay the glazing ribs repeat at about 36 px, the wider
// ones at 72 px. Gauge their ~5 px lower flanges against the existing
// 1.37 m glazing pitch. Fold thicknesses and hidden fixings are estimates.
export const qinhuangdaoDetail: ShanghaiSite = {
  key: 'qinhuangdaoCanopy',
  ways: [],
  requires: [307126048],
  build(lots, material, font) {
    // Keep the terminal's surveyed bearing, local datum and steel finishes.
    const { box, group, m } = pierKit(lots, material, font);
    m.frame.name = 'Qinhuangdao canopy flanges and sign mounts';
    m.silver.name = 'Qinhuangdao brushed steel canopy caps';
    const edge = -25.1, glass = 5.092, width = 87.6, pitch = width / 64;
    const rib = (index: number) => index * pitch - width / 2;
    const centre = (fronts[0] + fronts[1]) / 2;

    // pierFront supplies the webs and glazing. Follow each web back only
    // as far as its own porch, keeping the light strips visible underneath.
    for (let i = 1; i < 64; i += 2) {
      const x = rib(i);
      const back = wings.find(wing => Math.abs(x - wing.x) < wing.w)?.z ?? north;
      // Stop one plate thickness short of the girder ends and gable glazing.
      const plate = .028, run = back - edge - 2 * plate, mid = (edge + back) / 2;
      box(m.frame, x, glass - .205, mid, .185, plate, run);
      box(m.silver, x, glass + .024, mid, .064, .029, run);
      // Two panes per folded edge section, with a narrow open joint.
      box(m.silver, x, glass + .045, edge, 2 * pitch - .009, .023, .17);
      box(m.frame, x, glass - .126, edge, 2 * pitch - .009, .027, .188);
    }

    // The five sign stays terminate over glass, between transverse beams.
    // A tie below the pane spans to the first rib beyond either outer foot.
    const foot = edge + 1.706;
    const half = 2 * 2.05;
    const left = rib(Math.floor((centre - half + width / 2) / pitch));
    const right = rib(Math.ceil((centre + half + width / 2) / pitch));
    box(m.frame, (left + right) / 2, glass - .104, foot, right - left, .202, .113);
    box(m.silver, (left + right) / 2, glass + .023, foot, right - left, .061, .154);
    for (let i = -2; i <= 2; i++) {
      const x = centre + i * 2.05;
      box(m.frame, x, glass + .068, foot, .225, .035, .232);
      box(m.silver, x, glass + .071, edge + .088, .164, .036, .236);
    }

    // Return the four existing cross rails to the backs of the gilt letters.
    // The 51.5 mm stand-off follows the actual offsets in pierFront.
    for (const y of [5.352, 6.064, 6.414, 6.76]) {
      box(m.frame, centre, y, edge - .118, 10.79, y < 6 ? .014 : .022, .066);
    }
    const canopy = group();
    canopy.name = 'Qinhuangdao Road Cruise Terminal canopy steelwork';
    return canopy;
  },
};
