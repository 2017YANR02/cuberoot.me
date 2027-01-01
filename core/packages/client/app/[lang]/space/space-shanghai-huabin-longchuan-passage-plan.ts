import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { gradedSurface, type SlopeFace } from './space-shanghai-huabin-longchuan-apron';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import type { Vec3 } from './space-state';

// A short level branch ends at the sports ground. It is not a through
// traffic route. The first cross section shares the exact western kerb.
export const passageKey='huabinLongchuanPassage';
export const passageOrigin:Point=[-6328,11754];
const centre=11729.91,r=3.06,w=4.84;
// The branch meets the main road obliquely. Drop the north lip a
// little earlier to keep the entering wheels clear of the rising kerb.
export const passageMouth=[centre-w,centre-r-.731,centre+r,centre+w];
export function passageRise(z:number){
  const [a,b,c,d]=passageMouth;
  return Math.min(1,Math.max(0,(b-z)/(b-a),(z-c)/(d-c)));
}
export const vergeGrade=-.674;
export const along=(s:number,d:number):Point=>[-6255.123-s,centre+.338*s+d];
const end=143.246;
export const passageNorth=along(89.257,-w);
export const passageWest=along(end,-w);
const close=along(end,w);
// The box sides are normal to the branch, whose stations are eastings.
export const passageBoxes:Plan[]=[9.4,14.7,19.61,24.85,29.92,35.81,42.6,50.82].map(s=>{
  const [x,z]=along(s,-4.468),c=1/Math.hypot(.338,1);
  const point=(u:number,v:number):Point=>[x+c*(u+.338*v),z+c*(v-.338*u)];
  return [point(.614,-.261),point(-.614,-.261),point(-.614,.261),point(.614,.261)];
});
export const passageTreeLine=[6.71,14.54,21.33,28.81,37.27,43.13,54.72,69.31,83.19,
  92.47,102.9,119.19,125.24,134.84,140.72].map((s,i)=>along(s,6.738+.461*Math.sin(37*i)));
export const passageHedge=[13.73,24.62,32.73,37.38,66.12,79.51,90.11,131.77,138.39]
  .map((s,i)=>along(s,s>30&&s<40?-11.66:-6.99-.47*Math.cos(i)));

export function passageLots():ShanghaiPolygon[]{
  const lot=(id:string,points:Plan,height:number):ShanghaiPolygon=>({
    id:passageKey+'/'+id,kind:'building',points:[...points,points[0]],height,
  });
  return [
    ...passageBoxes.map((p,i)=>lot('planter'+i,p,.595)),
    ...[...passageTreeLine,...passageHedge].map(([x,z],i)=>lot('trunk'+i,
      [[x-.143,z-.143],[x+.143,z-.143],[x+.143,z+.143],[x-.143,z+.143]],4.239)),
  ];
}

export function passage(outer:(z:number)=>{edge:Point;y:number},grade:number){
  const verge=grade+.12;
  const point=(s:number,d:number,y:number):Vec3=>{
    if(!s){
      const {edge:[x,z],y:h}=outer(d===-r?passageMouth[1]:centre+d);
      return [x,h,z];
    }
    const [x,z]=along(s,d);
    return [x,y,z];
  };
  const section=(s:number)=>{
    const finish=Math.min(1,(end-s)/3.68);
    const kerb=grade+.12*Math.min(finish,Math.max(0,(s-1.15)/2.657));
    return [point(s,-w,grade+.12*finish),point(s,-r,kerb),point(s,-r,grade),
      point(s,r,grade),point(s,r,kerb),point(s,w,grade+.12*finish)];
  };
  const rows=[0,1.15,3.807,18,44,87,116,end-3.68,end].map(section);
  const walks:SlopeFace[]=[],road:SlopeFace[]=[],edges:SlopeFace[]=[];
  const down=([x,,z]:Vec3):Vec3=>[x,-1.02,z];
  for(let i=1;i<rows.length;i++){
    const p=rows[i-1],q=rows[i];
    for(const j of [0,2,4]){
      (j===2?road:walks).push([p[j],q[j],q[j+1]],[p[j],q[j+1],p[j+1]]);
    }
    for(const j of [1,3]){
      if(q[j][1]!==q[j+1][1])edges.push([p[j],q[j],q[j+1]]);
      if(p[j][1]!==p[j+1][1])edges.push([p[j],q[j+1],p[j+1]]);
    }
    edges.push([p[0],down(p[0]),down(q[0])],[p[0],down(q[0]),q[0]],
      [p[5],q[5],down(q[5])],[p[5],down(q[5]),down(p[5])]);
  }
  const final=rows[rows.length-1];
  for(const j of [0,2,4]){
    const p=final[j],q=final[j+1];
    edges.push([p,down(p),down(q)],[p,down(q),q]);
  }
  const street=gradedSurface(road),sidewalk=gradedSurface(walks);
  const south:Plan=[outer(centre+w).edge,along(1.15,w),close,[-6398.62,11787.4],[-6255.58,11739.5]];
  return {street,sidewalk,edges,south,verge,
    pave(t:ShanghaiTerrain){
      street.pave(t);
      sidewalk.pave(t);
      t.addPaving(south,()=>vergeGrade);
    },
  };
}
