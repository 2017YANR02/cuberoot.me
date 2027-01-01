import type { Plan, Point } from './space-shanghai-block';
import { gradedSurface, type SlopeFace } from './space-shanghai-huabin-longchuan-apron';
import { luochengPanels, luochengPoint } from './space-shanghai-huabin-longchuan-luocheng-plan';
import { upperRows } from './space-shanghai-huabin-longchuan-upper-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import type { Vec3 } from './space-state';

export const arcadeKey='huabinLongchuanLuochengShops';
const at=luochengPoint;
export const arcadeOrigin=at(122.965,10.347);
export const arcadeStart=94.382,arcadeEnd=151.586,arcadeFront=10.368;
export const arcadeLength=arcadeEnd-arcadeStart;
function meeting(u:number):Point {
  const [a,b]=upperRows[1].shell,p=at(u,0),q=at(u,1);
  const cross=([x,z]:Point)=>(x-p[0])*(q[1]-p[1])-(z-p[1])*(q[0]-p[0]);
  const t=cross(a)/(cross(a)-cross(b));
  return [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
}
// Return each end behind the old masonry piers. The north wall of the
// block diverges 43 cm from the line of the kerb over this frontage.
export const arcadeShell:Plan=[
  at(arcadeStart,11.169),at(arcadeStart+.191,10.691),at(arcadeStart+.706,arcadeFront),
  at(arcadeEnd-.706,arcadeFront),at(arcadeEnd-.191,10.691),at(arcadeEnd,11.169),
  meeting(arcadeEnd),meeting(arcadeStart),
];
export const arcadeSteps=[.151,.281,.411].map((top,i)=>{
  const a=100.39+i*.189,b=121.483-i*.189,v=9.447+i*.274;
  return {top,points:[at(a,v),at(b,v),at(b,10.431),at(a,10.431)]};
});

const corner=(u:number,v:number,y:number):Vec3=>{
  const [x,z]=at(u,v);
  return [x,y,z];
};
function shopApron(){
  const faces:SlopeFace[]=[],ends:[Vec3,Vec3][]=[];
  for(const {a,b}of luochengPanels){
    const lo=a.u,hi=Math.min(b.u,216.413);
    if(lo>=hi)continue;
    const outside=(s:number)=>corner(s,6.881,a.south.y+(b.south.y-a.south.y)*(s-a.u)/(b.u-a.u));
    const l=outside(lo),r=outside(hi),p=corner(lo,7.916,-.626),q=corner(hi,7.916,-.626);
    faces.push([l,r,q],[l,q,p]);
    ends.push([p,q]);
    if(hi===216.413)ends.push([q,r]);
  }
  // The shallow recess directly in front of the shops rests between
  // the old courtyard walk and the step into the glazed bays.
  const a=corner(arcadeStart,9.174,-.626),b=corner(arcadeEnd,9.174,-.626);
  const c=corner(arcadeStart,11.734,-.626),d=corner(arcadeEnd,11.734,-.626);
  faces.push([a,b,d],[a,d,c]);
  ends.push([a,c],[c,d],[d,b]);
  return gradedSurface(faces,ends);
}
export const arcadeApron=shopApron();
export function arcadePave(t:ShanghaiTerrain) {
  arcadeApron.pave(t);
  for(const {top,points}of arcadeSteps)t.addPaving(points,()=>top-.65);
}

