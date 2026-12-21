import type { Vec3 } from './space-state';
import type { Plan, Point } from './space-shanghai-block';
import { between, counterclockwise, front, length } from './space-shanghai-block';
import { outside, sheet, type Apartments, type Plate } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { up } from './space-shanghai-tower-layout';
import { exteriorFinish } from './space-shanghai-finishes';

export type Hip = {
  forms:(Plate & {end?:Plan})[]; fins:Vec3[][]; ridge:Vec3[];
  slots:[Plan,number,number[]][];
};
export type RaisedEnd = {
  bays:[Vec3[],number[]][]; fascia:[Vec3,Vec3][][];
  arches:Vec3[][][]; window:Vec3[]; rear:Vec3[]; bars:Vec3[][]; posts:Plan[];
};

export function tiledCaps(k:Apartments) {
  const clay=exteriorFinish(k.finish('burnt orange pantiles',0xc35e41,.082,.493,.083),'tile');
  const slopes=new Members(k.g,clay);
  const gutters=new Members(k.g,k.dark);
  function hip(q:Hip) {
    const [body,eave,lip,roof,crest]=q.forms;
    k.slab(body,k.stone);
    k.slab(eave,k.plaster);
    k.slab(crest,k.plaster);
    for(const plate of [lip,roof]) {
      const base=plate.xz as Plan, top=plate.end!, [lo,hi]=plate.y;
      const reverse=counterclockwise(base)!==base;
      const skin=plate===lip?gutters:slopes;
      for(let i=0;i<base.length;i++){
        const j=(i+1)%base.length;
        const a=reverse?j:i,b=reverse?i:j;
        skin.quad(up(base[a],lo),up(top[a],hi),up(top[b],hi),up(base[b],lo));
      }
    }
    for(const [a,b] of q.fins) k.white.strut(a,b,.106,5);
    k.white.chain(q.ridge,.131,6);
    // Slots are inset from the corners of the eight-sided plant enclosure.
    const centre=body.xz.reduce<Point>((p,a)=>[p[0]+a[0]/body.xz.length,p[1]+a[1]/body.xz.length],[0,0]);
    for(const [[a,b],n,[lo,hi]] of q.slots) {
      const c=between(a,b,.5), f=outside(a,b,[c[0]-centre[0],c[1]-centre[1]]);
      const w=length(a,b), bay=w/n;
      for(let i=0;i<n;i++) {
        const x=(i+.5)*bay-w*.5;
        sheet(k.cap,f,lo,hi,x-bay*.374,x+bay*.374,.055,3+i,0,4+i,1.84);
        k.post.strut(f(x,lo,.091),f(x,hi,.091),.078);
      }
    }
  }
  return {hip, finish:()=>{slopes.flush();gutters.flush();}};
}

// Four nested radial courses have different radii, spring lines and depths.
// Only the first course is glazed through. Keep the reveals and the closed
// rear lunette three-dimensional even from directly above.
export function steppedVault(k:Apartments, q:RaisedEnd, base:number, top:number) {
  const {post,white,cap,trim}=k;
  for(const run of q.posts)for(const point of run)white.strut(up(point,base),up(point,top),.524);
  for(const [[a,b],[lo,hi]] of q.bays) {
    const u:Point=[a[0],a[2]],v:Point=[b[0],b[2]];
    const w=length(u,v), f=outside(u,v,[-.819,.574]);
    sheet(cap,f,lo,hi,-w/2,w/2,.064,0,0,2,1);
    post.strut(f(0,lo,.081),f(0,hi,.081),.096);
  }
  const stone=new Members(k.g,k.stone);
  function join(m:Members,a:Vec3[],b:Vec3[]) {
    for(let j=1;j<a.length;j++) {
      m.quad(a[j-1],a[j],b[j],b[j-1]);
      m.quad(b[j-1],b[j],a[j],a[j-1]);
    }
  }
  for(const wall of q.fascia){
    join(stone,wall.map(r=>r[0]),wall.map(r=>r[1]));
    white.chain(wall.map(r=>r[1]),.158);
  }
  for(const [low,rim,back,line] of q.arches) {
    join(white,low,rim);
    join(stone,rim,back);
    trim.chain(line,.114,5);
    for(let j=1;j<rim.length-1;j+=2)post.strut(rim[j],back[j],.028);
  }
  for(const edge of [q.window,q.rear]) {
    const m=edge===q.window?cap:stone;
    const [x,y,z]=edge[0], e=edge[edge.length-1];
    const c:Vec3=[(x+e[0])/2,y,(z+e[2])/2];
    for(let i=1;i<edge.length;i++) {
      const a=edge[i-1],b=edge[i];
      m.triangle(a,b,c,a[0],a[1],b[0],b[1],c[0],c[1]);
      m.triangle(c,b,a,c[0],c[1],b[0],b[1],a[0],a[1]);
    }
  }
  for(const run of q.bars)post.chain(run,.116);
  stone.flush();
}

export function gardenVault(k:Apartments,columns:Plate[],shell:Vec3[][]) {
  for(const c of columns)k.slab(c,k.stone);
  const {white,trim,lamp}=k;
  for(let i=1;i<shell.length;i++){
    const a=shell[i-1], b=shell[i];
    for(const [l,r] of [[0,1],[1,3],[3,2],[2,0]]){
      white.quad(a[l],a[r],b[r],b[l]);
      white.quad(b[l],b[r],a[r],a[l]);
    }
    lamp.strut(a[4],b[4],.055);
    trim.strut(a[2],b[2],.11);
    if (i%2===0) trim.strut(b[0],b[1],.103);
  }
  for (const a of [shell[0],shell[shell.length-1]]) {
    const edge=front([a[0][0],a[0][2]],[a[1][0],a[1][2]]);
    const range=Math.hypot(a[0][0]-a[1][0],a[0][2]-a[1][2])/2;
    for(const dir of [1,-1]) sheet(white,dir===1?edge:(x,y,z)=>edge(-x,y,z),a[0][1],a[2][1],-range,range,0);
  }
}
