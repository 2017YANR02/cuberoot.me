import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { length, lettering, localFace, sides, wordmark, type Lot, type Plan } from './space-shanghai-block';
import { plantMaterial } from './space-shanghai-planting';
import { avenueTree } from './space-shanghai-avenue';
import { bank } from './space-shanghai-bank';
import { outside, sheet } from './space-shanghai-residential';
import { up } from './space-shanghai-tower-layout';
import { blend } from './space-shanghai-loft';
import survey from './space-shanghai-bea.json';
import inscriptions from './space-shanghai-inscriptions.json';

export function bea(lots:Lot,material:MaterialFactory,font:Font){
  const k=bank('BEA Finance Tower',[-126.2,1928.3],lots,material,0x728897);
  const {g,slab,post,trim,satin}=k;
  const {grid,plates,slot}=survey;
  const red=k.finish('vermilion signage',0xcd122d,.289,.346,1.82);
  const leaves=plantMaterial(k.finish('sky trees',0xffffff,0,.805,.017));
  const bark=k.finish('sky garden trunks',0x665946,.1,.631,.018);
  // The central spine lies behind three real recesses. Close the returns
  // and soffits here, then cut each corresponding window grid at its jamb.
  slab(plates[2],k.shade);
  for(const index of [1,4,5,6,7,8,9])slab(plates[index],index===1||index===4?k.shade:k.alloy);
  for(const index of [0,3]){
    const p=plates[index],y=p.y[1];
    slab({xz:p.xz,y:[y-.167,y]},k.dark);
  }
  for(const q of survey.walls){
    const [a,b]=q.edge as Plan,f=outside(a,b,q.n),r=length(a,b)/2;
    const wells=slot.filter(p=>p.i===q.i);
    const [lo,hi]=q.height;
    const holes=wells.map(p=>[p.q[0][1],p.q[2][1]]);
    const levels=[lo,...grid.filter(y=>y>lo&&y<hi),hi];
    const vertical=[9,11,13].includes(q.i);
    for(let j=1;j<levels.length;j++){
      const base=levels[j-1],top=levels[j];
      let lower=base,upper=top;
      for(const [l,h] of holes){
        if(l<=base&&h>base)lower=Math.max(h,lower);
        if(l<top&&h>=top)upper=Math.min(l,upper);
      }
      if(upper-lower<.004)continue;
      const dark=Math.abs(base-64.5)<.05||Math.abs(base-123.9)<.05;
      sheet(dark?k.spandrel:base<10.2?k.entrance:k.windows,f,lower,upper,-r,r,.043,0,j-1,q.bays,j);
      if(upper!==top)continue;
      const projection=vertical?.183:Math.max(.18,q.fin);
      const thickness=dark?.615:base<26?.42:.237;
      satin.strut(f(-r,top-.13,projection*.5),f(r,top-.13,projection*.5),projection,4,thickness);
      if(!vertical&&q.fin>.5)post.strut(f(-r,top-.62,.114),f(r,top-.62,.114),.19,4,.114);
      if((j%5===0||dark)&&!vertical)k.lamp.strut(f(-r,top-.285,projection-.071),f(r,top-.285,projection-.071),.037);
    }
    const stops=[lo,...holes.flat(),hi].sort((p,q)=>p-q);
    for(let j=q.i===1?1:0;j<=(q.i===1?q.bays-1:q.bays);j++){
      const u=r*(2*j/q.bays-1);
      for(let t=0;t<stops.length;t+=2){
        const start=stops[t],end=stops[t+1];
        if(end<=start)continue;
        trim.strut(f(u,start,.094),f(u,end,.094),.173,4,.062);
        if(vertical){
          k.glass.quad(f(u,start,.103),f(u,end,.103),f(u,end,q.fin),f(u,start,q.fin));
          post.strut(f(u,start,q.fin),f(u,end,q.fin),.044);
        }
      }
    }
  }
  for(const q of slot){
    const [a,b,c,d]=q.q as Vec3[];
    k.glass.quad(a,b,c,d);
    for(const [x,y] of q.bars as Vec3[][])trim.strut(x,y,.105);
    for(const [x,y] of q.rails as Vec3[][])post.strut(x,y,.128,8);
    k.lamp.strut(c,d,.078);

    const count=q.bars.length;
    const dx=d[0]-a[0],dz=d[2]-a[2],span=Math.hypot(dx,dz);
    const planter=(p:Vec3,offset:number):Vec3=>[p[0]+dx*offset/span,p[1]+.324,p[2]+dz*offset/span];
    const l=planter(blend(a,b,.07),1.99),r=planter(blend(a,b,.93),1.99);
    k.granite.strut(l,r,1.27,4,.644);
    const total=q.i===11?8:5;
    for(let i=0;i<total;i++){
      const [x,y,z]=blend(l,r,(i+.5)/total);
      avenueTree(g,[x,y+.292,z,.74,2.88+(i%3)*.429,.834,.72,2.4*i,1,919+i*17],bark,leaves);
    }
    for(const t of [0,1]){
      const origin=blend(a,b,t),point=planter(origin,3.589),top=blend(d,c,t);
      satin.quad(origin,top,[point[0],top[1],point[2]],[point[0],origin[1],point[2]]);
    }
    for(let i=0;i<count;i++){
      const t=i/(count-1);
      const p=blend(a,b,t),r=blend(d,c,t);
      const dx=(r[0]-p[0])*3,dz=(r[2]-p[2])*3;
      const start:Vec3=[p[0]+dx,p[1],p[2]+dz],end:Vec3=[p[0]+dx,r[1],p[2]+dz];
      satin.strut(start,end,.111);
    }
    trim.strut(d,c,.117);
  }
  // The staggered roof screens are thin fins separated by open steelwork.
  // The weather roof ends below the highest tip of the screens.
  const high=survey.cap as Vec3[];
  for(let i=0;i<high.length;i++){
    const a=high[i],b=high[(i+1)%high.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/1.493);
    const y=plates[1].y[1],l:Vec3=[a[0],y,a[2]],r:Vec3=[b[0],y,b[2]];
    k.glass.quad(l,a,b,r);
    for(let j=0;j<n;j++)post.strut(blend(l,r,j/n),blend(a,b,j/n),j%4?.109:.213);
    for(let j=1;j<=3;j++)trim.strut(blend(l,a,j/3),blend(r,b,j/3),.124,4,.114);
    k.lamp.strut(a,b,.057);
  }
  for(const index of [1,4]){
    const p=plates[index],y=p.y[1];
    sides(p.xz as Plan,(a,b,_,width)=>{
      satin.strut(up(a,y),up(b,y),.391,4,.435);
      const count=Math.ceil(width/1.49);
      for(let j=0;j<count;j++)post.strut(blend(up(a,p.y[0]),up(b,p.y[0]),j/count),blend(up(a,y),up(b,y),j/count),.099);
    });
  }
  const [x,y,z]=survey.sign.p;
  const f=localFace(x,z,Math.atan2(-survey.sign.n[0],survey.sign.n[1]));
  wordmark(g,f,font,inscriptions.beaLatin,[-8.99,y,.28],10.15,4.47,red,{weight:.026,depth:.24,slant:.085});
  lettering(g,f,font,inscriptions.bea,[5.34,y,.28],18.91,4.26,red,.254);
  for(const p of survey.podium){
    k.lobby(p,survey.podiumGrid,1.62,.392);
    const top=p.y[1];
    slab({xz:p.xz,y:[top-.265,top]},k.dark);
    satin.chain(p.xz.map(x=>up(x,top-.323)),.692,4,true,.36);
  }
  const link=survey.glass;
  k.lobby(link,survey.podiumGrid,1.55);
  slab(survey.glassRoof,k.rail);
  const [a,b,c,d]=link.xz.map(p=>up(p,link.y[1]));
  for(let i=0;i<=20;i++)trim.strut(blend(a,d,i/20),blend(b,c,i/20),.189,4,.28);
  return k.assemble();
}
