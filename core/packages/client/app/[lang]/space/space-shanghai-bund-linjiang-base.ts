import { front, length, type Plan } from './space-shanghai-block';
import { both, court, east, entrance, hall, inside, lifts, north, office, plinth, rear, second, south, towerW,
  west, wingN, type Kit } from './space-shanghai-bund-linjiang-kit';
import { arch } from './space-shanghai-bund-linjiang-facade';

export const base: Plan = [
  [west,wingN], [-7.48,wingN], [towerW,north], [east,north], [east,south], [west,south],
];

// Limit the denser floor to the L-shaped public space. A cut in the
// foundation keeps its own top face out of both the lobby and lift hall.
function hallFloor(k: Kit) {
  const left=-7.22, right=7.23, split=1.659, front=.071;
  const outline:Plan=[[left,front],[right,front],[right,lifts],[split,lifts],[split,rear],[left,rear]];
  const hole:Plan=outline.map(([u,d])=>{
    const [x,,z]=inside(u,0,d);
    return [x,z];
  });
  k.g.extrude({points:base,holes:[hole]},0,hall,k.m.marble.material);
  function area(a:number,b:number,p:number,q:number,n:number,t:number){
    const corner=(i:number,j:number,h=0)=>inside(a+(b-a)*i/n,h,p+(q-p)*j/t);
    for(let i=0;i<n;i++)for(let j=0;j<t;j++)
      k.m.marble.quad(corner(i,j),corner(i+1,j),corner(i+1,j+1),corner(i,j+1));
    k.m.marble.quad(corner(0,0,-hall),corner(0,t,-hall),corner(n,t,-hall),corner(n,0,-hall));
  }
  area(left,split,front,rear,26,45);
  area(split,right,front,rear,16,45);
  area(split,right,rear,lifts,16,19);
  for(const u of [left,right])k.footprint('ground',u,(front+rear)/2,.16,rear-front,.56,.36);
  for(const u of [split,right])k.footprint('ground',u,(rear+lifts)/2,.17,lifts-rear,.48,.31);
  k.footprint('ground',(split+left)/2,rear,split-left,.29,.63,.36);
  k.footprint('ground',(split+right)/2,lifts,right-split,.24,.58,.35);
  for(const u of [-3.271,3.271])for(const s of both)
    k.footprint('ground',u+s*1.26,.51,.428,1.116,.422,.317);
}

export function linjiangBase(k: Kit) {
  const { m, slab, rect, pane }=k;
  hallFloor(k);
  slab(m.grey,base,second-.23,.23);
  slab(m.grey,base,plinth-.28,.28);
  base.forEach((a,index)=>{
    const b=base[(index+1)%base.length];
    const f=front(a,b),w=length(a,b);
    rect(m.grey,f,0,plinth-.226,-.04,w-.019,.416,.482);
    rect(m.shell,f,0,plinth+.14,-.167,w-.067,.218,.423);
    if(index===1){
      // Folded middle face of the front podium above the bronze doors.
      for(let row=0;row<5;row++){
        const bottom=second+row*(plinth-second)/5;
        pane(m.blue,entrance,-w/2,w/2,bottom,bottom+(plinth-second)/5,-.075,72,row,12,1);
        rect(m.steel,entrance,0,bottom+.05,-.021,w,.095,.116);
      }
      for(let i=1;i<12;i++)rect(m.steel,entrance,w*(i/12-.5),(second+plinth)*.5,-.022,.06,plinth-second,.092);
      for(const s of both) {
        const x=(w/2+7.25)*s/2;
        rect(m.blocks,f,x,(second+court)/2,-.246,w/2-7.25,second-court,.492);
        for(let i=1;i<9;i++)rect(m.grey,f,x,court+i*.619,.005,w/2-7.26,.031,.042);
      }
      continueEntrance(k,w);
      return;
    }
    const bays=[3,0,5,6,10,4][index], span=w/bays;
    const col=index*81;
    for(let i=0;i<bays;i++){
      const x=span*(i+.5)-w/2;
      const clear = (index===2&&i<4)||(index===3&&i>=4);
      const big=index===3 && i===3, service=index===3&&i===0;
      const opening=Math.min(span*.713,big?5.32:4.49);
      // Paired, stone-framed ground arches with splayed heads.
      if(service) {
        pane(m.blocks,f,x-span*.5,x+span*.5,court,second,0);
        rect(m.grey,f,x,2.02,.077,4.75,3.41,.213);
        for(let j=0;j<11;j++)rect(m.frame,f,x,.537+j*.301,.188,4.576,.122,.035);
      } else {
        arch(k,f,x,span,big?4.68:3.486,hall-.098,hall+.303,3.842,1.054,second,
          col+4*i,big?m.window:m.blue,2,{baseStone:true,keys:true,mullions:[2.79]});
        pane(m.blocks,f,x-span*.5,x+span*.5,court,hall-.098,.014);
        for(const s of both){
          const u=x+s*span*.37;
          for(let j=0;j<5;j++)pane(m.grey,f,u-span*.119,u+span*.119,1.47+j*.561,1.506+j*.561,.009);
        }
      }
      arch(k,f,x,span,opening,second,second+.528,14.1,1.322,plinth,col+5*i,
        clear?m.clear:m.blue,big?4:3,{clearFrom:clear?office-.046:undefined,
          mullions:[7.87,9.293,10.964,12.657,13.36]});
      if(clear){
        // These are reveal linings, not a sheet across the room opening.
        const strip=(span-opening)/2;
        for(const s of both){
          rect(m.plaster,f,x+s*(span-strip)/2,office+1.529,-.208,strip-.012,3.074,.386);
        }
        rect(m.steel,f,x,office+.061,-.281,opening+.014,.122,.39);
      }
    }
    rect(m.blocks,f,0,second-.132,.016,w-.057,.272,.314);
    rect(m.grey,f,0,second+.081,.018,w-.079,.081,.294);
    rect(m.grey,f,0,hall-.177,.02,w-.03,.136,.228);
  });
  // A continuous parapet follows the low river wing. Slots in front of
  // the fourth-floor glass are left open to the external scene.
  for(const [i,j] of [[3,4],[4,5],[5,0]]){
    const a=base[i],b=base[j];
    rect(m.shell,front(a,b),0,plinth+.433,-.156,length(a,b)-.146,.874,.257);
    rect(m.steel,front(a,b),0,plinth+.901,-.162,length(a,b)-.075,.066,.356);
  }
}

function continueEntrance(k: Kit, w: number) {
  const { m, rect, pane }=k, f=entrance;
  const above=hall+3.05;
  rect(m.steel,f,0,second-.414,-.093,w-.058,.748,.221);
  for(let i=0;i<10;i++){
    const l=(i-5)*1.45;
    pane(m.clear,f,l,l+1.45,above,second-.763,-.076);
    if(i>0)rect(m.frame,f,l,(above+second-.763)/2,-.062,.083,second-.763-above,.118);
  }
  rect(m.frame,f,0,above-.05,-.039,14.51,.105,.137);
  pane(m.clear,f,-1.72,1.72,hall,above,-.089);
  for(const side of both){
    for(const x of [1.721,4.824,5.071,7.224])rect(m.frame,f,side*x,hall+1.507,-.023,.089,3.015,.148);
    pane(m.clear,f,side*5.07-.139,side*5.07+.139,hall,above,-.089);
    const x=side*6.08;
    pane(m.clear,f,x-1.021,x+1.021,hall,above,-.13);
    for(const dx of [-.058,.058]) {
      rect(m.steel,f,x+dx,hall+1.11,.024,.026,.666,.045);
      for(const dy of [-.27,.27])rect(m.steel,f,x+dx,hall+1.11+dy,-.041,.024,.024,.173);
    }
    rect(m.steel,f,x,hall+.022,-.072,2.172,.045,.146);
    // The revolving wings are in the folded position, leaving a clear
    // path through the centre of each pair of curved glass cheeks.
    const mid=side*3.271;
    for(const dir of both){
      const arc=(t:number,y:number,r:number)=>f(mid+dir*r*Math.cos(t),hall+y,r*Math.sin(t));
      const first=-1.01,count=12;
      for(let i=0;i<count;i++){
        const a=first+2.02*i/count, b=first+2.02*(i+1)/count;
        m.clear.quad(arc(a,.082,1.527),arc(a,2.697,1.527),arc(b,2.697,1.527),arc(b,.082,1.527));
        for(const [lo,hi] of [[0,.087],[2.66,2.765]]) {
          m.bronze.quad(arc(a,lo,1.546),arc(a,hi,1.546),arc(b,hi,1.546),arc(b,lo,1.546));
        }
        if(i%4===0||i===count-1){
          const t=i===count-1 ? b : a;
          m.bronze.strut(arc(t,.003,1.54),arc(t,2.81,1.54),.069,6);
        }
      }
      rect(m.bronze,f,mid+dir*.965,hall+1.35,0,.079,2.69,.067);
      pane(m.clear,f,mid+dir*1.18-.213,mid+dir*1.18+.213,hall+.09,hall+2.699,-.012);
    }
    k.round(m.bronze,f(mid,hall+2.864,.024),1.587,.341,1.587,32);
    k.round(m.steel,f(mid,hall+2.691,.024),1.461,.019,1.461,28);
    k.round(m.lamp,f(mid,hall+2.675,.024),.229,.025,.246,12);
    const push=f(mid,hall+2.849,1.61);
    k.round(m.steel,push,.057,.072,.047,8);
  }
  // Front canopy: brushed aluminium fascia on a gently bowed plan, with
  // square-jointed soffit panels and recessed lights.
  const edge=(x:number)=>4.446-.017*x*x;
  const roof=(x:number,y:number,d:number)=>f(x,y,d*edge(x));
  for(let i=0;i<16;i++){
    const a=i-8,b=i-7;
    m.steel.quad(roof(a,5.472,1),roof(b,5.472,1),roof(b,5.949,1),roof(a,5.949,1));
    m.grey.quad(roof(a,5.949,0),roof(a,5.949,1),roof(b,5.949,1),roof(b,5.949,0));
    m.frame.quad(roof(a,5.493,0),roof(b,5.493,0),roof(b,5.493,1),roof(a,5.493,1));
    for(let j=0;j<4;j++){
      const d=j/4+.002, e=(j+1)/4-.002;
      m.steel.quad(roof(a+.012,5.477,d),roof(b-.012,5.477,d),roof(b-.012,5.477,e),roof(a+.012,5.477,e));
      if((i+j)%2===0)k.round(m.lamp,roof(a+.5,5.464,(d+e)/2),.073,.026,.066,8);
    }
    m.amber.quad(roof(a,5.484,1.001),roof(b,5.484,1.001),roof(b,5.52,1.001),roof(a,5.52,1.001));
  }
  for(const s of both){
    const u=s*8;
    m.steel.quad(roof(u,5.472,1),roof(u,5.472,0),roof(u,5.949,0),roof(u,5.949,1));
  }
}

export function stairs(k: Kit){
  const { m }=k;
  const lip=(x:number,n:number)=>2.95-.0125*x*x+n*.407;
  const at=(x:number,y:number,n:number)=>entrance(x,y,lip(x,n));
  for(let j=0;j<7;j++){
    const y=hall-j*.145;
    for(let i=0;i<16;i++){
      const a=i-8,b=i-7;
      if(j===0) {
        m.tile.quad(entrance(a,y,0),at(a,y,0),at(b,y,0),entrance(b,y,0));
      } else {
        m.tile.quad(at(a,y,j-1),at(a,y,j),at(b,y,j),at(b,y,j-1));
      }
      m.grey.quad(at(a,y,j),at(a,y-.145,j),at(b,y-.145,j),at(b,y,j));
      m.steel.quad(at(a,y+.002,j),at(b,y+.002,j),at(b,y+.002,j-.069),at(a,y+.002,j-.069));
    }
    for(const s of both){
      const x=s*8;
      const from=(h:number)=>j===0?entrance(x,h,0):at(x,h,j-1);
      m.blocks.quad(from(court),from(y),at(x,y,j),at(x,court,j));
    }
  }
  for(const s of both){
    const x=s*7.655;
    for(const n of [-3,0,3,6]){
      const y=hall-.145*Math.max(0,n);
      m.frame.strut(at(x,y-.026,n-.28),at(x,y+.931,n-.28),.062,8);
    }
    for(const h of [.49,.914]){
      m.frame.strut(at(x,hall+h,-3.28),at(x,hall+h,-.28),.061,8);
      m.frame.strut(at(x,hall+h,-.28),at(x,hall+h-.87,5.72),.061,8);
    }
  }
}
