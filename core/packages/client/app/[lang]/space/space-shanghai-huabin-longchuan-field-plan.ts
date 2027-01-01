import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { sharedFieldEdge } from './space-shanghai-huabin-longchuan-grey-court-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// The sports ground is visible beyond the western railings. The long
// axis matches the buildings north of it, not the centreline of the lane.
export const fieldKey='huabinLongchuanField';
export const fieldOrigin:Point=[-6435.78,11767.47];
const c=Math.cos(.316),s=Math.sin(.316);
export const fieldLocal=([u,v]:Point):Point=>[u*c+v*s,v*c-u*s];
export const fieldWorld=(p:Point):Point=>{
  const [x,z]=fieldLocal(p);
  return [x+fieldOrigin[0],z+fieldOrigin[1]];
};
export const toField=([x,z]:Point):Point=>{
  const u=x-fieldOrigin[0],v=z-fieldOrigin[1];
  return [u*c-v*s,u*s+v*c];
};
export const fieldGrade=-.676,runGrade=-.601,ballGrade=-.588;
export const fieldSouth:[Point,Point]=[[31.42,20.24],[-37.23,20.24]];
export const fieldLot:Plan=[
  [-40.87,-44.53],...sharedFieldEdge.map(toField),
  ...fieldSouth,[-40.87,6.41],
];
export const hallOutline:Plan=[
  [-37.08,-34.97],[-19.41,-35.23],[-19.4,-38.03],[5.86,-38.48],[5.9,-35.54],[27.44,-35.69],
  [27.59,-25.44],[17.83,-25.39],[17.86,-23.03],[-8.27,-22.64],[-8.19,-19.873],
  [-18.39,-19.72],[-18.39,-20.27],[-31.53,-20.04],[-31.33,-19.63],[-36.87,-19.59],
];
export const hallPitch=3.702,hallLevels=5,hallRoof=hallLevels*hallPitch+.912;
export const fieldRun:Plan=[[-34.58,-17.861],[31.58,-17.861],[31.58,18.268],[-34.58,18.268]];
function oval(){
  const points:Plan=[];
  for(const [k,[x,z]]of [[24.957,10.878],[-26.614,10.878],[-26.614,-10.878],[24.957,-10.878]].entries()){
    for(let j=0;j<=7;j++){
      const t=(k+j/7)*Math.PI/2;
      points.push([x+3.614*Math.cos(t),z+3.614*Math.sin(t)]);
    }
  }
  return points;
}
export const fieldCourts=oval();
export const baskets=[-1.711,17.876];
export const fieldTrees:Plan=[
  [-21.54,-1.808],[-37.51,8.742],[-37.868,-2.371],[-37.192,-9.732],
  [28.841,-21.931],[29.287,-30.616],[18.276,-39.831],[9.714,-40.083],
  [-2.73,-41.473],[-26.29,-39.772],[-36.044,-40.322],
];
const [tx,tz]=fieldTrees[0];
export const shadeBed:Plan=Array.from({length:24},(_,j)=>{
  const a=j*Math.PI/12;
  return [tx+1.687*Math.cos(a),tz+1.687*Math.sin(a)];
});
export const fieldRails:Plan=[
  toField(sharedFieldEdge[2]),[32.38,19.27],[-36.55,19.27],[-39.715,6.923],
  [-39.715,-43.55],[28.156,-43.55],[31.36,-27.865],toField(sharedFieldEdge[1]),
];

export function fieldPaving(t:ShanghaiTerrain){
  for(const [ring,y]of [[fieldLot,fieldGrade],[fieldRun,runGrade],[fieldCourts,ballGrade]]as const)
    t.addPaving(ring.map(fieldWorld),()=>y);
}
export function fieldLots():ShanghaiPolygon[]{
  function part(id:string,points:Plan,height:number):ShanghaiPolygon {
    return {id:fieldKey+'/'+id,kind:'building',points:[...points,points[0]].map(fieldWorld),height};
  }
  const out=[part('block',hallOutline,hallRoof+.396)];
  for(const x of baskets)for(const z of [15.429,-15.429]){
    out.push(part('basket'+out.length,[[x-.319,z-.281],[x+.319,z-.281],
      [x+.319,z+.281],[x-.319,z+.281]],3.559));
  }
  out.push(part('shade',shadeBed,5.862));
  for(const [x,z]of fieldTrees.slice(1))out.push(part('trunk'+out.length,
    [[x-.176,z-.176],[x+.176,z-.176],[x+.176,z+.176],[x-.176,z+.176]],5.26));
  for(let i=1;i<fieldRails.length;i++){
    const [x,z]=fieldRails[i-1],[u,v]=fieldRails[i],k=.096/Math.hypot(u-x,v-z);
    const a=(v-z)*k,b=(x-u)*k;
    out.push(part('edge'+i,[[x+a,z+b],[u+a,v+b],[u-a,v-b],[x-a,z-b]],i<=2?4.283:2.681));
  }
  return out;
}
