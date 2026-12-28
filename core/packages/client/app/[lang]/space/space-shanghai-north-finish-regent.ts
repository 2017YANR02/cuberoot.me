import { regentDatum } from './space-bund-regent-ground';
import { arrival, floorY, move, samples } from './space-bund-regent-kit';
import { block, panel, planPoint } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Huangpu Road entrance, above the canopy in the October 2026 exterior view
// https://www.flyert.com.cn/a-531287-1.html (020103JQYDDWXHYZWDGYTH).
// Follow the straight bays of huangpuRoad in space-bund-regent-podium.
const axes = [-27.4, -23.58, -19.71, -15.84, -11.97, -8.1, -4.23, 4.23, 7.27, 10];

export const regentFinish: ShanghaiSite = {
  key: 'regentPorticoFlutes',
  ways: [],
  requires: [293504479, 446933512, 405326599],
  build(lots, material) {
    const { g, finish, group } = block('Regent Huangpu pilaster flutes', regentDatum, lots, material);
    const bronze = finish('recessed bronze', 0x564840, .46, .34, .041);
    const nickel = finish('reeded champagne metal', 0xc9bca6, .5, .33, .126);
    const bottom = 4.48 + .04, top = floorY(0) - .574 - .04;
    // Each original 450 mm stone blade has an 82 mm flat centre strip.
    // Seat the channel 4 mm into its face. The three round ribs and their
    // projection are estimated from the highlights between the stone cheeks.
    const face = .74 - .118 + .043 / 2;
    for (const axis of axes) {
      const f = move(arrival, axis);
      panel(g, f, [.074, top - bottom - .006, .013], [0, (bottom + top) / 2, face + .0025], bronze);
      for (const u of [-.023, 0, .023]) {
        const points = samples(8, t => planPoint(f, u + .008 * Math.cos(Math.PI * t),
          face + .006 + .013 * Math.sin(Math.PI * t)));
        g.extrude({ points }, bottom + .012, top - bottom - .024, nickel);
      }
      for (const y of [bottom + .008, top - .008]) {
        panel(g, f, [.078, .016, .025], [0, y, face + .0095], nickel);
      }
    }
    return group();
  },
};
