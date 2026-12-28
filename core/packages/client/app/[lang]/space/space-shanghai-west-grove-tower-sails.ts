import { DoubleSide } from 'three';
import { between, length, type Plan, type Point } from './space-shanghai-block';
import { offset, ring } from './space-xuhui-kit';
import { heading, mix } from './space-xuhui-survey';
import { boards, survey, up } from './space-shanghai-west-grove-tower-plan';
import type { Vec3 } from './space-state';
import type { Maritime } from './space-shanghai-west-grove-tower-kit';

// Two distinct eight-point membranes follow the change in quay width.
// Corner pairs are surveyed from the oblique view, not ground control.
// The shared saddle divides each sail between its two circular high points.
type Sail={edge:Plan; crowns:Plan; rise:[number,number]};
const canopies:Sail[]=[
  {edge:survey([[-3902.12,8287.55],[-3890.21,8288.91],[-3888.536,8296.54],
    [-3888.742,8304.019],[-3889.377,8314.28],[-3898.347,8315.761],
    [-3903.02,8305.896],[-3905.41,8296.147]]),
   crowns:survey([[-3896.678,8294.929],[-3895.521,8309.249]]), rise:[7.095,8.284]},
  {edge:survey([[-3899.637,8336.801],[-3891.277,8338.077],[-3891.885,8345.811],
    [-3892.32,8352.739],[-3893.387,8361.832],[-3906.176,8362.441],
    [-3908.562,8355.543],[-3904.238,8346.712]]),
   crowns:survey([[-3896.256,8343.169],[-3900.51,8355.65]]), rise:[7.819,6.951]},
];
const eave=boards+3.939;
const low=(i:number)=>eave+[.163,.38,.115,.288,.427,.042,.227,.346][i];

function corner(p:Maritime,at:Point,top:number,c:Point) {
  const t=heading(c,at),cap=up(at,top);
  for(const side of [-1,1]) {
    const base=offset(...at,t,.391,side*1.151);
    const [x,z]=base;
    p.beam('enamel',up(base,boards+.095),cap,.136,7);
    p.box('ink',x,boards+.07,z,.323,.169,.306,t);
    p.box('silver',x,boards+.173,z,.279,.05,.266,t);
    for(const sign of [-1,1]) {
      const [u,v]=offset(x,z,t,sign*.093,side*.073);
      p.pole('silver',u,v,boards+.193,boards+.233,.024,5);
    }
  }
  const [x,z]=at;
  p.pole('silver',x,z,top-.211,top+.34,.105,8);
  p.pole('opal',x,z,top+.184,top+.29,.141,8);
  const eye=offset(...at,t,-.291,0);
  p.beam('ink',up(at,top+.095),up(eye,top-.067),.102,6);
  p.glow.lamp(up(at,top),4.115,.431);
}

function eye(p:Maritime,at:Point,h:number,mast:Point) {
  const [x,z]=at;
  p.pole('enamel',x,z,boards,h+.512,.219,10);
  p.pole('silver',x,z,boards,boards+.516,.291,9);
  p.box('silver',x,boards+.074,z,.483,.173,.472);
  p.band('silver',x,z,.503,h+.036,.124,.16,24);
  p.hoop('opal',x,z,.491,h-.09,.047,20);
  p.lathe('canvas',x,z,[[.495,h+.116],[.198,h+.37]],20);
  p.top('enamel',ring(x,z,.198,20),h+.37);
  for(let i=0;i<6;i++) {
    const foot=offset(x,z,i*Math.PI/3,.491,0);
    p.beam('silver',up(foot,h-.083),up(at,h-.763),.031,6);
    if(i%2===1) {
      p.beam('silver',up(foot,h),up(at,h+.481),.029,6);
    }
  }
  const a=heading(at,mast);
  p.beam('silver',up(offset(x,z,a,.061,0),h-.67),up(offset(x,z,a,1.34,0),h-1.304),.058);
  p.glow.lamp(up(at,h),8.674,.813);
}

function peak(p:Maritime,s:Sail,k:0|1) {
  const {edge,crowns,rise}=s;
  const route=k===0?[6,7,0,1,2,3,6]:[3,4,5,6,3];
  const center=crowns[k],h=boards+rise[k];
  const ridge=(i:number)=>i===route.length-2;
  const circle=(j:number)=>heading(center,edge[route[j]]);
  eye(p,center,h,crowns[1-k]);
  for(let j=0;j+1<route.length;j++) {
    const from=edge[route[j]],to=edge[route[j+1]];
    const mid=between(from,to,.5),boot=ridge(j)?mid:center;
    const a=circle(j),b=circle(j+1);
    const delta=Math.atan2(Math.sin(b-a),Math.cos(b-a));
    const rim=(u:number)=>offset(...center,a+delta*u,.458,0);
    const e=(u:number)=>{
      const f=4*u*(1-u),v=between(from,to,u);
      const end=between(v,[v[0]+boot[0]-mid[0],v[1]+boot[1]-mid[1]],.157*f);
      const y=mix(low(route[j]),low(route[j+1]),u)+(ridge(j)?1.384:-.412)*f;
      return {end,y};
    };
    const surface=(u:number,v:number):Vec3=>{
      const {end,y}=e(u);
      const pt=between(rim(u),end,v);
      const stress=.047*Math.sin(Math.PI*u)*Math.sin(2*Math.PI*v);
      return up(pt,y+(h-y)*Math.pow(1-v,2.017)+stress);
    };
    const n=Math.max(6,Math.ceil(length(from,to)/1.046));
    p.patch('canvas',n,8,surface,(u,v)=>[u*length(from,to),v*length(center,mid)]);
    if(!ridge(j)||k===0) {
      for(let m=0;m<n;m++) {
        p.beam(ridge(j)?'enamel':'silver',surface(m/n,1),surface((m+1)/n,1),ridge(j)?.083:.061,6);
      }
    }
    for(let m=0;m<8;m++) p.beam('hem',surface(0,m/8),surface(0,(m+1)/8),.043,4,.052);
  }
}

export function sails(p:Maritime) {
  p.paint('canvas',0xf8f7ef,.025,.716,.237).side=DoubleSide;
  p.paint('hem',0xdedbd3,.083,.56,.338);
  for(const sail of canopies) {
    const {edge,crowns}=sail;
    for(let i=0;i<edge.length;i++) {
      const c=i<=2||i>=7?crowns[0]:crowns[1];
      corner(p,edge[i],low(i),c);
    }
    peak(p,sail,0);
    peak(p,sail,1);
    for(let j=0;j<2;j++) {
      const from=crowns[j],toward=crowns[1-j],t=heading(from,toward);
      for(const sign of [-1,1]) {
        const seat=offset(...from,t,.264,sign*2.172);
        p.seat(seat,t,2.669,boards);
      }
    }
  }
}
