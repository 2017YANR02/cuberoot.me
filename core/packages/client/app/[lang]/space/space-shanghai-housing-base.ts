import { between, corners, length, panel, sides, type Point, type Plan } from './space-shanghai-block';
import { edgeStrip, outside, sheet, type Apartments, type Plate } from './space-shanghai-residential';
import { up } from './space-shanghai-tower-layout';
import type { Vec3 } from './space-state';

export type BaseLevels={
  foot:Plan; holes:Plan[]; base:number; top:number; floors:number[][];
  hall?:{xz:Plan;n:Point;head:number;door:Plan;lid:Plate;landing:Plate;steps:Plate[]};
};

// The plan includes the wing, stair core and two open courts as one plate.
// Only slab edges and recessed balconies repeat between the full plates.
export function podium(k:Apartments,q:BaseLevels, straighten=false) {
  const {g,white,post}=k;
  const plate={points:corners(q.foot),holes:q.holes.map(corners)};
  const [lo,hi]=q.floors[0];
  g.extrude(plate,-.225,q.base+.225,k.stone);
  g.extrude(plate,lo,hi-lo,k.plaster);
  const top=q.floors[q.floors.length-1][4];
  g.extrude(plate,top,q.top-top,k.concrete);
  const hall=q.hall;
  // The river end has a kink at the middle of its door. Drop the kink on
  // the ground floor only. Recess the door while keeping the two jambs.
  const line=q.foot.slice();
  if(hall && straighten) {
    const c=between(hall.xz[0],hall.xz[1],.5);
    const i=line.findIndex(p=>length(c,p)<.15);
    if(i>=0)line.splice(i,1);
  }
  sides(line,(a,b,_,w)=>{
    const n:Point=[(b[1]-a[1])/w,(a[0]-b[0])/w];
    const f=outside(a,b,n);
    const c=between(a,b,.5);
    let left=w*.5,right=w*.5;
    if(hall) {
      const [p,r]=hall.xz, centre=between(p,r,.5);
      const offset=(centre[0]-c[0])*n[0]+(centre[1]-c[1])*n[1];
      const u=(centre[0]-c[0])*n[1]-(centre[1]-c[1])*n[0];
      if(Math.abs(offset)<.08&&Math.abs(u)+length(p,r)/2<w*.5+.01){
        left=u-length(p,r)*.5; right=u+length(p,r)*.5;
        sheet(white,f,hall.head,lo,left,right,.002);
      }
    }
    for(const [x,y] of [[-w*.5,left],[right,w*.5]]) {
      if(y-x<.002)continue;
      const bays=Math.max(1,Math.round((y-x)/1.51));
      sheet(k.cap,f,q.base,lo,x,y,0,1,0,1+bays,1);
      sheet(white,f,q.base,q.base+.358,x,y,.041);
      sheet(white,f,lo-.386,lo,x,y,.041);
      for(let i=0;i<bays;i++) {
        const u=x+(y-x)*i/bays;
        const m=i%3===0&&y-x>2.1?white:post;
        m.strut(f(u,q.base),f(u,lo),m===post?.079:.297);
      }
    }
  });
  if(!hall)return;
  const [a,b,c,d]=hall.xz;
  const f=outside(c,d,hall.n),w=length(c,d);
  sheet(k.cap,f,q.base,hall.head,-w*.5,w*.5,0,0,0,hall.door.length-1,1);
  for(const p of hall.door)post.strut(up(p,q.base),up(p,hall.head),.095);
  for(const [p,r] of [[a,d],[b,c]]) {
    white.quad(up(p,q.base),up(r,q.base),up(r,hall.head),up(p,hall.head));
    white.quad(up(p,hall.head),up(r,hall.head),up(r,q.base),up(p,q.base));
  }
  for(const s of [-1,1])panel(g,f,[.04,.79,.09],[s*.181,q.base+1.19,.117],k.alloy);
  k.slab(hall.lid,k.plaster); k.slab(hall.landing,k.concrete);
  for(const step of hall.steps)k.slab(step,k.stone);
  edgeStrip(k.lamp,outside(a,b,hall.n),w,hall.lid.y[0]-.031,1.181,.085,.041);
}

type Court={outline:number[][];mark:number[][][];net:number[][];paint:number};
export function tennis(k:Apartments,list:Court[]) {
  const sports=k.finish('court paint',0x397a69,.01,.835,.046);
  for(const court of list) {
    const {paint}=court;
    k.g.extrude({points:corners(court.outline as Plan)},paint-.108,.08,sports);
    for(const line of court.mark)k.white.chain(line.map(p=>up(p,paint)),.05,4,false,.021);
    const net=court.net as Vec3[];
    k.white.chain(net,.045);
    for(const p of [net[0],net[2]])k.post.strut([p[0],paint,p[2]],p,.067);
    for(let i=1;i<net.length;i++) {
      const a=net[i-1],b=net[i];
      for(let j=0;j<37;j++){
        const t=j/37,x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t;
        k.post.strut([x,paint+.095,z],[x,a[1]+(b[1]-a[1])*t,z],.014);
      }
      for(let j=1;j<11;j++) {
        const y=paint+.09+j*.072;
        k.post.strut([a[0],y,a[2]],[b[0],y,b[2]],.015);
      }
    }
  }
}
