import type { block, Point } from './space-shanghai-block';
import { front, length } from './space-shanghai-block';
import type { Lift } from './space-shanghai-loft';
import { up } from './space-shanghai-tower-layout';
import { outside } from './space-shanghai-residential';
import type { NorthPalette } from './space-shanghai-north-surfaces';

// Cylindrical entrances on the T-shaped hotel and the four axial
// approaches to TwinStar. The wings rotate about a common shaft.
export function revolvingDoor(site:ReturnType<typeof block>,m:NorthPalette,p:Lift,sequence:number) {
  const [lo,hi]=p.y;
  const bronze=p.id.startsWith('kh-');
  const posts=m.hardware(bronze?0x836a4e:0xabb6b9),seal=m.hardware(0x303843);
  const glow=m.hardware(0xffdaa4,'lit');
  const glass=m.hardware(0x89a9b6,'clear');
  const pts=p.base,n=pts.length;
  const x=pts.reduce((v,a)=>v+a[0],0)/n,z=pts.reduce((v,a)=>v+a[1],0)/n;
  const radius=length([x,z],pts[0]),head=hi-.344;
  const angle=bronze?1.03:1.38;
  const pivot:Point=[x,z];
  site.g.extrude({points:pts},lo,.044,seal.material);
  site.g.extrude({points:pts},head,hi-head,posts.material);
  // Two stationary curved glass side panels leave opposing doorways.
  for(let i=0;i<n;i++){
    const a=pts[i],b=pts[(i+1)%n];
    const cos=Math.cos(angle-Math.atan2((a[1]+b[1])/2-z,(a[0]+b[0])/2-x));
    if(Math.abs(cos)>.768)continue;
    glass.quad(up(a,lo),up(a,head),up(b,head),up(b,lo));
    for(const y of [lo+.105,lo+1.043,head-.071])
      posts.strut(up(a,y),up(b,y),.088,4,.087);
    posts.strut(up(a,lo),up(a,head),.095,6);
  }
  for(const y of [head+.024,hi-.031])
    seal.chain(pts.map(q=>up(q,y)),.053,4,true);
  glow.chain(pts.map(q=>up(q,head-.031)),.061,4,true);
  posts.strut(up(pivot,lo),up(pivot,head),.188,12);
  for(let j=0;j<3;j++){
    const a=sequence*.498+2*Math.PI*j/3;
    const tip:Point=[x+(radius-.091)*Math.cos(a),z+(radius-.091)*Math.sin(a)];
    glass.quad(up(pivot,lo+.047),up(pivot,head),up(tip,head),up(tip,lo+.047));
    const f=front(tip,pivot);
    posts.strut(up(tip,lo+.043),up(tip,head),.09);
    for(const y of [lo+.137,head-.097])posts.strut(up(pivot,y),up(tip,y),.073,4,.125);
    const u=radius/2-.214;
    posts.chain([f(-u,lo+1.108),f(-u,lo+1.108,.135),f(u,lo+1.108,.135),f(u,lo+1.108)],.051,8);
  }
}

export function pairedDoors(m:NorthPalette,p:Lift) {
  if(p.base.length!==4||!['entry','door','entrance'].includes(p.kind))return;
  const [low,hi]=p.y;
  const ftrim=m.hardware(0xa5b0ad),gasket=m.hardware(0x293744);
  const clear=m.hardware(0x8faeb6,'clear');
  const h=Math.min(hi-.052,low+2.914);
  for(let i=0;i<4;i++) {
    const a=p.base[i],b=p.base[(i+1)%4],w=length(a,b);
    if(w<2.21)continue;
    const [nx,nz]=p.front[i];
    const f=outside(a,b,[nx,nz]);
    const r=Math.min(1.357,w*.488);
    for(const v of [-r,0,r])gasket.strut(f(v,low,.063),f(v,h,.063),.078);
    for(const y of [low+.122,h])ftrim.strut(f(-w/2,y,.075),f(w/2,y,.075),.101,4,.097);
    for(const j of [-1,1]){
      const offset=j*.141;
      ftrim.chain([f(offset,low+.714,.091),f(offset,low+.714,.227),
        f(offset,low+1.941,.227),f(offset,low+1.941,.091)],.04,8);
      clear.quad(f(0,low+.142,.056),f(r*j,low+.142,.056),f(r*j,h,.056),f(0,h,.056));
      ftrim.strut(f(.023*j,low+1.381,.063),f(r*j,low+1.381,.063),.023,4,.048);
    }
  }
}
