import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { dockGardens } from './space-shanghai-banks31-jiangnan-dock-gardens';
import { expoApproach } from './space-shanghai-banks31-jiangnan-expo-approach';
import { powerCourt } from './space-shanghai-banks31-jiangnan-power-court';
import { promenade } from './space-shanghai-banks31-jiangnan-promenade';

// Paving, garden beds and shoreline stay with their landmark even at a
// distance. Keeping these in the city layer avoids flashes of bare ground.
export const jiangnanRiverside: ShanghaiSite[] = [
  dockGardens, expoApproach, powerCourt, promenade,
];
