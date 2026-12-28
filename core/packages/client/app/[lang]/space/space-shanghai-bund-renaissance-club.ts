import { localFace } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { armchair, cushion, printPanel, sofa } from './space-shanghai-bund-renaissance-furnishings';
import { level, lounge as y, pi, rectangle, signs, south, west, type Hotel } from './space-shanghai-bund-renaissance-kit';
import { print } from './space-shanghai-bund-renaissance-signs';

const upper=level(18);
const start=3.24, end=9.44, side=-6.21, edge=-4.47;

function galleryStair(k:Hotel) {
  const {m,box,slab,span}=k;
  slab(m.marble,rectangle(-1.54,25.44,-6.53,4.54),upper,.219,[rectangle(start,end,side,edge)]);
  for (let i=0;i<20;i++) {
    const x=start+(end-start)*i/20;
    const h=y+(upper-y)*(i+1)/20;
    span(m.marble,x,x+.31,h-.17,h,side,edge);
    k.mat(m.gold,x+.011,x+.038,side,edge,h+.002);
  }
  for (const s of [side,edge]) {
    const z=s===side?s+.029:s-.029;
    m.wood.strut([start,y+.028,z],[end,upper+.028,z],.19,4,.194);
    m.steel.strut([start,y+1.124,z],[end,upper+1.124,z],.067,6);
    for (let j=0;j<=4;j++) {
      const x=start+j*(end-start)/4,h=y+j*(upper-y)/4;
      box(m.bronze,x,h+.56,z,.051,1.129,.056);
    }
    m.clear.quad([start,y+.125,z],[end,upper+.125,z],[end,upper+1.112,z],[start,y+1.112,z]);
  }
  for(const [a,b,c,d] of [[start,edge,end,edge],[start,side,start,edge],[start,side,end,side]]) {
    const p=(t:number,h:number):Vec3=>[a+(c-a)*t,upper+h,b+(d-b)*t];
    m.clear.quad(p(0,0),p(0,1.11),p(1,1.11),p(1,0));
    m.steel.strut(p(0,1.104),p(1,1.104),.057,6);
    if (a!==c || b!==side) m.bronze.strut(p(0,0),p(0,1.105),.058);
    if(a===end||c===end) m.bronze.strut(p(1,0),p(1,1.105),.059);
  }
}

function curvedBanquette(k:Hotel) {
  const {m,part,soft,drum}=k;
  const start=-.978, step=.3912;
  // Five tangent seat sections sit within a curved diamond-screen partition.
  for(let i=0;i<5;i++) {
    const a=start+(i+.5)*step;
    const f=localFace(13.71-2.726*Math.cos(a),-1.93-2.726*Math.sin(a),a-pi/2);
    part(m.wood,f,[1.165,.159,.713],[0,y+.082,.053]);
    soft(m.leather,f,[1.194,.295,.789],[0,y+.298,.063],.066);
    soft(m.leather,f,[1.219,.621,.226],[0,y+.596,-.279],.067,-.123);
    if(i===0||i===3) for(const t of [-1,0,1])
      cushion(k,f,[t*.33,y+.666,-.055+.028*Math.abs(t)],t>0?m.wine:t<0?m.rose:m.wall,m.gold,t*.114);
    part(m.wood,f,[.089,3.178,.104],[-.649,y+1.59,-.539]);
    part(m.wood,f,[1.307,.093,.109],[0,y+3.076,-.539]);
    part(m.wood,f,[1.307,.105,.118],[0,y+.866,-.539]);
    if(i===2) {
      for (const t of signs) part(m.opal,f,[.102,2.14,.121],[.544*t,y+1.982,-.516]);
    } else {
      for (const v of [-2,-1,0,1,2]) for(const s of signs) {
        const z=-.544+s*.012;
        const l=Math.max(-.63,(-1.066-.743*v)*.851),r=Math.min(.63,(1.066-.743*v)*.851);
        m.bronze.strut(f(l*s,y+1.984+l/.851+.743*v,z),f(r*s,y+1.984+r/.851+.743*v,z),.046);
      }
    }
    if(i===4) part(m.wood,f,[.093,3.172,.104],[.649,y+1.586,-.543]);
  }
  drum(m.black,[12.762,y+.227,-1.93],.328,.443,12,.272);
  drum(m.wood,[12.762,y+.454,-1.93],.59,.047,20);
  drum(m.gold,[12.762,y+.473,-1.93],.548,.014,20);
  drum(m.black,[12.762,y+.483,-1.93],.537,.011,20);
  for (const s of signs) {
    drum(m.wine,[13.452,y+.224,-1.93+s*.644],.303,.431,12);
    drum(m.leather,[13.452,y+.436,-1.93+s*.644],.283,.031);
  }
}

function dining(k:Hotel) {
  const {m,box,mat,part}=k;
  // Red dining chairs and dark polished tables along the picture windows.
  for (const x of [17.598,20.45,23.302]) for(const z of [-4.42,2.43]) {
    box(m.bronze,x,y+.037,z,.554,.065,.556);
    box(m.wood,x,y+.379,z,.133,.677,.133);
    box(m.wood,x,y+.712,z,.92,.067,.926);
    mat(m.black,x-.441,x+.441,z-.441,z+.441,y+.748);
    box(m.linen,x+.014,y+.809,z+.072,.144,.125,.08);
    for(const s of signs) {
      const f=localFace(x,z+s*.679,s<0?0:pi);
      part(m.wine,f,[.477,.092,.451],[0,y+.42,0]);
      part(m.wine,f,[.472,.524,.06],[0,y+.663,-.21]);
      for (const u of signs) for (const d of signs)
        m.wood.strut(f(.195*u,y+.394,.173*d),f(.206*u,y+.008,.216*d),.044);
      k.disk(m.marble,[x,y+.751,z+s*.286],.108,.108,9);
    }
  }
  // Two pairs of armchairs turn toward each other across small
  // tables, leaving the middle passage clear to the window.
  for(const s of signs) {
    const z=-1+s*1.207;
    armchair(k,19.012,y,z,-pi/2,m.wine);
    armchair(k,21.852,y,z,pi/2,m.wine);
    box(m.wood,20.438,y+.289,z,.191,.578,.191);
    box(m.black,20.438,y+.588,z,.919,.048,.704);
    for(const x of [20.193,20.683]) {
      k.drum(m.gold,[x,y+.62,z],.107,.014,10);
      k.drum(m.wall,[x,y+.679,z],.06,.119,8,.073);
      k.disk(m.wood,[x,y+.741,z],.065,.065,8);
    }
  }
  // Stone worktop, chilled juices, a coffee dispenser and the backbar.
  box(m.wood,6.145,y+.472,3.32,6.661,.949,.804);
  box(m.black,6.145,y+.971,3.32,6.767,.08,.964);
  box(m.glow,6.145,y+.884,2.904,6.524,.041,.024);
  for(const x of [3.565,4.142,4.719,5.296]) {
    const color=x<4?m.wine:x<4.5?m.orange:m.oak;
    k.drum(m.steel,[x,y+1.085,3.292],.126,.151,8);
    k.drum(color,[x,y+1.335,3.292],.121,.351,10);
    k.drum(m.steel,[x,y+1.508,3.292],.134,.033,10);
    box(m.bronze,x,y+1.144,3.159,.044,.113,.082);
  }
  box(m.bronze,8.452,y+1.341,3.306,.476,.662,.438);
  box(m.black,8.452,y+1.451,3.111,.451,.411,.249);
  box(m.cyan,8.452,y+1.525,2.981,.245,.118,.02);
  for(const x of [7.744,8.452]) {
    k.drum(m.marble,[x,y+1.083,3.045],.058,.137,8,.077);
    k.disk(m.wood,[x,y+1.153,3.045],.064,.064,8);
  }
  for (const x of [4.223,6.172,8.121]) {
    box(m.gold,x,y+2.742,3.308,.022,.901,.023);
    k.drum(m.opal,[x,y+2.18,3.308],.149,.253,10,.101);
    k.lights.push([x,y+1.928,3.296]);
  }
}
function mezzanine(k:Hotel) {
  const {m,box,mat,drum,part}=k;
  mat(m.blue,10.483,23.812,-5.45,3.612,upper+.012);
  for(let i=0;i<=13;i++) {
    const x=10.603+i*.994;
    mat(i%3===0?m.wine:m.wood,x,x+.192,-5.448,3.611,upper+.014);
    mat(m.oak,x+.216,x+.263,-5.449,3.612,upper+.016);
  }
  for(const x of [13.009,19.486]) {
    sofa(k,x,upper+.015,2.079,pi,2.623,m.leather);
    armchair(k,x+1.294,upper+.015,-.223,-.74,m.leather);
    armchair(k,x-1.317,upper+.015,-.163,.74,m.leather);
    drum(m.wood,[x,upper+.21,.888],.419,.395,10,.166);
    drum(m.black,[x,upper+.419,.888],.58,.061,14);
    const v=upper+2.947;
    drum(m.opal,[x,v,.896],1.55,.044,26);
    drum(m.wall,[x,v-.028,.896],1.381,.04,26);
    drum(m.gold,[x,v-.194,.896],.574,.331,20,.579,true);
    k.disk(m.opal,[x,v-.338,.896],.548,.548,20,true);
    k.lights.push([x,v-.482,.896]);
    printPanel(k,localFace(x,4.294,pi),0,upper+1.703,.018,1.516,1.203);
    for(const s of signs) {
      box(m.glow,x+2.189*s,upper+1.763,4.166,.248,.472,.209);
      box(m.gold,x+2.189*s,upper+1.763,4.265,.062,.998,.081);
    }
  }
  box(m.black,9.711,upper+.849,3.246,.476,1.699,1.164);
  for(let j=0;j<3;j++) {
    const h=upper+.23+.547*j;
    part(m.steel,west,[1.14,.033,.375],[3.246,h,-9.366]);
    for(let i=0;i<4;i++) box([m.wine,m.wall,m.jade,m.oak][(i+j)%4],
      9.393,h+.189,2.854+.263*i,.117,.346,.246);
  }
  print(k,south,m.gold,'17',[4.681,upper+1.617,-6.337],.558,.403);
}

export function executiveClub(k:Hotel) {
  const {m,span,box,downlight}=k;
  span(m.wall,-1.595,-1.463,y,upper+3.169,-6.512,-3.431);
  span(m.wall,-1.595,-1.461,y,upper+3.167,3.428,4.489);
  span(m.wall,-1.577,-1.45,y+2.952,upper+3.16,-3.464,3.481);
  span(m.wood,-1.513,25.438,y,upper+3.16,-6.551,-6.359);
  span(m.wood,-1.532,25.434,y,upper+3.161,4.317,4.543);
  span(m.wall,-1.58,25.441,upper+3.031,upper+3.174,-6.465,4.386);
  for(const h of [y,upper]) {
    const ceiling=h===y?3.172:3.021;
    for(const x of [2.519,7.613,12.707,17.801,22.895]) {
      box(m.oak,x,h+1.515,4.303,.071,3.029,.067);
      box(m.gold,x,h+1.516,4.267,.025,3.025,.025);
    }
    for(const z of [-6.168,4.149]) {
      const a=h===y&&z<0?9.552:-1.416;
      span(m.oak,a,25.322,h+ceiling-.187,h+ceiling+.021,z-.2145,z+.2145);
      box(m.glow,(a+25.322)/2,h+ceiling-.057,z+(z<0?.241:-.241),25.306-a,.088,.06);
    }
    for(const x of [1.33,4.895,8.46,12.025,15.59,19.155,22.72])
      for(const z of [-3.261,1.731]) downlight(x,h+ceiling,z,.066);
    box(m.glow,24.496,h+ceiling-.145,-1.029,.173,.052,10.464);
    box(m.oak,24.319,h+ceiling-.131,-1.029,.213,.26,10.462);
  }
  galleryStair(k);
  curvedBanquette(k);
  dining(k);
  mezzanine(k);
}
