import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { offset } from './space-xuhui-kit';
import { type Plot } from './space-xuhui-plot';
import { stations } from './space-xuhui-land';
import { runningPath } from './space-xuhui-running';
import { ease, heading, plaza } from './space-xuhui-survey';
import { cableRail, quayLamp, rescue } from './space-xuhui-theatre-pier';
import { facade, pathLight, slattedSeat, steps } from './space-xuhui-elements';

const y=plaza+.018;
const elevation=(v:number)=>y+1.247*ease(-98.83,-71,v)*ease(14.21,-16,v);

function mooringCleat(p:Plot,x:number,y:number,z:number,a:number) {
  const f=facade(p,x,z,a);
  f.box('liner',0,y+.075,0,.64,.15,.4);
  for(const side of [-1,1]) {
    f.pole('ink',side*.18,0,y+.11,y+.41,.14,8);
    f.pole('russet',side*.18,0,y+.395,y+.466,.18,8);
  }
  f.box('ink',0,y+.44,0,.48,.08,.15);
  f.box('steel',0,y+.49,0,.34,.035,.1);
}

function boardwalkServiceCabin(p:Plot,x:number,y:number,z:number,a:number) {
  const f=facade(p,x,z,a);
  f.box('shell',0,y+1.02,0,2.2,2.04,1.62);
  f.box('lid',0,y+2.1,0,2.42,.14,1.84);
  f.box('panel',0,y+1.12,-.83,1.86,1.56,.045);
  f.box('pane',-.4,y+1.34,-.86,.5,.58,.05);
  f.box('pane',.37,y+1.34,-.86,.5,.58,.05);
  f.box('liner',0,y+.7,-.865,.47,1.03,.055);
  f.box('honey',0,y+1.72,-.89,.36,.05,.03);
}

export function runner(p:Plot) {
  p.paint('running-track',0xb96859,0,.842,.024);
  p.paint('aged-teak',0xb87e56,.022,.781,.012);
  p.paint('pontoon',0x505858,.39,.612,.004);
  p.paint('joint',0x4a3b35,.08,.65,.008);
  const route=stations(runningPath,1.921);
  route[route.length-1]=runningPath[runningPath.length-1];
  // A complete section normal at the joins keeps the two shore segments
  // and the longer elevated section level and gap free, even at the turns.
  const frame=route.map((pt,i)=>{
    const a=heading(route[i-1]??pt,route[i+1]??pt);
    const h=elevation(pt[1]);
    const xyz=(d:number,r=0):Vec3=>{
      const [x,z]=i===route.length-1?[pt[0]+d,pt[1]]:offset(...pt,a,0,-d);
      return [x,h+r,z];
    };
    return {pt,a,h,xyz};
  });
  for(let j=1;j<frame.length;j++){
    const {xyz:A,pt:[,v]}=frame[j-1],{xyz:B,pt,a,h}=frame[j];
    const lifted=(v+pt[1])*.5;
    const onBridge=lifted>-99 && lifted<15;
    const strip=(name:string,d:number,e:number,t=0,k=t)=>p.quad(name,A(d,t),B(d,t),B(e,k),A(e,k));
    strip('running-track',-1.444,1.444);
    for(const [l,r,k] of [[-1.62,-1.5,'liner'],[-1.5,-1.444,'chalk'],[1.444,1.5,'chalk'],[1.5,1.62,'liner']] as const)
      strip(k,l,r);
    if(j%2===0)strip('chalk',-.026,.026,.004);
    if(!onBridge)continue;
    strip('seam',3.549,-3.549,-.472);
    // Timber footways beside the elastomer running surface. Planked edges
    // and recessed hairlines read at eye level without thousands of boxes.
    for(const side of [-1,1]){
      for(let i=0;i<9;i++){
        const l=1.622+i*.207,r=l+.202;
        const lo=side<0?-r:l,hi=side<0?-l:r;
        strip((j*19+i*3)%17<4?'aged-teak':'plank',lo,hi,-.016);
        strip('joint',lo-.005,lo,-.025);
      }
      const end=side*3.488;
      strip('liner',end,end+.116*side,-.025,.015);
      strip('zinc',end+.116*side,end+.116*side,.015,-.468);
      strip('steel',end+.117*side,end+.117*side,-.397,-.426);
      const stand=side*3.344;
      const corner=(u:number)=>stand+side*u;
      p.beam('liner',B(corner(-.038),.013),B(corner(.109),1.219),.058,4,.089);
      p.beam('zinc',B(corner(-.12),0),B(corner(.015),.315),.046);
      for(let i=1;i<=7;i++){
        const r=.042+.146*i,d=corner(.121*r-.036);
        p.beam('steel',A(d,r),B(d,r),.015);
      }
      p.beam('liner',A(corner(.098),1.15),B(corner(.098),1.15),.087,4,.048);
      p.beam('plank',A(corner(.101),1.209),B(corner(.101),1.209),.131,4,.082);
      if(j%3===1)p.beam('honey',A(corner(.068),1.115),B(corner(.068),1.115),.033);
      if(j%5===0) {
        const [x,,z]=B(2.374*side);
        p.pole('pontoon',x,z,-2.61,h-.44,.651,12);
        p.pole('zinc',x,z,h-.693,h-.512,.737,10);
        mooringCleat(p,x,h,z,a+(side<0?Math.PI:0));
      }
    }
    if(j%5===0)p.beam('pontoon',B(-3.412,-.523),B(3.412,-.523),.35,4,.193);
    if(j%9===2){
      const [x,,z]=B(-2.985);
      quayLamp(p,x,h-.063,z,3.131);
    }
    if(j%13===4) {
      const [x,,z]=B(3.223);
      rescue(p,x,h-.012,z,a);
    }
    if(j%17===6) {
      const [x,,z]=B(-2.54);
      pathLight(p,x,h-.012,z,2.18,a+Math.PI);
    }
    // A few widened bays break up the long straight run. The extra planks
    // stay inside the existing guard line and give the river side a useful
    // seat without changing the route or its elevation profile.
    if(j%23===8) {
      const bayA=A(-3.18,-.036),bayB=B(-3.18,-.036),bayC=B(3.18,-.036),bayD=A(3.18,-.036);
      p.quad('plank',bayA,bayB,bayC,bayD);
      p.quad('joint',A(-.018,-.045),B(-.018,-.045),B(.018,-.045),A(.018,-.045));
      for(const side of [-1,1]) {
        const [x,yy,z]=B(side*2.57,-.57);
        p.pole('pontoon',x,z,yy-.7,yy-.04,.24,8);
      }
      const [sx,sy,sz]=B(2.45,.018);
      slattedSeat(p,sx,sy,sz,2.24,a+Math.PI,true);
    }
  }
}

function fender(p:Plot,x:number,z:number,a:number) {
  const f=facade(p,x,z,a);
  f.box('liner',0,.017,.062,.451,1.367,.131);
  f.box('void',0,-.063,.194,.347,1.138,.136);
  f.box('ink',0,.452,.153,.361,.073,.272);
  for(const s of [-1,1])f.box('seam',.189*s,.558,.14,.058,.061,.022);
}

export function landing(p:Plot){
  const a=Math.PI/2-.2186;
  const origin:Point=[222.08,-129.05];
  const pt=(u:number,v:number)=>offset(...origin,a,u,v);
  const length=40.971,high=.504;
  p.slab('precast',[pt(0,-4.729),pt(length,-4.729),pt(length,4.729),pt(0,4.729)],-.343,high);
  for(const s of [-1,1]){
    const u=s>0?length:0;
    p.stick('chalk',pt(u,-4.732),pt(u,4.732),high+.016,.034,.216);
    p.stick('lip',pt(0,4.61*s),pt(length,4.61*s),high+.082,.151,.229);
    for(let i=0;i<9;i++){
      const v=(i+.5)*length/9;
      const [x,z]=pt(v,3.34*s);
      p.pole('slate',x,z,-2.43,-.186,.723,10);
      if(i%2===0){
        const [m,n]=pt(v,4.138*s);
        p.pole('ink',m,n,high,high+.243,.308,8);
        p.pole('yellow-mooring',m,n,high+.231,high+.323,.422,10);
      }
      if(s<0)fender(p,...pt(v,-4.733),a+Math.PI);
    }
  }
  for(let i=1;i<9;i++)p.stick('seam',pt(i*length/9,-4.508),pt(i*length/9,4.509),high+.004,.008,.021);
  for(const [left,right] of [[.32,15.76],[21.17,40.64]])cableRail(p,pt(left,4.59),pt(right,4.59),high+.151);
  for(const u of [2.34,38.64])quayLamp(p,...toXYZ(pt(u,4.128),high),5.064);
  rescue(p,...toXYZ(pt(8.12,4.174),high),a+Math.PI);
  for(const u of [10.834,26.681])slattedSeat(p,...toXYZ(pt(u,3.801),high),3.111,a+Math.PI,true);
  for(const [u,w] of [[7.496,2.195],[18.441,4.882]]){
    const v=18.114;
    const lo=pt(u-w*.5,v),hi=pt(u+w*.5,v),left=pt(u-w*.5,4.7),right=pt(u+w*.5,4.7);
    const start=y+.054;
    p.quad('precast',toXYZ(lo,start),toXYZ(hi,start),toXYZ(right,high),toXYZ(left,high));
    for(const [top,end] of [[hi,right],[lo,left]]){
      p.beam('seam',toXYZ(top,start-.134),toXYZ(end,high-.134),.282,4,.264);
      cableRail(p,top,end,start,high);
    }
  }
  // A short edge stair serves the lower maintenance landing. It stays
  // outside the 9.4 m clear deck and does not interrupt the through route.
  steps(p,pt(4.25,4.67),pt(4.25,7.58),high-.53,high,1.78,8,true);
  for(const u of [10.6,22.4,34.6]){
    const [x,z]=pt(u,4.17);
    pathLight(p,x,high-.012,z,2.25,a);
  }
  for(const u of [15.3,30.2]){
    const [x,z]=pt(u,4.7);
    mooringCleat(p,x,high,z,a);
  }
  rescue(p,...toXYZ(pt(24.2,4.18),high),a);
  const [serviceX,serviceZ]=pt(33.25,5.72);
  boardwalkServiceCabin(p,serviceX,high,serviceZ,a+Math.PI);
  // The long landing reads as a supported wharf from the river side. Keep
  // the piers sparse so the open water remains visible between them.
  for(const u of [5.38,16.92,29.46,36.18]) {
    for(const s of [-1,1]) {
      const [x,z]=pt(u,s*3.47);
      p.pole('precast',x,z,-.87,high-.18,.31,8);
    }
  }
}
function toXYZ([x,z]:Point,h:number):Vec3 {return [x,h,z];}
