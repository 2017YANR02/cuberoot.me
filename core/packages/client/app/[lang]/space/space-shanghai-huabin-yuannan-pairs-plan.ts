import type { Plan } from './space-shanghai-block';
import { bendPlan, bendPoint, curveEntry } from './space-shanghai-huabin-yuannan-curve-plan';
import { curveSections } from './space-shanghai-huabin-yuannan-curve-road-plan';
import { segment } from './space-shanghai-huabin-yuannan-lane-plan';
import { longRow, shopAxis } from './space-shanghai-huabin-yuannan-longchuan-plan';
import { firstGroundLinks, firstRow, grounds, onEdge, type FirstGround } from './space-shanghai-huabin-yuannan-one-plan';
import { primaryAt, primaryLocal } from './space-shanghai-huabin-yuannan-primary-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// The south-west placeholder falls into the cycle lane.
// 3D-GloBFP 459475 and 459487 each contain two staggered
// wings. Preserve the measured outlines and assign each wing to its way.
function ground(suffix:string,u:number,d:number,ring:Plan) {
  const plot=grounds('huabinYuannanFirst'+suffix,bendPoint(u,d));
  plot.pave(bendPlan(ring),.021,'park-grass');
  return plot;
}
export const pairFront:Plan=[[81.666,9.689],[112.338,11.485],[151.517,12.861]];
export const nearCourt=ground('PairNorth',96,36,[
  pairFront[0],[81.667,62.009],[108.274,57.698],[112.338,57.414],pairFront[1],
]);
export const farCourt=ground('PairSouth',132,34,[
  pairFront[1],[112.338,57.414],[151.114,55.062],[154.226,55.517],pairFront[2],
]);
export const lastCourt=ground('Rear',173,96,[
  [154.701,63.497],[157.943,64.008],[157.937,116.67],[151.733,126.312],
  [191.506,128.258],[188.817,86.771],[186.926,64.109],
]);
export const gateCourt=grounds('huabinYuannanFirstCorner',bendPoint(-23,22));
const kerb=curveSections.filter(({to})=>to<=-13.476+.0001).map(q=>primaryLocal(q.end.right.edge));
const gateFront=primaryLocal(curveSections[0].start.right.edge);
gateCourt.pave([shopAxis.b,gateFront,...kerb,bendPoint(-11.36,curveEntry.front),bendPoint(-9.082,30.278),
  bendPoint(-3.146,38.174),bendPoint(-33.953,36.76),[-111.601,96.699]],.024,'park-grass');

const gateOutside=[shopAxis.b,gateFront,bendPoint(-26.046,9.547),bendPoint(-22.606,9.052),
  bendPoint(-11.547,9.181),bendPoint(-11.547,19.994),bendPoint(-12.916,23.57)];
export const cornerStores=gateOutside.slice(1).map((p,i)=>segment(gateOutside[i],p));
export const cornerShop=[...gateOutside,...bendPlan([[-17.085,23.569],[-21.08,14.351],
  [-26.409,14.316],[-34.073,16.005],[-40.261,16.426]])];
gateCourt.solid(cornerShop,3.754);
gateCourt.pave(cornerShop,.088,'warm-grey-paving');

export const northPair=[
  longRow(nearCourt,'way/1365674819',5,bendPlan([
    [109.737,31.367],[109.528,19.749],[105.726,19.684],[105.699,15.825],
    [94.856,16.123],[95.427,34.269],[105.329,33.78],[105.278,31.5],
  ]),false,'east'),
  longRow(nearCourt,'way/1365674817',6,bendPlan([
    [103.779,48.286],[103.521,37.632],[100.819,37.599],[100.77,33.958],
    [90.73,34.41],[91.09,51.818],[101.308,51.493],[101.255,48.381],
  ]),false,'west'),
];
export const southPair=[
  longRow(farCourt,'way/1365674820',7,bendPlan([
    [141.081,30.83],[140.73,19.165],[136.997,19.278],[136.942,15.333],
    [126.095,15.622],[126.519,33.735],[136.6,33.374],[136.517,30.999],
  ]),false,'east'),
  longRow(farCourt,'way/1365674818',8,bendPlan([
    [134.972,47.707],[134.751,37.135],[132.095,37.179],[132.009,33.457],
    [122.07,33.864],[122.292,51.234],[132.579,51.087],[132.457,47.797],
  ]),false,'west'),
];
export const corner=longRow(gateCourt,'way/1365674794',9,([
  [-6101.3,12326.5],[-6113.4,12327.7],[-6113.7,12324.3],[-6117,12324.6],
  [-6118,12315.1],[-6100.6,12313.2],[-6099.6,12323],[-6101.7,12323.2],
] as Plan).map(primaryLocal),true);
export const lastHome=firstRow(1365674821,([
  [-5983.2,12466.3],[-5935.9,12450],[-5931.8,12461.7],[-5979.2,12478],
] as Plan).map(primaryLocal));
export const pairUnits=[...northPair,...southPair,corner];
export const pairWays:Record<string,number[]>={
  [gateCourt.key]:[1365674794],
  [nearCourt.key]:[1365674819,1365674817],
  [farCourt.key]:[1365674820,1365674818],
  [lastCourt.key]:[lastHome.id],
};
export const pairOutlines:Record<number,Plan>=Object.fromEntries([...northPair,...southPair]
  .map(row=>[Number(row.id.slice(4)),row.plan.map(primaryAt)]));
export const pairHeights:Record<number,number>={
  ...Object.fromEntries(pairUnits.map(row=>[Number(row.id.slice(4)),row.peak])),
  [lastHome.id]:lastHome.eave+lastHome.rise,
};

export const pairPaths:{plot:FirstGround;points:Plan;width:number;top:number}[]=[];
function access(plot:FirstGround,path:Plan,width:number,top:number,porch=false) {
  const points=porch?path:bendPlan(path);
  pairPaths.push({plot,points,width,top});
  plot.walk(points,width,top,porch?'fine-granite':'grey-stone');
}
access(gateCourt,[[-8.22,25.496],[-11.643,29.544],[-16.599,32.42],[-25.436,33.568],[-33.953,36.76]],2.303,.077);
access(gateCourt,[[-26.229,33.861],[-30.251,30.434],[-33.916,17.586]],2.34,.083);
access(nearCourt,[[80.123,25.911],[85.875,25.811],[86.078,43.229],[86.471,60.932]],3.124,.064);
access(farCourt,[[114.121,57.749],[114.159,42.388],[115.856,35.167],[116.279,17.867]],3.232,.067);
// Keep the short annexes 459464 and 459466 west of this passage.
access(farCourt,[[150.729,55.442],[152.174,50.306],[152.109,35.087],[146.622,32.115],[144.894,17.706]],2.567,.069);
for(const [i,row] of pairUnits.entries()){
  const plot=i<2?nearCourt:i<4?farCourt:gateCourt;
  const edge=row.back;
  access(plot,[onEdge(edge,0,.009),onEdge(edge,0,[9.247,4.802,10.044,7.981,4.461][i])],1.949,.109,true);
}
firstGroundLinks(lastCourt,lastHome,7.291);
access(lastCourt,[[156.498,112.667],[161.728,125.015],[179.982,125.622],[185.271,117.185],
  [183.749,97.386],[181.628,70.216],[177.142,66.737],[156.827,67.214]],2.814,.083);
nearCourt.trees(bendPlan([[85.85,16.818],[87.582,21.043],[91.245,32.085],[92.846,56.13],
  [102.128,54.768],[109.74,46.867],[107.183,35.224],[109.681,15.004]]));
farCourt.trees(bendPlan([[119.538,20.583],[120.941,29.156],[117.2,46.937],
  [136.742,52.019],[140.854,45.721],[141.13,35.178],[141.512,16.996],[148.479,25.758]]));
lastCourt.trees(bendPlan([[161.716,70.138],[160.95,82.163],[162.042,103.081],[163.472,111.436],
  [177.407,70.106],[179.491,82.566],[180.454,104.117],[186.42,125.529]]));
gateCourt.trees(bendPlan([[-13.117,26.145],[-19.943,29.017],[-27.59,36.481],[-28.843,26.728]]));

const plots=[nearCourt,farCourt,gateCourt,lastCourt];
export const ventHouse={u:85.571,d:15.774,w:6.733,depth:7.615};
const {u,d,w,depth}=ventHouse;
nearCourt.solid(bendPlan([[u-w/2,d-depth/2],[u+w/2,d-depth/2],
  [u+w/2,d+depth/2],[u-w/2,d+depth/2]]),4.896);

function wall(plot:FirstGround,a:number,b:number,stone:boolean) {
  const depth=(u:number)=>{
    const i=u<pairFront[1][0]?0:1;
    const [x,v]=pairFront[i],[y,w]=pairFront[i+1];
    return v+(w-v)*(u-x)/(y-x);
  };
  const e=segment(bendPoint(a,depth(a)),bendPoint(b,depth(b)));
  plot.block(e,0,e.width,-.381,-.094,2.206);
  return {plot,e,stone};
}
export const gardenWalls=[
  wall(nearCourt,71.784,77.754,true),wall(nearCourt,81.666,90.662,true),
  wall(nearCourt,90.662,112.338,false),wall(farCourt,112.338,144.39,false),
  wall(farCourt,144.39,151.517,true),
];
export function pairExtras(keys:ReadonlySet<string>){
  return plots.flatMap(p=>keys.has(p.key)?p.solids:[]);
}
export function pairPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,keys:ReadonlySet<string>){
  for(const p of plots)if(keys.has(p.key)){
    for(const {plan,top} of p.patches)terrain.addPaving(plan.map(primaryAt),()=>top-.65);
  }
}
