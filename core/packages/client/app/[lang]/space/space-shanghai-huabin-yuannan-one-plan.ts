import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { segment, type Span } from './space-shanghai-huabin-yuannan-lane-plan';
import { primaryAt, primaryRect as rect } from './space-shanghai-huabin-yuannan-primary-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// The east edge of No. 1 shares the school lane. Retain its narrow
// bends rather than averaging the four apartment rows to one bearing.
export const firstNorthKey='huabinYuannanFirstNorth',firstCourtKey='huabinYuannanFirstCourt';
export const firstStreetKey='huabinYuannanFirstStreet',firstKindergartenKey='huabinYuannanKindergarten';
const firstWestKey='huabinYuannanFirstWest',firstGardenKey='huabinYuannanFirstGarden';
const firstSouthKey='huabinYuannanFirstSouth',secondWestKey='huabinYuannanSecondWest';
export const firstPitch=2.927,firstBase=.227,projectionDepth=.793;
export function onEdge({angle,mid}:Span,x:number,d:number):Point {
  return [mid[0]+x*Math.cos(angle)-d*Math.sin(angle),mid[1]+d*Math.cos(angle)+x*Math.sin(angle)];
}
function strip(edge:Span,x:number,width:number,start:number,end:number):Plan {
  return rect(x-width/2,start,x+width/2,end).map(([u,v])=>onEdge(edge,u,v));
}
function row(id:number,points:Plan,retail=false,shape:'plain'|'corner'|'step'='plain',shopEnd=false) {
  const nw=points[0],ne=shape==='step'?points[3]:points[1];
  const [se,sw]=points.slice(-2);
  const north=segment(ne,shape==='step'?points[2]:nw),south=segment(sw,se);
  const inner=shape==='step'?segment(points[1],nw):undefined;
  const west=segment(nw,sw),east=segment(shape==='corner'?points[2]:se,ne);
  const turn=shape==='step'?segment(points[2],points[1]):shape==='corner'?segment(se,points[2]):undefined;
  const count=Math.round(south.width/11.53);
  const foot=retail?3.987:firstBase+firstPitch;
  const eave=foot+5*firstPitch+.275;
  const rise=2.127;
  return {id,points,north,south,west,east,count,eave,rise,retail,foot,inner,turn,shopEnd};
}
export type FirstRow=ReturnType<typeof row>;
// NW, NE, SE and SW, in the same coordinates as the yard paving.
// The unrounded OSM rings remain in the collision model.
export const firstRows=[
  row(1365674782,[[-79.272,-58.814],[-10.172,-56.566],[-10.6,-44.282],[-79.701,-46.529]],true),
  row(1365674783,[[-79.665,-29.514],[-10.564,-27.266],[-10.993,-14.982],[-80.093,-17.229]]),
  row(1365674784,[[-55.659,-.193],[-10.005,1.779],[-10.544,14.755],[-56.198,12.782]]),
  row(1365674785,[[-56.712,28.799],[-10.943,30.689],[-11.596,43.748],[-57.25,41.775]]),
];
export const firstNorth=firstRows.slice(0,2),firstCourt=firstRows.slice(2);
export const westRows=[
  row(1365674788,[[-132.178,-61.025],[-86.41,-59.135],[-86.948,-46.159],[-132.717,-48.049]]),
  row(1365674787,[[-134.567,-32.548],[-88.798,-30.658],[-89.435,-17.698],[-135.105,-19.572]]),
];
export const gardenRows=[
  row(1365674786,[[-128.888,-2.589],[-83.233,-.616],[-83.772,12.36],[-129.442,10.486]]),
  row(1365674795,[[-118.541,29.224],[-84.369,28.262],[-84.109,36.201],
    [-87.356,41.356],[-118.175,42.242]],false,'corner'),
];
export const southernRows=[
  row(1365674796,[[-118.771,56.221],[-46.822,59.021],[-47.376,72.095],[-119.325,69.295]]),
];
// In No. 2 each west end projects towards the school. Keep both
// edges of the northern steps for the short landing windows.
export const secondWestRows=[
  row(1365674800,[[3.028,-48.5],[19.799,-48.271],[19.844,-53.023],
    [62.083,-52.503],[61.886,-35.929],[2.875,-36.678]],false,'step'),
  row(1365674799,[[3.581,-18.139],[20.253,-17.926],[20.397,-22.662],
    [62.537,-22.157],[62.34,-5.584],[3.428,-6.317]],false,'step'),
];
export const firstWays={
  [firstNorthKey]:firstNorth.map(r=>r.id),[firstCourtKey]:firstCourt.map(r=>r.id),
  [firstWestKey]:westRows.map(r=>r.id),[firstGardenKey]:gardenRows.map(r=>r.id),
  [firstSouthKey]:southernRows.map(r=>r.id),[secondWestKey]:secondWestRows.map(r=>r.id),
  [firstKindergartenKey]:[1365674797,1365674798],
};
export const firstHeights:Record<number,number>={
  ...Object.fromEntries([...firstRows,...westRows,...gardenRows,...southernRows,...secondWestRows]
    .map(row=>[row.id,row.eave+row.rise])),
  1365674797:11.944,1365674798:11.826,
};

type Patch={plan:Plan;top:number;finish:string};
export function grounds(key:string,centre:Point) {
  const solids:ShanghaiPolygon[]=[],patches:Patch[]=[];
  const plants:Point[]=[];
  const anchor=primaryAt(centre);
  function pave(plan:Plan,top:number,finish='warm-grey-asphalt'){
    patches.push({plan,top,finish});
  }
  function walk(line:Plan,width:number,top:number,finish='grey-stone'){
    const edge=(d:number)=>line.map((_,i)=>offsetPoint(line,i,d));
    pave([...edge(-width/2),...edge(width/2).reverse()],top,finish);
  }
  function solid(plan:Plan,height:number,minHeight=0){
    const points=plan.map(primaryAt);
    solids.push({id:key+'/'+solids.length,kind:'building',height,minHeight,points:[...points,points[0]]});
  }
  function post([x,z]:Point,r:number,height:number) {
    solid(rect(x-r,z-r,x+r,z+r),height);
  }
  function trees(points:Plan) {
    for(const p of points){plants.push(p);post(p,.173,3.467);}
  }
  function block(edge:Span,x:number,width:number,start:number,end:number,height:number,minHeight=0){
    solid(strip(edge,x,width,start,end),height,minHeight);
  }
  return {key,anchor,solids,patches,plants,pave,walk,solid,post,trees,block};
}
export type FirstGround=ReturnType<typeof grounds>;
export const upper=grounds(firstNorthKey,[-45,-33]);
export const lower=grounds(firstCourtKey,[-35,24]);
export const avenue=grounds(firstStreetKey,[-43,-59]);
export const kindergarten=grounds(firstKindergartenKey,[-57,85]);
export const westCourt=grounds(firstWestKey,[-110,-35]),gardenCourt=grounds(firstGardenKey,[-105,20]);
export const southCourt=grounds(firstSouthKey,[-85,63]),secondWest=grounds(secondWestKey,[33,-27]);
export const shopLine=firstRows[0].north;

// Baise Road centreline, way 667543958. The 2019 photographs show
// three bands of signage and a continuous pedestrian railing.
export const baiseV=(u:number)=>-67.722+u*.0298;
export const shops=segment([-83.69,baiseV(-83.69)+4.02],[-.257,baiseV(-.257)+4.02]);
export const streetTrees:Plan=[-80.934,-73.873,-65.716,-57.362,-48.614,-40.933,-32.262,-23.706,
  -15.679,-8.63,-1.844].map(u=>[u,baiseV(u)+5.126]);
export const walkDepth=7.476;
avenue.pave(strip(shops,0,shops.width,0,walkDepth),.157,'warm-grey-paving');
avenue.block(shops,0,shops.width-.129,.214,.293,1.17);
avenue.trees(streetTrees);
export const stallCuts=[0,15.258,44.328,57.134,64.249,shopLine.width];
export const stallDepth=1.579;
avenue.block(shopLine,0,shopLine.width,.13,stallDepth,3.922,2.711);
avenue.block(shopLine,0,shopLine.width,0,.923,2.711);
upper.pave([[-86.061,-59.224],[-.081,-56.412],[-.081,-3.862],[-65,-3.862],
  [-86.33,-7.226]],.022,'park-grass');
upper.pave(rect(-6.415,-56.512,-1.679,-3.862),.047);
upper.pave(rect(-1.679,-56.512,.079,-3.862),.055,'warm-grey-paving');
upper.pave(rect(-8.971,-56.767,-.499,-55.621),.105,'grey-stone');
upper.walk([[-83.371,-58.65],[-83.67,-36.92],[-83.758,-7.421]],4.129,.063);
upper.walk([[-83.71,-37.718],[-50,-36.65],[-4.065,-35.31]],4.512,.069);
upper.walk([[-84.318,-8.483],[-65.247,-5.784],[-4.065,-4.083]],4.137,.074);
upper.trees([[-76.843,-42.783],[-67.112,-41.901],[-56.971,-41.888],[-45.761,-41.617],
  [-35.872,-40.772],[-24.071,-40.716],[-15.332,-40.017],[-8.738,-51.324],[-8.876,-29.681],
  [-76.518,-13.621],[-66.151,-13.247],[-55.682,-12.897],[-44.663,-11.453],
  [-35.721,-11.423],[-23.81,-10.973],[-15.848,-10.783],[-8.557,-11.961]]);
lower.pave([[-83.041,-6.281],[-64.418,-3.862],[-6.415,-3.862],[-6.415,52.868],
  [-43.152,51.633],[-43.231,55.159],[-82.437,53.747]],.021,'park-grass');
lower.walk([[-65.324,-7.536],[-63.794,20.819],[-63.79,48.956]],4.573,.061);
lower.walk([[-63.81,20.81],[-4.065,22.444]],4.024,.071);
lower.walk([[-63.79,48.81],[-4.065,50.867]],3.619,.083);
lower.trees([[-59.23,1.961],[-59.591,10.181],[-59.973,28.228],[-59.671,36.646],
  [-8.454,5.561],[-8.741,17.744],[-9.018,27.119],[-8.479,38.412],
  [-51.801,16.882],[-42.927,17.12],[-34.051,17.229],[-23.093,17.92],[-14.544,18.513],
  [-76.34,3.411],[-72.381,9.973],[-78.621,24.347],[-73.812,29.854],[-78.617,39.761],
  [-70.63,44.088],[-74.113,44.846]]);

export function flats(row:FirstRow,edge:Span) {
  const count=edge===row.inner?1:row.inner&&edge===row.north?row.count-1:row.count;
  const width=edge.width/count;
  return Array.from({length:count},(_,i)=>({x:(i+.5-count/2)*width,width,i}));
}
export function porches(row:FirstRow) {
  const edges=row.retail?[row.south]:row.inner?[row.north,row.inner]:[row.north];
  return edges.flatMap(edge=>flats(row,edge).map(unit=>({...unit,edge})));
}
export function projections(row:FirstRow) {
  return flats(row,row.south).flatMap(({x,width,i})=>
    [-1,1].map(side=>({x:x+side*.374*width,width:width*.241,i})));
}
function groundLinks(plot:FirstGround,r:FirstRow,length:number) {
  for(const {x,edge} of porches(r)){
    const d=length+(edge===r.inner?4.73:0);
    plot.pave(strip(edge,x,1.942,.014,d),.108,'fine-granite');
    plot.block(edge,x,2.238,.006,1.681,2.839,2.633);
  }
  for(const {x,width} of projections(r)){
    plot.block(r.south,x,width,.006,projectionDepth,r.eave-.041);
  }
}
export { row as firstRow, groundLinks as firstGroundLinks };
firstRows.forEach((r,i)=>groundLinks(i<2?upper:lower,r,[9.007,8.172,5.726,7.58][i]));
// The long strips under the northern doorways are parallel to the
// actual rows. Leave the westernmost clearway for Longchuan Road.
westCourt.pave([[-141.62,-63.36],[-86.061,-61.569],[-86.061,-59.224],
  [-86.33,-7.226],[-137.465,-8.826],[-141.556,-27.687]],.023,'park-grass');
westCourt.walk([[-138.57,-55.796],[-138.792,-30.531],[-136.48,-10.92]],4.026,.062);
westCourt.walk([[-138.431,-39.032],[-83.566,-37.697]],4.208,.076);
westCourt.walk([[-136.563,-10.461],[-84.318,-8.483]],4.317,.057);
westCourt.walk([[-135.145,-63.425],[-85.384,-61.264]],2.026,.094,'warm-grey-paving');
westCourt.trees([[-128.647,-43.814],[-118.593,-43.242],[-108.154,-42.706],[-98.618,-42.294],
  [-90.571,-41.895],[-134.822,-50.915],[-90.712,-13.621],[-105.536,-14.279],
  [-116.928,-14.938],[-127.735,-15.341],[-86.571,-26.248],[-136.298,-35.668]]);
groundLinks(westCourt,westRows[0],2.508);
groundLinks(westCourt,westRows[1],6.992);

gardenCourt.pave([[-134.79,-8.758],[-86.33,-7.226],[-83.041,-6.281],[-82.437,53.747],
  [-124.631,52.98],[-126.385,27.747],[-134.418,20.823]],.026,'park-grass');
gardenCourt.walk([[-135.743,-10.71],[-132.193,-5.066],[-132.074,15.65],
  [-123.27,23.08],[-122.744,47.331]],3.967,.065);
gardenCourt.walk([[-130.763,20.448],[-85.206,20.249],[-63.794,20.819]],4.376,.067);
gardenCourt.trees([[-121.368,14.578],[-110.781,15.22],[-98.694,15.735],[-88.267,16.301],
  [-80.172,16.778],[-80.763,30.285],[-81.003,4.428],[-123.13,16.89],[-114.711,44.886],
  [-105.151,45.174],[-93.729,44.991],[-84.964,44.491]]);
groundLinks(gardenCourt,gardenRows[0],7.984);
groundLinks(gardenCourt,gardenRows[1],8.666);

southCourt.pave([[-124.631,52.98],[-82.437,53.747],[-43.231,55.159],[-43.496,78.843],
  [-111.263,76.361],[-120.73,76.019]],.024,'park-grass');
southCourt.walk([[-123.531,47.331],[-100.562,47.471],[-63.79,48.81]],3.643,.079);
const backLane:Plan=[[-118.388,73.087],[-46.119,75.627]];
const southLink=segment(backLane[0],backLane[1]);
southCourt.walk([[-123.626,46.85],[-122.268,70.778],...backLane,
  [-45.084,56.01],[-50.442,49.268]],2.133,.058);
// Follow the fence side, keeping every trunk behind the same path edge.
southCourt.trees([-30.956,-20.511,-8.901,3.241,14.709,26.937].map(u=>onEdge(southLink,u,1.616)));
southCourt.trees([[-119.034,51.562],[-107.434,51.976],
  [-94.613,52.34],[-83.614,53.079],[-72.197,53.183],[-60.221,54.117],[-49.118,54.506]]);
groundLinks(southCourt,southernRows[0],9.072);

secondWest.pave([[.079,-57.684],[68.704,-58.115],[67.058,-.411],[.079,-.031]],.021,'park-grass');
secondWest.walk([[-4.065,-55.316],[22.118,-56.392],[65.491,-55.783]],2.963,.079);
secondWest.walk([[-4.065,-26.662],[21.054,-28.087],[65.966,-27.103]],3.882,.069);
secondWest.walk([[-4.065,-2.752],[65.367,-2.787],[81.631,-5.543]],3.012,.073);
secondWest.walk([[65.517,-56.228],[66.276,-27.413],[65.367,-2.787]],3.714,.061);
secondWest.trees([[5.566,-32.897],[16.947,-32.489],[28.945,-32.203],[39.518,-32.046],
  [52.834,-31.773],[60.477,-31.659],[.781,-43.388],[1.084,-37.346],[.919,-13.671],
  [7.182,-52.484],[17.797,-52.146],[9.847,-22.142],[18.706,-22.29]]);
groundLinks(secondWest,secondWestRows[0],3.561);
groundLinks(secondWest,secondWestRows[1],5.526);
// Way 833439116, immediately west of Yuannan Primary. Reserve the
// asphalt up to U = -6.415 for its west lane. The L-shaped
// west building combines GloBFP 459523, 459525, 459526 and 646064.
// Its lower terrace and the upper floors share one ground outline.
export const earlyYard:Plan=[[-111.263,76.361],[-43.496,78.843],[-43.152,51.633],
  [-6.557,52.928],[-6.745,104.416],[-98.132,124.755]];
export const earlyEast:Plan=[[-36.802,57.38],[-21.819,58.479],[-21.571,55.704],
  [-14.331,56.274],[-15.735,75.988],[-37.975,74.426]];
export const earlyWest:Plan=[[-94.694,82.264],[-84.466,82.587],[-84.506,79.199],
  [-75.586,79.581],[-75.751,83.047],[-64.597,83.327],[-64.813,87.687],[-70.006,87.553],
  [-70.218,94.961],[-76.425,94.786],[-76.439,96.455],[-79.317,96.343],[-79.659,102.718],
  [-85.226,102.514],[-85.455,105.748],[-92.364,105.453],[-91.776,91.462],[-94.948,91.415]];
export const earlyUpper:Plan=[...earlyWest.slice(0,5),[-75.918,94.806],...earlyWest.slice(9)];
export const earlyFootprints:Record<number,Plan>={
  1365674797:earlyEast.map(primaryAt),1365674798:earlyWest.map(primaryAt),
};
export const nurseryFence=[...earlyYard,earlyYard[0]].slice(1).map((p,i)=>segment(earlyYard[i],p));
export const nurserySign=segment(onEdge(nurseryFence[3],-11.911,0),onEdge(nurseryFence[3],-6.019,0));
export const openLawn:Plan=[[-42.827,79.361],[-42.451,54.019],[-6.927,54.686],[-7.046,99.703],
  [-29.761,100.653],[-47.453,102.026],[-77.478,109.162],[-79.596,91.122],[-95.066,83.57],
  [-94.067,77.63]];
export const terraceStair=rect(-72.03,95.061,-65.155,98.81);
export const curvedStair=rect(-33.112,74.879,-27.768,80.392);
kindergarten.pave(earlyYard,.029,'park-grass');
kindergarten.pave(openLawn,.06,'turquoise-court');
kindergarten.solid(terraceStair,4.71);
kindergarten.solid(curvedStair,4.67);
kindergarten.trees([[-12.277,56.945],[-10.25,76.965],[-9.718,85.657],[-10.156,95.162],
  [-16.22,101.781],[-23.566,102.623],[-30.852,105.472],[-36.821,96.66],[-42.094,105.647],
  [-49.362,107.377],[-54.986,101.001],[-61.276,111.296],[-68.855,110.472],[-77.311,115.769],
  [-82.435,110.582],[-89.565,116.145],[-97.689,109.424],[-100.711,99.824],
  [-102.848,91.826],[-105.926,83.834],[-53.358,85.919],[-50.421,89.171]]);
for(const fence of nurseryFence)kindergarten.block(fence,0,fence.width,-.099,.099,2.081);
const plots=[upper,lower,avenue,kindergarten,westCourt,gardenCourt,southCourt,secondWest];
export function yuannanOneExtras(keys:ReadonlySet<string>) {
  return plots.flatMap(g=>keys.has(g.key)?g.solids:[]);
}
export function yuannanOnePaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,keys:ReadonlySet<string>) {
  for(const {key,patches} of plots)if(keys.has(key))
    for(const {plan,top} of patches)terrain.addPaving(plan.map(primaryAt),()=>top-.65);
}

// © OpenStreetMap contributors. The city extension holds these five
// unedited fallback shells in skyline-261218. Keep their source vertices
// intact here so the full and lightweight versions remove the same faces.
export const yuannanLongchuanShells: {key:string,id:string,height:number,points:Plan}[]=[
  {key:'huabinYuannanFirstLongchuan',id:'way/1365674789',height:12,
    points:[[-6160.7,12177.5],[-6172.7,12178.8],[-6173.1,12175.3],[-6176.4,12175.7],[-6177.4,12166.1],[-6160,12164.3],[-6159,12174],[-6161,12174.3]]},
  {key:'huabinYuannanFirstLongchuan',id:'way/1365674790',height:12,
    points:[[-6150,12205.5],[-6162,12206.8],[-6162.4,12203.4],[-6165.7,12203.7],[-6166.7,12194.1],[-6149.3,12192.3],[-6148.3,12202.1],[-6150.3,12202.3]]},
  {key:'huabinYuannanFirstLongchuan',id:'way/1365674791',height:12,
    points:[[-6138,12233.4],[-6150,12234.7],[-6150.4,12231.3],[-6153.6,12231.6],[-6154.7,12222],[-6137.3,12220.2],[-6136.2,12230],[-6138.3,12230.2]]},
  {key:'huabinYuannanFirstSouthwest',id:'way/1365674792',height:12,
    points:[[-6123.9,12269.5],[-6135.9,12270.8],[-6136.3,12267.4],[-6139.6,12267.7],[-6140.6,12258.1],[-6123.2,12256.3],[-6122.2,12266.1],[-6124.2,12266.3]]},
  {key:'huabinYuannanFirstSouthwest',id:'way/1365674793',height:12,
    points:[[-6112.8,12297.4],[-6124.8,12298.7],[-6125.2,12295.2],[-6128.4,12295.6],[-6129.4,12286],[-6112,12284.2],[-6111,12294],[-6113.1,12294.2]]},
];
