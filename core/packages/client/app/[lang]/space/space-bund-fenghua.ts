import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bundFlag } from './space-bund-flag';
import { fenghuaKit, terrace } from './space-bund-fenghua-kit';
import { riverFront } from './space-bund-fenghua-front';
import { envelope } from './space-bund-fenghua-wings';
import { hall } from './space-bund-fenghua-lobby';
import { atrium } from './space-bund-fenghua-court';
import { artwork } from './space-bund-fenghua-art';

export const FENGHUA_22_REVISION = 'bund-fenghua-22-20261226';

type FenghuaOptions = { way: number; name?: string };

/**
 * 丰华大楼 / 外滩二十二号, Zhongshan East 2nd Road at Xinyong'an Road.
 * The restored red brick office and two former warehouses form a single
 * visitor route. Only the east office has an outline in the local OSM data.
 * https://wenhui.whb.cn/third/baidu/202003/16/333697.html
 * https://export.shobserver.com/baijiahao/html/544565.html
 * https://www.sohu.com/a/810768454_99917329
 */
export function butterfieldSwire22(
  lots: Lot, material: MaterialFactory, font: Font, options: FenghuaOptions = { way: 495105937 },
) {
  const h = fenghuaKit(lots, material, font, options.way);
  riverFront(h);
  envelope(h);
  hall(h);
  atrium(h);
  artwork(h);
  bundFlag(h.g, h.site.finish, h.east(0, terrace, -.588), 5.965, 2.163);

  const group = h.site.group();
  if (options.name) group.name = options.name;
  group.userData.spaceBundCandidateRevision = FENGHUA_22_REVISION;
  group.userData.bundAddress = 'Zhongshan East 2nd Road 22';
  group.userData.osmIds = ['way/' + options.way];
  group.userData.reconstruction = 'Fenghua Building, Bund 22. OSM east footprint, photo-based west wings, elevations and public interiors. Heights, shop displays and mural are approximations.';
  return group;
}
