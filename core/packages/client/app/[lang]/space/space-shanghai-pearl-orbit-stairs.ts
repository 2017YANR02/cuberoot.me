import { localFace } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { band, deck, deg, faceAt, polar, trim } from './space-shanghai-pearl-base-kit';
import { level, type FlightKit } from './space-shanghai-pearl-orbit-kit';

// Fit into the north coffer in pearlLowerShell. All dimensions between
// landings are inferred, not a survey or an egress design.
const west = 260*deg, a = 265*deg, b = 275*deg, east = 280*deg;
const r0 = 15.4, r1 = 17.53, r2 = 17.77, r3 = 19.9;
const slab = .302, treads = 11, flights = 4;
const rise = (level-deck)/(flights*(treads+1));
const y = (flight:number) => deck+(level-deck)*flight/flights;

function across(mat:Members,angle:number,inner:number,outer:number,low:number,high:number,forward=true) {
  const [s,t]=forward?[inner,outer]:[outer,inner];
  mat.quad(polar(angle,s,low),polar(angle,t,low),polar(angle,t,high),polar(angle,s,high));
}

function landing({m}:FlightKit,i:number) {
  const reverse=i%2===1;
  const [start,end]=reverse?[west,a]:[b,east];
  const top=y(i);
  band(m.enamel,[[r0,top],[r0,top-slab],[r3,top-slab],[r3,top]],1,start,end);
  band(m.stone,[[r3,top],[r0,top]],1,start,end);
  across(m.rim,reverse?end:start,i===4?r0:r1,r2,top-slab,top,reverse);
  across(m.enamel,reverse?start:end,r0,r3,top-slab,top,!reverse);
  if(i===4) {
    // The upper return is already in the lower shell. Only the void
    // over the inner flight needs a transverse balustrade here.
    const face=localFace(0,0,b);
    across(m.glass,b,r0+.037,r2,top+.097,top+1.051);
    m.silver.strut(face(r0,top+1.061),face(r2+.079,top+1.061),.065,10);
    for(const r of [r0+.074,16.621,r2+.034]) {
      m.rim.strut(face(r,top),face(r,top+1.071),.046);
    }
    m.rim.strut(face(r0,top+.064),face(r2,top+.064),.091,4,.12);
  }
}

function stair(k:FlightKit,i:number) {
  const {m}=k;
  const forward=i%2===1;
  const [lo,hi]=forward?[r2,r3]:[r0,r1];
  const start=forward?a:b, end=forward?b:a;
  const angle=(u:number)=>start+u*(end-start);
  const base=(u:number)=>y(i)+(y(i+1)-y(i))*u;
  for(let j=0;j<=treads;++j) {
    const h=y(i)+j*rise;
    const a0=angle(j/treads);
    across(m.steel,a0,lo,hi,h,h+rise,!forward);
    if(j===treads) break;
    const high=h+rise, a1=angle((j+1)/treads);
    const [p,q]=forward?[a0,a1]:[a1,a0];
    const u=base(j/treads)-slab,v=base((j+1)/treads)-slab;
    const [low,top]=forward?[u,v]:[v,u];
    band(m.stone,[[hi,high],[lo,high]],1,p,q);
    const left=forward?p+.0019:q-.0041, right=left+.0022;
    band(m.rubber,[[hi-.332,high+.003],[lo+.333,high+.003]],1,left,right);
    band(m.amber,[[lo+.314,high+.003],[lo+.128,high+.003]],1,left,right);
    band(m.amber,[[hi-.128,high+.003],[hi-.314,high+.003]],1,left,right);
    m.liner.quad(polar(p,lo,low),polar(p,hi,low),polar(q,hi,top),polar(q,lo,top));
    for(const r of [lo,hi]) {
      const s=polar(p,r,low),t=polar(q,r,top),upper=polar(p,r,high),last=polar(q,r,high);
      if(r===lo) m.rim.quad(upper,s,t,last);
      else m.rim.quad(s,upper,last,t);
    }
  }
  for(const r of [lo+.081,hi-.081]) {
    const at=(t:number,d:number)=>polar(angle(t),r,base(t)+d);
    for(let j=0;j<5;++j) {
      const p=j/5,q=(j+1)/5;
      m.glass.quad(at(p,.171),at(p,1.051),at(q,1.051),at(q,.171));
      m.rim.strut(at(p,.159),at(q,.159),.058,4,.078);
      m.silver.strut(at(p,1.061),at(q,1.061),.067,10);
    }
    for(let j=0;j<=5;++j) {
      const t=j/5;
      // The first and last rail posts straddle the landing sill.
      m.steel.strut(at(t,-.102),at(t,1.069),.048);
    }
  }
}

function rails({m}:FlightKit) {
  for(let i=1;i<=3;++i) {
    const top=y(i),reverse=i%2===1;
    const [outside,join]=reverse?[west,a]:[east,b];
    const away=outside+(join-outside)*.067;
    const last=localFace(0,0,away);
    for(const r of [r0+.081,r3-.081]) {
      const p=polar(join,r,top+1.061),q=polar(away,r,top+1.061);
      m.silver.strut(p,q,.067,10);
      m.steel.strut(last(r,top),q,.049);
      m.glass.quad(p,q,last(r,top+.114),polar(join,r,top+.114));
    }
    m.silver.strut(last(r0+.081,top+1.061),last(r3-.081,top+1.061),.067,10);
    across(m.glass,away,r0+.081,r3-.081,top+.097,top+1.024);
    for(const r of [16.53,17.65,18.769]) m.steel.strut(last(r,top),last(r,top+1.065),.041);
    const turn=localFace(0,0,join);
    m.silver.strut(turn(r1-.081,top+1.061),turn(r2+.081,top+1.061),.067,10);
    across(m.glass,join,r1-.081,r2+.081,top+.107,top+1.035);
  }
}

function infill({m}:FlightKit) {
  // Seal the taper under the first return. Otherwise a visitor could
  // enter a low dead-end beside the foot of the lower flight.
  function section(start:number,end:number,from:number,to:number) {
    const inside=r1+.067, outside=r2+.053;
    m.liner.quad(polar(start,inside,from),polar(start,inside,deck),
      polar(end,inside,deck),polar(end,inside,to));
    m.steel.quad(polar(start,inside,from),polar(end,inside,to),
      polar(end,outside,to),polar(start,outside,from));
    m.rim.strut(polar(start,inside,from-.1),polar(end,inside,to-.1),.064,4,.153);
    m.warm.strut(polar(start,inside-.029,from-.127),polar(end,inside-.029,to-.127),.029);
  }
  const low=y(1)-slab+.033, high=y(2)-slab+.033;
  section(west,a,low,low);
  for(let i=0;i<treads;++i) {
    const t=i/treads,u=(i+1)/treads;
    section(a+(b-a)*t,a+(b-a)*u,low+(high-low)*t,low+(high-low)*u);
  }
  section(b,east,high,high);
}

function lowerPortal({m,box,sign}:FlightKit) {
  // Enclose the underside of the flight, preventing the 90 m walk from
  // straying below the sloping soffit. Keep the inner lane fully open.
  const roof=93.46;
  trim(m.enamel,r0-.085,r0,deck,roof,4,west,east);
  trim(m.enamel,r3,r3+.085,deck,roof,4,west,east);
  const wall=localFace(0,0,west);
  box(m.enamel,wall,[4.522,roof-deck,.087],[17.65,(deck+roof)/2,-.0435]);
  const face=localFace(0,0,east);
  box(m.enamel,face,[r3-r1,roof-deck,.117],[(r1+r3)/2,(deck+roof)/2,.057]);
  box(m.plate,face,[r1-r0,.785,.135],[(r0+r1)/2,roof-.3925,.064]);
  box(m.rim,face,[2.157,.431,.161],[(r0+r1)/2,deck+2.781,.081]);
  sign(face,'98M',[(r0+r1)/2+.193,deck+2.789,.166],.574,.202);
  const u=15.974;
  m.white.chain([face(u-.118,deck+2.677,.179),face(u-.118,deck+2.748,.179),
    face(u-.027,deck+2.748,.179),face(u-.027,deck+2.819,.179),
    face(u+.064,deck+2.819,.179),face(u+.064,deck+2.89,.179),face(u+.155,deck+2.89,.179)],.027);
  for(const r of [r0+.034,r1-.034]) box(m.steel,face,[.107,2.596,.187],[r,deck+1.295,.047]);
  box(m.warm,face,[1.824,.034,.16],[(r0+r1)/2,deck+2.492,.027]);
  box(m.steel,face,[2.214,.16,.11],[18.717,deck+.095,.117]);
  for(const u of [17.73,18.733,19.714]){
    box(m.silver,face,[.021,3.101,.044],[u,deck+1.742,.125]);
  }
  for(const r of [r0-.091,r3+.091]) {
    const sign=r<17?-1:1;
    band(m.steel,[[r,deck+.122-.081*sign],[r,deck+.122+.081*sign]],4,west,east);
  }
}

function upperPortal({m,box,sign}:FlightKit) {
  // The single-sided walls in the lower shell face the stairs. Only
  // their reverse faces, the coping and the outer door frame belong here.
  const heading=292.5*deg, end=295*deg, height=100.938;
  const stop=290*deg;
  band(m.enamel,[[r0-.073,height],[r0-.073,level]],7,west,end);
  band(m.enamel,[[r3+.073,level],[r3+.073,height]],6,west,stop);
  band(m.enamel,[[r3+.073,100.29],[r3+.073,height]],1,stop,end);
  band(m.rim,[[r3+.073,height],[r0-.073,height]],7,west,end);
  for(const [a,side] of [[west,-1],[end,1]]) {
    const f=localFace(0,0,a);
    box(m.enamel,f,[4.643,height-level,.071],[17.65,(height+level)/2,.037*side]);
  }
  const f=faceAt(heading,(r3+.073)*Math.cos(2.5*deg));
  box(m.rim,f,[1.911,.491,.161],[0,level+2.542,.012]);
  sign(f,'90M',[0,level+2.553,.102],.628,.211);
  for(const side of [-1,1]) {
    box(m.steel,f,[.105,2.323,.181],[side*.861,level+1.152,.013]);
    box(m.amber,f,[.017,1.978,.025],[side*.856,level+1.183,.105]);
  }
  box(m.white,f,[1.523,.028,.139],[0,level+2.277,.017]);
  const reverse=faceAt(heading,19.871,true);
  box(m.rim,reverse,[1.823,.373,.085],[0,level+2.539,.047]);
  sign(reverse,'98M',[0,level+2.542,.098],.525,.17);
  const landing=faceAt(285*deg,15.466);
  box(m.rim,landing,[1.44,.475,.163],[0,level+1.643,.043]);
  sign(landing,'90M',[-.156,level+1.643,.133],.612,.18);
  m.warm.chain([landing(.337,level+1.731,.143),landing(.52,level+1.558,.143),
    landing(.521,level+1.681,.143)],.029);
  m.warm.strut(landing(.382,level+1.558,.143),landing(.524,level+1.558,.143),.029);
  for(const angle of [west,end]) {
    const face=localFace(0,0,angle);
    box(m.steel,face,[4.649,.166,.097],[17.65,level+.089,0]);
    box(m.rim,face,[4.661,.106,.108],[17.65,height-.063,0]);
  }
}

export function stairs(k:FlightKit) {
  for(let i=0;i<flights;++i) {
    stair(k,i);
    landing(k,i+1);
  }
  rails(k);
  infill(k);
  lowerPortal(k);
  upperPortal(k);
}
