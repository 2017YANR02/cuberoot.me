import { riverRoom, type Elevation, type PujiangFrame } from './space-shanghai-banks31-nanmatou-pujiang-faces';
import {
  east, exitU1, gallery, south, stoneFloor, stoneTop, towerEnd, west,
} from './space-shanghai-banks31-nanmatou-pujiang-plan';
import type { Plot } from './space-xuhui-plot';

// Deep ochre brick panels between pairs of narrow windows. The carved
// squares on the east elevation are centred on the upper spandrels.
function frieze(p:Plot,f:Elevation) {
  const {box,pane,xyz}=f;
  const w=south-towerEnd,span=w/8;
  for (let i=0;i<8;i++) {
    const x=(i+.5)*span;
    const h=gallery+2.184;
    box('basalt',x,h,.091,1.186,3.901,.212);
    for (const t of [-1,1]) {
      pane(t<0?'river':'silk',x,h+t*1.268,.203,1.104,1.242);
      box('bronze',x,h+t*1.272,.223,.054,1.231,.082);
      box('limestone',x,h+t*1.798,.234,1.221,.196,.298);
    }
    box('stone-joint',x,h,.197,1.283,1.539,.334);
    box('limestone',x,h,.341,1.168,1.309,.125);
    pane('basalt',x,h,.411,1.042,1.183);
    // Relief diamonds set off by a second, smaller dark inset.
    const diamond=(k:string,r:number,d:number)=>
      p.quad(k,xyz(x-r,h,d),xyz(x,h-r,d),xyz(x+r,h,d),xyz(x,h+r,d));
    diamond('limestone',.473,.424);
    diamond('stone-joint',.347,.436);
    box('limestone',x,h,.456,.181,.179,.075);
    for (const s of [-1,1]) box('bronze',x+.559*s,h+1.275,.218,.062,1.099,.087);
  }
  box('limestone',w/2,gallery+.089,.195,w,.198,.402);
  box('limestone',w/2,stoneTop-.259,.209,w,.494,.464);
}

// The south-facing row has three broad picture windows, each with a
// separate projecting head, side mouldings and a pale stone sill.
function rooms(p:Plot,f:Elevation,w:number,n:number,base:number) {
  const {pane,box}=f;
  const span=w/n,y=gallery+2.204;
  for (let j=0;j<n;j++) {
    const x=(j+.5)*span;
    riverRoom(p,f,x,y,span-.991,3.397,.081,j+base);
    for (const s of [-1,1]) {
      const u=x+s*(span/2-.407);
      box('limestone',u,y,.109,.264,3.72,.224);
      box('stone-joint',u+s*.173,y,.092,.104,3.687,.191);
      box('bronze',u-s*.155,y,.147,.123,3.313,.119);
      pane('stone-joint',u-.02*s,y,.232,.048,3.631);
    }
    box('limestone',x,y-1.81,.199,span-.394,.298,.413);
    box('stone-joint',x,y-1.593,.235,span-.623,.124,.337);
    box('limestone',x,y+1.849,.172,span-.407,.269,.356);
    box('bronze',x,y+1.691,.213,span-.694,.163,.379);
    box('honey',x,y+1.579,.219,span-1.032,.065,.301);
    box('bronze',x,y+1.307,.152,span-1.025,.063,.099);
  }
}

function balustrade(f:Elevation,y:number,d:number,w:number,sections:number) {
  const {box}=f;
  const span=w/sections;
  box('stone-joint',w/2,y+.113,d,w+.188,.229,.422);
  box('limestone',w/2,y+.229,d,w+.136,.094,.339);
  box('limestone',w/2,y+1.077,d,w+.227,.151,.465);
  box('bronze',w/2,y+1.158,d,w+.206,.057,.357);
  box('honey',w/2,y+1.005,d+.181,w,.053,.066);
  for (let i=0;i<=sections;i++) {
    const x=i*span;
    box('limestone',x,y+.623,d,.66,.871,.437);
    box('stone-joint',x,y+.644,d+.238,.481,.716,.054);
    box('limestone',x,y+.671,d+.277,.362,.516,.038);
    if (!i) continue;
    const n=Math.round((span-.559)/.287);
    for (let j=0;j<n;j++) {
      const t=x-span+.294+(j+.5)*(span-.588)/n;
      box('limestone',t,y+.647,d,.108,.784,.12);
      box('limestone',t,y+.475,d,.157,.185,.152);
    }
  }
}

function terraceRail({face}:PujiangFrame) {
  const start=exitU1+.313,w=south-start;
  // Set the six iron sections on a continuous cantilever. The two
  // short ends meet the stone walls behind the outer handrail.
  const f=face([start,west],[1,0]),{box}=f;
  box('limestone',w/2,gallery-.134,1.051,w+.319,.273,2.129);
  box('stone-joint',w/2,gallery-.152,2.117,w+.185,.074,.101);
  box('honey',w/2,gallery-.247,2.154,w-.062,.045,.044);
  for (const h of [.179,1.112]) box('bronze',w/2,gallery+h,2.037,w,.062,.084);
  for (let i=0;i<=12;i++) {
    const x=i*w/12;
    box('limestone',x,gallery+.566,2.037,.092,1.167,.092);
    if(!i) continue;
    for(let j=1;j<7;j++)
      box('bronze',x-j*w/84,gallery+.638,2.037,.031,.954,.047);
  }
  for (const u of [start,south]) {
    const end=face([u,west],[0,u===start?1:-1]);
    const sign=u===start?1:-1;
    for(const h of [.179,1.112]) end.box('bronze',1.164*sign,gallery+h,.007,1.703,.062,.084);
    for(let j=1;j<7;j++) end.box('bronze',(.344+.237*j)*sign,gallery+.638,.011,.039,.954,.047);
  }
}

export function pujiangGallery(p:Plot,f:PujiangFrame) {
  const {face}=f;
  const shape=stoneFloor.map(v=>f.point(...v));
  p.slab('ochre',shape,gallery-.029,stoneTop);
  const garden=face([south,east],[-1,0]),front=face([south,west],[0,-1]);
  frieze(p,garden);
  rooms(p,front,west-east,3,7);
  const open=exitU1+.401;
  rooms(p,face([open,west],[1,0]),south-open,5,12);
  terraceRail(f);
  p.line('limestone',shape,stoneTop-.206,.826,.406,true);
  p.line('stone-joint',shape,stoneTop-.012,1.067,.089,true);
  p.line('honey',shape,stoneTop-.352,.862,.05,true);
  balustrade(garden,stoneTop,.106,south-towerEnd,5);
  balustrade(front,stoneTop,.137,west-east,3);
  balustrade(face([open,west],[1,0]),stoneTop,.144,south-open,6);
}
