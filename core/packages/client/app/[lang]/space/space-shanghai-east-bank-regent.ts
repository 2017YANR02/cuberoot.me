import { CylinderGeometry } from 'three';
import { block, front, panel, wordmark } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Century Avenue, Regent Shanghai Pudong. The arrival photos on Tripadvisor
// (hotel 2722669, 31/ff/f8/54 and 55) show the dark street monument and the
// bilingual marble valet stand. Member sizes and finish are visual estimates.
export const regentFacade: ShanghaiSite = {
  key: 'regentFacade', ways: [], requires: [113520430, 956369929],
  build(lots, material, font) {
    const { g, outline, finish, group } = block('Regent Pudong arrival metalwork', [601.025, 1897.025], lots, material);
    const pad = outline(956369929);
    // The closing edge of the hotel wing faces the avenue. Positive depth
    // points out from the revolving door, opposite the lobby's local Z.
    const face = front(pad[0], pad[pad.length - 1]);
    const bronze = finish('Dark bronze', 0x433d39, .332, .312, .081);
    const steel = finish('Smoked steel', 0x606e79, .529, .109, .14);
    const brass = finish('Champagne brass', 0xd3a568, .59, .284, .29);

    // Existing fins project to 12.386 m. Fold the rain edge over their ends,
    // with a recessed underside and side returns to the two longitudinal beams.
    panel(g, face, [22.78, .069, .434], [0, 5.136, 12.208], steel);
    panel(g, face, [22.78, .117, .052], [0, 5.057, 12.399], bronze);
    panel(g, face, [22.35, .083, .328], [0, 4.456, 12.241], steel);
    for (const s of [-1, 1]) {
      panel(g, face, [.104, .599, .379], [s * 11.135, 4.777, 12.214], bronze);
      // Close the joint between each tapered column and its overhead beam.
      g.add(new CylinderGeometry(.464, .349, .158, 16), steel, face(s * 5.397, 4.166, 10.684));
      g.add(new CylinderGeometry(.373, .373, .038, 16), brass, face(s * 5.397, 4.086, 10.684));
    }

    // The 16 linear luminaires already belong to regentPudong. Fit the
    // profiles around their 103 mm lenses, leaving the light paths clear.
    for (const v of [2.266, 5.548, 8.83, 11.36]) {
      for (const u of [-8.309, -2.729, 2.729, 8.309]) {
        for (const s of [-1, 1]) {
          panel(g, face, [4.409, .055, .026], [u, 4.288, v + s * .069], steel);
          panel(g, face, [.031, .052, .124], [u + s * 2.2, 4.29, v], bronze);
        }
      }
    }

    // Cap the street sign and its lower returns. Leave the illuminated
    // edges and both lines of the raised lettering unobstructed.
    panel(g, face, [14.439, .077, .51], [0, 3.443, 16.062], steel);
    for (const s of [-1, 1]) {
      panel(g, face, [.064, 1.743, .48], [s * 7.164, 2.546, 16.05], bronze);
      panel(g, face, [8.15, .071, .49], [s * 11.258, 1.719, 15.99], steel);
      panel(g, face, [8.14, .052, .117], [s * 11.26, .891, 16.205], bronze);
      for (let i = 0; i < 4; i++) {
        panel(g, face, [.031, .797, .037], [s * (8.21 + 2.014 * i), 1.299, 16.222], bronze);
      }
    }

    // Physical plaque below the existing REGENT lettering on the valet
    // stand. Keep the marble field and the clear route to the door.
    panel(g, face, [1.31, .049, .753], [5.019, 1.428, 1.176], steel);
    panel(g, face, [1.265, .021, .714], [5.019, 1.398, 1.176], brass);
    wordmark(g, face, font, '上海浦东丽晶酒店', [5.019, .813, 1.538], .673, .068, brass,
      { depth: .009, weight: 0, curveSegments: 1, spacing: .042 });
    return group();
  },
};
