import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, length, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import hotels from './space-shanghai-north-hotels.json';
import { envelope } from './space-shanghai-mandarin-suite-shell';
import { bedroom } from './space-shanghai-mandarin-suite-bed';
import { windowSeats, writingDesk } from './space-shanghai-mandarin-suite-lounge';
import { bathroom, entry } from './space-shanghai-mandarin-suite-bath';

// Both the curtain wall and the room use these station boundaries. The upper
// slice is inclusive in northVolume's vertical loop. The last edge is exclusive.
export const mandarinSuiteWindow = { start: 92, end: 98, slice: 17, skin: 'moCool' } as const;

/** Mandarin River View Room. The 61 m² room and the furniture face the
 * Huangpu on the convex side of the hotel wing, behind six existing lights.
 * https://www.mandarinoriental.com/en/shanghai/pudong/stay/mandarin-river-view-room
 */
export function mandarinSuite(lots: Lot, material: MaterialFactory, _font: Font) {
  const { start, end, slice, skin } = mandarinSuiteWindow;
  const { anchor, parts } = hotels.mandarin;
  const wing = parts.find(p => p.id === 'hotel-rooms')!;
  const [x, z] = wing.base[start], [u, v] = wing.base[end];
  const angle = Math.atan2(v - z, u - x);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const stations = wing.base.slice(start, end + 1).map(([a, b]): Point =>
    [(a - x) * cos + (b - z) * sin, (b - z) * cos - (a - x) * sin]);
  const width = length(stations[0], stations.at(-1)!);
  const span = wing.slices[slice] - wing.slices[slice - 1];
  if (Math.abs(width - 7.81) > .01 || Math.abs(span - 3.415) > .01 ||
      wing.front.slice(start, end).some(edge => edge[4] !== skin)) {
    throw new Error('Mandarin river room and curtain wall stations differ');
  }

  // Keep the baked room in the shared interior shader's 2.92 m guest-room
  // band. Translate the whole batch to the hotel slab. The lightest end of
  // the daylight gradient is at the lounge, away from the recessed vestibule.
  const floor = 39.15, originX = -1.84, originZ = 6.82;
  const site = block('Mandarin Oriental river room',
    [anchor[0] + x - originX, anchor[1] + z - originZ], lots, material);
  site.g.group.position.y += wing.slices[slice - 1] + .112 - floor;
  const k = studio(site);
  const { m } = k;
  m.walnut = regentFinish(site.finish('Tobacco veneer', 0x906143, 0, .4, .32), 'walnut');
  m.oak = regentFinish(site.finish('Oiled oak', 0xb0896c, 0, .45, .29), 'oak');
  m.grey = regentFinish(site.finish('Stone linen', 0xbdae99, 0, .76, .36), 'linen');
  m.silver = regentFinish(site.finish('Polished fittings', 0xd2ccc4, .52, .18, .35), 'metal');
  m.shale = regentFinish(site.finish('Nero sill', 0x494240, .08, .21, .28), 'calacatta');
  m.olive = regentFinish(site.finish('Celadon upholstery', 0xb8bc8b, 0, .85, .34), 'velvet');
  m.ochre = regentFinish(site.finish('Saddle leather', 0xb28964, 0, .47, .31), 'cloth');
  m.pearl = regentFinish(site.finish('Tufted sandstone', 0xc2b29e, 0, .94, .3), 'cloth');
  m.aqua = regentFinish(site.finish('Kingfisher silk', 0x34a4ac, 0, .57, .29), 'velvet');
  m.tea = regentFinish(site.finish('Bath water', 0xb8dcde, .13, .18, .32), 'solid');
  m.spa = regentFinish(site.finish('Twin vanity mirrors', 0xbcb6ac, .88, .13, .12), 'spa');
  m.petal = regentFinish(site.finish('Yellow freesia', 0xffbe2d, 0, .54, .48), 'solid');
  // Fold the few espresso-machine and handset accents into room finishes.
  m.ink = m.piano;
  m.garnet = m.cabernet;
  m.maple = m.ochre;
  k.place(originX, floor, originZ, angle, () => {
    envelope(k, stations, span);
    bedroom(k);
    windowSeats(k);
    writingDesk(k);
    bathroom(k);
    entry(k);
  });
  // Only the primary fixtures create concentrated pools. These secondary
  // sources model their diffuse wall and ceiling return in UV0. They add
  // no new light objects, textures or shadow maps at runtime.
  for (const [a, y, b, power] of [
    [.48, 2.42, 3.01, .19], [.48, 2.42, 4.29, .19],
    [.69, 1.31, 2.33, .15], [.69, 1.31, 4.98, .15],
    [.75, 1.41, 5.55, .22], [1.79, 1.29, .94, .15],
    [2.32, 2.32, 3.51, .28], [3.82, 2.26, 1.14, .18],
    [3.96, 2.35, 4.17, .24], [3.09, 2.27, 6.59, .2],
    [5.04, 1.47, 7.14, .11], [.57, 2.17, 6.78, .13],
    [6.37, 2.37, 1.28, .3], [7.31, 1.05, 1.38, .09],
    [6.89, 1.96, 3.27, .22], [6.97, 2.02, 4.89, .15],
    [6.23, 2.22, 6.63, .2],
  ]) {
    k.sources.push({ x: originX + a * cos - b * sin, y: floor + y, z: originZ + a * sin + b * cos, power });
  }
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
