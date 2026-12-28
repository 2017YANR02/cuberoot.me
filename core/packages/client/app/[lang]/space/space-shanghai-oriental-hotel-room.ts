import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { westRoom } from './space-shanghai-oriental-hotel-room-window';
import { shell } from './space-shanghai-oriental-hotel-room-shell';
import { sleeping } from './space-shanghai-oriental-hotel-room-sleep';
import { salon } from './space-shanghai-oriental-hotel-room-salon';
import { bath } from './space-shanghai-oriental-hotel-room-bath';

// Renovated 50 m² Deluxe Bund View Room. Furniture and finishes derive
// from the four official views, the sector and rear partitions are estimates.
// https://www.shicc.net/cn/zh/deluxe_bund_view_room.html
export function orientalHotelRoom(lots: Lot, material: MaterialFactory, _font: Font) {
  const { origin: [x, z], floor, heading } = westRoom;
  // Author in the existing interior shader's 2.92 m room band. Keep all
  // rotation on the vertices and bake the physical lamps ahead of export.
  const y = 39.15, dz = 4.7;
  const site = block('Oriental Riverside Deluxe Bund View', [x, z - dz], lots, material);
  site.g.group.position.y += floor - y;
  const k = studio(site);
  const { m } = k;
  m.oak = regentFinish(site.finish('Smoked elm floor', 0x766154, .015, .36, .32), 'oak');
  m.walnut = regentFinish(site.finish('Walnut joinery', 0x94745b, .01, .41, .3), 'walnut');
  m.washed = regentFinish(site.finish('Honed grey stone', 0xc0c7c1, 0, .34, .32), 'solid');
  m.shell = regentFinish(site.finish('White marble', 0xf5f2eb, .01, .32, .36), 'calacatta');
  m.tea = regentFinish(site.finish('River green mosaic', 0x849993, .07, .26, .34), 'solid');
  m.aqua = regentFinish(site.finish('Reeded peacock lacquer', 0x4c97ac, .027, .35, .37), 'solid');
  m.olive = regentFinish(site.finish('Celadon daybed', 0x99b8b2, .01, .85, .37), 'cloth');
  m.pearl = regentFinish(site.finish('Silver blue tufted wool', 0xc8d8d4, 0, .94, .37), 'cloth');
  m.river = regentFinish(site.finish('Blue inlaid wool', 0x6196a5, 0, .95, .35), 'velvet');
  m.petal = regentFinish(site.finish('Apricot carnations', 0xe89984, 0, .67, .39), 'solid');
  m.silver = regentFinish(site.finish('Polished chrome', 0xd2cfc8, .62, .16, .34), 'metal');
  m.ink = m.wenge = m.smoke = m.piano;
  m.crystal = m.silver;
  m.garnet = m.petal;
  m.shale = m.bronze;
  m.maple = m.walnut;
  m.glow = regentFinish(site.finish('Opal silk', 0xffdeb7, 0, .48, .68), 'shade');
  k.place(0, y, dz, heading, () => {
    shell(k);
    sleeping(k);
    salon(k);
    bath(k);
  });
  const c = Math.cos(heading), s = Math.sin(heading);
  // Reflected light from the concealed coves, dressing mirrors and wall
  // lamp, expressed in the same UV channels as the Regent interior kit.
  for (const [a, b, d, power] of [
    [-2.99, 1.79, 1.21, .22], [-2.8, 2.19, 3.76, .31], [-2.69, 1.48, 4.87, .22],
    [-1.96, 2.2, 3.85, .27], [-1.88, 1.67, 2.3, .17], [-1.7, 1.8, .86, .24],
    [-.62, 2.26, 3.33, .39], [.38, 1.86, 1.55, .22], [1.5, 1.84, 3.34, .22],
    [2.58, 1.19, 1.21, .19], [2.66, 2.24, 3.26, .21], [2.18, 1.51, 4.56, .24],
    [1.34, 2.05, 6.42, .26], [-1.93, 1.89, 5.99, .22], [-.63, 2.14, 6.34, .22],
    [-1.13, 1.17, 6.86, .16], [-.05, 1.17, 6.86, .16],
  ]) k.sources.push({ x: a * c - d * s, y: y + b, z: dz + a * s + d * c, power });
  for (let i = 0; i < 24; i++) {
    const t = i * Math.PI / 12;
    const a = -.52 + 1.619 * Math.cos(t), d = 3.34 + 1.368 * Math.sin(t);
    k.sources.push({ x: a * c - d * s, y: y + 2.772, z: dz + a * s + d * c, power: .113 });
  }
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
