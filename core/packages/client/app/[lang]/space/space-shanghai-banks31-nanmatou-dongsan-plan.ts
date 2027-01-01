import type { Plan, Point } from './space-shanghai-block';

type Axis = [Point,Point];

// At the junction the two roads meet at slightly less than a right angle.
// Align to Dongsan Street and keep the steps within the pavement on the
// Nanmatou Road side. The corner common to both streets is round.
export const haiboKey = 'nanmatouHaibo';
export const haiboAxis: Axis = [[343.95,5604.55],[371.32,5592.87]];
export const haiboWidth = 29.83;
export const haiboDepth = 28.47;
export const haiboRadius = 2.78;
export const haiboBase = 5.526;
export const haiboFloor = 3.174;
export const haiboTop = haiboBase+17*haiboFloor;
export const haiboEntry = 16.37;

export function haiboCorner(out: number): Plan {
  const r = haiboRadius;
  return Array.from({length:9},(_,j) => {
    const a = Math.PI*(1+j/16);
    return [r+(r+out)*Math.cos(a),r+(r+out)*Math.sin(a)];
  });
}

export const haiboWall: Plan = [...haiboCorner(0),[haiboWidth,0],
  [haiboWidth,haiboDepth],[0,haiboDepth]];

// Keep one street frame for the corner shop, the lanes and the triangular
// yard. u=0,v=0 is the centre of the junction with Jiaonan Road. Negative
// u follows East Sanliqiao Road towards the ferry approach.
export const dongsanAxis: Axis = [[543.3,5678.9],[661.1,5630.9]];
export const yuanhuaKey = 'nanmatouYuanhua';
export const yuanhuaTop = 18.48;
export const yuanhuaRadius = 10.23;
export const yuanhuaCentre: Point = [-23.84,-16.46];
export function yuanhuaRound(t: number,offset = 0): Point {
  const angle = t*Math.PI/2, r = yuanhuaRadius+offset;
  return [yuanhuaCentre[0]+r*Math.cos(angle),yuanhuaCentre[1]+r*Math.sin(angle)];
}
export const yuanhuaBend: Plan = Array.from({length:13},(_,i)=>yuanhuaRound(i/12));
export const yuanhuaWall: Plan = [[-29.18,-62.83],[-13.61,-62.83],...yuanhuaBend,
  [-40.27,-6.23],[-40.27,-15.54],[-28.74,-15.54],[-28.74,-31.47],
  [-46.84,-31.47],[-46.84,-45.82],[-29.18,-45.82]];

// Union of three neighbouring parts of 3D-GloBFP 2435. The lift wing on
// the street and the recessed midsection share the roof of the flats.
// The two much lower wings at the south back onto the older lanes.
export const dongsanTowerKey = 'nanmatouDongsanTower';
export const dongsanTowerTop = 45.78;
export const dongsanTowerWall: Plan = [[-91.96,-148.74],[-77.58,-148.74],
  [-77.58,-126.26],[-80.87,-126.26],[-82.46,-122.77],[-85.32,-121.81],
  [-85.32,-118.27],[-92.85,-118.27],[-92.85,-120.06],[-100.05,-120.06],
  [-100.05,-118.08],[-107.47,-118.08],[-107.47,-133.05],[-99.93,-133.05],
  [-99.93,-130.61],[-96.18,-130.61],[-96.18,-136.59],[-91.96,-136.59]];
export const dongsanAnnex = [
  [-118.51,-146.9,-95.82,-140.94,6.77,2],
  [-126.47,-97.01,-109.43,-88.13,7.18,2],
  [-107.21,-106.12,-100.65,-81.34,10.41,3],
] as const;

// Tangnan Lane 119 has two rows of longer blocks. Traces 614051, 614048,
// 614043, 614041, 613905 and 613902. Use a single shared wall line for
// both the numbered entrances and the switches for collision geometry.
export const tangnanKey = 'nanmatouTangnan';
export const tangnanEaves = 14.846;
export const tangnanTop = 16.21;
export const tangnanRows = [
  [-149.18,-86.718,-117.63,-75.912],
  [-150.44,-71.058,-119.05,-60.211],
  [-150.71,-46.61,-125.49,-36.028],
  [-150.64,-22.123,-125.49,-11.582],
  [-116.48,-42.275,-77.781,-32.212],
  [-115.97,-19.711,-77.271,-9.772],
] as const;

// The aerial shows two parallel roofs and a semicircular entrance apron
// facing the triangular green. The little diagonal shed in the 2020 survey
// no longer appears in the current imagery. That space is open parking.
export const courtKey = 'nanmatouDongsanCourt';
export const courtAxis: Axis = [[429.41,5580.4],[487.05,5606.58]];
export const courtBlocks: {axis: Axis; wall: Plan; h: number; floors: number}[] = [
  {axis:courtAxis, wall:[[-2.76,-13.32],[50.42,-13.32],[50.42,-11.38],[62.88,-11.38],
    [62.88,-.11],[-2.76,-.11]],h:18.491,floors:5},
  {axis:courtAxis,wall:[[9.07,-28.23],[46.65,-28.23],[46.65,-20.96],[9.07,-20.96]],
    h:12.124,floors:3},
  {axis:dongsanAxis,wall:[[-72.47,-29.549],[-45.47,-29.549],[-45.47,-6.96],[-72.47,-6.96]],
    h:14.685,floors:4},
];

export const courtParkingKey = 'nanmatouDongsanBays';
const yardAxis: Axis = [[435.43,5659.03],[462.28,5648.08]];
const easternAxis: Axis = [[463.25,5644.66],[467.36,5631.55]];
export const bayPitch = 2.596;
function bays(axis: Axis, v: number, count: number, facing: number, occupied: number[]) {
  const cars = occupied.map(i=>({u:i*bayPitch,v,facing,width:1.815+i%3*.059,
    height:1.57+(i%3===0 ? .164 : -.051),length:4.516+.223*(i%2)}));
  return {axis,v,count,facing,cars};
}
export const courtBays = [
  bays(yardAxis,-2.658,10,-1,[0,1,3,7,8]),
  bays(yardAxis,2.657,10,1,[1,4,7,8,9]),
  bays(easternAxis,0,6,1,[0,1,2,4,5]),
];

export const courtArc = (d: number): Plan => Array.from({length:17},(_,j) => {
  const theta = Math.PI*(j/16-.5);
  return [37.1+(8.6+d)*Math.sin(theta),10.6+(2.744+d)*Math.cos(theta)];
});
export const courtPlanter: Plan = [...courtArc(-1.358),[44.36,9.14],[29.84,9.14]];
