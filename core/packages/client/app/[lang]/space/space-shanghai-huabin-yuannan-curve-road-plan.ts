import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import {
  longchuanRoadY, longchuanStreets, type LongchuanReach, type LongchuanSection,
} from './space-shanghai-huabin-longchuan-plan';
import { grades, levelJoint, registerGrade } from './space-shanghai-huabin-street-grade';
import { bendWorld, curveEntry } from './space-shanghai-huabin-yuannan-curve-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Extend the street across Yuannan No. 1's opening. Retain the actual
// two roadways of 667543957 and 1270822642, including their unequal bends.
export const curveRoadKey='huabinYuannanFirstRoad';
export const curveCrossing=-11.493;
const half=1.983;
const previous=longchuanStreets.find(s=>s.key==='huabinLongchuanSouth')!.pairs.at(-1)!.end;
const left:Plan=[[-42.055,-5.957],[-27.181,-6.294],[-.075,-6.985],[68.584,-6.976],[90.183,-6.503]];
const right:Plan=[[-38.97,.894],[0,0],[68.435,0],[89.943,.514]];
export function sample(u:number,line:Plan) {
  let i=1;
  while(i<line.length-1&&u>line[i][0])i++;
  const [a,x]=line[i-1],[b,y]=line[i];
  return x+(u-a)*(y-x)/(b-a);
}
export const curveSide=-.52;
const southEnd=85.893;
const levels=(u:number,east:boolean)=>{
  const d=east?Math.max(curveCrossing-half-u,u-curveEntry.east):Math.abs(u-curveCrossing)-half;
  // The mapped access road crosses the apron at road level. Keep
  // the shallow paver cap clear of its asphalt in both render and walk.
  const apron=east&&u>curveCrossing+half&&u<=curveEntry.east?.016:0;
  return longchuanRoadY+apron+Math.max(0,Math.min(1,d/1.816,(southEnd-u)/3.168))*(curveSide-longchuanRoadY);
};
const frontage:Plan=[[-31.71,10.75],[-26.046,9.547],[-22.606,9.052],[-15.412,9.052],
  [curveCrossing-half,curveEntry.front],[71.668,curveEntry.front],[81.666,9.689]];
const kerb:Plan=[[-31.71,7.859],[-26.046,7.192],[-22.606,6.612],[curveEntry.east,6.502],
  [71.668,6.449],[81.666,6.63]];
export function curveSection(u:number):LongchuanSection {
  const x=sample(u,left),v=sample(u,right);
  const side=(east:boolean)=>{
    const d=east?v:x,dir=east?1:-1;
    const p=(w:number)=>bendWorld(u,d+dir*w);
    return {
      axis:p(0),lane:p(4.5),divider:p(4.939),
      curb:east?bendWorld(u,sample(u,kerb)):p(6.75),
      edge:east?bendWorld(u,sample(u,frontage)):p(9.864),
      y:levels(u,east),
    };
  };
  const centre=bendWorld(u,(x+v)*.5);
  return {z:centre[1],left:side(false),right:side(true),centre};
}
const stations=Array.from(new Set([
  ...left.slice(1,-1).map(a=>a[0]),...right.slice(1,-1).map(a=>a[0]),...frontage.map(a=>a[0]),
  curveCrossing-half-1.816,curveCrossing+half,curveCrossing+half+1.816,
  curveEntry.east,curveEntry.east+1.816,12.226,47.078,southEnd-3.168,southEnd,
])).sort((a,b)=>a-b);
export const curveSections=stations.map((u,i)=>({
  from:i?stations[i-1]:-34.259,to:u,start:i?curveSection(stations[i-1]):previous,end:curveSection(u),
}));

type Section=(u:number)=>LongchuanSection;
export function curveFixtures(key:string,section:Section,knots:number[]) {
  const barriers:ShanghaiPolygon[]=[];
  function lateral(s:LongchuanSection['right'],d:number):Point {
    const [x,z]=s.curb,dx=s.edge[0]-x,dz=s.edge[1]-z;
    const k=d/Math.hypot(dx,dz);
    return [x+dx*k,z+dz*k];
  }
  function barrier(points:Plan,height:number){
    barriers.push({id:key+'/'+barriers.length,kind:'building',points:[...points,points[0]],height});
  }
  function pin([x,z]:Point,r:number,h:number) {
    barrier([[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]],h);
  }
  const rails:LongchuanReach['rails']=[];
  function rail(u:number,v:number,style:'cycle'|'median'|'silver',east=true) {
    const near=(d:number)=>{
      const q=section(d);
      if(style==='median')return q.centre;
      const side=east?q.right:q.left;
      if(style==='cycle')return side.divider;
      return lateral(side,.167);
    };
    const path=[u,...knots.filter(s=>s>u+.63&&s<v-.63),v].map(near);
    rails.push({path,style,openEnd:false});
    const r=style==='silver'?.043:.129;
    const offset=(d:number)=>path.map((_,i)=>offsetPoint(path,i,d));
    barrier([...offset(-r),...offset(r).reverse()],style==='cycle'?.564:1.084);
  }

  const trees:LongchuanReach['trees']=[];
  function tree(u:number,east:boolean) {
    const q=section(u),bank=east?q.right:q.left;
    const p=lateral(bank,east?.511:.568);
    const phase=.622*p[0]+.191*p[1];
    pin(p,.172,3.452);
    trees.push({p,y:bank.y,h:7.99+1.353*Math.sin(phase),r:2.183+.37*Math.cos(phase*.628),
      turn:phase,evergreen:false});
  }
  const lamps:{p:Point;side:number}[]=[];
  function light(u:number,side:number) {
    const q=section(u);
    const p=side===1?lateral(q.right,.385):lateral(q.left,.427);
    pin(p,.121,8.036);
    lamps.push({p,side});
  }
  return {barriers,rails,trees,lamps,rail,tree,light,barrier,pin};
}

const fixtures=curveFixtures(curveRoadKey,curveSection,stations);
const {rail,tree}=fixtures;
export const {rails:curveRails,trees:curveTrees,lamps:curveLamps}=fixtures;
// The two cycle dividers break at the zebra, with an additional
// opening opposite the entrance and the last stair on the east.
for(const side of [false,true]){
  rail(-30.838,-15.086,'cycle',side);
  rail(side?6.268:-7.339,80.784,'cycle',side);
}
rail(-30.482,-15.291,'median');
rail(-7.222,80.822,'median');
for(const [a,b] of [[-31.46,-15.798],[6.529,20.822],[23.693,41.144],[43.686,51.226],[54.019,79.164]])
  rail(a,b,'silver');
for(const [a,b] of [[-31.412,-15.821],[-7.133,11.013],[13.262,48.51],[50.643,80.891]])
  rail(a,b,'silver',false);
for(const u of [-27.429,-18.922,8.072,18.567,28.381,36.933,46.169,55.615,63.707,73.096])tree(u,true);
for(const u of [-33.133,-23.59,-6.13,3.66,13.994,23.671,34.242,43.348,52.517,63.149,72.916])tree(u,false);

for(const [u,side] of [[-26.814,-1],[-15.276,1],[15.63,-1],[27.312,1],[46.089,-1],[65.397,1]])
  fixtures.light(u,side);
export function curveRoadExtras(sites:ReadonlySet<string>) {
  return sites.has(curveRoadKey)?fixtures.barriers:[];
}
export function curveRoadPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,sites:ReadonlySet<string>) {
  if(!sites.has(curveRoadKey))return;
  curveStreetPaving(terrain,curveSections);
}
export function curveStreetPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,sections:typeof curveSections) {
  for(const {start:a,end:b} of sections) {
    terrain.addPaving([a.left.curb,b.left.curb,b.right.curb,a.right.curb],()=>longchuanRoadY);
    for(const side of ['left','right'] as const) {
      const p=a[side],q=b[side];
      for(const tri of grades([p.curb,p.y],[q.curb,q.y],[q.edge,q.y],[p.edge,p.y]))
        registerGrade(terrain,tri);
    }
  }
  const last=sections[sections.length-1].end;
  terrain.addPaving(levelJoint([last.left.edge,last.right.edge]),()=>longchuanRoadY);
}
