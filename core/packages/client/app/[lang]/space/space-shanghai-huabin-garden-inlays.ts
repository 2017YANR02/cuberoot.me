import type { Plan, Point } from './space-shanghai-block';
import {
  fitnessAngle, fitnessPaving, roundApron, roundOrigin, roundPad, roundRim, roundTop,
} from './space-shanghai-huabin-garden-fitness-plan';
import { lawn, paving } from './space-shanghai-huabin-garden-paths';
import { frame } from './space-shanghai-huabin-garden-play-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';
import { between } from './space-xuhui-survey';

// The footprints are convex. Cut each row of the grid at the surveyed
// edge, then each stone within the shortened row. No joint extends into
// the grass or projects through the curve of the rubber surface.
function cut(points:Plan, axis:0|1, lo:number, hi:number) {
  for(const limit of [lo,hi]) {
    const kept:Plan=[];
    for(let i=0;i<points.length;i++) {
      const a=points[i],b=points[(i+1)%points.length];
      const da=a[axis]-limit,db=b[axis]-limit;
      if(limit===lo ? da>=0 : da<=0) kept.push(a);
      if(da*db<0) kept.push(between(a,b,da/(da-db)));
    }
    points=kept;
  }
  return points;
}

export function tileFloor(p:Plot, points:Plan, origin:Point, angle:number, top:number, pitch:number, gap:number,
  finish:(i:number,j:number)=>string) {
  const [x0,z0]=origin,c=Math.cos(angle),s=Math.sin(angle);
  const local=points.map(([x,z]):Point=>[(x-x0)*c+(z-z0)*s,(z-z0)*c-(x-x0)*s]);
  const at=frame(origin,angle);
  const toPoint=([u,v]:Point):Vec3=>{const [x,z]=at(u,v); return [x,top,z];};
  const bounds=(axis:0|1)=>{
    const coords=local.map(pt=>pt[axis]/pitch);
    return [Math.floor(Math.min(...coords)),Math.ceil(Math.max(...coords))];
  };
  const [left,right]=bounds(0),[start,end]=bounds(1);
  for(let j=start;j<end;j++) {
    const row=cut(local,1,j*pitch+gap/2,(j+1)*pitch-gap/2);
    for(let i=left;i<right;i++) {
      const tile=cut(row,0,i*pitch+gap/2,(i+1)*pitch-gap/2);
      if(tile.length<3) continue;
      const key=finish(i,j);
      const a=tile[0];
      for(let k=2;k<tile.length;k++) {
        const b=tile[k-1],d=tile[k];
        if((b[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(b[1]-a[1])<.000012) continue;
        p.tri(key,toPoint(a),toPoint(d),toPoint(b));
      }
    }
  }
}

function joints(p:Plot, points:Plan, angle:number, top:number, pitch:number, gap:number, keys:[string,string]) {
  tileFloor(p,points,roundOrigin,angle,top,pitch,gap,
    (i,j)=>keys[Math.sin(i*12.43+j*74.7+i*j*3.78)>.52?1:0]);
}

function nosing(p:Plot,line:Plan,inner:number,outer:number) {
  const pass=(d:number)=>line.map((_,i)=>offsetPoint(line,i,d));
  const a=pass(outer),b=pass(inner);
  p.strip('slate',pass((inner+outer)/2),paving+.003,inner-outer);
  for(let i=1;i<line.length;i++) {
    const pt=(edge:Plan,t:number):Vec3=>{
      const [x,z]=between(edge[i-1],edge[i],t);
      return [x,paving+.007,z];
    };
    p.quad('blue',pt(a,.013),pt(b,.013),pt(b,.987),pt(a,.987));
  }
}

// The two sites meet at the same angle and tile origin. Either may be
// loaded first, so keep the grout and cut tiles on their own slabs.
const stoneGrid=(p:Plot,outline:Plan,coat:string,keys:[string,string])=>{
  p.slab(coat,outline,lawn-.064,paving-.004);
  joints(p,outline,fitnessAngle+Math.PI/4,paving,.612,.008,keys);
};
export function galleryPaving(p:Plot) {
  p.slab('flags',[...fitnessPaving.slice(0,5),fitnessPaving[7]],paving-.178,paving);
  stoneGrid(p,fitnessPaving.slice(4),'seat',['walk','walk']);
}

export function roundPaving(p:Plot) {
  // The fine aggregate shows when looking down. The two larger tones
  // keep the surface legible in shade and do not consume any plant seeds.
  p.surface('blue','asphalt',0x384c68,.012,.921,.019);
  p.surface('rubber','road',0x5a6c83,.007,.918,.036);
  p.surface('rubber-light','road',0x607289,.007,.914,.036);
  p.surface('stone-warm','asphalt',0xd6d1c8,.052,.803,.054);
  p.surface('stone-pale','asphalt',0xdad6cf,.054,.791,.055);
  stoneGrid(p,roundApron,'stone',['stone-warm','stone-pale']);
  p.slab('blue',roundPad,paving-.016,roundTop-.004);
  joints(p,roundPad,fitnessAngle,roundTop,.798,.007,['rubber','rubber-light']);
  // A thin steel-coloured joint between the mat and stone,
  // with the dark segmented outer border visible on the oblique view.
  const circle=[...roundPad,roundPad[0]];
  p.strip('stone',circle,paving+.005,.107);
  nosing(p,roundRim,.317,.008);
  p.strip('slate',roundRim.map((_,i)=>offsetPoint(roundRim,i,.417)),paving+.004,.067);
}
