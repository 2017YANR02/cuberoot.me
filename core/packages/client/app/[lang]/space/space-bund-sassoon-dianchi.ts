import * as THREE from 'three';
import { ribbon, type Face } from './space-shanghai-block';
import { offset, pi, sides, type Sassoon } from './space-bund-sassoon-kit';
import { clock } from './space-bund-sassoon-metal';
import { bankArch, stonePortal } from './space-bund-sassoon-shops';

// North forecourt on Dianchi Road. The 2010 plan shows two north-south
// galleries and a carriage entrance further west. Only the south door is
// open for the walk-through. Both north doors stay in front of the shell.
function northDoor(k:Sassoon,f:Face,canopy:boolean) {
  const { g, box, arc, bar, ring, pane, relief, iron, patina, copper, cut, stone }=k;
  const y=5.399, r=2.484;
  relief(f,[[-3.9,8.58],[3.9,8.58],[3.9,-.476],[r,-.476],
    ...arc(0,y,r,26),[-r,-.476],[-3.9,-.476]],-.014,.641,stone);
  ring(f,0,y,.608,r,.21,.094,cut,26);
  relief(f,arc(0,y,r,26),.416,0,k.bedroom);
  for (const R of [1.05,1.294,2.332]) ring(f,0,y,.429,R,.059,0,iron);
  for(let j=1;j<8;j++) {
    const a=pi*j/8;
    bar(f,[0,y,.448],[2.348*Math.cos(a),y+2.348*Math.sin(a),.448],.042,iron);
  }
  pane(f,0,4.568,.416,4.98,1.713,k.drape);
  for(const b of [3.653,4.559,y]) box(f,0,b,.488,5.041,.076,.103,iron);
  for(let j=-4;j<=4;j++) box(f,j*.546,4.535,.46,j%2?.037:.075,1.778,.096,patina);
  box(f,0,1.853,.049,4.988,3.673,.07,k.dark);
  pane(f,0,3.269,.115,4.23,.512,k.warm);
  box(f,0,2.971,.192,4.37,.124,.213,patina);
  for (const s of sides) {
    box(f,s*2.577,2.521,.599,.204,5.839,.208,cut);
    box(f,s*2.361,1.899,.411,.255,3.696,.462,iron);
    box(f,s*1.071,1.691,.166,.123,3.334,.116,patina);
    pane(f,s*1.616,1.538,.138,.896,2.681,k.bedroom);
    box(f,s*1.309,1.238,.207,.046,.547,.084,copper);
    pane(f,s*1.616,.291,.178,.963,.381,patina);
    const anchor=s*3.26;
    if(canopy) {
      bar(f,[anchor,6.284,.612],[anchor,3.995,2.696],.036,iron);
      box(f,anchor,6.284,.629,.165,.169,.204,patina);
    }
  }
  // Low-relief glazing of the revolving door, set back from the outer jambs.
  const arcRow=(h:number)=>Array.from({length:13},(_,i)=>{
    const a=(i/12-.5)*pi*.81;
    return f(1.079*Math.sin(a),h,.109+.284*Math.cos(a));
  });
  for(const [a,b,m] of [[.052,.253,patina],[.253,2.743,k.unlit],[2.743,3.052,iron]] as const)
    ribbon(g,arcRow(b),arcRow(a),m);
  for(const j of [0,3,7,10,12]) g.beam(arcRow(.173)[j],arcRow(2.871)[j],.055,patina);
  ribbon(g,arcRow(1.163),arcRow(1.11),copper);
  k.sill(f,4.914,.866,-.013,.224);
  if(canopy) {
    box(f,0,3.838,1.527,7.169,.318,2.723,iron);
    for(const h of [3.729,3.989]) box(f,0,h,1.546,7.246,.063,2.776,patina);
    for(let j=-2;j<=2;j++) box(f,j*1.136,3.674,1.73,.073,.04,1.912,k.opal);
    box(f,0,3.627,2.84,7.227,.154,.077,iron);
  } else {
    clock(k,f,y,.774);
    box(f,-3.099,2.58,.641,.664,.268,.082,k.gold);
    k.script(f,'20',[-3.099,2.58,.692],.319,.162,iron);
    for(const s of sides) {
      const u=s*2.906;
      bar(f,[u,2.265,.609],[u,2.265,.966],.027,patina);
      bar(f,[u,2.271,.966],[u,1.49,.966],.019,patina);
      g.add(new THREE.CylinderGeometry(.321,.174,.838,5),iron,f(u,-.027,.937));
      for(const y of [.462,1.548]) {
        g.add(new THREE.IcosahedronGeometry(.258),k.leaf,f(u,y,.953));
        for(let j=0;j<5;j++) {
          const a=j*2.399;
          g.add(new THREE.OctahedronGeometry(.084),k.rose,
            f(u+.157*Math.cos(a),y+.162+.033*Math.sin(j),.962+.161*Math.sin(a)));
        }
      }
    }
  }
}

function serviceBay(k:Sassoon,f:Face,w:number,garage:boolean,blind:boolean) {
  const { box,pane,iron,stone,cut,patina }=k;
  const opening=w-1.107;
  box(f,0,8.006,.298,w-.013,1.153,.678,stone);
  for(const s of sides) k.jamb(f,s*(w/2-.274),-.456,7.491,.553,-.102,.649,cut);
  box(f,0,5.245,.409,opening+.024,1.787,.158,iron);
  for(let j=0;j<7;j++) pane(f,0,4.559+j*.104,.506,opening-.053,.037,patina);
  pane(f,0,6.795,.432,opening+.04,1.397,blind?k.unlit:k.drape);
  for(const h of [4.334,5.304,6.116,7.418]) box(f,0,h,.524,opening+.085,.072,.15,patina);
  for(let j=-2;j<=2;j++) pane(f,j*opening/5,6.797,.469,.067,1.344,iron);
  const bottom=garage?-.441:.466;
  pane(f,0,(bottom+4.318)/2,.116,opening+.061,4.332-bottom,
    garage?k.dark:blind?k.unlit:k.drape);
  if(garage) {
    for(const s of sides) box(f,s*(opening/2-.17),1.967,.288,.347,4.845,.437,iron);
    for(let j=0;j<28;j++) pane(f,0,-.289+j*.161,.138,opening-.693,.028,k.base);
    box(f,0,4.261,.436,opening,.257,.36,iron);
  } else {
    box(f,0,.009,.275,opening+.031,.959,.748,k.base);
    box(f,0,.47,.572,opening+.081,.161,.339,cut);
    for(let j=-2;j<=2;j++) {
      k.jamb(f,j*opening/5,.491,4.341,.071,.316,.473,iron);
      pane(f,(j+.5)*opening/5,2.421,.151,.038,3.801,patina);
    }
    pane(f,0,2.416,.433,opening-.051,3.804,k.clear);
    for (const h of [1.036,3.513]) pane(f,0,h,.493,opening,.09,iron);
  }
}

function northRooms(k:Sassoon) {
  const { north:f,box,pane,cut,stone,shade,edgeStone,patina }=k;
  const width=144.12, n=56, pitch=width/n;
  // Hide the old horizontal trim passing through the lower window heads
  // and the last row of panes. Space the new bays between full-height jambs.
  box(f,0,23.24,.188,width,28.864,.425,stone);
  for(let j=0;j<=n;j++) {
    const x=(j-n/2)*pitch;
    const w=j===0||j===n?.695:1.34;
    k.jamb(f,x+(j===0?.298:j===n?-.298:0),8.954,36.146,w,.35,.704,stone);
  }
  for(let j=0;j<6;j++) box(f,0,12.25+4*j,.468,width,1.842,.215,shade);
  for(let i=0;i<n;i++) {
    const x=(i-(n-1)/2)*pitch;
    for(let row=0;row<7;row++) {
      const y=row===6?34.36:10.249+4*row, h=row===6?1.842:2.251;
      const t=((i*13+row*7+row*i*5)%31);
      pane(f,x,y,.459,1.271,h,t<5?k.bedroom:t>28?k.drape:k.unlit);
      pane(f,x,y+h*.247,.526,1.246,.061,k.iron);
      pane(f,x,y-h*.117,.523,.06,h*.752,patina);
    }
  }
  for(const [y,h,d] of [[8.837,.578,.757],[33.211,.273,.771],[35.727,.798,.674],[36.941,1.694,.751]]) {
    box(f,0,y,d-.32,width,h,.64,cut);
    box(f,0,y+h/2,d-.02,width+.039,.087,.255,edgeStone);
  }
  for(let i=0;i<2*n;i++) {
    const x=(i-n+.5)*pitch/2;
    pane(f,x,8.842,.764,.883,.328,shade);
    k.relief(f,k.arc(x,8.842,.187,8,0,2*pi).slice(0,-1),.778,0,edgeStone);
    pane(f,x,36.984,.774,.614,1.061,shade);
    pane(f,x,36.981,.784,.38,.868,cut);
  }
  for(const a of [-30.4,16.4]) for(const s of sides) {
    box(f,a+s*3.724,22.683,.647,.478,28.891,.386,cut);
    box(f,a+s*3.724,36.594,.744,.556,.793,.394,edgeStone);
  }
}

export function dianchiFront(k:Sassoon) {
  // Four arched commercial windows, a narrow portal and a square bay can
  // be counted from the eastern corner before the covered north entry.
  const face=(u:number)=>offset(k.north,u);
  for(let i=0;i<4;i++) bankArch(k,face(-72.1+6.95*(i+.5)),6.95);
  stonePortal(k,face(-42.15),4.3);
  serviceBay(k,face(-37.15),5.7,false,true);
  northDoor(k,face(-30.4),true);
  for(let i=0;i<6;i++) serviceBay(k,face(-26.5+(i+.5)*6.5),6.5,false,i===1||i===5);
  northDoor(k,face(16.4),false);
  serviceBay(k,face(23.55),6.5,false,false);
  serviceBay(k,face(30.7),7.8,true,false);
  for(let i=0;i<6;i++) serviceBay(k,face(34.6+(i+.5)*6.25),6.25,false,i!==2);
  northRooms(k);
}
