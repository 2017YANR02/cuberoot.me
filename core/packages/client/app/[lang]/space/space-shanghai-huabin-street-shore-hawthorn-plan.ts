import { localFace, planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { postRing } from './space-shanghai-huabin-street-avenue-road-plan';
import { grades, registerGradedMesh, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { parkBearing, parkDatum, parkPoint } from './space-shanghai-huabin-street-shore-park-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const hawthornKey='huabinLongtengHawthorn';
export const hawthornLevel=parkDatum+.026;
const outline:Plan=[
  [-13.78,66.04],[-4.75,60.32],[.92,58.59],[1.68,60.46],[1.52,64.17],
  [2.39,66.32],[5.69,67.89],[5.71,76.26],[-9.34,76.27],[-13.78,73.25],
];
// Round the cut-ins around the two little groves on the river side.
export const hawthornMat:Plan=[];
for(let i=0;i<outline.length;i++){
  const [u,v]=outline[i],n=outline.length;
  const edge=([x,z]:Point):Point=>{
    const r=Math.min(.34,1.487/Math.hypot(x-u,z-v));
    return [(x-u)*r,(z-v)*r];
  };
  const a=edge(outline[(i+n-1)%n]),b=edge(outline[(i+1)%n]);
  for(let j=0;j<=4;j++){
    const l=((4-j)/4)**2,r=(j/4)**2;
    hawthornMat.push(parkPoint(u+a[0]*l+b[0]*r,v+a[1]*l+b[1]*r));
  }
}
export const climbingAngle=parkBearing-.432;
export const climbingFace=localFace(...parkPoint(-4.093,62.559),climbingAngle);
export const climbingWidth=3.816,climbingDepth=.772;
export const climbingLeg=climbingWidth/2+.293,climbingSplay=climbingDepth+.148;
export const landingLevel=hawthornLevel+.009;
export function climbingLanding(inset=0):Plan {
  const rim:Plan=[];
  for(let j=0;j<4;j++)for(let i=0;i<=7;i++) {
    const t=Math.PI/2*(j+i/7),r=.873-inset;
    rim.push(planPoint(climbingFace,(j===0||j===3?1:-1)*1.986+r*Math.cos(t),(j<2?1:-1)*.962+r*Math.sin(t)));
  }
  return rim;
}
export const turntable=parkPoint(.164,73.292),turntableRadius=1.204;
export const hawthornTrees:Plan=[
  [-11.814,-2.414],[-7.416,-2.071],[1.48,-2.741],[5.189,-2.467],
  [4.785,41.46],[4.884,46.782],[-12.46,61.367],[4.017,60.633],[4.534,64.885],
  [-9.879,60.573],[1.184,56.671],
];
export const hawthornSolids:ShanghaiPolygon[]=[];
function obstacle(id:string,points:Plan,height:number) {
  hawthornSolids.push({id:hawthornKey+'/'+id,kind:'building',points:[...points,points[0]],height});
}
const end=climbingLeg+.128,edge=climbingSplay+.133;
obstacle('climbing',[[end,edge],[-end,edge],[-end,-edge],[end,-edge]].map(
  ([u,v])=>planPoint(climbingFace,u,v)),1.951);
export const discRim=(radius:number):Plan=>Array.from({length:32},(_,i)=>{
  const a=i*Math.PI/16;
  return [turntable[0]+radius*Math.sin(a),turntable[1]+radius*Math.cos(a)];
});
obstacle('disc',discRim(turntableRadius),.554);
for(const [i,[u,v]] of hawthornTrees.entries())obstacle('tree/'+i,postRing(parkPoint(u,v),.224),3.51);

// The rubber surface itself curves into the mounds. The base and the
// crest both have a flat tangent. Wheel contacts follow the same facets.
const mounds=[[-10.39,68.71,1.371,.513],[-6.94,68.76,1.782,.779],[-3.79,67.11,1.229,.369]];
export function hawthornHills() {
  const hills:StreetGrade[]=[];
  for(const [x,z,r,h] of mounds){
    const corner=(i:number,j:number):GradeCorner=>{
      const f=j/7,a=i*Math.PI/12;
      return [parkPoint(x+f*r*Math.sin(a),z+f*r*Math.cos(a)),hawthornLevel+.5*h*(1+Math.cos(Math.PI*f))];
    };
    for(let i=0;i<24;i++){
      hills.push(...grades(corner(0,0),corner(i,1),corner(i+1,1)));
      for(let j=1;j<7;j++)hills.push(...grades(corner(i,j),corner(i,j+1),corner(i+1,j+1),corner(i+1,j)));
    }
  }
  return hills;
}
export function hawthornPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>) {
  terrain.addPaving(hawthornMat,()=>hawthornLevel);
  terrain.addPaving(climbingLanding(),()=>landingLevel);
  registerGradedMesh(terrain,hawthornHills());
}
