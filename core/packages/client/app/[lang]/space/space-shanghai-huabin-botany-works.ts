import type { block } from './space-shanghai-block';
import { front, localFace, sides } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import { archedRoofs, bedHeight, roofLawns, roundRoofs, westRows } from './space-shanghai-huabin-botany-works-plan';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';

// Only the four white crowns, arched roofs and low blocks visible from
// the garden. All units are opaque, closed shells.
export function westRoofs({g,finish,plot}: ReturnType<typeof block> & {plot:Plot}) {
  const lawn=plot.surface('Low green beds','turf',0x6c814c,.007,.921,.043);
  for (const points of roofLawns)g.extrude({points},.03,bedHeight-.03,lawn);
  const porcelain=new Members(g,finish('Pale roof',0xe2dfd4,.108,.727,.019));
  const fold=new Members(g,finish('Ivory seam',0xb9bab4,.158,.639,.023));
  const shadow=new Members(g,finish('Back shadow',0x535754,.062,.814,.016));
  const ivory=new Members(g,finish('Cream paint',0xd8cebb,.026,.859,.034));
  const tile=new Members(g,exteriorFinish(finish('Clay tiles',0x99483e,.046,.861,.032),'tile'));
  const windows=new Members(g,curtain(finish('Grey glazing',0x54717c,.343,.338,.011),'laminate'));
  const rose=new Members(g,finish('Faded red',0xc59489,.072,.781,.029));

  for (const {points,x,z,r,height} of roundRoofs) {
    const rim=height-r*.286;
    botanySlab(g,points,rim-.007,fold.material);
    const at=(i:number,span:number,h:number):Vec3=>{
      const angle=i*Math.PI*2/points.length;
      return [x+span*Math.cos(angle),h,z+span*Math.sin(angle)];
    };
    for (let j=0;j<points.length;j++) {
      const p=at(j,r+.21,rim),q=at(j+1,r+.21,rim);
      const u=at(j,.849,height),v=at(j+1,.849,height);
      porcelain.quad(p,u,v,q);
      fold.quad(at(j-.018,r+.23,rim+.031),at(j-.057,.838,height+.019),
        at(j+.057,.838,height+.019),at(j+.018,r+.23,rim+.031));
      fold.triangle(u,[x,height+.024,z],v);
      shadow.quad(at(j,r+.202,rim-.257),p,q,at(j+1,r+.202,rim-.257));
    }
  }

  for (const [j,{points,x,z,d,w,height}] of archedRoofs.entries()) {
    const bays=j<2?3:5, width=j<2?w:d, length=j<2?d:w, pitch=width/bays;
    const base=height-pitch*.313;
    botanySlab(g,points,base-.004,fold.material);
    const face=localFace(x,z,j<2?0:Math.PI/2);
    for (let k=0;k<bays;k++) {
      const pos=(t:number,side:number)=>face((k+t)*pitch-width/2,
        base+(height-base)*4*t*(1-t),side*(length/2+.142));
      const a=face((k+.5)*pitch-width/2,base,-length/2-.142);
      const b=face((k+.5)*pitch-width/2,base,length/2+.142);
      for(let i=0;i<8;i++) {
        const u=i/8,v=(i+1)/8;
        const p=pos(u,-1),q=pos(u,1),r=pos(v,1),s=pos(v,-1);
        porcelain.quad(p,q,r,s);
        fold.triangle(p,s,a);
        fold.triangle(r,q,b);
      }
      if(k)shadow.strut(pos(0,-1),pos(0,1),.161);
    }
    sides(points,(a,b,_,len)=>{
      const f=front(a,b),n=Math.round(len/4.18);
      box(f,fold,0,.549,0,len+.19,1.093,.126);
      sheet(windows,f,base-2.221,base-.474,-len/2+.343,len/2-.343,.043,0,0,n*2,1);
      for(let k=0;k<=n;k++) {
        const u=(k/n-.5)*(len-.657);
        sheet(ivory,f,0,base,u-.121,u+.121,.143);
      }
      box(f,shadow,0,base-.207,.024,len+.36,.322,.275);
    });
  }

  for(const {points,x,z,w,d,height,floors,kind,blankSouth} of westRows) {
    const roof=kind==='slate'?shadow:kind==='rose'?rose:tile;
    const rise=Math.min(d*.173,1.798), eave=height-rise;
    const half=w/2+.41, reach=d/2+.43, ridge=Math.max(.32,half-.579*reach);
    const f=localFace(x,z,0);
    botanySlab(g,points,eave-.023,ivory.material);
    const a=f(-half,eave,-reach),b=f(-half,eave,reach),c=f(half,eave,reach),t=f(half,eave,-reach);
    const l=f(-ridge,height),r=f(ridge,height);
    roof.quad(a,l,r,t);
    roof.quad(l,b,c,r);
    roof.triangle(a,b,l);
    roof.triangle(r,c,t);
    roof.strut(l,r,.139);
    for(const [u,v] of [[a,l],[b,l],[c,r],[t,r]])roof.strut(u,v,.092);
    box(f,shadow,0,eave-.087,0,w+.776,.167,d+.817);
    sides(points,(start,end,side,len)=>{
      const face=front(start,end);
      if(blankSouth && side===2) {
        box(face,fold,0,.219,0,len+.114,.417,.156);
        return;
      }
      const count=Math.max(1,Math.round((len-.924)/3.39)),step=(len-.924)/count;
      const floor=eave/floors,win=Math.min(1.868,floor*.571);
      for (let i=0;i<floors;i++) {
        const y=(i+.557)*floor;
        for (let k=0;k<count;k++) {
          const u=step*(k+(1-count)/2),width=.318*step;
          sheet(windows,face,y-win/2,y+win/2,u-width,u+width,.031,2*k,0,2*k+2,1);
          sheet(fold,face,y-win/2-.052,y-win/2+.046,u-width-.067,u+width+.067,.096);
        }
        box(face,porcelain,0,(i+1)*floor-.244,0,len+.124,.125,.105);
      }
      box(face,fold,0,.221,0,len+.11,.409,.117);
    });
  }
  for (const m of [porcelain,fold,shadow,ivory,tile,windows,rose])m.flush();
}
