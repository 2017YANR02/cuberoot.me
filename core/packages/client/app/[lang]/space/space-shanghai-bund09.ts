import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, length, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { exhibition } from './space-shanghai-bund09-kit';
import { galleryHall } from './space-shanghai-bund09-hall';
import { collection } from './space-shanghai-bund09-collection';
import { ships } from './space-shanghai-bund09-ships';

// No. 9, Zhongshan East 1st Road, Shanghai. The ground-floor gallery
// reopened in December 2022. Register the published plan to the surviving
// five-bay frontage, rather than making a second building footprint. The
// depths of the display walls and the positions of the cases are estimates.
// https://www.archipractice.cn/news?id=1469
// https://www.d-arts.cn/article/article_info/key/MTIwNDAyMTg0MjaD34Vjr5zGcw.html
export function bund09Gallery(lots: Lot, material: MaterialFactory, font: Font) {
  const p = lots.get('way/178408820')!.points;
  const a = p[17], b = p[18];
  if (Math.abs(length(a, b) - 21.632) > .01 || b[1] > a[1]) {
    throw Error('No. 9 exhibition glazing must follow the original five east bays');
  }
  const site = block('Bund 9 maritime gallery', between(a, b, .5), lots, material);
  const k = exhibition(site, font);
  const yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
  k.place(0, .35, 0, yaw, () => {
    galleryHall(k);
    collection(k);
    ships(k);
  });
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
