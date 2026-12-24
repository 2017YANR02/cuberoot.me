import type { ShanghaiRoad } from './space-shanghai-bridges';

// The 108.76 m road centreline extends beyond the 107 m steel deck at
// BOTH ends. bridgeAt cannot infer the shared level there. The abutments,
// plate girder and approach landings supply the missing vertical control.
// Intermediate heights are estimated. Keep the keys scoped to this road
// network so a crossing path below the ramp never inherits its height.
export const waibaiduDeck = 6.2;
export const waibaiduWalk = waibaiduDeck + .323;
// The river terrace joins the eastern side of the sloping park approach.
export const parkLanding = { x:-1275.32, north:969.46, south:974.86, deck:4.03 };
export const gardenLanding = { x:-1299.423, north:952.414, south:957.014, deck:5.9 };
export const northJunction: [number, number] = [-1253.9, 824.7];
export const southJunction: [number, number] = [-1291.6, 981];
export const waibaiduApproaches = new Set([
  144968539, 469632301, 177579659, 47270944,
  144960887, 1091862741, 1298040472, 177594557,
]);
const roads = new Set([27498117, ...waibaiduApproaches]);
const levels = new Map<string, number>([
  ['-1257.4,847.7', waibaiduDeck], ['-1286.1,952.6', waibaiduDeck],
  [northJunction.join(','), 2.64], ['-1272.2,821.3', .8], ['-1240.7,826.7', .735],
  [southJunction.join(','), 2.167], ['-1296.8,994.4', 1.106], ['-1298.7,1004.8', .108],
  ['-1289.6,998.8', .854], ['-1298.9,987.6', 1.47], ['-1303.4,990.3', .94],
  ['-1309.4,992.2', .39], ['-1314.6,992.8', -.08], ['-1318.7,992.6', -.435],
]);

export function waibaiduLevel(r: ShanghaiRoad, p: [number, number]) {
  if (r.id === 431722284 || r.id === 431722285) return waibaiduWalk;
  if (r.id !== undefined && roads.has(r.id)) return levels.get(p.join(','));
}
