import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { waimaCourt } from './space-shanghai-banks31-shiliupu-south-court';
import { customsHouse } from './space-shanghai-banks31-shiliupu-south-customs';
import { gardenEast, gardenWest } from './space-shanghai-banks31-shiliupu-south-garden';
import { lens } from './space-shanghai-banks31-shiliupu-south-lens';
import { yuyuan } from './space-shanghai-banks31-shiliupu-south-yuyuan';

// Replacement and survey notes in design/space/references/banks31-shiliupu-south.md.
export const shiliupuSouthSites: ShanghaiSite[] = [
  yuyuan, lens, customsHouse, waimaCourt, gardenEast, gardenWest,
];
