import { DoubleSide } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, length, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { ritzSuiteWindow, hotelLevel, sill, head } from './space-shanghai-ritz-lobby-apertures';
import { width } from './space-shanghai-ritz-suite-kit';
import { envelope } from './space-shanghai-ritz-suite-shell';
import { entry } from './space-shanghai-ritz-suite-entry';
import { salon } from './space-shanghai-ritz-suite-salon';
import { bedroom } from './space-shanghai-ritz-suite-bed';
import { bath } from './space-shanghai-ritz-suite-bath';

// Pearl Tower View Suite, IFC South. Hotel presentation, pp. 10, 20 and
// 33, and the bedroom and slipper bath studies in the Pudong photo gallery.
// https://www.ritzcarlton.com/en/hotels/shasz-the-ritz-carlton-shanghai-pudong/photos/
// The 74 m² programme is published. The particular storey, internal
// dimensions and service layout are fitted to the authored facade.
export function ritzSuite(lots: Lot, material: MaterialFactory, _font: Font) {
  const { row, edge, start, end, bays } = ritzSuiteWindow;
  const lot = lots.get('way/164968674')!;
  const a = lot.points[edge + 1], b = lot.points[edge];
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  // The upper end of the west chamfer stays on the same line while the
  // length grows with elevation. Match the two edge cut points separately.
  const span = (y: number) => length(a, b) * (1 - .533 * (1 - (y - 10) / (237.12 - 10)));
  const lo = hotelLevel(row), hi = hotelLevel(row + 1);
  if (edge !== 4 || start !== 0 || end !== 8 || bays !== 8 || Math.abs(span((lo + hi) / 2) - width) > .001)
    throw new Error('Check IFC South suite against the northwest hotel glazing grid');
  const slab = lo + .36;
  // Apply the building transform to each mesh. Only a translation remains
  // on the group. 39.15 is the existing guest-room shader's local datum.
  const x0 = -3.26, z0 = 9.57, y0 = 39.15;
  const site = block('Pudong Ritz Pearl suite', [a[0] - x0, a[1] - z0], lots, material);
  site.g.group.position.y += slab - y0;
  const k = studio(site);
  const { m } = k;
  m.washed = regentFinish(site.finish('Sandstone silk', 0xe9dac6, 0, .64, .32), 'linen');
  m.maple = regentFinish(site.finish('Birdseye maple', 0xdca977, .01, .38, .35), 'walnut');
  m.walnut = regentFinish(site.finish('Smoked pearwood', 0x946041, .01, .36, .29), 'walnut');
  m.wenge = regentFinish(site.finish('Macassar ebony', 0x55352c, .04, .28, .29), 'walnut');
  m.pearl = regentFinish(site.finish('Gold scroll carpet', 0xdfcbad, 0, .97, .3), 'rings');
  m.ochre = regentFinish(site.finish('Cognac leather', 0xc0784c, .01, .43, .35), 'cloth');
  m.grey = regentFinish(site.finish('Oatmeal brocade', 0xc39e78, 0, .78, .32), 'linen');
  m.olive = regentFinish(site.finish('Willow damask', 0xaba572, 0, .65, .3), 'velvet');
  m.petal = regentFinish(site.finish('Orchid silk', 0xcd348d, 0, .51, .45), 'velvet');
  m.petal.side = DoubleSide;
  m.tea = regentFinish(site.finish('Bath water', 0xbee1da, .09, .16, .34), 'solid');
  m.shell = regentFinish(site.finish('Honey marble', 0xf2dfc6, .04, .27, .33), 'calacatta');
  m.bronze = regentFinish(site.finish('Patinated copper', 0xae6548, .53, .25, .34), 'metal');
  m.silver = regentFinish(site.finish('Bright nickel', 0xdad5ce, .51, .17, .37), 'metal');
  m.leaf = m.olive;
  m.ink = m.piano;
  m.smoke = m.wenge;
  m.aqua = m.bronze;
  k.place(x0, y0, z0, angle, () => {
    envelope(k, lo + sill - slab, hi - head - slab, span(lo + sill), span(hi - head));
    entry(k);
    salon(k);
    bedroom(k);
    bath(k);
  });
  // Diffuse returns from actual shades and concealed strips. Store them
  // with contact shading in UV0. The runtime light pool remains shared.
  const c = Math.cos(angle), s = Math.sin(angle);
  for (const [x, y, z, power] of [
    [.51, 1.385, 1.617, .21], [3.531, 1.381, .697, .18], [2.012, 2.162, 2.99, .33],
    [3.26, 2.218, 3.03, .18], [.89, 2.49, 2.911, .214], [1.211, 1.572, 5.142, .25],
    [2.726, 2.162, 5.665, .16], [5.27, 2.229, 5.735, .16], [7.219, 2.196, 5.745, .14],
    [5.116, 1.271, 4.578, .21], [7.808, 1.274, 4.597, .21], [6.395, 2.243, 3.896, .302],
    [6.505, 2.465, 2.476, .204], [5.079, 2.346, 1.321, .16], [8.129, 1.43, .967, .162],
    [10.054, 1.851, 1.306, .27], [9.26, 1.662, 3.11, .215], [10.77, 1.677, 3.131, .22],
    [9.113, 2.114, 4.591, .17], [9.41, 1.983, 5.854, .193], [10.72, 2.1, 5.82, .113],
  ]) k.sources.push({ x: x0 + x * c - z * s, y: y0 + y, z: z0 + x * s + z * c, power });
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
