import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { studio } from './space-bund-regent-interiors-kit';
import { clubFloor, clubPlan } from './space-shanghai-grand-tower-club-plan';
import { clubHall } from './space-shanghai-grand-tower-club-hall';
import { salon } from './space-shanghai-grand-tower-club-salon';
import { entry } from './space-shanghai-grand-tower-club-entry';
import { breakfast } from './space-shanghai-grand-tower-club-breakfast';
import { dining } from './space-shanghai-grand-tower-club-tables';

// Pudong Shangri-La, Grand Tower, Horizon Club Lounge. The breakfast
// service and the two window aspects are reconstructed from photographs.
// https://www.shangri-la.com/-/media/Shangri-La/shanghai_pudongshangrila/MSR/Service-Directory.pdf#page=2
// https://www.cnhotelnews.com/nd.jsp?id=1634
export function grandTowerClub(lots: Lot, material: MaterialFactory, font: Font) {
  const plan = clubPlan(lots);
  const { origin, heading } = plan, cos = Math.cos(heading), sin = Math.sin(heading);
  // Place the floor in the 2.92 m shader band. Keep the high daylight
  // end of the local gradient on the two actual exterior exposures.
  const ox = 1.08, oy = 39.15, oz = 16.08;
  const site = block('Shangri-La Grand Tower Horizon Club', [origin[0] - ox, origin[1] - oz], lots, material);
  site.g.group.position.y += clubFloor - oy;
  const k = studio(site), { m } = k;
  const finish = (role: Parameters<typeof regentFinish>[1], name: string,
    color: number, light: number, rough: number, metal = 0) =>
    regentFinish(site.finish(name, color, metal, rough, light), role);
  m.walnut = finish('walnut', 'Oxblood lacquer', 0x824636, .325, .33);
  m.oak = finish('oak', 'Honey parquet', 0xa97451, .31, .45);
  m.wenge = finish('walnut', 'Ebonised cherry', 0x462c23, .298, .365);
  m.terrazzo = finish('calacatta', 'Fawn marble', 0xd7bc98, .31, .3);
  m.shale = finish('rose', 'Emperador marble', 0x6c5342, .258, .25);
  m.jade = finish('jade', 'Celadon', 0x718f86, .33, .23);
  m.pearl = finish('rings', 'Tea rose carpet', 0xc6a77d, .317, .91);
  m.washed = finish('solid', 'Ivory limestone', 0xf4e6d3, .374, .58);
  m.grey = finish('linen', 'Bronze weave', 0xc1a373, .324, .7);
  m.linen = finish('cloth', 'Pale gold leather', 0xe1c28b, .36, .49);
  m.aqua = finish('velvet', 'Kingfisher blue', 0x458da3, .32, .74);
  m.ochre = finish('cloth', 'Persimmon', 0xce7050, .31, .69);
  m.garnet = finish('solid', 'Crimson', 0xbc3622, .36, .41);
  m.petal = finish('solid', 'Marigold', 0xffb739, .38, .59);
  m.silver = finish('metal', 'Polished steel', 0xe2d9ca, .34, .17, .59);
  m.leaf = finish('solid', 'Camellia green', 0x65753c, .35, .51);
  m.cabernet = finish('velvet', 'Garnet silk', 0xb34235, .326, .74);
  m.glow = finish('shade', 'Cove diffuser', 0xffe3af, .65, .54);
  k.place(ox, oy, oz, heading, () => {
    clubHall(k, plan);
    dining(k);
    entry(k, font, plan.floor[3][1]);
    salon(k, plan);
    breakfast(k, plan.floor[3][1]);
  });
  const group = site.group();
  // A soft return from the soffit, serving counter and window reveals.
  // These sources are baked into UV0 and never create runtime lamps.
  const bounce = (x: number, y: number, z: number, power: number) =>
    k.sources.push({ x: ox + x * cos - z * sin, y: oy + y, z: oz + x * sin + z * cos, power });
  for (let i = 0; i < 7; ++i) {
    const x = 1.2 + 2.49 * i;
    bounce(x, 1.93, 1.3, .43);
    bounce(x, 2.16, 3.302, .315);
    bounce(x, 2.17, 5.207, .34);
  }
  for (const [x, y, z, power] of [
    [9.12, 2.585, 4.9, .43], [7.69, 1.956, 4.39, .455], [10.627, 1.95, 4.63, .38],
    [11.589, 1.496, 4.97, .328], [8.433, 1.847, 3.988, .319], [10.934, 1.622, 3.692, .284],
    [6.57, 2.28, 6.29, .38], [11.77, 2.28, 6.29, .31], [13.59, 2.117, 8.727, .333],
    [1.264, 1.908, 3.319, .32], [5.361, 1.927, 4.178, .273], [2.36, 1.78, 8.486, .27],
    [16.837, 1.797, 5.73, .33], [15.711, 1.91, 7.798, .381],
  ]) bounce(x, y, z, power);
  bakeInterior(group, k.sources);
  return group;
}
