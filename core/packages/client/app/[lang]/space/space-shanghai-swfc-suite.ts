import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { parkWindows, swfcDepth, swfcYaw } from './space-shanghai-swfc-suite-windows';
import { suiteShell } from './space-shanghai-swfc-suite-shell';
import { suiteBedroom } from './space-shanghai-swfc-suite-bedroom';
import { suiteSalon } from './space-shanghai-swfc-suite-salon';
import { suiteBath } from './space-shanghai-swfc-suite-bath';
import { suiteEntry } from './space-shanghai-swfc-suite-entry';

// Park Hyatt Shanghai, 130 m² Bund View Suite. The SWFC grid fixes the
// elevation and all ten window lights. Interior partition depths are estimates.
// https://www.hyatt.com/park-hyatt/en-US/shaph-park-hyatt-shanghai/rooms/PRVS
export function swfcSuite(lots: Lot, material: MaterialFactory, _font: Font) {
  const { left, right, courses, side } = parkWindows.suite;
  if (right - left !== 12 || Math.abs(courses[2] - courses[0] - 4.2) > .001)
    throw new Error('Park Hyatt suite and SWFC window grid differ');

  const c = Math.cos(swfcYaw), s = Math.sin(swfcYaw);
  const start = swfcDepth(courses[0]) * side;
  // Put the authored floor in the shared guest-room shader's light-bake band.
  // Leave the group axis-aligned. Its translation alone restores the elevation.
  const floor = 39.15, z0 = 1.2, raised = .26;
  const site = block('SWFC Park Hyatt suite', [
    371 + c * left + s * start, 1871 - s * left + c * start - z0,
  ], lots, material);
  site.g.group.position.y += courses[0] + raised - floor;
  const k = studio(site);
  const { m } = k;
  const finish = site.finish;
  m.plaster = regentFinish(finish('Ivory plaster', 0xf8f5ed, 0, .73, .4), 'solid');
  m.walnut = regentFinish(finish('Smoked walnut', 0x997966, 0, .4, .3), 'walnut');
  m.wenge = regentFinish(finish('Fluted ash', 0x594231, .04, .39, .25), 'walnut');
  m.washed = regentFinish(finish('Sandstone', 0xdac5a7, 0, .46, .36), 'linen');
  m.rug = regentFinish(finish('Oatmeal wool', 0xb29c88, 0, .96, .34), 'cloth');
  m.grey = regentFinish(finish('Mushroom mohair', 0xa58b7b, 0, .8, .36), 'velvet');
  m.linen = regentFinish(finish('Rose linen', 0xd3b4a7, 0, .84, .36), 'cloth');
  m.silver = regentFinish(finish('Pale nickel', 0xd7d1c9, .61, .18, .37), 'metal');
  m.bronze = regentFinish(finish('Burnished bronze', 0x9e7954, .43, .32, .32), 'metal');
  m.spa = regentFinish(finish('Vanity silvering', 0xc6c2bb, .87, .15, .13), 'spa');
  m.shale = regentFinish(finish('Spandrel backing', 0x658399, .24, .35, .035), 'solid');
  m.tea = regentFinish(finish('Bath water', 0xadd1d1, .09, .14, .32), 'solid');
  m.aqua = regentFinish(finish('Blue ink', 0x384c62, 0, .54, .3), 'solid');
  m.petal = regentFinish(finish('White hydrangeas', 0xffdbd5, 0, .62, .49), 'peony');
  m.glow = regentFinish(finish('Rice paper', 0xffddb1, 0, .71, .71), 'shade');
  m.wick = regentFinish(finish('Recessed lights', 0xffe5c3, 0, .46, 1.01), 'wick');
  m.smoke = regentFinish(finish('Nickel trim', 0x6a635f, .35, .28, .25), 'metal');
  m.piano = regentFinish(finish('Black lacquer', 0x362b29, .16, .24, .24), 'solid');
  m.ink = m.piano;
  m.garnet = m.petal;
  m.maple = m.walnut;
  m.gold = m.bronze;
  m.boucle = m.linen;
  m.crystal = m.tea;

  k.place(0, floor, z0, -swfcYaw, () => {
    suiteShell(k, raised);
    suiteBedroom(k);
    suiteSalon(k);
    suiteBath(k);
    suiteEntry(k);
  });

  // Wall bounce from the recessed spots, shaded lamps and mirror sidelights.
  // k.add already records each physical emitter. No per-piece runtime lights.
  for (const [x, y, z, power] of [
    [5.15, 2.68, 1.423, .17], [5.15, 2.644, 3.841, .19], [5.23, 1.68, 3.516, .17],
    [5.19, 2.22, 2.68, .4], [5.13, 1.61, 4.14, .23], [5.16, 1.46, 1.21, .2],
    [3.53, 2.06, 2.55, .4], [.97, 2.25, 2.4, .28], [1.48, 1.57, 4.38, .23],
    [3.76, 2.21, 5.48, .23], [1.8, 2.31, 5.23, .25], [6.99, 1.53, 1.26, .33],
    [8.44, 2.16, 2.71, .46], [6.88, 2.23, 3.8, .28], [9.15, 2.21, 4.05, .29],
    [11.31, 1.31, 1.2, .29], [10.721, 1.234, 1.922, .41], [10.83, 2.27, 5.64, .31], [7.27, 2, 6.42, .22],
    [2.01, 2.18, 7.66, .45], [.76, 1.93, 7.49, .35], [3.56, 1.67, 7.23, .57],
    [4.93, 2, 7.97, .29], [4.04, 2.19, 9.79, .29], [1.24, 1.81, 9.44, .25],
    [7.26, 2.14, 9.95, .26], [8.79, 2.03, 8.81, .27], [10.96, 2.04, 9.47, .24],
  ]) k.sources.push({ x: c * x + s * z, y: floor + y, z: z0 - s * x + c * z, power });
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
