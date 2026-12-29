import type { Vec3 } from './space-state';
import type { Point } from './space-shanghai-block';
import { eastPlaza, eastColumns, eastWidth, eastStepAt, gateSquare } from './space-shanghai-media-port-plan';
import type { MediaPortKit } from './space-shanghai-media-port-kit';
import { comb, escalatorRun, pavement, stair, treadD, treadY, upper } from './space-shanghai-media-port-plan';

function steps({m,slab}:MediaPortKit,east=false) {
  const w=east?eastWidth:stair.right-stair.left;
  const at=(u:number,d:number):Point=>east?eastStepAt(u,d):[stair.left+u,stair.edge-d];
  const pt=(u:number,d:number,y:number):Vec3=>{
    const [x,z]=at(u,d);
    return [x,y,z];
  };
  for(let i=1;i<=stair.steps;i++){
    const a=treadD(i-1),b=treadD(i),y=treadY(i);
    // The front of each tread looks north. Break at the two flat landings
    // so that there are no diagonal risers through the top of a flight.
    slab(m.granite,[at(0,a),at(0,b),at(w,b),at(w,a)],-.08,y);
    m.sill.strut(pt(0,b-.021,y-.015),pt(w,b-.021,y-.015),.053,4,.038);
    m.base.strut(pt(.066,b-.084,y+.003),pt(w-.066,b-.084,y+.003),.029,4,.004);
    if(i%3===2)for(const u of [.69,w-.69]) {
      m.light.strut(pt(u-.365,b+.007,y-.084),pt(u+.365,b+.007,y-.084),.027,4,.048);
    }
  }
  for(const x of [.106,w*.5,w-.108]){
    for(let flight=0;flight<3;flight++) {
      const first=flight*15,last=first+15;
      const point=(j:number,h:number)=>pt(x,treadD(first)+(j-first)*stair.run,treadY(j)+h);
      for(let i=first;i<=last;i+=3) {
        m.sill.strut(point(i,-.165),point(i,1.04),.053,6);
      }
      for(const h of [.23,.68,1.04]){
        const end=point(last,h);
        m.sill.strut(point(first,h),end,.053,6);
        if(last<stair.steps)m.sill.strut(end,pt(x,treadD(last),end[1]),.053,6);
        else if(h===1.04) {
          const edge=treadD(last);
          m.sill.chain([end,pt(x,edge+.28,end[1]),pt(x,edge+.28,end[1]-.18),pt(x,edge,end[1]-.18)],.053,6);
        }
      }
    }
  }
}

function escalators({m,g}:MediaPortKit) {
  const width=(stair.left-stair.lift)*.5;
  const n=39,pitch=escalatorRun/n,h=(upper-pavement)/n;
  for(const sign of [-1,1]) {
    const x=stair.lift+width*(1+sign*.5);
    const at=(u:number,d:number,y:number):Vec3=>[x+u,y,stair.edge-d];
    for(const end of [0,1]){
      const y=end?pavement:upper, d=end?comb+escalatorRun:0;
      g.box([width-.018,.26,comb],at(0,d+comb/2,y-.127),m.sill.material);
      for (let j=1;j<9;j++) g.box([1.13,.004,.022],at(0,d+j*comb/9,y+.005),m.base.material);
    }
    m.base.strut(at(0,comb-.31,upper-.542),at(0,comb+escalatorRun-.34,pavement-.542),width-.02,4,.83);
    for(let j=0;j<n;j++) {
      const y=upper-(j+1)*h,d=comb+(j+.5)*pitch;
      g.box([1.36,h+.092,pitch],at(0,d,y-.5*h-.046),m.dark.material);
      g.box([1.35,.018,.032],at(0,d+pitch/2-.016,y),m.sill.material);
      for(const dir of [-1,1])g.box([.042,.012,pitch],at(dir*.65,d,y+.002),m.light.material);
    }
    for(const dir of [-1,1]){
      const u=width*.423*dir;
      const profile=[[.32,upper],[comb-.28,upper],[comb+.25,upper-.148],
        [comb+escalatorRun-.25,pavement+.148],[comb+escalatorRun+.32,pavement],[comb*2+escalatorRun-.32,pavement]];
      let i=0;
      for(const [d,y] of profile) {
        if(i){
          const [p,q]=profile[i-1];
          const a=at(u,p,q+.94),b=at(u,d,y+.94);
          m.glass.quad(at(u,p,q+.17),a,b,at(u,d,y+.17));
          m.dark.strut(a,b,.097,6);
          m.sill.strut(at(u,p,q-.156),at(u,d,y-.156),.282,4,.67);
          m.cold.strut(at(u,p,q+.194),at(u,d,y+.194),.058);
          m.base.strut(at(u-dir*.133,p,q+.059),at(u-dir*.133,d,y+.059),.033,4,.095);
        }
        if(i===0||i===profile.length-1) {
          const end=i?1:-1;
          const bend:Vec3[]=Array.from({length:13},(_,j)=>at(u,d+end*.315*Math.sin(Math.PI*j/12),y+.625+.315*Math.cos(Math.PI*j/12)));
          m.dark.chain(bend,.097,6);
          for(let k=1;k<bend.length;k++)m.glass.triangle(at(u,d,y+.625),bend[k-1],bend[k]);
          m.sill.strut(at(u,d,y+.12),at(u,d,y+.34),.096);
          const dot=at(u,d+end*.103,y+.15);
          m.cold.strut(dot,[dot[0],dot[1],dot[2]+end*.03],.088,8);
        }
        i++;
      }
    }
  }
}
export function theatreAccess(k:MediaPortKit){
  steps(k);
  escalators(k);
}

export function gateAccess(k:MediaPortKit){
  const {m,slab,drum,barrier}=k;
  steps(k,true);
  slab(m.granite,gateSquare,-.117,pavement-.019);
  slab(m.base,eastPlaza,upper-.83,upper-.66);
  slab(m.hull,eastPlaza,upper-.66,upper-.088);
  slab(m.granite,eastPlaza,upper-.088,upper);
  barrier(eastPlaza.slice(0,2),upper);
  barrier(eastPlaza.slice(2),upper);
  for(const [j,p] of eastColumns.entries()){
    drum(m.hull,p,pavement-.019,upper-.83,.456,14);
    drum(m.base,p,pavement-.019,pavement+.22,.472,14);
    drum(m.light,p,upper-1.14,upper-1.07,.483,14);
    if(j===0||j===2)drum(m.vent,p,pavement+.22,pavement+1.245,.458,14);
  }
}
