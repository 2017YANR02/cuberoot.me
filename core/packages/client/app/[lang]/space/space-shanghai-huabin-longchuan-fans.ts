import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { luochengWestRoad } from './space-shanghai-huabin-longchuan-luocheng-road';
import { baiseWestRoad, longchuanRoads } from './space-shanghai-huabin-longchuan-roads';
import { longchuanCorners } from './space-shanghai-huabin-longchuan-traffic';
type Span={a:Point;b:Point;width:number};
const leg=(r:ShanghaiRoad,k:number):Span=>({a:r.points[k],b:r.points[k+1],width:r.width});
const norm=({a,b}:Span):Point=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],h=Math.hypot(dx,dz);
  return [-dz/h,dx/h];
};
const flip=({a,b,width}:Span):Span=>({a:b,b:a,width});
const same=(p:Point,q:Point)=>p[0]===q[0]&&p[1]===q[1];
// The base mesh uses independent rectangles for each straight segment.
// Only the outside edges of a turn need a triangular return.
export function longchuanFans(roads:ShanghaiRoad[]) {
  const byId=new Map(roads.map(r=>[r.id,r]));
  const gaps:Plan[]=[],seen=new Set<string>();
  function fill(a:Span,b:Span){
    const pivot=a.b;
    if(!same(pivot,b.a))return;
    const u=norm(a),v=norm(b);
    const sign=u[0]*v[1]-u[1]*v[0];
    if(Math.abs(sign)<.00005)return;
    const d=-Math.sign(sign);
    const on=([x,z]:Point,width:number):Point=>[pivot[0]+x*d*width/2,pivot[1]+z*d*width/2];
    const p=on(u,a.width),q=on(v,b.width),key=[p,q].map(p=>p.join(',')).sort().join('/');
    if(seen.has(key))return;
    seen.add(key);
    gaps.push(sign>0?[pivot,q,p]:[pivot,p,q]);
  }
  for(const r of [...longchuanRoads,baiseWestRoad,luochengWestRoad]) {
    if(!byId.has(r.id))continue;
    for(let i=1;i<r.points.length-1;i++)fill(leg(r,i-1),leg(r,i));
  }
  for(const [left,right]of longchuanCorners) {
    const ra=byId.get(left),rb=byId.get(right);
    if(!ra||!rb)continue;
    const a=leg(ra,ra.points.length-2),b=leg(rb,0);
    for(const p of ra.oneway?[a]:[a,flip(leg(ra,0))]){
      for(const q of rb.oneway?[b]:[b,flip(leg(rb,rb.points.length-2))])fill(p,q);
    }
  }
  return gaps;
}
