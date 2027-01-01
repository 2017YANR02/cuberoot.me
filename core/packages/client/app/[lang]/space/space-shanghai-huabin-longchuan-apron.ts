import type { Plan, Point } from './space-shanghai-block';
import type { LongchuanReach } from './space-shanghai-huabin-longchuan-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Join the level shop and courtyard thresholds to the western pavement,
// retaining both ends of every dropped kerb. Heights below are world Y.
export function frontage([a,b]:Plan,grade:number,streets:LongchuanReach[]){
  const faces:[Vec3,Vec3,Vec3][]=[];
  const ends:[Vec3,Vec3][]=[];
  for(const street of streets)for(const {start,end}of street.pairs){
    const lo=Math.max(a[1],start.z),hi=Math.min(b[1],end.z);
    if(lo>=hi)continue;
    const inside=(z:number):Vec3=>[a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]),grade,z];
    const outside=(z:number):Vec3=>{
      const t=(z-start.z)/(end.z-start.z),p=start.left,q=end.left;
      return [p.edge[0]+t*(q.edge[0]-p.edge[0]),p.y+t*(q.y-p.y),z];
    };
    const l=inside(lo),r=inside(hi),u=outside(lo),v=outside(hi);
    faces.push([l,r,v],[l,v,u]);
    if(lo===a[1])ends.push([l,u]);
    if(hi===b[1])ends.push([v,r]);
  }
  return gradedSurface(faces,ends);
}

export type SlopeFace=[Vec3,Vec3,Vec3];
export function gradedSurface(faces:SlopeFace[],ends:[Vec3,Vec3][]=[]){
  return {
    pave(terrain:ShanghaiTerrain){
      for(const [[x,y,z],[p,q,r],[i,j,k]]of faces){
        const det=(p-x)*(k-z)-(i-x)*(r-z);
        if(Math.abs(det)<1e-8)continue;
        const dx=((q-y)*(k-z)-(j-y)*(r-z))/det;
        const dz=((p-x)*(j-y)-(i-x)*(q-y))/det;
        terrain.addPaving([[x,z],[p,r],[i,k]],(u,v)=>y+dx*(u-x)+dz*(v-z));
      }
    },
    build(m:Members,[ox,oz]:Point){
      const local=([x,y,z]:Vec3):Vec3=>[x-ox,y+.65,z-oz];
      const low=([x,,z]:Vec3):Vec3=>[x-ox,-.37,z-oz];
      for(const [p,q,r]of faces){
        const l=local(p),mid=local(q),hi=local(r);
        m.triangle(l,mid,hi,l[0],l[2],mid[0],mid[2],hi[0],hi[2]);
      }
      for(const [p,q]of ends)m.quad(local(p),local(q),low(q),low(p));
    },
  };
}
