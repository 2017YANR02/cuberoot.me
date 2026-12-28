import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, type Lot, type Point } from './space-shanghai-block';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { studio } from './space-bund-regent-interiors-kit';
import hotels from './space-shanghai-north-hotels.json';
import { mandarinRiverRoomWindow, rise, width } from './space-shanghai-mandarin-river-room-frame';
import { enclosure } from './space-shanghai-mandarin-river-room-shell';
import { twinBeds } from './space-shanghai-mandarin-river-room-beds';
import { readingCorner, desk } from './space-shanghai-mandarin-river-room-lounge';
import { dressingRoom, minibar } from './space-shanghai-mandarin-river-room-entrance';
import { bathroom } from './space-shanghai-mandarin-river-room-bath';

/** 50 m² Deluxe River View Room, twin configuration. The four panes follow
 * the existing façade. The bathroom opens toward the beds opposite the bar.
 * https://www.mandarinoriental.com/en/shanghai/pudong/stay/deluxe-river-view-room
 * https://www.flyert.com.cn/article-462911-1.html
 */
export function mandarinRiverRoom(lots: Lot, material: MaterialFactory, _font: Font) {
  const { start, end, slice, skin } = mandarinRiverRoomWindow;
  const { anchor, parts } = hotels.mandarin;
  const wing = parts.find(p => p.id === 'hotel-rooms')!;
  const [x, z] = wing.base[start], [u, v] = wing.base[end];
  const angle = Math.atan2(v - z, u - x), c = Math.cos(angle), s = Math.sin(angle);
  const stations = wing.base.slice(start, end + 1).map(([a, b]): Point =>
    [(a - x) * c + (b - z) * s, (b - z) * c - (a - x) * s]);
  const sill = wing.slices[slice - 1], span = wing.slices[slice] - sill;
  if (stations.length !== 5 || Math.abs(Math.hypot(v - z, u - x) - width) > .001 ||
    Math.abs(span - 3.415) > .001 || wing.front.slice(start, end).some(edge => edge[4] !== skin)) {
    throw new Error('Mandarin deluxe twin room requires the four riverfront panes');
  }

  // Position the room in the existing 2.92 m interior shader band. The group
  // receives only the translation. +X points to the beds when facing the river.
  const ax = -2.3, az = 6.96, floor = 39.15;
  const site = block('Mandarin Pudong deluxe twin', [anchor[0] + x - ax, anchor[1] + z - az], lots, material);
  site.g.group.position.y += sill + rise - floor;
  const k = studio(site), { m } = k;
  m.grey = regentFinish(site.finish('Woven taupe', 0xab9784, 0, .79, .31), 'linen');
  m.pearl = regentFinish(site.finish('Fawn cut pile', 0xc4b59e, 0, .96, .32), 'cloth');
  m.olive = regentFinish(site.finish('Sage damask', 0xaead85, 0, .88, .31), 'velvet');
  m.aqua = regentFinish(site.finish('Jade silks', 0x369e9e, 0, .58, .35), 'velvet');
  m.ochre = regentFinish(site.finish('Sienna brocade', 0xc97249, 0, .62, .34), 'cloth');
  m.shell = regentFinish(site.finish('Honey limestone', 0xddc6a8, .02, .32, .33), 'calacatta');
  m.shale = regentFinish(site.finish('Emperador marble', 0x51453e, .12, .21, .22), 'calacatta');
  m.silver = regentFinish(site.finish('Bright nickel', 0xd2cbc2, .54, .16, .33), 'metal');
  m.walnut = regentFinish(site.finish('Chestnut timber', 0x845438, 0, .39, .31), 'walnut');
  m.petal = regentFinish(site.finish('Rose blossom', 0xf4b3a4, 0, .67, .39), 'peony');
  // The same material backs both lamp frames and the controls, and the
  // coffee machine shares the existing dark enamel batch with the TV.
  m.ink = m.smoke = m.tea = m.piano;
  m.maple = m.bronze = m.walnut;
  m.crystal = m.silver;
  m.leaf = m.olive;
  k.place(ax, floor, az, angle, () => {
    enclosure(k, stations, span);
    twinBeds(k);
    readingCorner(k);
    desk(k);
    bathroom(k);
    minibar(k);
    dressingRoom(k);
  });

  // Soft ceiling and wall return, baked into the common UV light channels.
  // No additional point lights or texture assets accompany this group.
  for (const [a, y, b, power] of [
    [1.09, 2.31, 1.22, .22], [2.26, 1.38, 1.05, .16], [4.63, 2.25, 1.85, .22],
    [4.48, 1.21, 1.61, .14], [4.56, 1.23, 5.17, .14], [3.71, 2.22, 3.55, .3],
    [1.93, 2.22, 4.29, .22], [.64, 1.42, 4.38, .13], [.77, 1.5, 5.84, .09],
    [2.07, 2.01, 6.12, .17], [2.11, 2.04, 8.45, .18], [.87, 1.72, 7.75, .1],
    [3.3, 2.22, 6.21, .18], [3.23, 2.05, 7.66, .18], [4.62, 1.89, 6.93, .18],
    [4.65, 2.08, 8.88, .12], [3.21, 2.1, 8.89, .11],
  ]) k.sources.push({ x: ax + a * c - b * s, y: floor + y, z: az + a * s + b * c, power });
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
