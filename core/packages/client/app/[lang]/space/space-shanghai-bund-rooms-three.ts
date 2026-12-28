import { ceiling, galleryKit, grid, type Kit } from './space-shanghai-bund03-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// SGA Venue Rental 2018, main space photo p.6 and column plan p.22.
// https://static1.squarespace.com/static/589e5a65414fb5bf98b3b025/t/5a5079c8e4966ba79adc8d8f/1515223526400/SGA%2BVenue%2BRental%2B2018.pdf#page=6
// The suspended bell shades are separate from the directional track heads.
// Estimate their diameter against the 560 mm piers and hang the rolled rims
// just below the existing spotlights, with the warm diffuser recessed inside.
function pendant({ m, turn, disc, rod }: Kit, x: number, z: number) {
  const rim = 3.17;
  const origin: Vec3 = [x, rim, z];
  disc(m.steel, [x, ceiling - .013, z], .061, .044, .072, 12);
  disc(m.iron, [x, ceiling - .044, z], .022, .032, .033, 10);
  rod(m.iron, [x, rim + .278, z], [x, ceiling - .048, z], .007, 6);
  disc(m.steel, [x, rim + .26, z], .043, .062, .034, 12);
  turn(m.iron, origin, [
    [.187, .037], [.207, .012], [.209, .002], [.219, 0],
    [.224, .006], [.224, .016], [.216, .024], [.201, .073],
    [.172, .126], [.133, .172], [.082, .206], [.059, .216],
    [.055, .243], [.036, .247],
  ], 18);
  disc(m.lamp, [x, rim + .029, z], .202, .014, .196, 18);
}

export const threeRooms: ShanghaiSite = {
  key: 'threeRooms', ways: [], requires: [178408816],
  build(lots, material) {
    const k = galleryKit(lots, material);
    k.g.group.name = 'SGA main gallery pendant lights';
    // Fit two rows in the clear ceiling bays on the exhibition side of
    // the atrium. Leave the rooflight, ducts and hanging rails untouched.
    for (let i = 1; i < grid.length; i++) {
      const x = (grid[i - 1] + grid[i]) / 2;
      for (const z of [7.848, 12.912]) pendant(k, x, z);
    }
    return k.finishRoom();
  },
};
