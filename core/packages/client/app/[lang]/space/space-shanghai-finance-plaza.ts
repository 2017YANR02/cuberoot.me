import * as THREE from 'three';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { between, length, panel, wall, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { apartments, outside, sheet } from './space-shanghai-residential';
import { up } from './space-shanghai-tower-layout';
import { Members } from './space-shanghai-tower-members';
import { lighthouse } from './space-shanghai-lighthouse';
import survey from './space-shanghai-finance-plaza.json';

type Screen=(typeof survey.front)[number]['glass'][number];
type Wall=[Plan,Point,number,number,number];

function financePlaza(lots:Lot,material:MaterialFactory){
  const k=apartments('Shanghai Fortune Plaza',[191,2500],lots,material);
  const {g,slab,trim,post}=k;
  const brick=exteriorFinish(k.finish('terracotta',0xa14c3a,.119,.528,.095),'brick');
  const masonry=new Members(g,brick);
  const red=new Members(g,k.finish('coloured frit',0xae3856,.38,.27,.144));
  const vents=new Members(g,k.shade);
  const grid=survey.grid;
  function bow(q:Screen,levels=grid,storeys=4){
    const base=levels[0],roof=levels[storeys],top=levels[levels.length-1];
    const normal=([x,z]:Point)=>[(x-q.centre[0])*q.sense,(z-q.centre[1])*q.sense];
    const inner=q.back as Plan;
    let u=0;
    for(let i=1;i<inner.length;i++){
      const a=inner[i-1],b=inner[i],w=length(a,b),n=normal(between(a,b,.5));
      const f=outside(a,b,n);
      const follows=(b[1]-a[1])*n[0]<(b[0]-a[0])*n[1];
      const next=u+w/1.69;
      for(let j=0;j<storeys;j++)sheet(k.cap,f,levels[j],levels[j+1]-.16,-w/2,w/2,0,
        follows?u:next,j,follows?next:u,j+1);
      u=next;
    }
    // The outer envelope continues 8.17 m above the occupied building.
    // Keep it transparent so the rear rails and truss can be seen against the sky.
    for(const edge of [q.front,...q.side])wall(g,edge as Plan,base,top,k.rail,undefined,false);
    for(const [i,p] of q.outer.entries()){
      const primary=i%2===0;
      (primary?post:trim).strut(up(p,base),up(p,top),primary?.077:.033);
    }
    for(const [i,p] of q.inner.entries()){
      post.strut(up(p,base),up(p,i%2?roof:top),i%2?.063:.113);
    }
    for(const [i,h] of levels.entries()){
      post.chain(q.outer.map(p=>up(p,h)),.06,4,false,i===storeys?.143:.071);
      trim.chain(q.inner.map(p=>up(p,h)),.095,4,false,.123);
      if(i>0&&i<=storeys)trim.chain(q.outer.map(p=>up(p,(h+levels[i-1])/2)),.034);
      for(const [a,b] of q.ties)post.strut(up(a,h),up(b,h),h>=roof?.116:.056);
    }
    for(const [a,b] of q.truss as Vec3[][])post.strut(a,b,.097);
    for(const [[a,b],[lo,mid,hi]] of q.op as [Plan,number[]][]){
      const f=outside(a,b,normal(between(a,b,.5))),r=length(a,b)/2;
      post.chain([f(-r,lo,.251),f(r,lo,.251),f(r,hi,.045),f(-r,hi,.045)],.055,4,true);
      post.strut(f(-r,mid,.13),f(r,mid,.13),.072);
      k.glass.quad(f(-r,lo,.251),f(-r,hi,.045),f(r,hi,.045),f(r,lo,.251));
      for(const z of [-r,r])trim.strut(f(z,lo,.251),f(z,lo),.027);
    }
    for(const [[a,b],[lo,hi]] of q.red as [Plan,number[]][]){
      const f=outside(a,b,normal(between(a,b,.5))),r=length(a,b)/2;
      sheet(red,f,lo,hi,-r,r,.015);
    }
  }

  for(const unit of survey.front) {
    const {entry:e,outline,stair}=unit;
    slab({xz:outline,y:[0,.51]},k.concrete);
    for(const y of survey.floors)slab({xz:outline,y},k.alloy);
    for(const q of unit.glass)bow(q);
    for(const [[a,b],n,bays,columns,louvre] of unit.matte as Wall[]) {
      const w=length(a,b),r=w/2,f=outside(a,b,n);
      const door=Math.hypot(n[0]-e.n[0],n[1]-e.n[1])<.002&&w>=6.1;
      const cladding=louvre?vents:masonry;
      const fill=(lo:number,hi:number,l=-r,h=r)=>sheet(cladding,f,lo,hi,l,h,0,l,lo,h,hi);
      for(const [j,[lo,hi]] of survey.windows.entries()) {
        const y=grid[j],ceiling=survey.floors[j][0];
        if(!j&&door){
          const size=length(e.cut.xz[0] as Point,e.cut.xz[1] as Point)/2;
          fill(y,ceiling,-r,-size);fill(y,ceiling,size,r);fill(e.cut.y[1],ceiling,-size,size);
          for(const side of [-1,1])panel(g,f,[.065,3.46,1.24],[size*side,2.235,-.62],k.alloy);
          sheet(k.cap,f,y,e.cut.y[1],-size,size,-1.24,0,0,4,1);
          for(const p of e.door)post.strut(up(p,y),up(p,e.cut.y[1]),.092);
          post.strut(f(-size,3.17,-1.18),f(size,3.17,-1.18),.091);
          for(const t of [-1,1])trim.strut(f(t*.127,1.27,-1.13),f(t*.127,2.18,-1.13),.048,6);
          continue;
        }
        if(louvre) {fill(y,ceiling);continue;}
        fill(y,lo);fill(hi,ceiling);
        for(let i=0;i<bays;i++){
          const c=w*((i+.5)/bays-.5),d=.367*w/bays;
          const left=c-d,right=c+d;
          fill(lo,hi,c-.5*w/bays,left);fill(lo,hi,right,c+.5*w/bays);
          sheet(k.skin,f,lo,hi,left,right,-.13,i,j,i+1,j+1);
          for(const u of [left,right])post.strut(f(u,lo,-.062),f(u,hi,-.062),.128,4,.058);
          for(const h of [lo,hi])post.strut(f(left,h,-.043),f(right,h,-.043),.194,4,.062);
          trim.strut(f(left,lo+.99,-.085),f(right,lo+.99,-.085),.044);
        }
      }
      for(let i=0;i<columns;i++)trim.strut(f(-r+i*w/columns,.51),f(-r+i*w/columns,15.83),.063);
    }
    for(const [i,p] of unit.wings.entries())slab(p,i===unit.wings.length-2?k.shade:i===unit.wings.length-1?k.alloy:brick);
    for(const h of [16.38,16.98])post.chain(unit.guard.xz.map(p=>up(p,h)),.052,4,true);
    for(const p of unit.guard.xz)post.strut(up(p,15.83),up(p,16.98),.051);
    slab(e.lid,k.alloy);slab(e.pad,k.stone);
    for(const p of e.steps)slab(p,k.stone);
    const [a,b]=e.lid.xz;
    k.lamp.strut(up(a,4),up(b,4),.046);
    for(const [i,j] of [[0,3],[1,2]])post.strut(up(e.lid.xz[i],5.62),up(e.lid.xz[j],4.15),.051);
    if(stair){
      for(const [p,y,size] of stair.posts as [Point,number[],number][])post.strut(up(p,y[0]),up(p,y[1]),size);
      for(const {base,axis,rail,poles} of stair.land) {
        slab(base,k.dark);
        for(const p of poles)post.strut(up(p,base.y[1]),up(p,rail),.037);
        for(const h of [rail,rail-.496])post.chain(axis.map(p=>up(p,h)),.039);
      }
      for(const run of stair.runs){
        for(const p of run.plates)slab(p,k.alloy);
        for(const [a,b] of run.bars as Vec3[][])post.strut(a,b,.078,4,.221);
        for(const [a,b] of run.rails as Vec3[][]){
          post.strut(a,b,.052,6);
          for(let i=1;i<11;i++){
            const [x,y,z]=a.map((n,j)=>n+(b[j]-n)*i/11);
            post.strut([x,y,z],[x,y-1.125,z],.028);
          }
        }
      }
      for(const p of stair.door)slab(p,k.windows);
    }
    const arc=unit.glass.at(-1)!;
    const sample=arc.outer[Math.floor(arc.outer.length*.31)];
    const angle=Math.atan2(sample[1]-arc.centre[1],sample[0]-arc.centre[0]);
    const x=sample[0]+2.31*Math.cos(angle),z=sample[1]+2.31*Math.sin(angle);
    trim.strut([x,.012,z],[x,4.18,z],.186,10);
    for(const r of [.4,.65])g.add(new THREE.TorusGeometry(r,.024,5,28).rotateX(Math.PI/2),k.dark,[x,4.02,z]);
    post.strut([x-.65,4.02,z],[x+.65,4.02,z],.037);
    post.strut([x,4.02,z-.65],[x,4.02,z+.65],.037);
    g.add(new THREE.CylinderGeometry(.215,.127,.62,12),k.light,[x,4.45,z]);
  }
  const annex=survey.annex;
  slab(annex.shell,k.stone);slab(annex.roof,k.shade);
  bow(annex.glass,annex.levels,3);
  for(const m of [masonry,vents,red])m.flush();
  return k.build();
}

export const financePlazaSites=[
  {key:'financePlaza',ways:[...survey.front.map(q=>q.way),'way/964420124'],build:financePlaza},
  {key:'binjiangLight',ways:[964420135],build:lighthouse},
];
