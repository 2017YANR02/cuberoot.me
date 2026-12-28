import * as THREE from 'three';
import { ribbon, type Face } from './space-shanghai-block';
import { escutcheon, fanlight, ironGate, leafPair } from './space-bund-sassoon-metal';
import { offset, pi, sides, type Sassoon } from './space-bund-sassoon-kit';

// The main iron gate on Zhongshan Road is normally closed. The door behind it
// and the vestibule approach from the west are separate from the street gate.
function revolvingDoor(k: Sassoon) {
  const { g, box, bar, rim, east: f, patina, iron, copper, dark, clear, warm } = k;
  const d=-1.9, r=1.22;
  const back: Face = (x,b,v=0)=>f(-x,b,-v);
  const drum = (y:number,h:number,radius:number,m:THREE.Material) =>
    g.add(new THREE.CylinderGeometry(radius,radius,h,48),m,f(0,y,d));
  drum(3.026,.395,1.238,iron);
  drum(3.229,.071,1.253,patina);
  drum(2.825,.08,1.255,copper);
  drum(2.777,.034,1.178,dark);
  drum(2.749,.025,.594,warm);
  drum(1.407,2.716,.057,patina);
  for(const side of sides) {
    const p = (i:number,y:number,radius=r) => {
      const a=(i/14-.5)*pi*.523+(side<0 ? pi : 0);
      return f(Math.cos(a)*radius,y,d+radius*Math.sin(a));
    };
    const arc = (y:number,radius=r) => Array.from({length:15},(_,i)=>p(i,y,radius));
    ribbon(g,arc(.209),arc(2.741),clear);
    for(const i of [0,7,14]) g.beam(p(i,.055),p(i,2.793),.061,patina,.068,true);
    for(const [y,h] of [[.069,.14],[1.079,.044],[2.721,.07]]) {
      ribbon(g,arc(y),arc(y+h),patina);
      ribbon(g,arc(y+h,r-.028),arc(y,r-.028),iron);
      ribbon(g,arc(y+h),arc(y+h,r-.028),copper);
    }
    const x=side*1.835;
    // The retained black kick plates and brass handles sit over these small
    // glazed leaves in original root/147/4/6/2 and root/147/4/6/3.
    box(f,x,1.665,-.559,1.013,3.234,.064,k.teak);
    box(f,x,1.737,-.518,.915,2.559,.05,k.unlit);
    k.pane(back,x,1.734,.604,.835,2.487,k.frosted);
    k.pane(f,x,1.718,-.488,.852,2.46,clear);
    rim(f,x,1.733,-.452,.972,2.606,.048,.084,patina);
    rim(f,x,1.733,-.555,.954,2.606,.055,.074,iron);
    box(f,x,1.206,-.425,.963,.071,.047,iron);
    box(f,x,1.206,-.588,.98,.071,.044,copper);
    box(f,side*1.267,1.68,-.586,.155,3.26,.203,iron);
    box(f,side*2.41,1.666,-.51,.138,3.243,.28,patina);
    box(f,side*1.954,3.163,-.609,1.375,.224,.116,iron);
    bar(f,[side*1.55,1.142,-.617],[side*1.55,1.622,-.617],.036,copper,true);
    for(const h of [1.145,1.613])
      bar(f,[side*1.55,h,-.63],[side*1.55,h,-.548],.033,patina);
  }
  for (let i=0;i<4;i++) {
    const a=.47+i*pi/2;
    const blade: Face=(u,y,v=0)=>f(u*Math.cos(a)-v*Math.sin(a),y,d+u*Math.sin(a)+v*Math.cos(a));
    k.pane(blade,.617,1.484,0,1.08,2.495,clear);
    box(blade,1.172,1.4,0,.055,2.651,.053,iron);
    box(blade,.616,.153,0,1.127,.154,.065,patina);
    box(blade,.617,2.674,0,1.122,.067,.057,patina);
    for(const side of sides) {
      box(blade,.68,1.157,.079*side,.843,.032,.031,copper);
      for(const x of [.266,1.083]) box(blade,x,1.157,.041*side,.044,.044,.087,patina);
    }
  }
  // Cool transmitted daylight on the inward face, behind the dark iron
  // tracery. The lower zone picks up the blue of the shaded pavement.
  for (const s of sides) {
    k.pane(back,s*.608,1.632,.363,1.18,2.912,k.frosted);
    k.pane(back,s*.608,2.78,.377,1.18,.614,k.blue);
    for (const x of [.042,.213,.994]) box(back,s*x,1.619,.413,.047,2.936,.042,iron);
    for (const y of [.401,1.26,2.479]) box(back,s*.603,y,.451,1.204,.037,.041,patina);
  }
}

function shopWindows(k:Sassoon) {
  // The inherited arched openings already have fan tracery, fins and
  // recessed glazing. Only apply the missing chased transoms and signs.
  const { east, box, rim, pane, script, patina, iron, copper, gold, ivory } = k;
  for (const side of sides) {
    const f=offset(east,7.4*side);
    box(f,0,5.028,-.345,4.64,1.418,.122,iron);
    rim(f,0,5.028,-.265,4.49,1.282,.047,.054,patina);
    rim(f,0,5.028,-.259,3.117,1.155,.038,.052,patina);
    for (const s of sides) {
      const x=s*1.908;
      rim(f,x,5.028,-.259,.488,1.149,.033,.047,patina);
      for(let q=0;q<2;q++) leafPair(k,f,x,4.651+q*.38,-.255,.814);
      for(let j=0;j<3;j++) {
        const b=s*(.55+j*.298);
        leafPair(k,f,b,4.696+(.15*j),-.26,.524);
        k.bar(f,[b,4.613,-.253],[s*(.328+j*.332),5.458,-.253],.039,patina);
      }
    }
    rim(f,0,5.05,-.235,.698,.793,.064,.064,patina);
    for (const x of [-2.286,-1.532,-.767,.767,1.532,2.286]) {
      box(f,x,2.505,-.405,.057,3.633,.112,iron);
      box(f,x+.012,2.61,-.339,.014,3.402,.029,patina);
    }
    box(f,0,.744,-.401,4.645,.162,.207,iron);
    box(f,0,.656,-.21,4.85,.123,.506,k.cut);
    if (side<0) {
      box(f,0,2.912,-.335,4.399,.839,.077,k.dark);
      script(f,'FANCL',[0,2.917,-.302],4.05,.517,ivory,.045);
      for (let j=-2;j<=2;j++) pane(f,j*.767,1.274,-.414,.683,.856,k.drape);
    } else {
      const lower=k.arc(0,5.8,1.862,14,.811,pi-.811);
      const upper=k.arc(0,5.8,1.941,14,.811,pi-.811);
      k.relief(f,[...lower,...upper.reverse()],-.488,.196,iron);
      [...'华祥苑'].forEach((letter,i)=>{
        const theta=(1-i)*.483;
        script(f,letter,[-1.899*Math.sin(theta),5.8+1.899*Math.cos(theta),-.298],.547,.527,gold,.021,theta);
      });
      box(f,0,2.25,-.388,2.167,.053,.171,patina);
      script(f,'华茶馆',[0,2.259,-.32],2.161,.378,gold,.041);
      rim(f,0,2.715,-.376,.331,.349,.027,.172,copper);
      leafPair(k,f,0,2.548,-.306,.547);
      for (let j=-2;j<=2;j++) {
        pane(f,.767*j,2.528,-.422,.669,3.376,k.drape);
        for(const s of sides) pane(f,.767*j+.203*s,2.562,-.406,.044,3.317,k.patina);
      }
    }
  }
}

export function riverEntrance(k:Sassoon) {
  const { east:f, box, pane, arc, bar, relief, ring, rim, script, stone, cut, shade, edgeStone,
    iron, patina, copper, warm, dark, gold } = k;
  const y=5.58,r=2.6,back: Face=(x,b,v=0)=>f(-x,b,-v);
  // Reconcile the slant of the old granite shell with the orthogonal river
  // facade. The cut is 6.16 m wide and stops just underneath the 8.71 m
  // shelf. Return the arch all the way through to the corridor behind it.
  relief(f, [[-3.125,8.71],[3.125,8.71],[3.125,-.452],[r,-.452],
    ...arc(0,y,r,40),[-r,-.452],[-3.125,-.452]],-.68,.701,stone);
  for(const s of sides) {
    box(f,3.93*s,4.111,-.247,1.809,9.136,.517,stone);
    box(f,s*2.728,2.565,.029,.261,6.035,.13,cut);
    box(f,s*2.684,2.578,.092,.051,5.986,.023,edgeStone);
    box(f,s*3.666,-.024,.031,2.109,.839,.163,cut);
    box(f,s*2.75,2.808,-.667,.302,5.542,.083,k.shade);
    box(f,s*3.189,4.316,-.627,.155,8.702,.127,k.cut);
    box(f,s*2.508,2.824,-.536,.18,5.584,.311,iron);
    box(f,s*2.336,4.388,-.538,.113,2.316,.178,patina);
    box(f,s*2.47,1.992,-.094,.095,3.933,.082,patina);
    // Dissimilar bronze and white historic-site plaques, centred on the piers.
    const x=s*3.801;
    if (s<0) {
      box(f,x,2.114,.056,.62,.824,.087,patina);
      rim(f,x,2.114,.107,.57,.732,.018,.019,copper);
      pane(f,x,2.109,.118,.499,.584,iron);
      script(f,'20',[x,2.202,.132],.249,.16,gold);
      for(let j=0;j<4;j++) pane(f,x,2.055-j*.044,.129,.321+(j%2)*.081,.009,copper);
    } else {
      // The pale tablet identifies the hotel by the building's original
      // name. Keep the legible title, translation and street number.
      box(f,x,2.114,.056,1.053,.719,.087,edgeStone);
      script(f,'全国重点文物保护单位',[x,2.33,.106],.581,.046,iron);
      script(f,'上海外滩建筑群',[x,2.257,.106],.327,.041,iron);
      script(f,'沙逊大厦',[x,2.167,.106],.544,.098,iron);
      script(f,'The former Sassoon House',[x,2.082,.106],.636,.035,iron);
      script(f,'中山东一路20号',[x,2.016,.106],.571,.047,iron);
      for(const b of [1.82,2.4]) for(const t of sides) pane(f,x+t*.464,b,.109,.023,.027,patina);
      for(const b of [1.882,1.913,2.301]) pane(f,x,b,.108,b<2?.314:.636,.009,shade);
      relief(f,arc(x,2.406,.032,12,0,2*pi).slice(0,-1),.107,0,copper);
    }
  }
  ring(f,0,y,.015,r,.265,.073,cut,40);
  ring(f,0,y,.076,r+.061,.037,.032,edgeStone,40);
  ring(back,0,y,.661,r,.356,.05,shade,40);
  ring(back,0,y,.696,r+.052,.047,.05,edgeStone,40);
  ring(f,0,y,-.605,2.361,.239,.259,iron,40);
  ring(f,0,y,-.358,2.413,.031,.032,copper,40);
  ring(f,0,y,-.356,2.543,.045,.036,patina,40);
  for(let j=0; j<21; j++) {
    const a=(j+.5)*pi/21, ca=Math.cos(a),sa=Math.sin(a);
    const point=(u:number,b:number):[number,number]=>[ca*(2.482+b)-sa*u,y+sa*(2.482+b)+ca*u];
    relief(f,[point(-.134,0),point(0,.068),point(.134,0),point(0,-.061)],-.349,.026,patina);
  }
  fanlight(k,f,y,-.596,2.391,warm);
  fanlight(k,back,y,.611,2.405,k.blue,true);
  box(f,0,5.027,-.567,4.905,1.103,.12,iron);
  rim(f,0,5.018,-.475,4.764,.92,.079,.097,patina);
  rim(back,0,5.03,.654,4.812,.988,.053,.062,patina);
  for(let j=-5;j<=5;j++) {
    const x=j*.418;
    leafPair(k,f,x,4.73,-.494,.72);
    box(f,x,5.224,-.482,.243,.043,.054,copper);
  }
  for(let j=-3;j<=3;j++) {
    const x=j*.663;
    pane(f,x,3.882,-.566,.674,1.277,j%3===0?k.display:k.unlit);
    pane(back,x,3.882,.575,.674,1.277,k.blue);
    pane(back,x,3.57,.584,.674,.65,k.frosted);
  }
  for(let j=0;j<8;j++) box(f,(j-3.5)*.663,3.879,-.542,.082,1.334,.239,patina);
  for(const b of [3.27,3.896,4.458]) box(f,0,b,-.536,4.791,.066,.209,iron);
  // The small dark shapes above the arch are raised Chinese characters, not
  // leaves. They fan out from the escutcheon in the May 2025 photograph.
  [...'和平饭店'].forEach((letter,i)=>{
    const a=[.71,.387,-.387,-.71][i], rad=i===0||i===3?3.066:2.986;
    script(f,letter,[-rad*Math.sin(a),y+rad*Math.cos(a),.016],.581,.493,patina,.178,a,.09,true);
  });
  escutcheon(k,f,8.327,.159,.827);
  box(f,0,8.728,.114,1.141,.473,.287,shade);
  k.sill(f,5.195,.865,-.68);
  ironGate(k);
  revolvingDoor(k);
  shopWindows(k);
  // Slim bronze rails crossing the sill in front of the pivot shafts.
  for (const s of sides) bar(f,[s*.024,.081,-.657],[s*.024,.081,-.139],.024,dark);
}
