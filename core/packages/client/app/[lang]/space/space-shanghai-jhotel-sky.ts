import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { circle, h, inset, section, towerCentre, zones } from './space-shanghai-tower-layout';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { jhotelSkyWindow } from './space-shanghai-jhotel-sky-plan';
import { skyEnvelope } from './space-shanghai-jhotel-sky-shell';
import { skyPavilion } from './space-shanghai-jhotel-sky-terrace';
import { bridge, reception } from './space-shanghai-jhotel-sky-arrival';
import { lobbyLounge } from './space-shanghai-jhotel-sky-lounge';

// Level 101. The lounge and reception photographed by the hotel are fitted
// to the existing western transfer slab. The layout is a reconstruction.
// https://www.jhotel-shanghai.com/en/shanghai-gallery/
// https://www.jhotel-shanghai.com/en/shanghai-hotel-fine-dining/lobby-lounge/
export function jhotelSky(lots: Lot, material: MaterialFactory, _font: Font) {
  const { floor, start, end, units } = jhotelSkyWindow;
  const zone = zones.find(q => q.first === floor)!;
  const [sill, head] = zone.clear[0];
  const finish = .09;
  const local = ([x,z]: Point): Point => [zone.lobby + x, z];
  const line = circle(zone.lobby, units / 2).slice(start, end + 1).map(local);
  const wall = inset(section((h[floor] + h[floor+1]) * .5), .592).map(local);
  // The raised lounge projects through B. A, the adjacent revolving doors,
  // both western composite columns and the entire lift core are left intact.
  if (line.length !== 11 || Math.abs(line[0][1] - 9.584) > .001 ||
    Math.abs(wall[114][0] + 1.724) > .005 || head - finish < 4.2) {
    throw new Error('Check the Shanghai Tower west transfer floor before installing the J Hotel lobby');
  }
  const site = block('J Hotel sky lobby', [towerCentre[0] - zone.lobby, towerCentre[1]], lots, material);
  const y = .18;
  site.g.group.position.y += h[floor] + finish - y;
  const k = studio(site);
  const { m } = k;
  m.shell = regentFinish(site.finish('Statuario', 0xefe8de, .046, .25, .39), 'calacatta');
  m.washed = regentFinish(site.finish('Pale champagne', 0xddc6a7, .22, .32, .34), 'solid');
  m.mirror = regentFinish(site.finish('Mirror polished bronze', 0x7c6658, .67, .145, .24), 'metal');
  m.smoke = regentFinish(site.finish('Burnished steel', 0x413a38, .44, .41, .23), 'metal');
  m.gold = regentFinish(site.finish('Reeded brass', 0xe6ad66, .42, .245, .44), 'metal');
  m.aqua = regentFinish(site.finish('Slate blue', 0x64849a, .015, .71, .35), 'velvet');
  m.cabernet = regentFinish(site.finish('Mulberry suede', 0xa17d81, .01, .75, .34), 'velvet');
  m.ochre = regentFinish(site.finish('Cognac calfskin', 0xc5956b, .02, .52, .34), 'cloth');
  m.rug = regentFinish(site.finish('Silk medallion', 0xb19a82, .02, .87, .32), 'rings');
  m.glow = regentFinish(site.finish('Backlit alabaster', 0xf3ce93, .02, .42, .47), 'shade');
  m.wick = regentFinish(site.finish('Warm downlights', 0xffe3b1, .04, .34, .92), 'wick');
  m.crystal = regentFinish(site.finish('Ice blue facets', 0x79cedc, .29, .138, .56), 'crystal');
  m.tea = regentFinish(site.finish('Aquamarine glass', 0x4f9eab, .24, .19, .64), 'solid');
  m.olive = regentFinish(site.finish('Aqua quartz', 0x8dd2dc, .12, .28, .64), 'solid');
  m.jade = regentFinish(site.finish('Sea glass', 0xc9e7e0, .18, .33, .67), 'solid');
  m.garnet = regentFinish(site.finish('Red enamel', 0xc3392d, .06, .31, .37), 'solid');
  m.leaf = regentFinish(site.finish('Malachite', 0x549248, .09, .52, .32), 'solid');
  m.river = regentFinish(site.finish('Cobalt', 0x284eab, .09, .38, .35), 'solid');
  k.place(0, y, 0, 0, () => {
    skyEnvelope(k, line, sill - finish, head - finish);
    skyPavilion(k, line, wall);
    bridge(k);
    reception(k);
    lobbyLounge(k);
  });
  // Diffuse daylight over the short apron between the two curtain walls.
  // These samples only affect baked UV values. No runtime fixture is added.
  for (let z = -8.8; z < 3.9; z += 1.287) {
    k.sources.push({ x: -.803, y: y+1.78, z, power: .385 });
  }
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
