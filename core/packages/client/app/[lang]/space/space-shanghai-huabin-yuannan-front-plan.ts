import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { avenueAt } from './space-shanghai-huabin-yuannan-lane-plan';
import {
  courtRows, innerRows, secondRows, streetRows, thirdRows, yuannanBlocks, yuannanDoorLanes, type YuannanRow,
} from './space-shanghai-huabin-yuannan-plan';
import { yuannanAt } from './space-shanghai-huabin-yuannan-towers-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// The original district keeps all three shells and their exact collision
// rings. This layer only owns the objects projecting beyond those shells.
const yard = yuannanBlocks.find(b=>b.rows.includes(streetRows[0]))!;
export const yuannanFrontKey = 'huabinYuannanFront';
export const frontAnchor: Point = [-5697,12106];
export const frontRequires = yard.requires;
export const porchBase = .109, canopyLo = 2.433, canopyHi = 2.616;
// The upper storeys step toward the road. Trace the short walk along
// those setbacks, keeping the narrowest passage free behind the wall.
export const frontPaths:{points:Plan;top:number}[]=[];
function path(line:Plan,width:number) {
  const edge=(s:number) => line.map((_,i)=>yuannanAt(offsetPoint(line,i,width*s*.5)));
  frontPaths.push({points:[...edge(-1),...edge(1).reverse()],top:.079+frontPaths.length*.003});
}
path([[153.07,11.995],[158.68,11.995],[159.93,12.51],[159.94,16.211],[160.81,17.607]],.732);
path([[160.44,17.612],[174.37,17.673],[175.63,16.45],[175.63,14.381],
  [177.014,13.246],[192.06,13.336]],1.674);
path([[191.6,13.336],[193.32,12.187],[193.91,10.611],[195.204,9.768],
  [212.91,9.903],[214.37,11.445],[217.19,11.796]],.999);
path([[217.14,12.394],[244.71,12.581],[247.57,15.61],[281.97,15.938]],1.861);
path([[282.31,12.455],[321.473,12.094],[323.87,15.041],[324.041,36.436]],1.85);


function place(origin:Point,angle:number) {
  const c=Math.cos(angle),s=Math.sin(angle);
  return (x:number,z:number):Point=>[origin[0]+x*c-z*s,origin[1]+z*c+x*s];
}
function rect(at:ReturnType<typeof place>,x:number,width:number,depth:number):Plan {
  return [at(x-width/2,0),at(x+width/2,0),at(x+width/2,depth),at(x-width/2,depth)];
}
function linkToLane(a:Point,row:YuannanRow) {
  // The short southern house faces a garden. Turn in front of its
  // west end to reach the lane rather than cutting across the corner.
  if(row.record===646045){
    const at=place(row.sections[0],row.angle);
    const line=[a,at(-2.76,-8.26),at(-12.17,-8.17),at(-17.82,-6.62)];
    const edge=(d:number)=>line.map((_,i)=>offsetPoint(line,i,d));
    return [...edge(-.787),...edge(.787).reverse()];
  }
  const lane=yuannanDoorLanes.get(row);
  if(!lane)return;
  const [x,z]=a;
  let angle=0,distance=Infinity;
  for(let j=1;j<lane.points.length;j++) {
    const [u,v]=lane.points[j-1],dx=lane.points[j][0]-u,dz=lane.points[j][1]-v;
    const t=Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)));
    const p=u+t*dx,q=v+t*dz,d=Math.hypot(p-x,q-z);
    if(d<distance){distance=d;angle=Math.atan2(q-z,p-x);}
  }
  const length=Math.max(.25,distance-.5*lane.width+.296);
  return rect(place(a,angle-Math.PI/2),0,1.574,length);
}
// Keep the lower-cost shells in their original blocks. Only register
// doors and the projecting bays when both layers are active.
function frontage(key:string,rows:YuannanRow[]) {
  const solids:ShanghaiPolygon[]=[],walks:Plan[]=[];
  const paths:{points:Plan;top:number}[]=[];
  function solid(points:Plan,height:number,minHeight=0) {
    solids.push({kind:'building',id:key+'/'+solids.length,height,minHeight,points:[...points,points[0]]});
  }

  const sections = rows.flatMap(row=>row.sections.map((point,section)=>{
    const basis=place(point,row.angle);
    // The two parallel clay-tile roofs east of the bend have matching
    // notches. Keep three entrances on both even though one is 1 m shorter.
    const main=row.profile?.south.find(s=>s.v===row.depth/2);
    const entrances=row.profile?.north.filter(s=>s.door);
    const width=main?.width??row.length;
    const count=entrances?.length??(row.record===645858?3:Math.max(1,Math.round(width/15)));
    const bay=width/count, step=(row.eave-.51)/row.floors;
    const north=basis(0,-row.depth*.5), south=basis(main?.mid??0,row.depth*.5);
    const rear=place(south,row.angle);
    const notch=row.record===646110 && section===2;
    const units=Array.from({length:count},(_,i)=>{
      const x=(i+.5)*bay-width*.5;
      const recess=entrances?.[i];
      const entry=basis(recess?.mid??x,recess?.v??-row.depth/2);
      const front=place(entry,row.angle+Math.PI);
      const canopy={width:Math.min(3.487,bay*.278,(recess?.width??4)-.155),depth:notch?.87:1.183};
      // The paving must leave a recessed stair perpendicular to the
      // wall before turning towards its driveway.
      const baseDepth=notch?1.111:Math.max(1.803,(recess?.v??-row.depth/2)+row.depth/2+.273);
      walks.push(rect(front,0,Math.min(canopy.width+.259,recess?.width??4),baseDepth));
      const connector=linkToLane(front(0,baseDepth-.107),row);
      if(connector)paths.push({points:connector,top:.086});
      solid(rect(front,0,canopy.width,canopy.depth),canopyHi,canopyLo);
      const balconies=[-1,1].map(s=>{
        const u=x+s*bay*.264, w=Math.min(3.69,bay*.297);
        const d=section%2===0?.844:.742;
        solid(rect(rear,u,w,d),row.eave-.147);
        return {x:u,width:w,depth:d};
      });
      return {x,entry,recess,canopy,balconies,seed:(row.record*7+13*section+31*i)%177};
    });
    const hoods=row.record===646110&&section<2?[-4.086,4.086].map(x=>{
      const depth=section===0?1.344:1.098, width=4.63;
      solid(rect(place(north,row.angle+Math.PI),x,width,depth),4.221,3.355);
      return {x,depth,width};
    }):[];
    return {row,section,width,bay,step,north,south,units,hoods,courtyard:yuannanDoorLanes.has(row)};
  }));
  const owner=yuannanBlocks.find(b=>rows.every(row=>b.rows.includes(row)))!.key;
  return {key,sections,walks,solids,owner,paths};
}
const street=frontage(yuannanFrontKey,streetRows);
export const frontWalks=street.walks,frontSections=street.sections;
export type FrontSection=typeof frontSections[number];
const inner=frontage('huabinYuannanInner',innerRows);
const lanes:{points:Plan;top:number}[]=[];
function lane(line:Plan,width:number) {
  const edge=(s:number)=>line.map((_,i)=>avenueAt(offsetPoint(line,i,width*s*.5)));
  lanes.push({points:[...edge(-1),...edge(1).reverse()],top:.071+lanes.length*.003});
}
lane([[-140.87,-38.78],[-135.127,-44.22],[-131.221,-48],[-130.373,-55.4],
  [-127.456,-57.271],[-117.236,-56.541],[-104.923,-56.872],[-85.556,-57.194],
  [-80.511,-56.94],[-78.723,-54.583]],3.21);
lane([[-130.373,-55.4],[-128.992,-62.18],[-126.41,-66.66],[-124.28,-71.82],
  [-123.81,-79.38],[-121.91,-82.417],[-118.17,-82.159],[-65.64,-81.254],
  [-62.321,-79.557],[-61.967,-66.283],[-62.618,-64.51],[-64.07,-62.74]],2.637);
export const residentialFronts=[
  {...street,anchor:frontAnchor,requires:frontRequires,paths:frontPaths},
  {...inner,anchor:avenueAt([-103,-62]),requires:[1203106017,1203106018],paths:lanes},
  {...frontage('huabinYuannanSecond',secondRows),anchor:[-5697,12134] as Point,requires:frontRequires},
  {...frontage('huabinYuannanThird',thirdRows),anchor:[-5704,12179] as Point,requires:frontRequires},
  {...frontage('huabinYuannanCourts',courtRows),anchor:[-5705,12251] as Point,requires:frontRequires},
];
export const detailedYuannanRows=new Set(residentialFronts.flatMap(d=>d.sections.map(s=>s.row)));
type Detail=typeof residentialFronts[number];
const active=(keys:ReadonlySet<string>,d:Detail)=>keys.has(d.owner)&&keys.has(d.key);

export function yuannanFrontExtras(keys:ReadonlySet<string>) {
  return residentialFronts.flatMap(d=>active(keys,d)?d.solids:[]);
}
export function yuannanFrontPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,keys:ReadonlySet<string>) {
  for(const d of residentialFronts)if(active(keys,d)) {
    for(const walk of d.walks)terrain.addPaving(walk,()=>porchBase-.65);
    for(const {points,top} of d.paths)terrain.addPaving(points,()=>top-.65);
  }
}
