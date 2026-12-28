import { heritageFinish } from './space-bund-heritage-finish';
import { arrivalFinish } from './space-bund-peninsula-arrival';
import { canopy } from './space-bund-peninsula-finish';
import { entranceLions } from './space-bund-peninsula-guardians';
import { block } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

export { queuePeninsulaFinish } from './space-bund-peninsula-arrival';

// The covered entrance is in the west wing. Share the original hotel
// datum with peninsulaStreet and leave the existing pedestrian aisle free.
export const peninsula26: ShanghaiSite = {
  key: 'peninsula26', ways: [], requires: [177929846],
  build(lots, material) {
    const { g, group, finish } = block('Peninsula porte cochere carvings', [-1360, 1120], lots, material);
    g.group.position.y = -.44;
    const stone = heritageFinish(finish('carved marble', 0xd9c8b2, .068, .61, .08), 'trim');
    entranceLions(g, canopy.x, canopy.z, arrivalFinish(stone, 'stone'));
    return group();
  },
};
