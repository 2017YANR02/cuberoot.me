import type { Plan, Point } from './space-shanghai-block';
import { longchuanStreets } from './space-shanghai-huabin-longchuan-plan';
import { links, segment } from './space-shanghai-huabin-yuannan-lane-plan';
import { firstPitch, grounds, onEdge, yuannanLongchuanShells, type FirstGround } from './space-shanghai-huabin-yuannan-one-plan';
import { primaryAt, primaryLocal } from './space-shanghai-huabin-yuannan-primary-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// The eastern sidewalk takes its exact outside edge from Longchuan Road.
// Its lower interval has a single bearing through the corner shops.
const pairs=longchuanStreets.find(g=>g.key==='huabinLongchuanSouth')!.pairs;
const pavement=[...pairs.map(t=>t.start.right.edge),pairs[pairs.length-1].end.right.edge].map(primaryLocal);
export function longchuanEdge(v:number):Point {
  const i=pavement.findIndex((q,j)=>j>0&&q[1]>=v);
  const [x,z]=pavement[i-1],[u,w]=pavement[i];
  return [x+(v-z)*(u-x)/(w-z),v];
}
function boundary(a:number,b:number) {
  return [longchuanEdge(a),...pavement.filter(p=>a<p[1]&&p[1]<b),longchuanEdge(b)];
}
const [north,,,south]=yuannanLongchuanShells;
export const longCourt=grounds(north.key,[-154,-14]),shopCourt=grounds(south.key,[-131,71]);
export const shopAxis=segment(longchuanEdge(42.113),longchuanEdge(95.837));
export const shopHeight=3.988;
export const shopDepth=5.079;
export const shopCuts=[0,6.704,13.997,18.882,24.159,29.241,34.246,40.568,45.169,50.426,shopAxis.width];
const courts=[longCourt,shopCourt];
// Positive x is east. West corners of the last two original shells
// cross the walk by 0.46 m and 1.07 m. Leave room for the facing
// beneath them without changing the block orientations and setbacks.
const setbacks=[0,.633,0,1.291,2.128];
export const longRows=yuannanLongchuanShells.map(({key,id,points},i)=>{
  const plot=key===longCourt.key?longCourt:shopCourt;
  const stores=plot===shopCourt;
  const plan=points.map(([x,z])=>primaryLocal([x+setbacks[i],z]));
  const home=longRow(plot,id,i,plan,stores);
  plot.solid(plan,home.peak);
  return home;
});
export function longRow(plot:FirstGround,id:string,i:number,plan:Plan,stores:boolean,party:'east'|'west'|'none'='none') {
  const {key}=plot;
  const edges=plan.map((p,j)=>segment(plan[(j+1)%plan.length],p));
  const [front,westReturn,westBay,west,back,east,eastBay,eastReturn]=edges;
  const foot=stores?shopHeight:.318,eave=foot+firstPitch*(stores?5:6);
  const peak=eave+1.958;
  // The single entrance is on the north face. The covered landing
  // remains passable on the shared side of the court.
  plot.block(back,0,2.589,0,1.607,2.888,2.581);
  return {i,key,id,plan,edges,party,front,westReturn,westBay,west,back,east,eastBay,eastReturn,
    stores,foot,eave,peak};
}
export type LongRow=typeof longRows[number];

longCourt.pave([...boundary(-61.314,32.929),[-125.701,31.421],[-125.966,24.021],[-134.418,20.823],
  [-134.79,-8.758],[-137.465,-8.826],[-141.556,-27.687],[-141.62,-63.36]],.019,'park-grass');
longCourt.walk([[-157.367,-57.552],[-138.57,-55.796]],3.123,.071);
longCourt.walk([[-152.793,-28.122],[-138.792,-30.531]],3.073,.075);
longCourt.walk([[-145.213,1.646],[-132.193,-5.066]],2.834,.078);
longCourt.walk([[-141.002,28.166],[-123.27,23.08]],3.184,.076);
longCourt.trees([[-162.259,-55.285],[-145.222,-51.095],[-145.763,-42.427],
  [-162.283,-34.269],[-152.032,-34.121],[-146.257,-35.659],[-158.625,-26.947],
  [-156.739,-4.353],[-149.905,-4.858],[-141.033,-5.674],[-150.445,4.462],
  [-146.221,24.52],[-136.359,23.904],[-131.663,29.922]]);
shopCourt.pave([...boundary(32.929,95.837),[-111.601,96.699],[-111.263,76.361],[-120.73,76.019],
  [-124.631,52.98],[-125.701,31.421]],.017,'park-grass');
shopCourt.walk([[-141.002,28.166],[-140.614,38.298],[-123.397,38.5]],3.256,.067);
shopCourt.walk([[-134.891,68.871],[-122.268,70.778]],3.036,.076);
shopCourt.walk([[-122.268,70.778],[-115.416,73.79],[-113.851,86.181],[-107.591,95.401]],2.776,.072);
shopCourt.trees([[-144.793,32.378],[-134.484,34.718],[-127.847,33.864],[-126.745,42.616],
  [-139.092,41.125],[-131.882,63.855],[-125.375,63.966],[-116.108,90.812],
  [-128.641,92.024],[-122.125,94.638]]);
for(const row of longRows) {
  const plot=row.stores?shopCourt:longCourt;
  const end=[6.214,7.408,8.488,7.942,6.166][row.i];
  plot.walk([onEdge(row.back,0,0),onEdge(row.back,0,end)],1.977,.107,'fine-granite');
}
const shopPlan:Plan=[shopAxis.a,shopAxis.b,onEdge(shopAxis,shopAxis.width/2,-shopDepth),
  onEdge(shopAxis,-shopAxis.width/2,-shopDepth)];
shopCourt.solid(shopPlan,shopHeight);
shopCourt.pave(shopPlan,.13,'warm-grey-paving');

// Platform node 11150804332 lies in the bus lane. The street photograph
// shows the shelter recessed into the ochre wall between two plane trees.
const recess=segment(longchuanEdge(2.967),longchuanEdge(10.959));
const shelterHalf=recess.width/2-.498;
export const stop={
  a:primaryAt(onEdge(recess,shelterHalf,-.385)),
  b:primaryAt(onEdge(recess,-shelterHalf,-.385)),w:shelterHalf,
};
longCourt.block(recess,0,shelterHalf*2,-.558,.134,3.041);
longCourt.pave([recess.a,recess.b,onEdge(recess,recess.width/2,-.741),
  onEdge(recess,-recess.width/2,-.741)],.13,'warm-grey-paving');
const start=onEdge(recess,-recess.width/2,-.774),end=onEdge(recess,recess.width/2,-.774);
const wallLine=[longchuanEdge(-61.314),longchuanEdge(-52.931),longchuanEdge(-4.354),recess.a,
  start,end,recess.b,longchuanEdge(19.789),shopAxis.a];
export const boundaryWall=links(wallLine).map((edge,i)=>{
  const inset=i>=wallLine.length-6&&i<=wallLine.length-4?-.061:-.233;
  longCourt.block(edge,0,edge.width,inset-.173,inset+.171,2.344);
  return {edge,inset};
});
export const railParts=[{a:.17,b:15.937},{a:21.876,b:42.548}];
export const railOffset=2.739;
for(const {a,b} of railParts)
  shopCourt.block(shopAxis,(a+b-shopAxis.width)*.5,b-a,railOffset-.054,railOffset+.054,1.131);
export const frontTrees=[11.258,34.617,48.30].map(x=>onEdge(shopAxis,x-shopAxis.width/2,2.033));
for(const tree of frontTrees)shopCourt.post(tree,.167,3.648);

export function yuannanLongchuanExtras(keys:ReadonlySet<string>) {
  return courts.flatMap(p=>keys.has(p.key)?p.solids:[]);
}
export function yuannanLongchuanPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,keys:ReadonlySet<string>) {
  for(const {key,patches} of courts)if(keys.has(key))
    for(const {plan,top} of patches)terrain.addPaving(plan.map(primaryAt),()=>top-.65);
}
