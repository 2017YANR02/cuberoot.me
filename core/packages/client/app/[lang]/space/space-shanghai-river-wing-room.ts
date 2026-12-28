import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { hotelDatum, hotelSite } from './space-shanghai-river-wing';
import { roomFrame } from './space-shanghai-river-wing-room-window';
import { roomShell, entrance } from './space-shanghai-river-wing-room-shell';
import { kingBed } from './space-shanghai-river-wing-room-bed';
import { chandelier, writingDesk, readingCorner, consoleAndBar } from './space-shanghai-river-wing-room-furniture';
import { marbleBath } from './space-shanghai-river-wing-room-bath';

// River Wing Deluxe Bund View King. A single 4.375 m bay, with the bath on
// the corridor side, a plum-blossom headboard and a desk facing the Bund.
// https://www.shangri-la.com/shanghai/pudongshangrila/rooms-suites/rooms/river-wing/river-wing-deluxe-bund-view-room/
export function riverWingRoom(lots: Lot, material: MaterialFactory, _font: Font) {
  const { x, z, floor, angle } = roomFrame(hotelSite);
  // Keep the local geometry in the indoor shader's 2.92 m guest-room band.
  // The group translates this floor to the old wing's eighteenth window row.
  const level = 39.15, daylight = 5.27;
  const site = block('Shangri-La River Wing Bund room',
    [hotelDatum[0] + x, hotelDatum[1] + z - daylight], lots, material);
  site.g.group.position.y += floor - level;
  const k = studio(site);
  const { m } = k;
  m.wenge = regentFinish(site.finish('Ebonised mahogany', 0x493433, .04, .33, .25), 'walnut');
  m.walnut = regentFinish(site.finish('Oxblood veneer', 0x845344, .03, .32, .29), 'walnut');
  m.grey = regentFinish(site.finish('Pleated oyster silk', 0xc7b7af, 0, .71, .34), 'linen');
  m.pearl = regentFinish(site.finish('Honey carpet', 0xd4b680, 0, .92, .32), 'cloth');
  m.boucle = regentFinish(site.finish('Rose damask', 0xe1b7ad, 0, .84, .36), 'cloth');
  m.ochre = regentFinish(site.finish('Buff hide', 0xcdaa76, .02, .59, .33), 'velvet');
  m.smoke = regentFinish(site.finish('Graphite trim', 0x57534f, .25, .45, .23), 'solid');
  m.silver = regentFinish(site.finish('Bright nickel', 0xe5e3e0, .39, .18, .41), 'metal');
  m.tea = regentFinish(site.finish('Celadon', 0x356357, .1, .27, .29), 'solid');
  m.crystal = regentFinish(site.finish('Chandelier prisms', 0xd7dbe1, .18, .15, .42), 'crystal');
  m.spa = regentFinish(site.finish('Vanity silvering', 0xc4bdb0, .85, .12, .12), 'spa');
  m.glow = regentFinish(site.finish('Linen shades', 0xffe3b5, 0, .61, .63), 'shade');
  m.wick = regentFinish(site.finish('Opal lamps', 0xffe3b8, 0, .44, .92), 'wick');
  m.shell = regentFinish(site.finish('Carrara marble', 0xfffaf1, .004, .3, .49), 'calacatta');
  m.linen = regentFinish(site.finish('Ivory wall silk', 0xf1e4d1, 0, .73, .37), 'linen');
  m.ink = m.piano;
  m.garnet = m.cabernet;
  m.aqua = m.tea;
  m.olive = m.leaf;
  k.place(0, level, daylight, angle, () => k.tone(1.24, () => {
    roomShell(k);
    entrance(k);
    kingBed(k);
    chandelier(k);
    writingDesk(k);
    readingCorner(k);
    consoleAndBar(k);
    marbleBath(k);
  }));

  // The chandelier, shades and downlights above add their own UV sources.
  // These low-energy samples are diffuse return from the mouldings, cream
  // bed wall, desk, and the light marble overhead. No live lamps are added.
  const c = Math.cos(angle), s = Math.sin(angle);
  for (const [a, y, b, power] of [
    [-.62, 2.18, 1.512, .34], [.59, 2.12, 1.528, .29], [-.32, 1.16, 1.734, .22],
    [-1.73, 1.18, 2.08, .19], [1.12, 1.31, 1.76, .23], [1.78, 1.17, 3.37, .27],
    [1.78, 1.17, 6.16, .27], [1.15, 2.42, 4.67, .34], [.7, 1.94, 4.32, .29],
    [-.73, 2.27, 4.28, .31], [-1.34, 2.1, 6.18, .15], [.4, 1.5, 6.13, .11],
    [-1.02, 2.08, 8.15, .38], [-1.0, 1.91, 9.72, .22], [-1.44, 1.15, 8.55, .21],
    [1.17, 1.94, 8.65, .54], [1.54, 1.52, 9.27, .22], [.22, 1.92, 9.67, .28],
    [1.67, 2.02, 7.47, .35], [.41, 2.16, 7.58, .29], [1.15, 1.91, 9.674, .367],
  ]) k.sources.push({ x: a*c - b*s, y: level + y, z: daylight + a*s + b*c, power });

  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
