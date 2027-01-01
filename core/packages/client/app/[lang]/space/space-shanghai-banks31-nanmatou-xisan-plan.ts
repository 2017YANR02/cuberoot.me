import type { Plan, Point } from './space-shanghai-block';

type Axis = [Point,Point];

// 2021 plan for Z000301 03-01, registered to the two square blocks and
// Shibocun Road. North is up. The 50 m scale bar sets the new dimensions.
// The old residential row on the south has the same step in each outline.
export const xisanLow = 'nanmatouXisanLow';
export const xisanWays = [783350240,783350241,783350242,783350243,783350244];
export function xisanUnits(short: boolean) {
  const wing = (a: number,b: number,v: number,d: number,n: number) => {
    const hall: Plan = [[a,v],[b,v],[b,v+d],[a,v+d]];
    return {a,b,v,d,n,hall};
  };
  const units = short ? [wing(.55,19.95,.58,14.34,1)] :
    [wing(.59,42.279,.63,16.82,2),wing(42.279,64.12,3.68,16.82,1)];
  const [a,b] = units;
  const hall = b ? [a.hall[0],a.hall[1],...b.hall,a.hall[2],a.hall[3]] : a.hall;
  return { units, hall };
}

export const xisanHigh = 'nanmatouXisanHigh';
export const highAxes: Axis[] = [
  [[244.41,5575.4],[260.44,5569.93]],
  [[277.13,5625.34],[294.6,5619.6]],
  [[306.86,5676.19],[324.2,5670.45]],
];
export const highWall: Plan = [[0,0],[18.36,0],[18.36,-3.36],[26.51,-3.36],[26.51,6.22],
  [33.21,6.22],[33.21,14.57],[15.14,14.57],[15.14,18.17],[6.82,18.17],[6.82,8.27],[0,8.27]];
export const highTop = 53.54;

export const jingxianKey = 'nanmatouJingxian';
export const jingxianAxis: Axis = [[189.41,5649.65],[218.1,5642.16]];
// The rounded part at the northwest corner is only one storey.
export const jingxianNorth: Plan = [[1.12,.18],[12.44,-15.93],[13.68,-18.14],[15.71,-20.34],
  [17.94,-21.56],[20.18,-22.08],[24.79,-22.08],[24.79,-18.83]];
export const jingxianSouth: Plan = [[28.34,-15.33],[30.18,-15.33],[30.18,-1.8],[31.63,-1.8],
  [31.63,25.45],[34.31,25.45],[34.31,29.5],[31.63,29.5],[31.63,42.35],[27.71,42.35],
  [27.71,39.32],[8.12,39.32],[8.12,37.83],[1.62,37.83],[1.62,34.34],[-.24,34.34],
  [-.24,3.13],[1.12,3.13]];
export const jingxianBase: Plan = [...jingxianNorth,[28.34,-18.83],...jingxianSouth];
export const jingxianAnnex: Plan = [[37.78,-24.1],[41.34,-26.34],[45.26,-26.34],[45.26,-19.42],[37.78,-19.42]];

export const xisanAnchor: Point = [285,5670];

function shop(x: number,z: number,angle: number,w: number,d: number,levels: number,
  roof: 'flat' | 'red' | 'ridge' | 'arch',height: number) {
  const axis: Axis = [[x,z],[x+w*Math.cos(angle),z+w*Math.sin(angle)]];
  const wall: Plan = [[0,0],[w,0],[w,d],[0,d]];
  return { axis, wall, w, d, height, levels, roof };
}

export const xisanLaneKey = 'nanmatouXisanServices';
export const xisanBuildings = [
  shop(274.46,5595.64,-.319,14.67,15.28,3,'flat',10.28),
  shop(274.03,5590.44,-.319,13.16,4.12,2,'flat',6.97),
  shop(308.17,5638.47,-.307,18.72,23.19,3,'red',10.75),
  shop(274.63,5661.22,-.157,9.53,21.71,3,'arch',10.05),
  shop(256.93,5689.38,-.152,20.73,7.51,2,'flat',6.74),
  shop(296.91,5743.52,-.268,44.53,15.18,5,'flat',17.21),
  shop(306.34,5707.76,-.25,17.72,27.14,2,'ridge',7.08),
  shop(332.98,5711.18,-.27,19.97,13.04,2,'red',6.89),
];
