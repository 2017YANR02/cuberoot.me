import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { between, counterclockwise, length, wall, type Lot, type Plan } from './space-shanghai-block';
import { entrance } from './space-shanghai-retail';
import { outside } from './space-shanghai-residential';
import { bank } from './space-shanghai-bank';
import { up } from './space-shanghai-tower-layout';
import { blend } from './space-shanghai-loft';
import layout from './space-shanghai-brics.json';

export function brics(lots:Lot,material:MaterialFactory){
  const k=bank('Oriental Financial Center',[-3.7,2032],lots,material,0x77949f);
  const {g,slab,post,satin,trim}=k;
  const {grid,plates,panes}=layout;
  const voidRing=counterclockwise(plates[1].hole as Plan).reverse();
  k.lobby(plates[0],grid,1.636);
  const face=outside(plates[0].xz[2] as Plan[number],plates[0].xz[3] as Plan[number],layout.sign.n);
  entrance(g,face,0,12.07,5,3.37,1.98,{clear:k.rail,door:k.foyer,steel:k.alloy,dark:k.dark,lamps:k.light});
  slab(layout.lid,k.alloy);
  for(const side of [-1,1])for(const x of [5.31,10.67,14.29]){
    post.strut(face(x*side,10.33,.15),face(x*side,6.412,6.98),.093,6);
    trim.strut(face(x*side,5.94),face(x*side,5.94,7.31),.145,4,.227);
  }
  k.lamp.chain(layout.lid.xz.slice(2).map(p=>up(p,5.96)),.095);
  for(const p of layout.posts)satin.strut(up(p,0),up(p,12),.834,8);

  // One edge withdraws at the refuge storey and returns with a slight
  // overhang. At each break both ends of a transom follow the actual section.
  for(let j=1;j<plates.length;j++){
    const p=plates[j],bottom=p.xz as Plan,head=(p.end??p.xz) as Plan;
    const [lo,hi]=p.y;
    const levels=[lo,...grid.filter(h=>h>lo+.01&&h<hi-.01),hi];
    const seed=grid.filter(h=>h<=lo).length;
    for(let side=0;side<4;side++){
      const m=(side+1)%4,n=panes[side];
      const a=up(bottom[side],lo),b=up(bottom[m],lo),c=up(head[m],hi),d=up(head[side],hi);
      const normal=[bottom[side][1]-bottom[m][1],bottom[m][0]-bottom[side][0]];
      const span=length(bottom[side],bottom[m]);
      const offset=(p:Vec3,s:number):Vec3=>[p[0]+normal[0]*s/span,p[1],p[2]+normal[1]*s/span];
      for(let i=0;i<n;i++){
        const u=i/n;
        const start=blend(a,b,u),end=blend(d,c,u);
        trim.strut(start,end,i%4?.072:.135);
        if(side===1&&i%3===0)post.strut(offset(start,.301),offset(end,.301),.089);
      }
      for(let i=1;i<levels.length;i++){
        const low=(levels[i-1]-lo)/(hi-lo),high=(levels[i]-lo)/(hi-lo);
        const l=blend(a,d,low),r=blend(b,c,low),t=blend(a,d,high),s=blend(b,c,high);
        (j===2||j===7?k.cap:k.windows).quad(r,s,t,l,n,seed+i-1,0,seed+i);
        const ledge=side===1?.489:.274;
        satin.strut(offset(t,ledge*.5),offset(s,ledge*.5),ledge,4,.218);
        post.strut(offset(t,.064),offset(s,.064),.114,4,.678);
        if(i%3===0)k.lamp.strut(offset(t,ledge),offset(s,ledge),.035);
      }
    }
    if(j===1||j===7){
      slab({xz:head,hole:voidRing,y:[hi-.22,hi]},k.alloy);
      if(j===1)slab({xz:bottom,hole:voidRing,y:[lo-.32,lo]},k.alloy);
    }
  }
  // The KPF atrium is visible through the rooflight. Internal perimeter
  // rails and the alternating braces are independent of the external fins.
  wall(g,voidRing,0,184,k.cladding);
  for(const [i,h] of grid.entries()){
    if(!i)continue;
    for(const [j,a] of voidRing.entries()){
      const b=voidRing[(j+1)%4],lo=grid[i-1];
      trim.strut(up(a,h),up(b,h),.284,4,.391);
      satin.strut(up(a,h),up(a,lo),.391);
      if(j===1||j===3){
        const p=between(a,b,.5);
        satin.strut(up(a,lo),up(p,h),.191);
        satin.strut(up(p,h),up(b,lo),.191);
      }else if(i%2===0)k.lamp.strut(up(a,h-.21),up(b,h-.21),.064);
    }
  }
  slab({xz:voidRing,y:[183.99,184.075]},k.rail);
  const [a,b,c,d]=voidRing;
  for(let i=1;i<9;i++)satin.strut(up(between(a,b,i/9),184.1),up(between(d,c,i/9),184.1),.167);
  slab(layout.core,k.shade);
  const head=layout.cap;
  slab(head,k.alloy);
  const outer=head.xz as Plan,inner=head.hole as Plan;
  for(const [p,q] of layout.rake as Vec3[][])satin.strut(p,q,.27,4,.379);
  for(const [p,q] of layout.ties as Vec3[][])post.strut(p,q,.153,4,.249);
  // Dark glazed hood projects beyond the recessed roof plant.
  wall(g,counterclockwise(outer),193.92,198.62,k.cladding);
  for(const y of [193.89,194.48,195.75,197.13,198.79]){
    trim.chain(outer.map(p=>up(p,y)),.124,4,true,.13);
  }
  for(const [a] of layout.ties as Vec3[][])satin.strut([a[0],193.92,a[2]],a,.109);
  slab({xz:outer,hole:inner,y:[193.75,193.94]},k.alloy);
  k.lamp.chain(outer.map(p=>up(p,193.715)),.075,4,true);
  post.chain(layout.needle as Vec3[],.126,8);
  k.lobby(layout.adjacent[0],layout.lowGrid,1.678,.34);
  slab(layout.adjacent[1],k.concrete);
  return k.assemble();
}
