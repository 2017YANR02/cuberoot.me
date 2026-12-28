import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot, type Plan } from './space-shanghai-block';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { studio } from './space-bund-regent-interiors-kit';
import type { MaterialFactory } from './space-shanghai-geometry';
import { circle, h, towerCentre, zones } from './space-shanghai-tower-layout';
import { jhotelSuiteWindow } from './space-shanghai-jhotel-suite-plan';
import { suiteEnvelope } from './space-shanghai-jhotel-suite-shell';
import { kingRoom } from './space-shanghai-jhotel-suite-bed';
import { salon, writingNook } from './space-shanghai-jhotel-suite-salon';
import { bathrooms } from './space-shanghai-jhotel-suite-bath';
import { dressingRoom, vestibule } from './space-shanghai-jhotel-suite-entry';

// Grand Suite Bund View. Adapt the published plan to the existing drum,
// with the office at the river end and the private bathroom behind the bed.
// https://www.jhotel-shanghai.com/en/shanghai-luxury-hotel-rooms-and-suites/grand-suite-bund-view/
export function jhotelSuite(lots: Lot, material: MaterialFactory, _font: Font) {
  const { floor, start, end } = jhotelSuiteWindow;
  const zone = zones.find(q => floor >= q.first && floor <= q.last)!;
  const [sill, head] = zone.clear[floor - zone.first];
  const line = circle(zone.radius, zone.count / 2);
  const angle = (start + end) * Math.PI / line.length - Math.PI;
  const c = Math.cos(angle), s = Math.sin(angle);
  const half = zone.radius * Math.sin((end - start) * Math.PI / line.length);
  // Local X runs toward the core. Z runs from the bed wall to the study.
  const glass: Plan = line.slice(start, end + 1).reverse().map(([x, z]) =>
    [zone.radius + c*x + s*z, half + c*z - s*x]);
  if (glass.length !== 6 || Math.abs(2 * half - 9.9262) > .001 || head - sill < 2.92) {
    throw new Error('Check the J Hotel section against the Shanghai Tower inner wall');
  }
  // Keep room-space geometry in the guest-room light bake band. There is
  // no scale or rotation on the exported group, only a metre translation.
  // The original structural slab is retained as a walk surface. The 92 mm
  // finish keeps the runner and carpet in the very same standing probe.
  const finishHeight = .092;
  const x0 = -4.1, y0 = 39.15, z0 = -2.3;
  const site = block('J Hotel Bund view suite', [
    towerCentre[0] - zone.radius*c + half*s - x0,
    towerCentre[1] - zone.radius*s - half*c - z0,
  ], lots, material);
  site.g.group.position.y += h[floor] + finishHeight - y0;
  const k = studio(site);
  const { m } = k;
  m.washed = regentFinish(site.finish('Parchment calfskin', 0xe0c8af, .015, .53, .34), 'solid');
  m.silver = regentFinish(site.finish('Satin nickel', 0xd1d1cb, .51, .19, .35), 'metal');
  m.oak = regentFinish(site.finish('Ebonised parquet', 0x57463f, .11, .34, .22), 'oak');
  m.shale = regentFinish(site.finish('Black bath stone', 0x403839, .12, .19, .24), 'calacatta');
  m.walnut = regentFinish(site.finish('Macassar veneer', 0x634338, .06, .37, .27), 'walnut');
  m.grey = regentFinish(site.finish('Pewter silk', 0xa49993, 0, .65, .36), 'velvet');
  m.aqua = regentFinish(site.finish('Pale jade glass', 0xb6d8d6, .125, .16, .44), 'solid');
  m.boucle = regentFinish(site.finish('Oatmeal upholstery', 0xe8ceae, 0, .77, .36), 'cloth');
  m.pearl = regentFinish(site.finish('Mist carpet', 0xcbbdb0, 0, .91, .34), 'rug');
  m.ochre = regentFinish(site.finish('Amber', 0xde8640, .04, .37, .39), 'solid');
  m.glow = regentFinish(site.finish('Alabaster', 0xf5d8ac, .03, .5, .55), 'shade');
  m.wick = regentFinish(site.finish('Recessed lights', 0xffe9c8, .06, .33, 1.04), 'wick');
  m.mirror = regentFinish(site.finish('Smoked mirror', 0xc3bdb6, .49, .16, .28), 'mirror');
  m.cabernet = regentFinish(site.finish('Sangria', 0x9e3035, .02, .34, .26), 'solid');
  m.leaf = regentFinish(site.finish('Moss', 0x768d40, 0, .56, .34), 'solid');
  m.garnet = m.cabernet;
  m.ink = m.piano;
  m.maple = m.gold;
  m.wenge = m.walnut;
  m.tea = m.aqua;
  m.olive = m.leaf;
  k.place(x0, y0, z0, angle, () => {
    suiteEnvelope(k, glass, sill - finishHeight, head - finishHeight);
    kingRoom(k);
    salon(k);
    writingNook(k);
    bathrooms(k);
    dressingRoom(k);
    vestibule(k);
  });
  // Secondary bounce at the window reveals, bed canopy, coves and vanity.
  // The visible sources are sampled by studio. These add no runtime lights.
  for (const [x, y, z, power] of [
    [.74, 1.74, 1.75, .22], [.61, 1.67, 3.23, .18], [.72, 1.7, 6.13, .24],
    [.96, 1.54, 8.05, .23], [1.89, 2.16, 8.72, .16], [2.43, 1.99, .56, .15],
    [3.32, 2.13, .56, .17], [4.05, 2, .56, .15], [3.17, 2.21, 1.77, .25],
    [5.64, 2.41, 1.57, .23], [3.42, 1.72, 4.91, .17], [3.76, 2.12, 6.04, .29],
    [2.57, 2.26, 6.67, .2], [5.94, 2.18, 6.01, .14], [6.12, 2.31, 8.69, .19],
    [7.57, 2.15, 4.94, .19], [8.21, 2.35, 6.66, .18], [7.43, 2.4, .75, .21],
    [9.32, 2.22, .53, .25], [8.88, 2.11, 2.71, .33], [6.11, 2.24, -1.19, .25],
  ]) {
    k.sources.push({ x: x0 + c*x - s*z, y: y0 + y, z: z0 + s*x + c*z, power });
  }
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
