import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { floor, shopKit } from './space-shanghai-council-explore-kit';
import { storefronts } from './space-shanghai-council-explore-shell';
import { roastingRoom, coffeeBar } from './space-shanghai-council-explore-coffee';
import { beams, coffeeRoom } from './space-shanghai-council-explore-room';
import { teaGallery } from './space-shanghai-council-explore-tea';
import { teaDining } from './space-shanghai-council-explore-dining';

// Associate Mission Building, 169 Yuanmingyuan Road. Retain the original
// street front, granite approach, corner roaster and stepped window case.
// ciguë, Shanghai Roastery: https://arabica.com/location/arabica-shanghai-roastery/
// Wuzhi Design, Tangsuo: https://xiaotan-studioten.com/tangsuo
export function councilExplore(lots: Lot, material: MaterialFactory, font: Font) {
  const [a, b] = lots.get('way/11636796')!.points;
  const site = block('Associate Mission shops', between(a, b, .5), lots, material);
  const angle = Math.atan2(a[1] - b[1], a[0] - b[0]);
  const k = shopKit(site, font, angle);
  k.place(0, floor, 0, angle, () => {
    storefronts(k);
    roastingRoom(k);
    coffeeBar(k);
    beams(k);
    coffeeRoom(k);
    teaGallery(k);
    teaDining(k);
  });
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
