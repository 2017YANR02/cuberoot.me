import type { Face } from './space-shanghai-block';
import { back,first,flank,rail,rod,section,signs,type Yard } from './space-shanghai-bund-yangpu-dock-kit';

export const wallHalf=12.61;
export const wide=15.54;
export const surveyNorth=-35.26;
export const riverFront=32.18;
export const terrace=4.84;
export const upperFront=27.74;
export const spacing=(upperFront-surveyNorth)/7;
export const ridge=(x:number)=>12.78-Math.abs(x)*.239;
const south:Face=(x,y,z=0)=>first.at(x,y,riverFront+z);

type Light = [l:number,r:number,count:number];
const outer=wallHalf;
const a=first.at;

// A metal sandwich panel outside and a separate pale workroom liner.
// The windows have both reveals. Opaque vision panels are confined to the
// below-grade service storeys for which no interior has been published.
function lining(k:Yard,f:Face,l:number,r:number,b:number,t:number,pale=false) {
  const {m}=k;
  if (r-l<.003||t-b<.003)return;
  const outside=pale?m.pearl:m.panels;
  outside.quad(f(r,b),f(r,t),f(l,t),f(l,b),r,b,l,t);
  if(t>0) m.white.quad(f(l,b,-.19),f(l,t,-.19),f(r,t,-.19),f(r,b,-.19),l,b,r,t);
}

function windows(k:Yard,f:Face,l:number,r:number,b:number,t:number,bays:Light[],pale=false) {
  const {m}=k;
  let x=l;
  for(const [u,v,n] of bays) {
    lining(k,f,x,u,b,t,pale);
    const pane=b<0?m.darkGlass:m.clear;
    pane.quad(f(v,b,-.083),f(v,t,-.083),f(u,t,-.083),f(u,b,-.083),v,b,u,t);
    for (const y of [b,t]) section(m.steel,f,u-.035,v+.035,y-.033,y+.033,-.201,.021);
    for(let j=0;j<=n;j++) {
      const mid=u+j*(v-u)/n;
      section(m.white,f,mid-.03,mid+.03,b+.017,t-.017,-.195,.015,'y');
    }
    x=v;
  }
  lining(k,f,x,r,b,t,pale);
}

// The two long elevations are set back from the corrugated screen.
// Keep the west access door and the three rows of ribbon windows open.
function longElevation(k:Yard,e:number) {
  const {m}=k;
  const f=flank(a,e,outer);
  const start=e===1?-riverFront:surveyNorth,end=e===1?-surveyNorth:riverFront;
  const ribbon=(low:number,high:number,ids:number[],pale=false)=>{
    const lights:Light[]=ids.map(i=>{
      const z=surveyNorth+(i+.5)*spacing;
      return [-e*z-3.46,-e*z+3.46,7];
    });
    windows(k,f,start,end,low,high,lights.sort((a,b)=>a[0]-b[0]),pale);
  };
  lining(k,f,start,end,-first.depth,-3.51);
  ribbon(-3.51,-2.68,[1,3,5]);
  lining(k,f,start,end,-2.68,0);
  const u=-27.59,v=-25.71;
  if(e===-1) {
    lining(k,f,start,u,0,2.37);
    lining(k,f,v,end,0,.96);
    const lights:Light[]= [1,2,3,4,5,6].map(i=>{
      const z=surveyNorth+(i+.5)*spacing;return [z-3.46,z+3.46,7];
    });
    windows(k,f,v,end,.96,1.776,lights);
    lining(k,f,v,end,1.776,2.37);
    lining(k,f,start,end,2.37,terrace);
    for(const x of [u,v]) section(m.steel,f,x-.044,x+.044,-.033,2.37,-.22,.038);
    section(m.steel,f,u-.059,v+.059,2.341,2.427,-.229,.129);
  } else {
    lining(k,f,start,end,0,.96);
    ribbon(.96,1.776,[0,1,2,3,4,5,6]);
    lining(k,f,start,end,1.776,terrace);
  }
  for (let i=0;i<8;i++) {
    const z=surveyNorth+i*spacing;
    section(m.iron,f,-e*z-.029,-e*z+.029,-first.depth+.14,terrace,.001,.038);
    section(m.white,f,-e*z-.164,-e*z+.164,0,terrace,-.416,-.185);
  }
  for(const y of [-8.03,-5.38,-.28,2.44]) rod(m.iron,f,[start,y,.009],[end,y,.009],.029,.029);
  const up=flank(a,e,wide-.13);
  const west=e===1?-upperFront:surveyNorth,east=e===1?-surveyNorth:upperFront;
  const lights: Light[]=[];
  for(let i=0;i<7;i++) {
    const z=surveyNorth+(i+.5)*spacing;
    lights.push([-e*z-3.5,-e*z+3.5,7]);
    // The hanging ribs fold down below the soffit of the projecting head.
    for(let j=0;j<9;j++) {
      const v=-e*z-4.5+j;
      section(m.pearl,up,v-.055,v+.055,4.036,ridge(wide)-.041,-.025,.209);
      section(m.steel,up,v-.057,v-.047,4.052,ridge(wide)-.067,.205,.265);
    }
  }
  lining(k,up,west,east,4.046,7.45,true);
  windows(k,up,west,east,7.45,8.026,lights.sort((a,b)=>a[0]-b[0]),true);
  lining(k,up,west,east,8.026,ridge(wide)-.052,true);
  section(m.pearl,f,e===1?-upperFront:surveyNorth,e===1?-surveyNorth:upperFront,
    4.045,4.174,-.081,wide-outer-.093);
  // Workroom lining closes the underside of the overhang at the inner wall.
  section(m.white,f,west,east,4.77,4.904,-.274,wide-outer-.248);
  for(let j=0;j<=7;j++) {
    const z=surveyNorth+j*spacing;
    section(m.pearl,f,-e*z-.206,-e*z+.206,4.71,8.742,wide-outer-.516,wide-outer-.276);
    section(m.white,f,-e*z-.218,-e*z+.218,4.486,4.973,-.233,wide-outer-.29);
  }
}

function southFace(k:Yard) {
  const {m}=k;
  const f=south;
  lining(k,f,-outer,outer,-first.depth,-5.79);
  const pair:Light[]=[[-7.585,-4.824,3],[4.824,7.585,3]];
  windows(k,f,-outer,outer,-5.79,-5.081,pair);
  for(const x of [-6.205,6.205]) for(let i=0;i<6;i++) {
    const y=-5.725+i*.112;
    rod(m.steel,f,[x-1.346,y,.001],[x+1.346,y,.001],.083,.041);
  }
  lining(k,f,-outer,outer,-5.081,-3.152);
  windows(k,f,-outer,outer,-3.152,-2.418,pair);
  lining(k,f,-outer,outer,-2.418,-.079);
  for(let i=-12;i<13;i++) {
    const x=i*1.006;
    section(m.iron,f,x-.009,x+.009,-10.316,-.255,.001,.008);
  }
  for(const y of [-8.41,-5.98,-3.51])rod(m.iron,f,[-outer,y,.012],[outer,y,.012],.024,.023);
  for(const x of [-11.26,-6.93,-2.86,2.86,6.93,11.26])
    section(m.edge,f,x-.88,x+.88,-10.41,-9.895,-.034,.756);

  // Leave a genuine double-leaf passage from the transverse bridge.
  windows(k,f,-outer,-1.003,0,2.406,[[-7.602,-4.812,3],[-2.786,-1.003,2]]);
  windows(k,f,1.003,9.593,0,2.406,[[1.003,2.786,2],[4.812,7.602,3]]);
  lining(k,f,11.54,outer,0,2.406);
  lining(k,f,-outer,outer,2.406,terrace);
  for (const x of [-1.003,1.003,9.593,11.54]) {
    section(m.iron,f,x-.044,x+.044,-.01,2.476,-.221,.062);
  }
  section(m.steel,f,-2.87,2.87,2.383,2.482,-.219,.109);
  section(m.iron,f,9.549,11.58,2.37,2.477,-.237,.093);
  for(const e of signs) {
    const x=e*.991;
    // Recessed, open leaves and paired pull handles.
    m.clear.quad(f(x,.057,-.211),f(x,2.324,-.211),f(x,2.324,-1.13),f(x,.057,-1.13));
    rod(m.steel,f,[x,.012,-1.136],[x,2.356,-1.136],.051);
    rod(m.iron,f,[x-e*.066,.71,-.983],[x-e*.066,1.391,-.983],.037);
    for(const y of [.743,1.351])rod(m.iron,f,[x,y,-.983],[x-e*.076,y,-.983],.03);
  }
  m.clear.quad(f(-7.9,2.715,.027),f(-7.9,2.627,1.159),f(7.9,2.627,1.159),f(7.9,2.715,.027));
  for(let j=-8;j<=8;j++) {
    const x=j*.979;
    rod(m.steel,f,[x,2.741,-.044],[x,2.631,1.176],.045,.079);
    rod(m.steel,f,[x,2.967,.016],[x,2.675,.996],.021);
  }
  rod(m.steel,f,[-7.961,2.642,1.155],[7.961,2.642,1.155],.048,.079);
  for(const x of [-8.704,8.704]) {
    section(m.white,f,x-.079,x+.079,2.04,2.207,-.013,.268);
    section(m.light,f,x-.071,x+.071,2.036,2.143,.262,.303);
  }
}

function transverseBridge(k:Yard) {
  const {m}=k;
  const l=first.r+.036;
  section(m.slab,a,-l,l,-.217,0,riverFront,35.52);
  rod(m.iron,a,[-l,-.236,35.397],[l,-.236,35.397],.167,.138);
  rail(m.iron,a,-l+.034,l-.034,0,35.414,true);
  for(const e of signs) {
    rail(m.iron,a,e>0?outer:-l+.044,e>0?l-.044:-outer,0,riverFront+.083,true);
    rod(m.steel,a,[e*outer,-4.682,riverFront+.227],[e*(outer+.89),-.069,35.198],.273,.228);
    rod(m.pearl,a,[e*(outer+.89),-.102,35.188],[e*14.996,4.609,35.231],.266,.318);
    for(let i=0;i<4;i++) {
      const x=e*(outer+.06+i*1.49);
      rod(m.steel,a,[x,-.271,riverFront],[x,-.271,35.445],.16,.145);
    }
  }
  // A second, shorter service bridge descends to the west apron.
  const w=flank(a,-1,outer);
  section(m.gate,w,-29.08,-24.22,-.225,0,.002,first.r-outer+.035);
  for (const u of [-29.006,-24.306]) {
    rod(m.iron,w,[u,1.103,.004],[u,1.103,5.465],.079);
    for (let i=0;i<5;i++) rod(m.iron,w,[u,0,i*1.336+.023],[u,1.112,i*1.336+.023],.063);
    for (const y of [.37,.734])rod(m.iron,w,[u,y,.016],[u,y,5.429],.038);
  }
  for(let i=0;i<9;i++) {
    const x=-29.08-.284*(i+.5);
    section(m.steel,w,x-.142,x+.142,-.17*i-.143,-.17*i,1.499,2.7);
  }
  section(m.gate,w,-31.654,-29.076,-1.699,-1.515,.044,1.495);
  rod(m.iron,w,[-29.09,-.173,2.654],[-31.635,-1.565,2.654],.102,.196);
  rod(m.iron,w,[-29.09,1.08,2.654],[-31.635,-.312,2.654],.071);
  for (let j=0;j<5;j++) {
    const u=-29.09-j*.633;
    rod(m.iron,w,[u,-.169-j*.348,2.654],[u,1.101-j*.348,2.654],.046);
  }
}

function viewingBay(k:Yard) {
  const {m}=k, y=terrace;
  // The south end of the hall steps back above its entrance. A glazed
  // enclosure sits at the east corner of the resulting viewing terrace.
  section(m.panels,a,-outer,8.241,y-.266,y,upperFront,riverFront);
  section(m.slab,a,8.241,outer,y-.271,y,31.411,riverFront);
  section(m.slab,a,12.193,outer,y-.277,y,upperFront,31.406);
  rail(m.black,a,-outer+.041,8.224,y,riverFront-.086,true,1.141);
  rail(m.black,a,8.256,outer-.039,y,riverFront-.073,true,1.141);
  const west=flank(a,-1,outer-.049);
  rail(m.black,west,upperFront,riverFront-.128,y,0,true);
  const view:Face=(x,h,z=0)=>a(x,h,upperFront+z);
  windows(k,view,-wide+.146,wide-.146,y,8.966,[[-6.63,6.63,16]],true);
  rod(m.steel,view,[-6.68,7.361,-.094],[6.68,7.361,-.094],.097,.068);
  m.clear.triangle(view(-6.631,8.942,-.074),view(6.631,8.942,-.074),view(0,12.488,-.074));
  for (const e of signs) {
    const x=e*6.631;
    const p=view(x,8.946),q=view(e*(wide-.134),8.946),r=view(0,12.515);
    const P=view(x,8.946,-.174),Q=view(e*(wide-.134),8.946,-.174),R=view(0,12.515,-.174);
    if(e===1){m.pearl.triangle(p,q,r);m.white.triangle(R,Q,P);}
    else {m.pearl.triangle(q,p,r);m.white.triangle(R,P,Q);}
    // This vertical rail and the diagonal head frame the central glazed gable.
    rod(m.steel,view,[e*6.628,8.948,-.081],[0,12.483,-.081],.101);
  }
  for(let j=-7;j<=7;j++) {
    const x=j*6.63/8;
    rod(m.steel,view,[x,8.93,-.091],[x,12.493-Math.abs(x)*.534,-.091],.071);
  }

  // The stair footprint is fitted to the visible enclosure. Two short
  // returns keep the escape landing clear beneath the glazed roof.
  const stride=.214,rise=y/28,turn=28.366;
  section(m.slab,a,8.255,12.192,y/2-.173,y/2,upperFront-.221,turn);
  for(let j=0;j<14;j++) {
    const z=turn+j*stride,h=(14-j)*rise,H=(15+j)*rise;
    section(m.slab,a,10.386,12.186,h-.15,h,z,z+stride);
    section(m.slab,a,8.254,10.263,H-.15,H,z,z+stride);
  }
  for(const e of signs) {
    const x=e>0?11.872:8.523;
    rod(m.iron,a,[x,y/2-.184,turn],[x,e>0?-.13:y-.31,turn+14*stride],.126,.185);
  }
  for(const z of [turn,turn+3.058]) {
    section(m.steel,a,10.267,10.378,-.069,y+1.048,z-.073,z+.045);
  }
  for(const h of [.071,1.014]) {
    rod(m.steel,a,[10.323,y/2+h,turn],[10.323,h,turn+14*stride],.059);
    rod(m.steel,a,[10.318,y/2+h,turn],[10.318,y+h,turn+14*stride],.057);
  }
  for(const x of [8.228,12.2]) {
    const end=x>10?riverFront-.154:30.462;
    m.clear.quad(a(x,y,upperFront),a(x,y+2.642,upperFront),a(x,y+2.642,end),a(x,y,end));
    for(let j=0;j<4;j++){
      const z=upperFront+(end-upperFront)*j/3;
      rod(m.steel,a,[x,y,z],[x,y+2.699,z],.054);
    }
    rod(m.steel,a,[x,y+2.644,upperFront],[x,y+2.644,riverFront-.135],.068);
  }
  const front=riverFront-.155;
  m.clear.quad(a(8.224,y,front),a(12.194,y,front),a(12.194,y+2.647,front),a(8.224,y+2.647,front));
  m.clear.quad(a(8.224,y+2.67,upperFront),a(8.224,y+2.67,front),a(12.194,y+2.67,front),a(12.194,y+2.67,upperFront));
  for(let j=0;j<=4;j++){
    const x=8.224+j*.994;
    rod(m.steel,a,[x,y,front],[x,y+2.657,front],.05);
    rod(m.steel,a,[x,y+2.662,upperFront],[x,y+2.662,front],.05);
  }
}

function rear(k:Yard) {
  const {m}=k;
  const f=back(a,surveyNorth);
  lining(k,f,-outer,outer,-first.depth,4.828);
  lining(k,f,-wide+.143,wide-.143,4.828,8.978,true);
  const p=f(-wide+.143,8.965),q=f(wide-.143,8.965),r=f(0,12.578);
  m.pearl.triangle(p,q,r);
  m.white.triangle(f(0,12.578,-.187),f(wide-.143,8.965,-.187),f(-wide+.143,8.965,-.187));
  // In the 2024 north-west aerial three paired-fan air coolers sit
  // below this end, piped back across the open base of the dock.
  for (let j=0;j<3;j++) {
    const x=-6.363+3.56*j;
    section(m.edge,f,x-1.454,x+1.454,-10.41,-10.158,3.215,6.72);
    section(m.steel,f,x-1.251,x+1.251,-10.162,-8.577,3.413,6.572);
    for(const d of [4.28,5.728]) {
      m.black.strut(f(x,-8.617,d),f(x,-8.461,d),1.238,12);
      for(let q=-4;q<=4;q++) {
        const span=Math.sqrt(.36-(q*.121)**2);
        rod(m.iron,f,[x-span,-8.46,d+q*.121],[x+span,-8.46,d+q*.121],.053);
      }
    }
    for(const e of signs) {
      m.steel.chain([f(x+.27*e,-9.03,3.48),f(x+.27*e,-9.03,1.114),
        f(x+.27*e,-6.94,1.114),f(x+.27*e,-6.94,-.03)],.143,6);
    }
  }
}

// A light service landing is fixed to the north elevation. It carries two
// broad loading doors, a clerestory strip and a simple safety cage, leaving
// the archaeology bridge and the public apron below unobstructed.
function serviceLanding(k: Yard) {
  const { m } = k;
  const f = back(a, surveyNorth);
  const left = -6.34, right = 6.34, depth = 2.16, y = terrace + .06;
  section(m.slab, f, left, right, y - .11, y, 0, depth);
  for (const x of [left, 0, right]) {
    rod(m.steel, f, [x, y - .02, .08], [x, y - .02, depth], .082, .069);
    rod(m.steel, f, [x, y - .02, depth], [x, y + 1.11, depth], .066, .052);
  }
  rod(m.steel, f, [left, y + 1.11, depth], [right, y + 1.11, depth], .071, .057);
  rail(m.iron, f, left, right, y, depth, true, 1.12);
  for (const x of [left + 2.11, left + 4.22, left + 6.33, left + 8.44, left + 10.55])
    rod(m.steel, f, [x, y + .04, depth], [x, y + 1.06, depth], .026, .022);

  for (const x of [-2.17, 2.17]) {
    const w = 2.24;
    m.clear.quad(f(x - w / 2, .13, -.221), f(x - w / 2, 2.69, -.221),
      f(x + w / 2, 2.69, -.221), f(x + w / 2, .13, -.221));
    for (const u of [-w / 2, 0, w / 2])
      rod(m.steel, f, [x + u, .16, -.238], [x + u, 2.68, -.238], .037, .032);
    rod(m.steel, f, [x - w / 2, 2.68, -.238], [x + w / 2, 2.68, -.238], .043, .037);
    rod(m.steel, f, [x - w / 2, .16, -.238], [x + w / 2, .16, -.238], .043, .037);
  }
  m.clear.quad(f(left + .18, 3.02, -.223), f(left + .18, 3.43, -.223),
    f(right - .18, 3.43, -.223), f(right - .18, 3.02, -.223));
  for (let i = 0; i <= 12; i++) {
    const x = left + .18 + (right - left - .36) * i / 12;
    rod(m.steel, f, [x, 3.01, -.241], [x, 3.44, -.241], .024, .021);
  }
  section(m.light, f, left + .14, right - .14, 2.88, 2.94, -.258, -.224);
  section(m.light, f, left + .14, right - .14, y + .042, y + .084, depth + .02, depth + .058);
}

export function station(k:Yard) {
  southFace(k);
  for(const e of signs)longElevation(k,e);
  rear(k);
  serviceLanding(k);
  transverseBridge(k);
  viewingBay(k);
}
