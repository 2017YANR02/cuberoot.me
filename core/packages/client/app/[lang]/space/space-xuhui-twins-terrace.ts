import type { Vec3 } from './space-state';
import { facade } from './space-xuhui-elements';
import type { Plot } from './space-xuhui-plot';
import { plaza } from './space-xuhui-survey';

const base=plaza+.051;
const tau=2*Math.PI;

// The market occupies two short edges of the pedestrian court, clear of
// the gallery landing. The awnings are open underneath from a walker’s view.
function parasol(p:Plot,x:number,z:number,angle:number) {
  const f=facade(p,x,z,angle);
  const peak=base+3.142;
  f.pole('steel',0,0,base,peak+.13,.075,7);
  f.pole('waist',0,0,base,base+.21,.612,8);
  const k='canvas';
  const line=(i:number,d:number):Vec3=>f.at(Math.cos(i*tau/8)*2.232,peak-.621+d,Math.sin(i*tau/8)*2.232);
  for(let i=0;i<8;i++) {
    const a=line(i,0),b=line(i+1,0),c=line(i,-.173),d=line(i+1,-.173);
    const point:Vec3=[x,peak,z];
    p.tri(k,a,point,b);
    p.tri(k,b,[x,peak-.044,z],a);
    p.quad(k,c,a,b,d);
    p.beam('blade',[x,peak-.274,z],c,.031);
    p.beam('teak',a,b,.036);
  }
  f.box('teak',0,base+.748,0,1.706,.095,1.098);
  for(const sign of [-1,1]){
    f.box('teak',0,base+.447,sign*.784,1.689,.085,.323);
    for(const u of [-.687,.687]){
      f.box('steel',u,base+.215,sign*.784,.072,.432,.26);
      f.box('steel',u,base+.337,sign*.398,.073,.716,.065);
    }
  }
  for(const u of [-.618,.618]){
    f.pole('teak',u,0,base+.778,base+.96,.216,7);
    f.pole('light',u,0,base+.961,base+1.11,.158,7);
  }
}

function stall(p:Plot,x:number,z:number,angle:number){
  const f=facade(p,x,z,angle);
  const width=3.92;
  f.box('panel',0,base+.07,0,width,.14,2.926);
  f.box('waist',0,base+1.211,-1.29,width,2.241,.186);
  f.box('teak',0,base+.592,1.057,width-.27,.958,.578);
  f.box('steel',0,base+1.103,1.049,width-.135,.075,.729);
  f.box('honey',0,base+.933,1.359,width-.243,.061,.064);
  for(const dir of [-1,1]){
    const u=dir*(width/2-.113);
    for(const v of [-1.361,1.361])f.pole('waist',u,v,base+.082,base+2.372,.088,4);
    for(const side of [-1,1]){
      f.beam('steel',[u,base+2.317,1.606*side],[u,base+2.908,0],.082);
    }
    f.box('teak',u,base+.578,0,.098,.942,2.631);
  }
  for(const v of [-1,1]){
    const a=f.at(-2.027,base+2.963,0),b=f.at(2.027,base+2.963,0);
    const c=f.at(2.027,base+2.309,1.718*v),d=f.at(-2.027,base+2.309,1.718*v);
    if(v<0)p.quad('silk',a,b,c,d);else p.quad('silk',d,c,b,a);
    p.beam('steel',c,d,.069);
  }
  for(let i=0;i<4;i++){
    const h=base+.607+i*.37;
    f.box('teak',0,h,-1.068,3.634,.076,.357);
    for(let j=0;j<7;j++){
      const w=.161+p.random()*.172,t=.127+p.random()*.153;
      f.box((i+j)%4?'honey':'canvas',.478*(j-3),h+.037+t*.5,-1.05,w,t,.199);
    }
  }
  f.box('light',0,base+2.185,-.302,3.421,.103,.165);
  f.box('waist',0,base+2.271,1.541,1.95,.497,.169);
  for(let i=-5;i<=5;i++){
    f.pole('light',i*.343,1.436,base+1.889,base+2.043,.11,5);
  }
}

export function terraceLife(p:Plot){
  p.paint('canvas',0xe99439,.089,.684,.416);
  for(const [x,z,a] of [[-365.943,78.145,.21],[-359.888,79.763,-.058],[-352.943,80.277,-.135],
    [-336.03,98.838,.21],[-329.876,99.624,-.064],[-265.52,96.826,-.217]])parasol(p,x,z,a);
  for(const [x,z,a] of [[-282.361,86.747,-.172],[-277.551,85.883,-.188],[-272.704,84.877,-.215]])stall(p,x,z,a);
}
