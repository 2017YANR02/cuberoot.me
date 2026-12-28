import { localFace, type Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { bay, both, box, halfPi, hallFloor, rim, row, type Shipyard } from './space-shanghai-bund-yangpu-douyin-kit';

const tau=Math.PI*2;
const axis=10.62;
const east=(x:number,z:number)=>localFace(x,z,-halfPi);
function disc(m:Members,f:Face,u:number,y:number,z:number,r:number,inner=0,n=24) {
  const edge=(k:number,radius:number)=>f(u+radius*Math.cos(tau*k/n),y+radius*Math.sin(tau*k/n),z);
  for(const k of row(n)) {
    if(inner) m.quad(edge(k,inner),edge(k,r),edge(k+1,r),edge(k+1,inner));
    else m.triangle(f(u,y,z),edge(k,r),edge(k+1,r));
  }
}

// The November opening photographs show the textile waves below the
// trusses. Adjacent cloths share suspension points but not a flat sheet:
// each cut has its own sag, cross folds, gathered edges and colour order.
function waves({m}:Shipyard) {
  const silk=[m.linen,m.mint,m.yellow,m.blue];
  const rise=12.644, pitch=5.9426;
  for(const run of row(5)){
    const colours=run%2?[3,3,1,1,0,0,2,0]:[0,1,1,3,1,0,0,1];
    for(const b of row(4)) {
      const start=23.99+b*pitch, mid=3.455+run*3.585, sway=Math.cos(2*run+b);
      const point=(i:number,j:number):Vec3=>{
        const u=i/10,v=j/8,k=2*v-1;
        const weight=Math.sin(Math.PI*u);
        const fluting=Math.sin(k*8+3*u+run);
        const sag=4.715+.58*sway+.873*Math.cos(4*u+run*.93-b);
        const x=start+u*pitch+weight*(.372*fluting+.333*k);
        const z=mid+1.689*k+weight*(.27*Math.sin(6*u+run)+.18*sway);
        const y=rise-weight*(sag+.612*fluting-.773*k*k)-.19*Math.cos(k*halfPi);
        return [x,y,z];
      };
      for(const i of row(10)) for(const j of row(8)) {
        const mat=silk[colours[(j+(b%2)*2)%8]];
        mat.quad(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j));
      }
    }
    for(const b of row(5)) {
      const x=23.99+b*pitch,z=3.455+run*3.585;
      m.grey.strut([x,12.647,z-1.685],[x,12.647,z+1.685],.057);
      for(const s of both) m.grey.strut([x,12.61,z+s*1.56],[x,12.91,z+s*1.56],.031);
    }
  }
  // Luminous tilted rope wheels in front of the high end window. Alternate
  // outer and inner hoops so every spoke twists one step around its rim.
  for(const [i,[x,y,z,r]] of [
    [4.42,8.47,10.9,1.28],[8.16,9.22,5.61,1.76],[10.36,10.52,15.11,1.68],
    [15.52,8.34,14.37,1.36],[17.51,10.03,6.34,1.72],[21.62,10.9,10.8,1.48],
  ].entries()) {
    const a=.33+Math.sin(i*1.3)*.52,tilt=.47+.49*(i%3);
    const p=(j:number,k:number):Vec3=>{
      const t=tau*j/20, u=r*k*Math.cos(t),v=r*k*Math.sin(t)*Math.cos(tilt);
      return [x+u*Math.cos(a)-v*Math.sin(a),y+r*k*Math.sin(t)*Math.sin(tilt),z+u*Math.sin(a)+v*Math.cos(a)];
    };
    for(const k of [1,i%2?.77:.41])m.lamp.chain(row(20).map(j=>p(j,k)),.061,4,true);
    for(const j of row(10))m.lamp.strut(p(j*2,1),p(j*2+2,i%2?.77:.41),.045);
    for(const j of [3,8,16]) {
      const v=p(j,1), tx=23.99+Math.round((v[0]-23.99)/pitch)*pitch;
      m.grey.strut(v,[tx,12.973,v[2]],.026);
    }
  }
}

// The captain's stand has three illuminated scuttles, a roof beacon, yellow
// bollard, an exposed pipe and a freestanding brass anchor. Face due east.
function bridge(site:Shipyard) {
  const {m,sign}=site;
  const f=east(16.77,axis);
  bay(m.china,f,-1.96,1.707,hallFloor,3.676,-1.205,.25);
  box(m.mint,-.073,1.011,.283,3.528,1.203,.12,f);
  box(m.china,0,3.712,-.029,4.92,.213,3.33,f);
  box(m.grey,0,3.844,-.037,4.948,.096,3.351,f);
  box(m.lamp,0,3.809,1.671,4.87,.04,.065,f);
  box(m.gold,2.037,1.978,1.002,.271,3.269,.268,f);
  box(m.china,-2.122,1.991,1.193,.287,3.282,.307,f);
  box(m.grey,-.111,1.626,.798,3.895,.123,1.18,f);
  box(m.lamp,-.132,1.534,1.376,3.873,.047,.032,f);
  for(const i of [-1,0,1]) {
    const u=-.187+i*1.024;
    disc(m.grey,f,u,2.284,.281,.487);
    disc(m.lamp,f,u,2.284,.295,.441,.366);
    disc(m.blue,f,u,2.284,.312,.363);
    disc(i===0?m.gold:m.mint,f,u+.088,2.259,.317,.184,0,10);
    m.linen.triangle(f(u-.078,2.26,.328),f(u-.245,2.378,.328),f(u-.245,2.152,.328));
  }
  m.grey.chain([f(-.625,3.51,.343),f(-.625,3.282,.343),f(1.338,3.282,.343),
    f(1.454,3.143,.343),f(1.454,.72,.343)],.066,6);
  disc(m.grey,f,0,4.332,1.162,.468,0,24);
  disc(m.shell,f,0,4.332,1.173,.368,0,24);
  box(m.grey,0,4.07,.887,.146,.437,.464,f);
  box(m.china,1.493,3.003,1.226,1.708,.526,.114,f);
  sign(f,'MEET178',[1.493,3.011,1.291],1.468,.226,m.blue,.021);
  // Wheel centre and curved flukes of the small floor anchor.
  const anchor=(u:number,y:number)=>f(1.387+u,y,1.414);
  m.gold.chain([anchor(-.48,.936),anchor(-.322,.669),anchor(0,.55),anchor(.322,.669),anchor(.48,.936)],.102);
  m.gold.strut(anchor(0,.52),anchor(0,1.307),.097);
  m.gold.strut(anchor(-.27,1.095),anchor(.27,1.095),.075);
  disc(m.gold,f,1.387,1.357,1.419,.114,.058,16);
  box(m.grey,1.387,.433,1.426,.847,.169,.332,f);
  // A freestanding sign post to the right of the stand.
  box(m.grey,3.357,1.576,1.457,.083,2.388,.081,f);
  box(m.grey,3.357,.423,1.457,.444,.145,.442,f);
  box(m.china,3.357,2.233,1.457,.777,1.081,.091,f);
  box(m.gold,3.357,2.579,1.517,.539,.098,.042,f);
  for(const y of [2.296,2.186,2.076,1.966])box(m.grey,3.357,y,1.517,.462,.04,.018,f);
}

function stalls(site:Shipyard) {
  const {m,drum}=site;
  for(const s of both) {
    const x=28.17,z=axis+s*5.357;
    // Stepped edges face out. The western end has a silver canopy, the
    // other wears the stack of frosted rings seen at the November market.
    drum(m.grey,[x,.618,z],1.81,.544,2.11,20);
    for(let i=0;i<3;i++) {
      const r=2.19+i*.15;
      drum(s<0?m.china:m.oak,[x,.929+i*.177,z],r,.179,r-.017,20);
    }
    for(const j of row(6)) {
      const a=tau*j/6;
      const p=(r:number,y:number):Vec3=>[x+r*Math.cos(a),y,z+r*Math.sin(a)];
      m.shell.chain([p(1.85,1.371),p(1.85,3.677),p(1.21,4.707)],.059);
      m.grey.strut(p(2.637,3.112),p(1.21,4.711),.056);
      m.lamp.strut(p(2.011,3.336),p(2.011,3.612),.095,6);
      // Small vessels, plinths and product shelves, in separated groups.
      const q=p(1.648,1.481);
      box(s<0?m.blue:m.china,...q,.53,.154,.456);
      drum(j%2?m.china:m.gold,p(1.648,1.669),.099,.222,.153,8);
      drum(j%2?m.grey:m.mint,p(2.2,1.488),.136,.147,.119,8);
    }
    if(s<0) {
      for(let j=0;j<4;j++){
        const r=2.62-j*.339;
        drum(m.china,[x,3.36+j*.299,z],r,.256,r-.069,24);
        rim(m.lamp,[x,3.212+j*.299,z],r,.045,20);
      }
    } else {
      drum(m.shell,[x,3.91,z],1.62,.687,2.38,24);
      rim(m.lamp,[x,3.456,z],2.283,.064,20);
      rim(m.grey,[x,3.301,z],2.671,.072,20);
    }
    const board=east(x+2.502,z);
    box(m.linen,0,2.931,0,2.391,.509,.061,board);
    for(const j of [-1,1])
      box(m.grey,j*.882,3.241,0,.041,.213,.039,board);
    disc(m.blue,board,-.928,2.921,.036,.137,0,12);
    for(const j of [-.531,-.196,.117,.434,.732])box(m.bronze,j,2.915,.049,.193,.051,.038,board);
  }
}

function record(site:Shipyard) {
  const {m}=site,f=east(-4.626,14.84);
  bay(m.coal,f,-.39,.46,hallFloor,.643,-.276,.091);
  // The disc can be seen from either side, and has no media attached.
  disc(m.coal,f,0,2.033,.24,1.66,0,48);
  disc(m.shade,f,0,2.033,.258,.769,0,36);
  for(const j of row(7))disc(m.grey,f,0,2.033,.254,.88+j*.112,.865+j*.112,32);
  disc(m.blue,f,0,2.033,.267,.597,.559,32);
  disc(m.lamp,f,.023,2.057,.28,.041,0,12);
  for(const y of [1.864,1.922,2.183])box(m.mint,.052,y,.286,.496,.017,.024,f);
  for(const j of row(24)){
    const a=2*Math.PI*j/24,b=2*Math.PI*(j+1)/24;
    const outer=(v:number,d:number)=>f(1.66*Math.cos(v),2.033+1.66*Math.sin(v),d);
    m.coal.quad(outer(a,.241),outer(a,-.018),outer(b,-.018),outer(b,.241));
    m.coal.triangle(outer(b,-.018),outer(a,-.018),f(0,2.033,-.018));
  }
  disc(m.coal,f,1.622,3.139,.141,.288,0,20);
  m.grey.strut(f(1.622,3.129,.284),f(1.099,1.732,.284),.063,8);
  m.coal.strut(f(1.124,1.852,.284),f(1.059,1.637,.284),.126);
  m.lamp.chain([f(1.987,hallFloor,-.16),f(1.987,3.351,-.16),f(1.814,3.527,-.16),f(.27,3.527,-.16)],.044);
}

// A flare of portrait displays around the concrete pier. Tilt follows the
// slope of each stave. Screen contents are static, coloured insets only.
function screens({m,drum}:Shipyard) {
  const x=6.162,z=1.232;
  drum(m.grey,[x,.448,z],1.026,.194,1.026,20);
  for(const i of row(13)) {
    const angle=-1.317+i*.216;
    const f=localFace(x,z,angle);
    const p=(y:number)=>.914+.179*Math.max(0,y-1.29)**2;
    const rail=(y:number)=>f(0,y,p(y));
    const levels=[.51,1.302,1.843,2.406,2.939,3.473];
    m.grey.chain(levels.map(rail),.058);
    for(let j=0;j<levels.length-1;j++) {
      const a=levels[j],b=levels[j+1];
      m.lamp.quad(f(.008,a,p(a)+.036),f(.008,b,p(b)+.036),f(-.008,b,p(b)+.036),f(-.008,a,p(a)+.036));
    }
    for(const j of row(4)){
      if(j===0&&i%3===1)continue;
      const y=1.227+j*.47+(i%2)*.158;
      const w=i===6&&j===0?.434:.221,h=w*1.603;
      m.coal.strut(rail(y),f(0,y,p(y)+.106),.039);
      const pane=(u:number,t:number,q:number)=>f(u,y+t,p(y)+t*(p(y+.1)-p(y-.1))*5+q);
      const fill=(mat:Members,c:number,b:number,w:number,h:number,q:number)=>
        mat.quad(pane(c+w/2,b-h/2,q),pane(c+w/2,b+h/2,q),pane(c-w/2,b+h/2,q),pane(c-w/2,b-h/2,q));
      fill(m.coal,0,0,w,h,.106);
      fill([m.blue,m.shade,m.mint,m.bronze][(i+j)%4],0,0,w*.876,h*.879,.11);
      fill(j%2?m.china:m.coal,-w*.143,-h*.213,w*.449,h*.031,.115);
      fill(m.china,w*.319,.222*h,w*.074,w*.083,.116);
    }
  }
}
export function marketHall(site:Shipyard) {
  waves(site);
  bridge(site);
  stalls(site);
  record(site);
  screens(site);
}
