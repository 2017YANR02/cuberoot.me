import type { Plan, Point } from './space-shanghai-block';
import { pedestrianWidth } from './space-shanghai-bridge-roam';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { land, lawn, paving } from './space-shanghai-huabin-garden-paths';
import { grades, kerb, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { huabinRiverWest, longwuPoint } from './space-shanghai-huabin-street-longwu-plan';
import { huabinBusStop, huabinLane, huabinStreetPoint, huabinWalkWest } from './space-shanghai-huabin-street-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { between, pathDistance } from './space-xuhui-survey';

// As seen from the north quay the opening stops at the outer edge of the
// Longwu bridge. The cycle track and the eastern deck sit below the water
// datum in this survey, so keep the water out of both traffic envelopes.
export const bridgeSill: Plan = [
  longwuPoint(-1,12177.82,7.64),longwuPoint(-1,12154.56,7.64),
];
export const northQuay: Plan = [
  [-5155.6,12197.4],[-5144,12178.7],[-5129.3,12163.4],[-5114.3,12154.2],
  [-5102.1,12151],[-5077.8,12153.4],longwuPoint(-1,12153.9,7.64),
];

// Way 545850449 bends at the southern abutment. Both the handrail
// and the grass bank meet the last section of its riverside shoulder.
const towpathEnd: Plan=[[-5068.4,12174.5],[-5059.7,12178.9]];
export const bankEnd=(d:number)=>offsetPoint(towpathEnd,1,d);
const [toe,head,turn,last,edge]=huabinRiverWest;
export const bankLanding:Plan=[
  bankEnd(-1.12),bankEnd(0),between(bankEnd(0),toe,-1.04),
];
const foot=huabinBusStop.walkLevel-.65,lip=huabinLane.tip-.65;
const corner=land[land.length-1];
// Fractions locate the shoulder's two intersections with the sloping
// paving edge and the lawn. Keep the upstand below the pedestrian route.
const start:GradeCorner=[between(toe,head,.35145),lip+.35145*(foot-lip)-.014];
const top:GradeCorner=[head,foot-.014],bend:GradeCorner=[turn,foot-.014];
const seat:GradeCorner=[bankEnd(2.47),lawn+.016];
const shoulder:GradeCorner=[bankEnd(8.51),lawn+.016];
const inset:GradeCorner=[between(land[0],corner,.06431),lawn+.016];
const middle:GradeCorner=[between(land[0],corner,.397),lawn];
export const bankSlopes=[
  ...grades(start,top,seat),
  ...grades(top,shoulder,seat),
  ...grades(top,bend,middle,shoulder),
  ...grades(shoulder,middle,inset),
  ...grades(bend,[last,-.563],[edge,-.563],[corner,lawn],middle),
];
export const bankUpstand:StreetGrade[]=[];
kerb(bankUpstand,lawn+.016,start,seat,true);

// Retain the original street extraction seam. The Pingfu bridge group
// continues both banks from this cut using the full survey of 545850449.
export const southLimit=12623.37;
export const quayStart:Plan=[[-5259.5,12599],[-5248.1,12584.2]];
export const quayBend:Plan=[[-5241.5,12571.7],[-5236.3,12552],[-5236.4,12534]];
export const quayGuide:Plan=[
  ...quayStart,...quayBend,[-5239.1,12502],[-5243.3,12464.5],[-5249.2,12409.7],
  [-5248.6,12382.1],[-5245.2,12362.8],[-5237.6,12345.9],[-5214.2,12312.5],
  [-5194.7,12283],[-5178,12247],...northQuay,
];

// The old bank and its collision profile share one set of offsets.
// Retain the same planting order through every bend. There is a grass
// tuft at each station, including the stations with no tree.
const bankRow=(d:number)=>quayGuide.map((_,i)=>offsetPoint(quayGuide,i,-d));
export function canalSection(row:(inland:number)=>Plan) {
  const band=(a:number,b:number)=>[...row(a),...row(b).reverse()];
  const lawn={points:band(.16,3.4),bottom:-1.09,level:-.713};
  const body={points:band(-.21,.22),bottom:-1.15,level:-.36};
  const cap={points:band(-.27,.28),bottom:body.level,level:-.245};
  // Keep the 32 cm walker on the 55 cm base even at the mitre. A grip
  // that extends beyond the base would block a vault just above the water.
  const rail={path:row(.005),bottom:body.bottom,top:cap.level,width:.20};
  return {lawn,body,cap,rail};
}
const canal=canalSection(bankRow);
export const canalCourses=[
  {key:'lawn',...canal.lawn},{key:'stone',...canal.body},{key:'cap',...canal.cap},
];
export function canalPaving(terrain:Pick<ShanghaiTerrain,'addPaving'|'addLowRails'>,section=canal) {
  const {lawn,cap,rail}=section;
  terrain.addPaving(lawn.points,()=>lawn.level);
  // Only the handhold needs support under the coping. A strip outside
  // its radius would let a swimmer stand on the river side of the wall.
  const radius=(rail.width+pedestrianWidth)*.5;
  terrain.addPaving(cap.points,(x,z)=>pathDistance(x,z,rail.path)<=radius+1e-8 ? lawn.level : -Infinity);
  terrain.addLowRails([rail]);
}
function canalStations() {
  const trees=bankRow(2.05),grasses=bankRow(.78);
  const stations:{grass:Point;tree?:Point}[]=[];
  for(let i=1;i<quayGuide.length;i++) {
    const [x,z]=quayGuide[i-1],[u,v]=quayGuide[i];
    const n=Math.max(1,Math.round(Math.hypot(u-x,v-z)/3.8));
    for(let j=0;j<n;j++) {
      const t=(j+.4)/n,k=stations.length;
      const grass=between(grasses[i-1],grasses[i],t);
      const tree=k%2 || k%13===3 ? undefined : between(trees[i-1],trees[i],t);
      stations.push({grass,tree});
    }
  }
  return stations;
}
export const canalPlanting=canalStations();
export const quayReturn:Plan=[[-5268.77,12606.14],[-5278.32,12613.21],[-5293.64,southLimit]];
export const southCut=(a:Point,b:Point)=>between(a,b,(southLimit-a[1])/(b[1]-a[1]));

export function riverWalk(roads: ShanghaiRoad[],includeSouth=false): Plan {
  const points = roads.find(r => r.id === 545850449)?.points ?? [];
  const first = points.findIndex(([x,z]) => Math.hypot(x + 5228.6, z - 12607.9) < .5);
  const last = points.findIndex(([x,z]) => Math.hypot(x + 5059.7, z - 12178.9) < .5);
  if(first<0 || last<=first) return [];
  const south=first>0 && Math.hypot(points[first-1][0]+5240.6,points[first-1][1]-12617.3)<.5;
  if(includeSouth && south) {
    const previous=points[first-1];
    return [southCut(previous,[-5259.6,12628.2]),...points.slice(first-1,last+1)];
  }
  return points.slice(first,last+1);
}

// The OSM footway has a broad, level road shoulder. Outside its paving
// the surveyed walk drops to the narrow garden verge and stone edging.
export const bankAxis=2.4;
export const bankPavingLevel=-.632;
const waterfrontAxis=-1.35;
export const waterfrontStone={bottom:-1.25,level:-.415,top:.6095,width:.263};
// The path crosses the map edge diagonally. Clip each side separately,
// as the wide verge reaches the boundary one bend before the stonework.
export function bankEdge(shore:Plan,d:number) {
  const row=shore.map((_,i)=>offsetPoint(shore,i,d));
  if (shore.length>=3 && Math.abs(shore[0][1]-southLimit)<.01) {
    if(row[1][1]>=southLimit) row.shift();
    row[0]=southCut(row[0],row[1]);
  }
  return row;
}
export const waterfrontPath=(shore:Plan)=>bankEdge(shore,waterfrontAxis);

// Meet both tips of the existing street walk. The lane tapers between
// them and ends at the towpath, with a short paved return on each side.
function streetLanding(walk:Plan,shore:Plan) {
  const [a,b]=walk,d=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const c=(b[0]-a[0])/d,s=(b[1]-a[1])/d;
  const at=(u:number,v:number):Point=>[a[0]+u*c-v*s,a[1]+u*s+v*c];
  const tip=(side:number)=>[
    huabinStreetPoint(huabinLane.west,huabinLane.half*side),
    ...huabinWalkWest.map(([u,v])=>huabinStreetPoint(u,v*side)),
  ];
  const [n0,n1,n2,n3]=tip(-1),[s0,s1,s2,s3]=tip(1);
  // The southern branch turns before reaching the street corner. Its
  // mitred edge is also the end of the asphalt and the start of the walk.
  const extra=shore.length-walk.length;
  const tail=(t:number,d:number)=>between(offsetPoint(shore,extra,d),offsetPoint(shore,extra-1,d),t);
  const north=at(3.338,1.174),south=extra?tail(0,1.174):at(.024,1.174);
  const lower=extra?[tail(.193,2.434),tail(.207,1.174)]:[at(-2.377,1.928),at(-1.79,1.091)];
  const strip=(key:string,points:Plan,level=lip)=>({key,points,bottom:-.78,level});
  const joint=(a:Point,b:Point,c:Point,d:Point)=>strip('seat',
    [a,b,between(b,c,.017),between(a,d,.017)],lip+.006);
  const upper=at(6.463,1.174),corner=at(-.822,4.776);
  return [
    strip('asphalt',[north,n2,n1,n0,s0,s1,s2,south]),
    strip('flags',[north,n2,n3,upper]),
    strip('flags',[south,s2,s3,corner,...lower]),
    joint(n2,n3,upper,north),joint(s2,s3,corner,south),
  ];
}

// Carry the spacing through the bends, keeping the seat platforms behind
// the full width of the walk. Their base remains when the furniture fades.
export function bankFurniture(walk:Plan) {
  const stations:{lamp:Point;bench?:{centre:Point;yaw:number;points:Plan}}[]=[];
  const lengths=walk.slice(1).map(([x,z],i)=>Math.hypot(x-walk[i][0],z-walk[i][1]));
  const total=lengths.reduce((n,d)=>n+d,0);
  if(!total) return stations;
  const spacing=total/Math.ceil(total/31);
  let next=spacing*.47;
  for(const [i,d] of lengths.entries()) {
    const [x,z]=walk[i],[u,v]=walk[i+1],yaw=Math.atan2(v-z,u-x);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    while(next<d) {
      const run=Math.min(d-1.84,Math.max(3.84,next));
      const at=(a:number,b:number):Point=>[x+(run+a)*c-b*s,z+(run+a)*s+b*c];
      const lamp=at(0,1.81);
      if(stations.length%2===0) {
        const centre=at(-1.871,1.63);
        const points=[at(-3.211,1.11),at(-.531,1.11),at(-.531,2.15),at(-3.211,2.15)];
        stations.push({lamp,bench:{centre,yaw,points}});
      } else stations.push({lamp});
      next+=spacing;
    }
    next-=d;
  }
  return stations;
}

export function gardenBank(walk:Plan,shore:Plan) {
  const edge=(d:number)=>bankEdge(shore,d);
  const band=(a:number,b:number)=>[...edge(a),...edge(b).reverse()];
  const base=(d:number)=>{
    const pts=walk.map((_,i)=>offsetPoint(walk,i,d));
    pts[0]=between(pts[0],pts[1],.287);
    return pts;
  };
  return [
    ...streetLanding(walk,shore),
    // Continue the stone under the entire collision radius of the rail.
    // A vault clears the cap before the feet enter mapped open water.
    {key:'seat',points:band(waterfrontAxis-.321,-1.13),bottom:waterfrontStone.bottom,level:waterfrontStone.level},
    {key:'flags',points:band(-1.019,1.019),bottom:-.812,level:bankPavingLevel},
    {key:'shoulder',points:band(.98,8.51),bottom:-.984,level:lawn+.016},
    {key:'seat',points:[...base(bankAxis-.08),...base(bankAxis+.08).reverse()],bottom:-.84,level:lawn+.163},
    {key:'curb',points:band(-1.132,-.93),bottom:-.762,level:bankPavingLevel+.004},
    {key:'curb',points:band(.93,1.19),bottom:-.762,level:bankPavingLevel+.004},
    ...bankFurniture(walk).flatMap(({bench})=>bench
      ?[{key:'curb',points:bench.points,bottom:paving-.1265,level:paving+.0005}]:[]),
  ];
}

export function huabinGardenShorePaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,roads:ShanghaiRoad[]) {
  const walk=riverWalk(roads);
  if(!walk.length) return;
  for(const {points,level} of gardenBank(walk,riverWalk(roads,true))) terrain.addPaving(points,()=>level);
}

export const huabinGardenRailsKey='huabinGardenRails';
export type HuabinGardenRail={path:Plan;bottom:number;top:number;width:number};

// This guard belongs to the waterside stonework in huabinGardenLandscape.
// It stays in place when the separate garden fence is out of view.
export function huabinWaterfrontRails(roads:ShanghaiRoad[]):HuabinGardenRail[] {
  const shore=riverWalk(roads,true);
  const {top,bottom,width}=waterfrontStone;
  return shore.length ? [{path:waterfrontPath(shore),top,bottom,width}] : [];
}

export function huabinGardenRails(roads:ShanghaiRoad[]):HuabinGardenRail[] {
  const walk=riverWalk(roads);
  if(!walk.length) return [];
  const axis=walk.map((_,i)=>offsetPoint(walk,i,bankAxis));
  // Distances from the south end of way 545850449. Keep the approaches
  // open at the bridges and where the tree cover hides the continuation.
  const intervals=[[66.18,107.42],[143.75,345.18]];
  const rows:HuabinGardenRail[]=[];
  for(const [start,end] of intervals) {
    const path:Plan=[];
    let station=0;
    for(let i=1;i<walk.length;i++) {
      const [x,z]=walk[i-1],d=Math.hypot(walk[i][0]-x,walk[i][1]-z);
      if(station<end && station+d>start && d>0) {
        const point=(s:number)=>between(axis[i-1],axis[i],(s-station)/d);
        if(!path.length) path.push(point(Math.max(start,station)));
        path.push(point(Math.min(end,station+d)));
      }
      station+=d;
    }
    if(path.length>1) rows.push({path,bottom:bankPavingLevel,top:.49,width:.324});
  }
  return rows;
}
