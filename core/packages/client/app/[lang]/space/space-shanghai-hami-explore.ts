import type { Font } from 'three/addons/loaders/FontLoader.js';
import { wings } from './space-bund-hami-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { studio } from './space-bund-regent-interiors-kit';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { between, block, front, length, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { entranceDetails, fitRoom } from './space-shanghai-hami-explore-rooms';
import { pavilion } from './space-shanghai-hami-explore-pavilion';
import { toSummer } from './space-shanghai-hami-explore-study';

// Ground-floor infill only. The mapped 149 Yuanmingyuan Road shell retains
// its transoms, open leaves, lit vestibules, cabinet, glazing and stairs.
// https://songmontofficial.com/pages/our-locations
// https://socialbeta.com/article/109436
export function hamiExplore(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Somekh studios', [-1476.45, 1051.35], lots, material);
  const [north, south] = site.outline(11636786);
  // Respect the original 20 mm party-wall offset in somekhKit. These axes
  // also register the new window installation with its existing glass.
  const corner = between(south, north, .02 / length(north, south));
  const street = front(north, corner);
  const [x, , z] = street(0, 0);
  const angle = Math.atan2(north[1] - corner[1], north[0] - corner[0]);
  const datum = -.44 - site.g.group.position.y;
  const k = studio(site);
  const { m } = k;
  m.shale = regentFinish(site.finish('Burnished kiln bricks', 0x836744, .035, .36, .25), 'soot');
  m.walnut = regentFinish(site.finish('Nut brown joinery', 0x70503f, .005, .5, .3), 'walnut');
  m.maple = regentFinish(site.finish('Pale pavilion boards', 0xe4c9a8, 0, .5, .39), 'walnut');
  m.oak = regentFinish(site.finish('Smoked parquet', 0x725843, 0, .49, .32), 'walnut');
  m.ruby = regentFinish(site.finish('Red cedar soffit', 0x783f2f, 0, .55, .29), 'walnut');
  m.grey = regentFinish(site.finish('Ochre paper', 0xc09168, 0, .79, .39), 'linen');
  m.shell = regentFinish(site.finish('Banded travertine', 0xead8c1, .01, .44, .43), 'calacatta');
  m.ochre = regentFinish(site.finish('Saddle tan', 0xbd7648, .02, .4, .31), 'solid');
  m.olive = regentFinish(site.finish('Olive silk', 0x868259, 0, .72, .31), 'linen');
  m.smoke = regentFinish(site.finish('Ink stone', 0x453c38, .12, .36, .24), 'soot');
  m.satin = regentFinish(site.finish('Opaline flakes', 0xffefd6, .03, .4, .72), 'shade');
  m.glow = regentFinish(site.finish('Mica and shades', 0xffdfb1, .025, .46, .68), 'shade');
  k.place(x, datum, z, angle, () => {
    entranceDetails(k);
    // Within each shop x increases to the right on entering, z is negative
    // into the building, and the floor meets the last surviving tread.
    k.place(-wings + 2.5, .652, 0, 0, () => {
      fitRoom(k, true);
      pavilion(k);
    });
    k.place(wings - 2.5, .555, 0, 0, () => {
      fitRoom(k, false);
      toSummer(k, font);
    });
  });
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
