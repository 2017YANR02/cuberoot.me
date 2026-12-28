import { localFace, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { exterior, fold, solid } from './space-shanghai-west-campus-detail';

// Fangfang Tian's 2024 D4 entrance and courtyard photographs show the folded
// silver reveals. See design/space/references/alibaba-xuhui.md and
// https://www.archdaily.com/1020980/alibaba-shanghai-campus-foster-plus-partners
// Apply the same detailing to the four existing portals. The pressed profiles,
// split heights and drip projections are estimates on their 3.66 m jamb grid.
export const westFinishY: ShanghaiSite = {
  key: 'alibabaYPortalFlashings',
  ways: [],
  requires: [792384120],
  build(lots, material) {
    const { finish, complete } = exterior('Alibaba Y entrance flashings',
      [-3980.2, 9594], -Math.atan2(15.7, 105.8), lots, material);
    const alloy = finish('brushed aluminium returns', 0xd3d6d3, .56, .32, .026);
    const seal = finish('recessed joints', 0x273235, .31, .55, .009);

    // Cap the exposed ends of each folded sheet. The back is let into the
    // dark fixing strip, leaving the full width of the glazing unobstructed.
    function flashing(face: Face, lo: number, hi: number, profile: Point[]) {
      fold(alloy, face, lo, hi, profile);
      for (let i = 2; i < profile.length; i++) {
        alloy.triangle(face(lo, ...profile[0]), face(lo, ...profile[i-1]), face(lo, ...profile[i]));
        alloy.triangle(face(hi, ...profile[0]), face(hi, ...profile[i]), face(hi, ...profile[i-1]));
      }
    }

    function portal(at: Face) {
      // The original jamb nose is 356 mm out. Keep the lower shoes off
      // the sill and the upper ends clear of the downlight reveal.
      for (const side of [-1, 1]) {
        const u = side * 1.833;
        solid(seal, at, [u, 1.81, .363], [.13, 3.16, .026]);
        const jamb: Face = (s, x, d) => at(u + x, -s, d);
        for (const [a, b, tip] of [[.236, .568, .456], [.58, 1.89, .426], [1.902, 3.384, .426]]) {
          flashing(jamb, -b, -a, [
            [-.058, .371], [-.058, tip - .018], [-.039, tip],
            [.039, tip], [.058, tip - .018], [.058, .371],
          ]);
        }
      }
      // The top rail stops at 331 mm. A downturned lip sheds water beyond
      // the louvres, beneath the canopy and clear of the adjacent lettering.
      solid(seal, at, [0, 3.94, .337], [3.8, .078, .026]);
      for (let n = 0; n < 6; n++) {
        const x = (n - 3) * .632;
        flashing(at, x + .005, x + .627, [
          [3.91, .344], [3.867, .469], [3.873, .491],
          [3.918, .491], [3.97, .344],
        ]);
      }
    }
    for (const side of [-1, 1]) {
      portal(localFace(side * 20.25, 42, 0));
      portal(localFace(side * 13.5, 26.25, side * Math.PI / 2));
    }
    return complete();
  },
};
