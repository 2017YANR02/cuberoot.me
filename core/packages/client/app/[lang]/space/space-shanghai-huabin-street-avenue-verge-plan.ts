import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { yingtaiGrass } from './space-shanghai-huabin-homes-yt-court-plan';
import { longruiBearing } from './space-shanghai-huabin-neighbors-plan';
import { postRing } from './space-shanghai-huabin-street-avenue-road-plan';
import { avenueLimit, tailLevel, tailPoint, tailStations } from './space-shanghai-huabin-street-avenue-tail-plan';
import { grades, kerb, levelJoint, registerGrade, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { ruiLocal, ruiPoint } from './space-shanghai-huabin-street-junction-plan';
import { courtSouthEdge, shopLane } from './space-shanghai-huabin-street-longrui-aprons-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const vergeKey='huabinLongtengVerge';
export const vergeSolids:ShanghaiPolygon[]=[];
function solid(id:string,points:Plan,height:number) {
  vergeSolids.push({id:vergeKey+'/'+id,kind:'building',points:[...points,points[0]],height});
}
// Intersecting the rays to both corners from the southbound run puts
// the near corner at -4578.2, 12615.35. The rest crosses the 31.14° cut.
export const endShop={west:213.93,east:223.3,north:216.35,top:8.23};
const {west,east,north,top}=endShop;
const south=(u:number)=>(avenueLimit-ruiPoint(u,0)[1])/Math.cos(longruiBearing);
export const endFront=south(east)-north;
export const endPlan=(e=0):Plan=>[
  ruiPoint(west-e,north-e),ruiPoint(east+e,north-e),
  ruiPoint(east+e,south(east+e)),ruiPoint(west-e,south(west-e)),
];
solid('shop',endPlan(.094),top+.73);

const [a,b]=yingtaiGrass.slice(8,10).map(ruiLocal);
const inner=(v:number)=>a[0]+(b[0]-a[0])*(v-a[1])/(b[1]-a[1]);
export const frameStart=a[1]+.21,frameEnd=north-.253;
export const fencePoint=(v:number,d=0)=>ruiPoint(inner(v)+.249+d,v);
solid('ironwork',[fencePoint(a[1],-.216),fencePoint(north,-.216),fencePoint(north,.216),fencePoint(a[1],.216)],2.64);
export const vergeTrees=[103.14,114.29,124.78,136.67,149.38,161.07,173.28,184.44,191.96,205.78,211.32]
  .map((v,i)=>fencePoint(v,.943+.27*Math.sin(i*2.23)));
for(const [i,p] of vergeTrees.entries())solid('tree/'+i,postRing(p,.169),2.31);

// These two boundaries have slightly different directions. Keep the
// same vertices as the cycle-side pavement and the shop apron to the north.
const back=(z:number,d=0):Point=>[tailPoint(-1,z,'back')[0]-d,z];
const depth=(z:number,d=0)=>ruiLocal(back(z,d))[1];
function at(v:number,d=0) {
  let z=ruiPoint(227,v)[1];
  for(let j=0;j<5;j++)z+=(v-depth(z,d))*.966;
  return back(z,d);
}
export const vergeLawn:StreetGrade[]=[],endStairs:StreetGrade[]=[],endRisers:StreetGrade[]=[];
const row=(edge:Point):GradeCorner[]=>{
  const [u,v]=ruiLocal(edge);
  return [[ruiPoint(inner(v),v),-.73],[ruiPoint(u-2.54,v),shopLane],[edge,shopLane]];
};
const lawn=[courtSouthEdge,...tailStations.slice(1).filter(z=>depth(z)<north).map(z=>row(back(z))),row(at(north))];
for(let i=1;i<lawn.length;i++){
  const r=lawn[i-1],s=lawn[i];
  for(let j=0;j<2;j++)vergeLawn.push(...grades(r[j],s[j],s[j+1],r[j+1]));
}
const grassJoint=levelJoint(lawn.map(r=>r[2][0]));
export function vergeStone(v:number) {
  const [u]=ruiLocal(at(v));
  return ruiPoint(u-1.93+.131*Math.sin(v*.168),v);
}

// The three open treads follow the paving down at the southern crop.
// Continue the shop platform all the way to the wall, not over the walk.
const frontAt=(z:number):Point=>ruiPoint(east,(z-ruiPoint(east,0)[1])/Math.cos(longruiBearing));
for(let j=0;j<3;j++){
  const corner=(edge:number,z?:number):GradeCorner=>{
    const d=.379*edge;
    const p=edge===3?(z===undefined?ruiPoint(east,north):frontAt(z)):(z===undefined?at(north,d):back(z,d));
    return [p,tailLevel(p[1],shopLane)+.131*(j+1)];
  };
  const cuts=[undefined,...tailStations.filter(z=>z>corner(j+1)[0][1])];
  for(let k=1;k<cuts.length;k++){
    const a=corner(j,cuts[k-1]),b=corner(j,cuts[k]);
    const c=corner(j+1,cuts[k]),d=corner(j+1,cuts[k-1]);
    endStairs.push(...grades(a,b,c,d));
    kerb(endRisers,-.822,a,b,true);
    if(k===1)kerb(endRisers,-.822,d,a,true);
    if(k===cuts.length-1)kerb(endRisers,-.822,b,c,true);
  }
}

export function vergePaving(t:Pick<ShanghaiTerrain,'addPaving'>) {
  for(const face of [...vergeLawn,...endStairs])registerGrade(t,face);
  t.addPaving(grassJoint,()=>shopLane);
}
