import { between } from './space-shanghai-block';
import { chair, desks, executiveDesk, teaTable } from './space-shanghai-pudong-shimao-furniture';
import { downlights, liftBank, loop, planter, rounded } from './space-shanghai-pudong-shimao-interiors';
import { office as y, officeLevel, pi, range, sides, type Frame, type Tower } from './space-shanghai-pudong-shimao-kit';

const ceiling=y+2.904;
const hall=-16.402;

// The 2026 fit-out has grey herringbone planks with narrow variations
// along the grain. Keep the brighter pile in the inhabited north wing.
function floorWeave(k: Tower) {
  const {m}=k;
  const unit=.376;
  const pile=(l:number,r:number,a:number,b:number)=>{
    const h=y+.0028;
    m.weave.quad([l,h,a],[l,h,b],[r,h,b],[r,h,a]);
  };
  for(let row=-2;row<31;row++) {
    const a=Math.max(-23.695,-23.695+unit*row), b=Math.min(-12.05,-23.695+unit*(row+3)-.008);
    for(let col=0;col<83;col++) {
      if((col-row+1)%6) continue;
      const u=-18.914+unit*col;
      if(u < -18.75 || (u+14.144)**2+Math.min(0,a+19.332)**2>4.421**2 && u < -14.144) continue;
      const split=.163+.068*Math.sin(col*3+row);
      pile(u,u+split,a,b);
      pile(u+split+.023,u+unit-.012,a,b);
    }
  }
}

function division(k: Tower,t: Frame,l: number,r: number,n: number) {
  const {m}=k, x=(l+r)*.5;
  t.box(m.frame,x,y+.043,0,r-l,.089,.086);
  t.box(m.frame,x,ceiling-.042,0,r-l,.099,.094);
  t.box(m.ivory,x,y+1.074,0,r-l,.114,.037);
  t.pane(m.clear,l,r,y+.068,ceiling-.069,.013);
  for(let i=0;i<=n;i++) t.box(m.frame,l+(r-l)*i/n,y+1.442,0,.061,2.914,.091);
  t.box(m.steel,r-.152,y+1.019,.079,.031,.632,.036);
}

function highBank(k: Tower) {
  const {m}=k,t=k.frame().sub(-2.49,-8.434);
  // The black floor and continuous light arches are specific to the
  // upper lift lobby. Both end bays connect to the white office corridor.
  t.box(m.frame,0,y+.006,0,14.39,.028,4.146);
  for(const s of sides) {
    t.box(m.white,0,y+1.452,s*3.466,13.672,2.921,3.003);
    liftBank(k,t.sub(0,1.968*s,s===1?pi:0),y+.021,2.86,3.278,true);
  }
  for(let i=-2;i<=2;i++) {
    const x=i*3.278;
    for(const s of sides) {
      t.box(m.light,x,y+1.376,s*1.721,.076,2.707,.064);
      for(let j=0;j<4;j++) {
        const p=(n:number):[number,number,number]=>[x,y+2.69+.171*Math.sin(n*pi/8),s*(1.549+.171*Math.cos(n*pi/8))];
        t.rod(m.light,p(j),p(j+1),.065,4);
      }
    }
    t.box(m.light,x,y+2.854,0,.074,.083,3.114);
  }
  for(const s of sides) {
    const end=t.sub(s*10.62,0,s*pi/2);
    end.box(m.ivory,0,y+1.457,-.072,4.316,2.922,.179);
    end.box(m.frame,0,y+.094,.062,4.322,.154,.093);
    end.text(m.bronze,'17',-.3,y+1.68,.085,.522,.393);
    end.box(m.light,0,ceiling-.07,.173,4.04,.057,.11);
    const door=t.sub(s*8.709,-2.104);
    door.box(m.frame,0,ceiling-.142,0,3.59,.287,.138);
    for(const q of sides) {
      door.box(m.frame,q*1.533,y+1.437,0,.105,2.851,.16);
      door.pane(m.clear,q*.853,q*1.53,y,ceiling-.213,.027);
      door.box(m.ivory,q*1.166,y+1.048,.032,.668,.144,.018);
      door.box(m.steel,q*.847,y+1.349,.027,.047,2.731,.079);
    }
  }
  const wall=k.frame();
  wall.box(m.white,-2.377,y+1.441,-3.449,24.856,2.937,.311);
  wall.box(m.white,-14.273,y+1.461,-6.477,2.58,2.961,6.161);
  wall.box(m.white,10.409,y+1.461,-6.619,4.672,2.957,6.469);
}

function shelves(k: Tower,t: Frame) {
  const {m}=k;
  t.box(m.walnut,0,y+1.44,-.01,5.497,2.906,.219);
  for(const d of sides) {
    const w=t.sub(d*1.965,0);
    for(const s of sides) w.box(m.oak,.637*s,y+1.43,.198,.041,2.863,.382);
    for(let i=0;i<6;i++) {
      const high=y+.221+i*.495;
      w.box(m.walnut,0,high,.194,1.262,.039,.365);
      w.box(m.light,0,high-.022,.358,1.179,.011,.033);
      if(i%2===0) {
        for(let j=0;j<5;j++) {
          const h=.203+.033*((j+i)%4);
          w.box([m.ivory,m.oak,m.mat][j%3],-.44+j*.085,high+.017+h/2,.188,.078,h,.182);
        }
        w.round(m.ivory,.344,high+.13,.18,.089,.23,.117);
        w.round(m.white,.344,high+.279,.18,.117,.072,.047);
      } else {
        for(let j=0;j<3;j++) w.box([m.dark,m.white,m.oak][j],.31,high+.047+j*.053,.197,.37,.049,.26);
      }
    }
    t.box(m.ivory,d*.643,y+1.44,.255,1.274,2.853,.237);
    t.box(m.bronze,d*.067,y+1.221,.381,.02,.351,.03);
  }
}

function highWing(k: Tower) {
  const {m}=k,f=k.frame();
  const plan=k.profile(officeLevel).plan;
  k.slab(m.carpet,plan,y-.157,y);
  floorWeave(k);
  k.slab(m.white,plan,ceiling,ceiling+.125);
  // Terminate both transparent window returns in solid partitions. The
  // occupied strip does not share space with an opaque facade simulator.
  const west=plan[92],east=plan[19];
  k.slab(m.ivory,[
    west,between(west,[0,0],.019),[-17.12,-9.409],[-14.082,-9.411],[-14.118,-9.179],[-17.433,-9.129]
  ],y-.009,ceiling+.03);
  k.slab(m.ivory,[east,[12.517,-10.113],[11.39,-9.551],[11.73,-9.212],[12.856,-9.771],[east[0]+.077,east[1]+.092]],y-.009,ceiling+.027);
  for(const i of [2,6,12,17]) {
    const [x,z]=plan[i];
    const r=i===2?.56:.73;
    // Inward rake below the suspended metal ceiling.
    const p=[[-r*.5,-.4],[r*.5,-.4],[r*.5,.4],[-r*.5,.4]];
    const q=p.map(([u,v])=>f.f(x+u,y-.008,z+v+.616));
    const h=p.map(([u,v])=>f.f(x+u-.119,ceiling+.002,z+v+.758));
    for(let j=0;j<4;j++) m.white.quad(q[j],h[j],h[(j+1)%4],q[(j+1)%4]);
  }
  const north=plan[0][1],depth=hall-north;
  for(const x of [plan[2][0],plan[6][0],plan[12][0]]) {
    f.box(m.ivory,x,y+1.441,hall-depth/2,.136,2.928,depth-.028);
    f.box(m.frame,x,y+.057,hall-depth/2,.151,.124,depth-.1);
  }
  const doors=f.sub(0,hall);
  division(k,doors,-18.661,plan[2][0]-1.582,4);
  division(k,doors,plan[2][0]+.081,plan[6][0]-1.537,3);
  division(k,doors,plan[12][0]+.091,10.876,6);
  doors.box(m.frame,11.79,ceiling-.058,0,1.831,.146,.095);
  for(const [x,w] of [[-12.11,1.566],[-6.371,1.498]]) doors.box(m.frame,x,ceiling-.083,0,w,.149,.086);
  f.box(m.frame,-18.969,y+1.457,hall,.484,2.929,.099);
  // Continuous lateral corridor, with low cabinets below the core walls.
  for(const x of [-6.919,-2.647,1.625]) {
    f.box(m.mat,x,y+.381,-13.702,4.178,.758,.509);
    for(let j=0;j<6;j++) {
      const u=x-1.718+j*.69;
      f.box(m.white,u,y+.298,-13.974,.677,.522,.057);
      f.box(m.ivory,u,y+.641,-13.977,.677,.137,.058);
      f.box(m.frame,u,y+.658,-14.016,.077,.022,.014);
    }
  }
  for(const x of [-13.71,-9.49,-5.27,-1.05,3.17,7.39,11.61]) {
    f.box(m.light,x,ceiling-.037,-15.138,2.565,.074,.109);
    f.box(m.frame,x,ceiling-.011,-14.605,1.889,.033,.087);
  }
  f.box(m.white,-14.742,y+1.437,-12.263,5.341,2.939,.117);
  f.box(m.white,10.874,y+1.437,-12.263,3.33,2.939,.117);
  planter(k,f,-16.782,y,-12.897,1.216);
  planter(k,f,11.702,y,-12.911,1.273);
}

function conference(k: Tower) {
  const {m}=k,t=k.frame().sub(7.601,-20.263);
  const panel=t.sub(4.812,0,pi/2);
  panel.box(m.white,0,y+1.464,-.028,6.91,2.929,.086);
  panel.box(m.frame,0,y+1.521,.031,2.395,1.365,.117);
  panel.box(m.dark,0,y+1.53,.104,2.289,1.228,.039);
  panel.box(m.bronze,0,y+.897,.126,.311,.015,.026);
  t.floor(m.ivory,rounded(0,0,5.041,1.416,.177),y+.711,y+.79);
  for(const x of [-1.726,1.726]) t.box(m.oak,x,y+.362,0,.235,.722,.923);
  t.box(m.bronze,0,y+.792,0,3.027,.012,.158);
  for(const x of [-1.77,-.59,.59,1.77]) for(const s of sides) {
    chair(k,t.sub(x,s*1.204,s===1?0:pi),true);
    t.round(m.white,x-.246,y+.841,s*.444,.04,.103,.046);
    t.box(m.ivory,x+.078,y+.798,s*.488,.232,.014,.166);
    t.box(m.frame,x+.104,y+.813,s*.482,.165,.011,.016);
  }
  loop(t,m.bevel,0,ceiling-.014,0,6.217,2.603,.175,.366);
  loop(t,m.light,0,ceiling-.023,0,6.217,2.603,.175,.142);
  for(const s of sides) {
    downlights(k,t,-2.884,ceiling-.014,2.187*s,5,1.442);
    for(let i=0;i<12;i++) {
      const x=3.633*s+i*.054;
      t.box(i%2===0?m.ivory:m.white,x,y+1.483,-2.637+.044*Math.cos(i*pi),.057,2.833,.115);
    }
  }
}

export function highOffice(k: Tower) {
  const {m}=k,f=k.frame();
  highWing(k);
  highBank(k);
  teaTable(k,f.sub(-15.081,-20.029,.132));
  planter(k,f,-12.512,y,-22.672,1.966);
  shelves(k,f.sub(-11.232,-20.057,-pi/2));
  executiveDesk(k,f.sub(-8.771,-20.223,pi/2));
  desks(k,f.sub(-1.382,-20.071));
  conference(k);
  const rails=range(6).map(i=>-10.331+2.139*i);
  for(const z of [-22.19,-20.181,-18.172]) {
    for(const x of rails) f.box(m.light,x,ceiling-.023,z,1.702,.057,.163);
    for(const x of [-8.665,-3.318,.987]) f.box(m.frame,x,ceiling-.011,z-.535,1.726,.034,.142);
  }
  for(const z of [-21.93,-19.752,-17.578]) downlights(k,f,-16.716,ceiling-.012,z,3,1.78);
  f.box(m.ivory,-15.021,ceiling-.091,-16.623,7.015,.197,.172);
  planter(k,f,1.83,y,-22.522,1.313);
}
