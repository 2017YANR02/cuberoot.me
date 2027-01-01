import type { Plan, Point } from './space-shanghai-block';
import { gardenWorld } from './space-shanghai-huabin-botany-bridges-plan';
import { westBankEdge, westWingEdge, westWings } from './space-shanghai-huabin-botany-wings-plan';
import { offsetPoint } from './space-shanghai-plan-path';

// The small blocks east of Longchuan North Road. The aerial and 2020
// street views agree on the orientation of the strips, not the height
// estimates in the older footprint set. See huabin-conservatory.md.
type Kind='housing'|'corner'|'stone'|'school'|'hall';
function footprint(x:number,z:number,w:number,d:number,angle:number) {
  const yaw=-angle*Math.PI/180,origin:Point=[x,z],a=w/2,b=d/2;
  const points=gardenWorld({origin,yaw},[[-a,-b],[a,-b],[a,b],[-a,b]]);
  return {x,z,w,d,yaw,points};
}
function slab(kind:Kind,x:number,z:number,w:number,d:number,angle:number,floors:number,height:number) {
  return {...footprint(x,z,w,d,angle),kind,floors,height};
}
export type CourtBlock=ReturnType<typeof slab>;
const blocks=[
  slab('housing',-117.34,-48.41,45.58,12.07,2.34,6,19.86),
  slab('housing',-65.89,-44.39,43.38,12.53,1.56,6,19.41),
  slab('housing',-117.83,-18.86,48.01,11.45,1.94,6,19.58),
  slab('housing',-65.87,-15.63,44.38,11.76,2.38,6,19.92),
  slab('corner',-105.77,-77.16,33.14,12.75,-4.76,7,22.53),
  slab('stone',-65.13,-77.92,41.61,16.92,-4.15,4,16.92),
  slab('school',-119.29,1.67,44.65,10.34,4.13,4,15.23),
  slab('school',-73.86,5.42,40.37,10.02,4.13,4,15.03),
  slab('hall',-124.89,32.69,23.81,14.45,1.12,2,9.31),
];

// An arc of upper windows over the rounded street corner.
export const shopArc={
  x:-123.54,z:-67.36,radius:11.89,segments:7,height:7.906,
};
export function cornerArc(radius:number):Plan {
  const {x,z,segments}=shopArc;
  return Array.from({length:segments+1},(_,i)=>{
    const t=Math.PI*(1+i*.5/segments);
    return [x+radius*Math.cos(t),z+radius*Math.sin(t)];
  });
}
export const cornerShop={
  points:[...cornerArc(shopArc.radius),[-126.72,-69.58],[-126.63,-66.14],[-134.38,-64.32]] as Plan,
  height:shopArc.height,
};

const trees:[number,number,number,number][]=[];
function row(x:number,z:number,count:number,stride:number,dz:number) {
  for(let i=0;i<count;i++) {
    const angle=i*2.39+x;
    trees.push([x+stride*i,z+dz*i+.43*Math.sin(angle),7.47+1.238*Math.cos(angle),2.78+.452*Math.sin(i+.13*z)]);
  }
}
row(-117.23,-61.24,4,7.47,0);
row(-76.97,-62.72,5,8.92,.47);
row(-136.45,-33.61,5,8.69,.432);
row(-82.48,-29.21,5,8.82,.274);
row(-141.52,17.24,5,7.06,.52);
row(-140.27,53.36,6,7.91,.35);
row(-91.62,56.54,6,8.71,.444);
row(-35.73,-49.38,1,0,0);
row(-35.21,-31.41,1,0,0);
row(-35.32,-11.58,1,0,0);
export const playingField=footprint(-67.36,33.517,48.56,34.31,4.13);
export const schoolLane=footprint(-39.12,35.61,5.15,33.64,4.13);
export const courtGreen:Plan=[
  [-140.91,-58.02],[-135.78,-76.01],[-121.46,-86.23],[-86.42,-89.01],
  [-43.84,-91.61],[westWingEdge[0][0],-88.6],...westWingEdge,
  ...westBankEdge.slice(0,-1).reverse(),[-142.54,62.11],[-145.27,48.51],[-145.27,-21.06],
];
export const courtGrassLevel=-.69;
// Final three bends of the eastbound carriageway, OSM 1211521650.
// The city draws a 6 m strip. Leave 15 mm under the raised curb.
const luocheng:Plan=[
  [-148.273,-91.832],[-130.71,-93.29],[-80.335,-97.977],[-41.376,-100.411],[-1.237,-102.261],
];
const streetFace=luocheng.slice(1,-1).map((_,i)=>offsetPoint(luocheng,i+1,2.985));
export const cornerPole={...footprint(-124.26,-89.91,.229,.229,-5.31),height:3.548};
const courtBend:Plan=[
  [-145.71,-20.32],[-144.24,-58.57],[-143.31,-72.62],[-142.41,-79.03],[-140.71,-83.91],
  [-137.49,-87.32],[-134.11,-89.29],...streetFace,[-29.61,-97.92],[-29.61,-85.94],
  [-40.82,-85.94],[-88.73,-83.33],[-93.46,-83.08],[-120.74,-81.59],
  [-133.38,-73.82],[-137.2,-62.17],[-142.46,-20.32],
];
// The east curb of Longchuan North Road meets this surveyed frontage.
export const luochengApron=gardenWorld(westWings,courtBend.slice(0,8)).reverse();
export const westCourt={
  key:'huabinBotanyWestCourt',origin:westWings.origin,yaw:westWings.yaw,
  ways:[],bodies:[...blocks,cornerShop,cornerPole],blocks,trees,stands:[],grade:.039,
  paving:[
    courtBend,
    [[-93.46,-83.08],[-88.73,-83.33],[-89.16,-27.68],[-93.47,-27.68]],
    [[-136.79,-39.31],[-93.47,-37.39],[-93.47,-33.39],[-136.79,-35.16]],
    [[-89.05,-37.02],[-41.94,-35.49],[-41.94,-31.93],[-89.05,-33.19]],
    [[-141.95,-11.81],[-41.67,-8.23],[-41.91,-4.91],[-141.83,-8.77]],
    [[-141.41,6.17],[-53.49,12.98],[-53.61,16.74],[-141.59,9.67]],
    [[-111.59,12.29],[-104.76,13.11],[-105.26,45.78],[-111.69,45.78]],
    [[-143.49,43.73],[-111.69,43.67],[-111.69,47.5],[-143.49,48.71]],
    [[-143.08,-8.66],[-139.62,-8.66],[-139.73,5.85],[-143.14,5.85]],
  ] as Plan[],
};
