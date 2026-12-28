import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { studio } from './space-bund-regent-interiors-kit';
import type { MaterialFactory } from './space-shanghai-geometry';
import { towerCentre } from './space-shanghai-tower-layout';
import { diningFloor } from './space-shanghai-jhotel-dining-plan';
import { diningRoom } from './space-shanghai-jhotel-dining-room';
import { crystalSkirt } from './space-shanghai-jhotel-dining-lights';
import { silkRoad } from './space-shanghai-jhotel-dining-mural';
import { bar, host } from './space-shanghai-jhotel-dining-arrival';
import { privateBay, chefPass } from './space-shanghai-jhotel-dining-kitchen';
import { covers } from './space-shanghai-jhotel-dining-tables';

// Heavenly Jin, Level 120. Follow the existing deck, load-bearing posts,
// structural glazing and crown. The high-rise has only one outer skin here.
// https://www.jhotel-shanghai.com/en/shanghai-hotel-fine-dining/heavenly-jin/
export function jhotelDining(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('J Hotel Heavenly Jin', towerCentre, lots, material);
  // Keep the entire level in the same public-hall band for the light bake.
  site.g.group.position.y += diningFloor - 5.1;
  const k = studio(site), {m} = k;
  m.shale = regentFinish(site.finish('Dark portoro',0x474546,.116,.122,.48),'calacatta');
  m.piano = regentFinish(site.finish('Charcoal ceiling',0x504946,.079,.496,.284),'solid');
  m.smoke = regentFinish(site.finish('Smoked glass panels',0x544e48,.305,.204,.27),'frost');
  m.shell = regentFinish(site.finish('Marble post jackets',0xe0d8cf,.101,.263,.49),'calacatta');
  m.terrazzo = regentFinish(site.finish('Sienna mosaic',0xd0a16c,.11,.263,.428),'soot');
  m.washed = regentFinish(site.finish('Ivory enamel',0xf7d5a3,.134,.228,.411),'solid');
  m.ochre = regentFinish(site.finish('Amber leather',0xb86b2a,.032,.387,.315),'velvet');
  m.walnut = regentFinish(site.finish('Lacquered rosewood',0x3a2118,.085,.262,.244),'walnut');
  m.bronze = regentFinish(site.finish('Aged brass',0x8d5936,.421,.354,.359),'metal');
  m.gold = regentFinish(site.finish('Pale brass trim',0xe1b867,.466,.225,.437),'metal');
  m.silver = regentFinish(site.finish('Pewter',0xd2cfca,.478,.199,.427),'metal');
  m.cabernet = regentFinish(site.finish('Ruby settee',0x8f192f,.028,.482,.343),'velvet');
  m.aqua = regentFinish(site.finish('Midnight velvet',0x2b527d,.014,.591,.332),'velvet');
  m.boucle = regentFinish(site.finish('Parchment leather',0xeed2a3,.042,.487,.385),'cloth');
  m.grey = regentFinish(site.finish('Sage suede',0xb2aca4,.045,.569,.371),'velvet');
  m.rug = regentFinish(site.finish('Plum carpet',0x975849,0,.831,.34),'rings');
  m.glow = regentFinish(site.finish('Pearl lighting',0xffedda,.042,.495,.48),'shade');
  m.wick = regentFinish(site.finish('Recessed lights',0xffebd1,.035,.42,1.145),'wick');
  m.crystal = regentFinish(site.finish('Silk skirt crystal',0xe1dfdc,.216,.175,.483),'crystal');
  m.olive = regentFinish(site.finish('Lime hydrangeas',0x80a63b,.006,.678,.421),'peony');
  k.place(0, 5.1, 0, 0, () => {
    diningRoom(k);
    silkRoad(k);
    crystalSkirt(k);
    covers(k);
    host(k, font);
    bar(k);
    privateBay(k);
    chefPass(k);
  });
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
