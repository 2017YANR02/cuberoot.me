import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bakeInterior } from './space-bund-regent-interiors-light';
import hotels from './space-shanghai-north-hotels.json';
import { enclosure } from './space-shanghai-kempinski-suite-shell';
import { sleepingRoom } from './space-shanghai-kempinski-suite-bedroom';
import { salon } from './space-shanghai-kempinski-suite-salon';
import { bath } from './space-shanghai-kempinski-suite-bath';

// kh-rooms has a six-light face on the north and two groups of four and
// six lights on the return. The loft uses a one-based slice and [start,end).
export const kempinskiSuiteWindow = {
  start: 35, end: 38, slice: 20, skin: ['khPale', 'khIndigo', 'khIndigo'],
} as const;

/** Diplomatic Suite, Grand Kempinski Shanghai. The 104 m² and corner views
 * follow the hotel's photographs. The particular bay and layout are inferred.
 * https://www.kempinski.com/en/grand-kempinski-hotel-shanghai/rooms-suites/suites/diplomatic-suite
 */
export function kempinskiSuite(lots: Lot, material: MaterialFactory, _font: Font) {
  const { start, end, slice, skin } = kempinskiSuiteWindow;
  const { anchor, parts } = hotels.kempinski;
  const wing = parts.find(part => part.id === 'kh-rooms')!;
  const [x, z] = wing.base[start + 1], [u, v] = wing.base[start];
  const angle = Math.atan2(v - z, u - x);
  const c = Math.cos(angle), s = Math.sin(angle);
  const stations = wing.base.slice(start, end + 1).map(([a, b]): Point =>
    [(a - x) * c + (b - z) * s, (b - z) * c - (a - x) * s]);
  const span = wing.slices[slice] - wing.slices[slice - 1];
  const lights = [6, 4, 6];
  if (stations.length !== 4 || Math.abs(stations[0][0] - 7.4682) > .001 ||
      Math.abs(stations[2][1] - 4.4937) > .001 || Math.abs(stations[3][1] - 12.848) > .001 ||
      stations.slice(2).some(([a]) => Math.abs(a) > .001) || Math.abs(span - 3.5457) > .001 ||
      skin.some((id, i) => wing.front[start + i][4] !== id || wing.front[start + i][2] !== lights[i])) {
    throw new Error('Kempinski corner suite no longer aligns with the guest curtain wall');
  }

  // The suite shares the interior shader's 2.92 m guest-room band. Make
  // the vertical offset on the parent only so collision and shading agree.
  const base = 39.15, ox = -5.2, oz = .82;
  const site = block('Kempinski Diplomatic Suite', [anchor[0] + x - ox, anchor[1] + z - oz], lots, material);
  site.g.group.position.y += wing.slices[slice - 1] + .109 - base;
  const k = studio(site), { m } = k;
  m.wenge = regentFinish(site.finish('Macassar', 0x684337, .02, .37, .33), 'walnut');
  m.walnut = regentFinish(site.finish('Sapele', 0x976046, 0, .4, .34), 'walnut');
  m.grey = regentFinish(site.finish('Cocoa curtains', 0x9d7261, 0, .86, .32), 'velvet');
  m.pearl = regentFinish(site.finish('Pale sand carpet', 0xc2b69e, 0, .96, .33), 'cloth');
  m.olive = regentFinish(site.finish('Sage silk', 0x878768, 0, .73, .32), 'linen');
  m.cabernet = regentFinish(site.finish('Damson mohair', 0x90585b, 0, .76, .34), 'velvet');
  m.shell = regentFinish(site.finish('Emperador light', 0xf2d8b8, 0, .32, .41), 'jade');
  m.tile = regentFinish(site.finish('Ivory travertine', 0xf4e6d1, 0, .51, .37), 'solid');
  m.piano = regentFinish(site.finish('Smoked enamel', 0x2b292b, .11, .3, .22), 'solid');
  m.tea = regentFinish(site.finish('Celadon', 0x9dc2bf, .12, .15, .35), 'solid');
  m.silver = regentFinish(site.finish('Bright chrome', 0xccc9c5, .58, .165, .34), 'metal');
  m.petal = regentFinish(site.finish('Carmine', 0xcd3a51, 0, .51, .36), 'solid');
  m.ochre = regentFinish(site.finish('Mandarin', 0xffa12b, 0, .54, .36), 'solid');
  m.glow = regentFinish(site.finish('Opal', 0xffd997, 0, .6, .7), 'shade');
  m.spa = regentFinish(site.finish('Vanity mirror', 0xc3bcb4, .88, .13, .12), 'spa');
  m.bronze = m.gold;
  m.ink = m.smoke = m.piano;
  m.garnet = m.petal;
  m.maple = m.walnut;
  m.crystal = m.silver;
  m.shale = m.piano;
  m.aqua = m.olive;
  k.place(ox, base, oz, angle, () => {
    enclosure(k, stations, span);
    sleepingRoom(k);
    salon(k);
    bath(k);
  });
  // Soft returns from the light wells, sconces and window reveals. Only
  // UV0 travels to the viewer, where the existing time-of-day shader runs.
  for (const [a, y, b, power] of [
    [.63, 1.41, 1.98, .092], [3.31, 2.16, .71, .13], [1.23, 2.46, 5.88, .23],
    [4.59, 1.51, 2.64, .09], [4.57, 1.51, 5.35, .09], [3.47, 2.19, 3.96, .32],
    [6.25, 2.23, 1.12, .24], [4.36, 2.39, 6.29, .24],
    [2.09, 2.16, 8.97, .19], [1.89, 1.94, 11.33, .22], [3.69, 2.24, 11.39, .23],
    [6.38, 1.52, 8.42, .23], [6.79, 1.507, 8.02, .26], [6.812, 1.52, 9.095, .25], [6.62, 2.17, 10.54, .19], [5.06, 1.57, 12.17, .15],
    [6.57, 1.69, 4.11, .26], [6.45, 1.71, 5.65, .22], [7.58, 2.06, 6.23, .26],
    [8.24, 2.17, 3.44, .22], [6.29, 2.11, 3.05, .15],
  ]) k.sources.push({ x: ox + a * c - b * s, y: base + y, z: oz + a * s + b * c, power });
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
