import type { Plot } from './space-xuhui-plot';
import type { Vec3 } from './space-state';
import type { Plan } from './space-shanghai-block';
import { pair } from './space-shanghai-west-tank-kit';
import { fourFloors as levels, terraceSoffit } from './space-shanghai-west-tank-plan';

const west=-12.12, east=-8.831;
const split=(west+east)/2;
const risers=13, going=.319;
const approach=1.49, bend=approach-risers*going, end=bend-1.684;
const width=(east-west)/2-.042;
export const westStair:Plan=[[west,end],[east,end],[east,approach],[west,approach]];

// The return stair is in the west crescent, beside the lift and beyond the
// white hanging wall. The opening goes through BOTH slab and suspended ceiling.
function returnStair(p:Plot,floor:number,upper:number) {
  const rise=(upper-floor)/(2*risers), half=(floor+upper)/2;
  p.box('milk',split,half-.166,(end+bend)/2,east-west,.188,bend-end+.021);
  p.box('resin',split,half-.037,(end+bend)/2,east-west-.003,.074,bend-end+.006);
  for(const side of pair){
    const x=split+side*(east-west)/4;
    const z=(i:number)=>side===-1?approach-i*going:bend+i*going;
    const y=(i:number)=>(side===-1?floor:half)+i*rise;
    for(let i=0;i<risers;i++){
      const centre=(z(i)+z(i+1))/2;
      p.box('resin',x,y(i+1)-.033,centre,width,.066,going+.006);
      p.box('track',x,y(i+1)-.073,z(i)+.04*side,width-.009,rise+.061,.062);
      p.box('nickel',x,y(i+1)+.002,z(i)+.036*side,width-.085,.004,.022);
      if(i%4===1)p.box('opal',x,y(i+1)-.109,z(i)+.007*side,.441,.019,.013);
      for(const s of pair){
        const u=x+s*(width/2-.012);
        const a:Vec3=[u,y(i+1),z(i)], b:Vec3=[u,y(i+1),z(i+1)];
        const c:Vec3=[u,y(i+1)-.225,z(i+1)], d:Vec3=[u,y(i)-.225,z(i)];
        if(s===side)p.quad('milk',a,b,c,d);else p.quad('milk',d,c,b,a);
      }
    }
    for(const s of pair){
      const u=x+s*(width/2-.062);
      const rail=(i:number,h:number):Vec3=>[u,y(i)+h,z(i)];
      p.beam('track',rail(0,-.109),rail(risers,-.109),.109,4,.202);
      p.beam('nickel',rail(0,1.071),rail(risers,1.071),.047,8);
      p.beam('milk',rail(0,.228),rail(risers,.228),.038,4,.048);
      for(let j=0;j<=risers*2;j++){
        const i=j/2;
        p.beam('milk',rail(i,j%2===0?-.082:.187),rail(i,1.072),j%2===0?.034:.021,5);
      }
      if(s!==side) continue;
      const h=half+1.071;
      p.beam('nickel',[u,h,bend],[u,h,end+.105],.047,8);
      p.beam('milk',[u,half+.228,bend],[u,half+.228,end+.105],.038,4,.048);
      for(let i=1;i<=7;i++){
        const v=bend+i*(end+.105-bend)/7;
        p.pole('milk',u,v,half-.018,h,.036,6);
      }
    }
    // The sloped soffit is continuous from stringer to stringer.
    const pt=(i:number,s:number):Vec3=>[x+s*width/2,y(i)-.225,z(i)];
    p.quad('milk',pt(0,-side),pt(0,side),pt(risers,side),pt(risers,-side));
  }
  for(const y of [half+.228,half+1.071])
    p.beam('nickel',[west+.083,y,end+.105],[east-.083,y,end+.105],.047,7);
  for(let j=1;j<16;j++)p.pole('milk',west+.083+j*(east-west-.166)/16,end+.105,half,half+1.069,.031,5);
}

function guarding(p:Plot,y:number,top:boolean){
  const rail=(x0:number,z0:number,x1:number,z1:number)=>{
    const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/.188);
    for(const up of [.153,1.104]){
      p.beam('nickel',[x0,y+up,z0],[x1,y+up,z1],up>1?.047:.035,7);
    }
    for(let j=0;j<n;j++){
      const t=j/n;
      p.pole('milk',x0+(x1-x0)*t,z0+(z1-z0)*t,y-.023,y+1.093,.033,6);
    }
  };
  rail(west-.04,approach+.045,west-.04,end-.041);
  rail(west-.04,end-.041,east+.044,end-.041);
  rail(east+.044,end-.041,east+.044,approach+.045);
  if(top)rail(west-.018,approach+.039,split+.035,approach+.039);
}

function lift(p:Plot,base:number,ceiling:number,index:number) {
  const x=-9.721, z=5.579, h=ceiling-base;
  p.box('milk',x,(base+ceiling)/2,z-1.177,2.107,h,2.335);
  p.box('carbon',x,base+1.204,z,1.657,2.408,.072);
  for(const s of pair){
    p.box('nickel',x+s*.394,base+1.181,z+.046,.778,2.35,.034);
    p.box('track',x+s*.84,base+1.212,z+.072,.078,2.424,.144);
  }
  p.box('nickel',x,base+2.428,z+.065,1.738,.087,.152);
  p.box('track',x,base+.012,z+.193,1.673,.024,.251);
  p.box('joint',x,base+2.619,z+.036,.27,.153,.08);
  p.text('opal',String(index+1),x,base+2.62,z+.082,.068,.082,0,.006);
  p.box('nickel',x+.949,base+1.161,z+.049,.128,.317,.058);
  for(const s of pair) {
    const y=base+1.161+s*.057;
    p.box('joint',x+.949,y,z+.083,.061,.057,.017);
    for(const side of pair)
      p.beam('opal',[x+.949,y+.012*s,z+.096],[x+.949+side*.016,y-.01*s,z+.096],.006,4);
  }
}

export function circulation(p:Plot) {
  for(const [i,y] of levels.entries()) {
    const next=levels[i+1];
    if(next!==undefined)returnStair(p,y,next);
    if(i)guarding(p,y,i===2);
    lift(p,y,(next??terraceSoffit)-.11,i);
  }
}
