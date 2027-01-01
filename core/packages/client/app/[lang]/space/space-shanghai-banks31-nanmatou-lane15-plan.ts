import type { LanePath } from './space-shanghai-banks31-nanmatou-dongsan-street-plan';
import type { Plan } from './space-shanghai-block';

// Lane 15 has six roof sections over three rows. The central alley
// separates the middle two, but the outer pairs share party walls.
export const lane15Key='nanmatouDongsan15';
export const lane15Eaves=17.815;
export const lane15Ridge=19.641;
export type Lane15Span={
  x0:number; x1:number; z0:number; z1:number; stairs:number; index:number;
};
const short=(x0:number,x1:number,z0:number,z1:number,stairs:number,index:number):Lane15Span=>
  ({x0,x1,z0,z1,stairs,index});
export const lane15Rows=[
  [short(-5.24,11.236,-73.781,-63.722,1,0),short(11.236,47.941,-76.867,-66.774,3,1)],
  [short(-4.882,11.442,-58.698,-48.591,1,2)],
  [short(18.381,48.788,-58.141,-47.965,2,3)],
  [short(-4.821,11.679,-36.193,-25.927,1,4),short(11.679,48.984,-32.379,-22.594,3,5)],
];

// Keep the four sides of every lower balcony in both the stone plinth
// and the obstacle map. End returns across a party wall are omitted.
export const lane15Balcony=1.081;
export function lane15Entries({x0,x1,stairs,index}:Lane15Span) {
  const step=(x1-x0)/stairs;
  return Array.from({length:stairs},(_,j)=>{
    const x=x0+step*(j+.5);
    const span=Math.min(2.964,step*.216);
    const bays=[x-step*.161,x+step*.161];
    return {x,step,bays,span,id:index*3+j};
  });
}
export function lane15Wall(row: Lane15Span[]): Plan {
  const ring:Plan=[];
  for (const {x0,x1,z0} of row) ring.push([x0,z0],[x1,z0]);
  for (const part of row.slice().reverse()) {
    const {x0,x1,z1}=part;
    ring.push([x1,z1]);
    for (const {span,bays} of lane15Entries(part).reverse()) for (const x of bays.reverse()) {
      const a=x+span/2,b=x-span/2;
      ring.push([a,z1],[a,z1+lane15Balcony],[b,z1+lane15Balcony],[b,z1]);
    }
    ring.push([x0,z1]);
  }
  return ring;
}

export const lane15GardenKey='nanmatouDongsan15Lanes';
export const lane15CycleStands=[
  [-1.229,-38.344],[7.619,-38.891],[21.978,-35.006],[26.737,-34.747],
  [39.65,-35.016],[47.097,-35.126],[13.733,-55.811],[49.904,-54.51],
] as const;
export const lane15Depth=.091;
const landings=lane15Rows.flat().flatMap(part=>lane15Entries(part).map(({x}):LanePath=>{
  const {index,z0}=part;
  const cross=[-75.664,-78.314,-60.621,-60.621,-39.722,-39.722][index];
  return {line:[[x,z0-.061],[x,cross]],width:1.947,y:-.561};
}));
export const lane15Paths:LanePath[]=[
  {line:[[-7.416,-17.871],[-7.416,-71.114],[-6.292,-75.664],[9.146,-75.664],
    [10.295,-78.314],[46.939,-78.314]],width:1.694,y:-.589},
  {line:[[-7.416,-18.73],[10.53,-18.73],[49.193,-18.73]],width:1.696,y:-.574},
  {line:[[-10.748,-39.722],[46.974,-39.722],[51.732,-42.282]],width:2.187,y:-.581},
  {line:[[-9.801,-60.621],[50.016,-60.621]],width:1.786,y:-.573},
  {line:[[14.98,-39.722],[14.98,-60.621]],width:1.884,y:-.555},
  ...landings,
];
