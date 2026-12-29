import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { tankPlot } from './space-shanghai-xuhui26-tank';
import type { Vec3 } from './space-state';
import { offset } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { tankWays } from './space-xuhui-survey';

// OPEN's Project Space, on the former pump room footprint. The aerial in
// T+A, p. 2 locates the folded roof next to the reflecting pool.
// https://www.openarch.com/task/123
// https://www.openarch.com/sites/default/files/pdf/2019-12/2019_07_TA.pdf#page=2
// Sizes of returns and light trays are fitted to pumpGallery's existing
// ten folds. Leave the roof, columns, lawn elevation and pool untouched.
const bays = 10, pitch = 4.741, crest = pitch * .364, valley = 4.641, peak = 6.83;
const yaw = Math.atan2(46.1, 11.4), depth = 9.184, canopy = 16.37;
function at(u: number, h: number, v: number): Vec3 {
  const [x, z] = offset(176.53, 17.83, yaw, u, v);
  return [x, h, z];
}

function ends(p: Plot) {
  const bottom = valley - .034, top = peak - .35;
  const front = -canopy - .004, back = -depth + .012;
  for (const end of [0, bays * pitch]) {
    // Recess the end sheet under the existing cap and above its low
    // beam. Run it past the post to meet the front fascia at the corner.
    const side = end === 0 ? -1 : 1;
    const [x, , z] = at(end + side * .024, 0, (front + back) / 2);
    p.box('zinc', x, (bottom + top) / 2, z, .082, top - bottom, back - front, yaw);
    // Bridge the 11 mm open seam between the end fascia and its cap.
    const [a, , b] = at(end, 0, -canopy / 2);
    p.box('zinc', a, peak + .072, b, .156, .028, canopy + .202, yaw);
  }
}

// A folded angle ties the stepped wall heads into the sloping soffit.
function wallHead(p: Plot, a: number, ha: number, b: number, hb: number) {
  const edge = -depth - .122;
  const l = at(a, ha - .255, edge), r = at(b, hb - .255, edge);
  p.quad('zinc', at(a, ha - .17, edge), at(b, hb - .17, edge), r, l);
  p.quad('zinc', l, r, at(b, hb - .255, -depth + .052), at(a, ha - .255, -depth + .052));
}

function lightTray(p: Plot, u: number) {
  // The lenses sit 20 mm below the low point of the unequal slopes.
  // Seat the tray over each lens. Its unseen upper edge is in the roof.
  const section = (v: number) => [
    at(u - .034, valley - .145, v), at(u - .026, valley - .206, v),
    at(u + .026, valley - .206, v), at(u + .034, valley - .126, v),
  ] as const;
  const a = section(-canopy + .357), b = section(-depth - .357);
  for (let i = 0; i < 3; i++) p.quad('zinc', a[i], a[i + 1], b[i + 1], b[i]);
  p.quad('zinc', a[3], a[2], a[1], a[0]);
  p.quad('zinc', ...b);
}

export const xuhuiProjectSoffit: ShanghaiSite = {
  key: 'xuhuiProjectSoffit', ways: [], requires: tankWays,
  build: tankPlot('TANK Project Space canopy returns', [188, 41], p => {
    ends(p);
    for (let bay = 0; bay < bays; bay++) {
      const u = bay * pitch;
      wallHead(p, u, valley, u + crest, peak);
      wallHead(p, u + crest, peak, u + pitch, valley);
      if (bay) lightTray(p, u); // The first light is already in the end beam.
    }
  }),
};
