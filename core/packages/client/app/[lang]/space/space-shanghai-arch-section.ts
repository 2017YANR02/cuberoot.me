import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { between, length, panel, wall, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { apartments, outside, sheet, type Plate } from './space-shanghai-residential';
import { up } from './space-shanghai-tower-layout';
import { Members } from './space-shanghai-tower-members';

type Facade={edge:number[][];n:number[];i:number;cols:number;bays:number;solid:boolean};
type Vestibule={portal:number[][];glass:number[][];y:number[];cover:Plate};
export function archSection(title:string,anchor:number[],lots:Lot,material:MaterialFactory){
  const k=apartments(title,anchor as Point,lots,material);
  const {g,slab,trim,post,white}=k;
  const rose=exteriorFinish(k.finish('rose stone',0xc3997e,.127,.491,.047),'ashlar');
  const sand=exteriorFinish(k.finish('champagne stone',0xc6b9a4,.139,.519,.059),'ashlar');
  const travertine=new Members(g,sand);
  const bronze=new Members(g,k.finish('patinated bronze',0x64554c,.421,.322,.046));
  const satin=new Members(g,k.alloy);
  const entranceGlass=new Members(g,k.foyer);
  function guard(path:number[][],lo:number,hi:number,closed=false,glazed=true){
    const rail=path as Plan;
    if(glazed)wall(g,rail,lo+.073,hi-.044,k.rail,undefined,closed);
    else post.chain(rail.map(p=>up(p,lo+(hi-lo)*.45)),.034,4,closed);
    post.chain(rail.map(p=>up(p,hi)),.061,4,closed,.049);
    for(let i=0;i<rail.length;i++){
      const p=rail[i],q=rail[(i+1)%rail.length];
      post.strut(up(p,lo),up(p,hi),.038);
      if(!closed&&i===rail.length-1)break;
      const n=Math.ceil(length(p,q)/1.78);
      for(let j=1;j<n;j++){
        const r=between(p,q,j/n);
        post.strut(up(r,lo),up(r,hi),.037);
      }
    }
  }
  function surface(q:Facade,levels:number[],style:'north'|'main'|'link'|'club'|'house'|'flat',entry?:Vestibule){
    const [a,b]=q.edge as Plan,w=length(a,b),r=w/2,f=outside(a,b,q.n),h=levels.at(-1)!;
    const centre=between(a,b,.5);
    const opening=entry?entry.portal.slice(0,2).map(([x,z])=>
      ((x-centre[0])*(a[0]-b[0])+(z-centre[1])*(a[1]-b[1]))/w).sort((p,q)=>p-q):[];
    const inPortal=(u:number)=>entry&&u>opening[0]-.1&&u<opening[1]+.1;
    const link=style==='link',house=style==='house',club=style==='club';
    const pier=style==='north'?white:travertine;
    if(q.solid) {
      panel(g,f,[w,h-levels[0],.201],[0,(h+levels[0])/2,-.101],style==='north'?rose:sand);
      for(let i=1;i<levels.length;i++){
        const y=(levels[i-1]+levels[i])/2;
        panel(g,f,[Math.min(w*.625,1.76),1.4,.122],[0,y,.026],k.shade);
      }
      return;
    }
    for(let i=0;i+1<levels.length;i++) {
      const lo=levels[i],hi=levels[i+1],lintel=hi-(house?.41:link?.18:club?.195:.24);
      const light=i===0?entranceGlass:link?k.cap:k.skin;
      if(!i&&entry){
        const [left,right]=opening;
        sheet(light,f,lo,hi,-r,left,0,0,i,Math.max(1,Math.round((r+left)/1.41)),i+1);
        sheet(light,f,lo,hi,right,r,0,0,i,Math.max(1,Math.round((r-right)/1.41)),i+1);
      }else sheet(light,f,lo,lintel,-r,r,0,0,i,q.bays,i+1);
      if(i||!entry){
        sheet(pier,f,lintel,hi,-r,r,.096,0,lintel,w,hi);
        pier.strut(f(-r,lintel,.04),f(r,lintel,.04),.194,4,.079);
        if(!link){
          bronze.strut(f(-r,lo+.093,.018),f(r,lo+.093,.018),.118,4,.139);
          satin.strut(f(-r,lo+(hi-lo)*.314,.031),f(r,lo+(hi-lo)*.314,.031),.056,4,.039);
        }
      }
    }
    for(let i=0;i<=q.bays;i++){
      const u=w*i/q.bays-r;
      const y=inPortal(u)?levels[1]:levels[0];
      if(y<h)bronze.strut(f(u,y,.042),f(u,h,.042),.128,4,.053);
    }
    if(link)return;
    for(let i=0;i<q.cols;i++){
      const u=w*i/q.cols-r,corner=i===0;
      const y=inPortal(u)?levels[1]:levels[0];
      if(y>=h)continue;
      const size=corner?house?.39:club?.243:.406:house?.255:club?.106:.173;
      const x=corner?u+size*.35:u;
      panel(g,f,[size,h-y,corner?.36:.247],[x,(h+y)*.5,.061],style==='north'?k.plaster:sand);
      if(corner&&!club)bronze.strut(f(u,y,.19),f(u,h,.19),.081,4,.049);
    }
  }

  function entrance(e:Vestibule){
    const [a,b,c,d]=e.portal as Plan,[lo,hi]=e.y;
    const n=[a[0]-d[0],a[1]-d[1]],f=outside(c,d,n),r=length(c,d)/2;
    for(const p of [a,b])bronze.strut(up(p,lo),up(p,hi),.173);
    for(const [p,q] of [[a,d],[b,c]])travertine.strut(up(p,lo),up(q,lo),.137,4,.075);
    wall(g,[a,d],lo,hi,k.dark,undefined,false);
    wall(g,[c,b],lo,hi,k.dark,undefined,false);
    sheet(entranceGlass,f,lo,hi,-r,r,0,0,0,e.glass.length-1,1);
    for(const p of e.glass)bronze.strut(up(p,lo),up(p,hi),.096);
    bronze.strut(f(-r,lo+2.75,.04),f(r,lo+2.75,.04),.091);
    for(const u of [-.122,.122])trim.strut(f(u,lo+.79,.105),f(u,lo+1.99,.105),.038,6);
    slab({xz:e.portal,y:[0,lo]},k.stone);
    slab(e.cover,sand);
    const [p,q]=e.cover.xz.slice(-2);
    k.lamp.strut(up(p,e.cover.y[0]-.02),up(q,e.cover.y[0]-.02),.053);
  }
  function finish(){
    for(const m of [travertine,bronze,satin,entranceGlass])m.flush();
    return k.build();
  }
  function rooflight(ribs:Vec3[][]){
    for(let j=0;j<ribs.length;j++){
      const axis=ribs[j],next=ribs[(j+1)%ribs.length];
      trim.chain(axis,.074,6);
      for(let i=1;i<axis.length;i++){
        k.glass.quad(axis[i-1],axis[i],next[i],next[i-1]);
        post.strut(axis[i],next[i],.049);
      }
    }
  }
  return {...k,sand,rose,bronze,satin,travertine,entranceGlass,surface,entrance,guard,rooflight,finishSection:finish};
}
