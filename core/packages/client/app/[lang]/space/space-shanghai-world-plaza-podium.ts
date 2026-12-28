import { wordmark, type Face, type Plan } from './space-shanghai-block';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { annexLevel, grade, pair, quarter, radial, road, streetRadius as radius, type Frame, type Plaza } from './space-shanghai-world-plaza-kit';

// The north and west sides continue the curved three-storey storefront seen
// from above. Its south portico is the 13-point ring of relation/12876241.
// The east wing shares a party wall with the 9-point octagonal collar.
const west = -quarter;
const doorway = .156;
const wingLeft = 28.4, wingRight = 55.1;
const wingFront = 30.64, wingBack = -10.91;
const farJoin = Math.sqrt(radius*radius-wingBack*wingBack);
const nearJoin = Math.sqrt(radius*radius-wingLeft*wingLeft);
const frontAngle = Math.atan2(wingLeft,nearJoin)-road;
const backAngle = Math.atan2(farJoin,wingBack)-road-Math.PI*2;
const atrium = 16.21;

function walkway(k: Plaza) {
  const { m }=k;
  const { slab,box,bar }=k.at();
  // Stop short of Pudong South Road and of the service road on the east.
  // The south approach widens onto the footway between the two landings.
  slab(m.paving,[[-44,-12],[-38,-32],[-22,-38],[16,-38],[44,-35],[47.8,-33.5],
    [65.33,6.17],[63.23,11.28],[47.74,19.78],[26,30.26],[18.56,34.675],
    [4.32,40.248],[-19.5,48.34],[-31,43.33],[-37.1,25.7],[-44,4.36]],0,grade);
  for (const s of pair) {
    box(m.pier,5.58*s,grade+.012,33.62,.286,.024,11.997);
    box(m.metal,5.22*s,grade+.01,33.66,.052,.02,11.981);
    for (const z of [33,36.2,39.4]) {
      const x=s*5.88;
      const {drum}=k.at(x,z);
      drum(m.dark,0,.666,0,.091,.902,.083,8);
      drum(m.brass,0,1.08,0,.093,.059,.095,8);
      drum(m.trim,0,.963,0,.088,.075,.089,8);
    }
  }
  for (const z of [28.42,33.27,37.63]) {
    box(m.dark,0,grade+.008,z,10.24,.016,.085);
    for (let i=-25;i<=25;i++) box(m.metal,.198*i,grade+.018,z,.038,.009,.09);
  }
  for (const side of pair) {
    for (let j=0;j<3;j++) {
      const a=side*(.37+j*.197), r=34.26, [x,z]=radial(a,r);
      const p=k.at(x,z,-a);
      p.box(m.pier,0,.527,0,5.75,.628,1.024);
      p.box(m.band,0,.836,0,5.89,.1,1.15);
      p.box(m.leaf,0,1.07,0,5.57,.44,.914);
      for (let i=-4;i<=4;i++) {
        p.drum(m.leaf,i*.591,1.295,.092,.37,.41+.128*Math.sin(i*2.08+j),.279,6);
      }
    }
    bar(m.pier,[side*3.8,.226,32.1],[0,.226,35.9],.053,4,.02);
  }
  for (let i=0;i<6;i++) {
    const bay=k.at(-36.55,-20+i*6.57,.179);
    bay.box(m.dark,0,.219,0,6.24,.018,.067);
    bay.box(m.band,0,.231,0,6.21,.009,.034);
  }
}

function glazedDoors(k: Plaza, f: Frame, size: number, head: number) {
  const { m }=k;
  const { box,pane,drum }=f;
  const portal=Math.min(size-.27,7.42), w=portal/2, split=w*.55;
  const y=grade+1.24;
  const rail=grade+2.624;
  const leaf=1.28;
  box(m.ink,0,rail,.074,portal,.169,.234);
  box(m.metal,0,rail+.051,.208,portal+.048,.058,.068);
  pane(m.clear,-w,w,rail+.084,head,.016);
  for (const s of pair) {
    box(m.dark,s*(w+.119),(head+grade)/2,.013,.234,head-grade,.417);
    box(m.metal,s*split,(head+grade)/2,.077,.119,head-grade,.184);
    const mid=s*(w+leaf)*.5;
    pane(m.clear,mid-(w-leaf)*.5,mid+(w-leaf)*.5,grade,rail-.062,.036);
    box(m.ink,s*leaf,y+.03,.023,.104,2.56,.14);
    box(m.metal,s*(leaf+.128),y-.052,.166,.042,.736,.051);
    for (const dy of [-.3,.235]) box(m.metal,s*(leaf+.128),y+dy,.1,.045,.042,.139);
    box(m.brass,mid,y-.156,.049,w-leaf-.065,.075,.045);
    f.relief(m.brass,[[mid-.152,y-.141],[mid,y+.031],[mid+.152,y-.141],[mid,y-.311]],.074,.014);
    f.relief(m.dark,[[mid-.082,y-.141],[mid,y-.033],[mid+.082,y-.141],[mid,y-.246]],.089,.019);
    box(m.stone,s*(w+.31),(head+grade)/2,-.1,.182,head-grade,.632);
    // Door leaves fold clear of a 2.46 m central passage.
    const d=f.sub(s*leaf,-.086,s*(quarter-.058));
    d.pane(m.clear,Math.min(-s*1.238,0),Math.max(-s*1.238,0),grade+.03,rail-.117,0);
    d.box(m.dark,-s*.624,grade+.088,0,1.24,.121,.083);
    d.box(m.dark,-s*1.221,y,-.008,.048,2.459,.077);
    d.box(m.metal,-s*1.107,y-.037,-.058,.047,.774,.052);
  }
  for(let i=-1;i<=1;i++) box(m.dark,i*portal*.246,(head+rail)/2,.077,.076,head-rail,.193);
  for(let i=1;rail+1.74*i<head;i++) box(m.dark,0,rail+1.74*i,.006,portal,.079,.154);
  box(m.dark,0,head-.101,.037,portal,.199,.231);
  box(m.carpet,0,grade+.025,.836,portal+.28,.032,1.657);
  if (size>8.4) {
    for (const s of pair) {
      const x=s*4.465;
      box(m.pier,x,6.771,.078,1.018,13.144,1.053);
      box(m.band,x+s*.464,6.771,.633,.147,13.127,.134);
      box(m.brass,x,1.883,.638,.559,.293,.078);
      box(m.dark,x,1.491,.641,.55,.437,.069);
      for (let j=0;j<3;j++) box(m.metal,x,1.424+j*.067,.683,.424-.041*j,.015,.018);
      for (const z of [.941,2.49,4.07]) drum(m.diffuser,s*2.102,12.775,z,.142,.079,.136);
    }
    f.text(m.ink,'855',4.465,1.89,.686,.452,.122,.012);
  }
}

function portico(k: Plaza, font: Font) {
  const { m,g }=k;
  const { box }=k.at();
  glazedDoors(k,k.at(0,27.27),9.24,12.942);
  // Deep open reveals carry the top beam out to the perimeter. A lateral
  // slot on each side still leads into the covered arcade.
  for(const s of pair) {
    box(m.pier,s*4.768,6.642,31.584,.945,12.878,1.583);
    box(m.pier,s*4.77,8.986,29.36,.671,7.761,3.493);
    box(m.stone,s*4.82,5.039,29.32,.832,.333,3.58);
    box(m.band,s*4.764,12.916,32.531,1.047,.181,.371);
    box(m.dark,s*4.77,6.225,32.391,.092,11.755,.079);
    // Side returns below the high sign. The passage stays open from the
    // central portico to each shop gallery, with a low soffit above it.
    box(m.cream,s*6.819,4.585,29.029,3.839,.261,4.398);
    box(m.jade,s*8.572,2.373,29.012,.323,4.357,4.568);
    box(m.brass,s*8.394,1.283,28.948,.067,.061,4.183);
    box(m.pier,s*6.838,2.364,31.099,3.667,4.322,.327);
    box(m.trim,s*6.79,4.436,28.939,.123,.058,2.668);
    const shopfront=k.at(s*8.368,28.998,s*quarter);
    shopfront.box(m.dark,0,2.277,0,2.957,2.162,.103);
    shopfront.box(m.cream,0,2.41,.064,2.704,1.687,.053);
    shopfront.text(m.ink,'1F',s*.827,2.727,.103,.481,.346);
    shopfront.relief(m.jade,[[-.38,.84],[-.08,.84],[.04,.716],[.04,.454],[-.08,.34],
      [-.38,.34],[-.51,.454],[-.51,.716]].map(([x,y])=>[s*x,2.043+y]),.109,.021);
    shopfront.box(m.jade,s*.184,2.633,.121,.193,.409,.021);
    shopfront.box(m.brass,-s*.164,2.105,.127,1.53,.057,.032);
    shopfront.relief(m.brass,[[-s*1.132,2.108],[-s*.819,2.267],[-s*.819,1.944]],.116,.029);
    for (let j=-1;j<=1;j++) shopfront.box(m.ink,s*.881,2.163+j*.081,.119,.305,.029,.033);
  }
  const outer:Plan=[], inner:Plan=[];
  for(let i=0;i<=14;i++) {
    const a=(i/7-1)*doorway;
    outer.push(radial(a,radius+.033));
    inner.push(radial(a,radius-.484));
  }
  const c=k.at();
  c.slab(m.pier,[...outer,[5.14,26.72],[-5.14,26.72]],12.832,16.537);
  c.slab(m.dark,[...inner,[4.68,27.31],[-4.68,27.31]],12.765,12.834);
  for (const x of [-3.08,0,3.08]) box(m.trim,x,12.742,29.526,.073,.049,4.34);
  const face:Face=(u,y,d=0)=>{
    const [x,z]=radial(u/(radius+.091),radius+d);
    return [x,y,z];
  };
  for(const [text,y,w,h] of [['世界广场',15.129,6.81,1.172],['WORLD PLAZA',13.701,8.722,.773]] as const)
    wordmark(g,face,font,text,[0,y,.093],w,h,m.brass,{depth:.122,weight:0,curveSegments:2,spacing:.093});
}

// The small lateral slot runs behind the terminal piers of the central
// portico. The other bays use paired shop windows and slender round mullions.
function shop(k: Plaza, f: Frame, w: number, id: number, open: boolean, wing = false) {
  const { m }=k;
  const { box,pane,drum }=f;
  if (open) {
    glazedDoors(k,f.sub(0,-.217),w-.15,4.26);
    box(m.dark,0,4.781,-.054,w,.936,.539);
  } else {
    pane(m.retail,-w/2,w/2,grade,4.695,-.237,4,1,id*6);
    if (wing && id<=36) pane(m.clear,-w/2,w/2,grade,4.342,-.307);
    box(m.pier,0,.374,-.047,w,.32,.57);
    box(m.roof,0,4.689,-.16,w,1.061,.407);
    for(const t of [-.22,0,.22]) box(m.dark,w*t,2.441,-.16,.079,3.89,.176);
  }
  for (const [i,lo,top] of [[1,5.18,9.73],[2,annexLevel-.34,14.911]]) {
    const clear=wing && id===32 && i===2;
    if (clear) {
      pane(m.clear,-2.042,2.042,lo,top,-.244);
      for (const s of pair) pane(m.hotel,s<0?-w/2:2.042,s<0?-2.042:w/2,lo,top,-.244,1,1,id*5+s,i);
    } else pane(i===1?m.retail:m.hotel,-w/2,w/2,lo,top,-.244,4,1,id*5,i);
    drum(m.band,0,(top+lo)/2,-.069,.151,top-lo+.027,.151,8);
    box(m.dark,0,top-.322,-.213,w,.097,.171);
    box(m.stone,0,lo+.123,-.113,w,.855,.658);
    box(m.stone,0,top+.149,-.127,w,.823,.664);
    for (const side of pair) box(m.dark,side*w*.237,(lo+top)/2,-.242,.053,top-lo,.122);
  }
  box(m.stone,0,15.812,-.135,w+.021,1.488,.782);
  box(m.band,0,16.424,-.041,w,.172,.636);
  if (!wing && (id===7 || id===8 || id===9)) {
    // China Guangfa Bank's white and red light boxes on the parking side.
    box(m.cream,0,4.477,.059,w-1.019,1.21,.32);
    box(m.red,w*.342,4.477,.229,.98,1.211,.083);
    f.relief(m.red,[[-2.341,4.232],[-2.026,4.77],[-1.68,4.232]],.228,.061);
    f.text(m.ink,id===8?'广发银行 CGB':'CGB',-.311,4.502,.234,id===8?2.501:1.26,.37);
    box(m.red,0,3.734,.11,w-1.161,.068,.197);
  }
  if (!wing && id===3) {
    box(m.dark,0,12.958,.081,w-1.07,1.51,.361);
    f.text(m.white,'JI HOTEL',0,12.958,.274,w-2.3,.727,.086);
  }
}

function collar(k: Plaza) {
  const { m }=k;
  // Measured closed middle loop, clockwise starting north-east. Keep the
  // unequal returns at the party wall and drop its repeated closing point.
  const plan:Plan=[[19.2,-20.1],[-.4,-28],[-20.8,-19.1],[-27.9,.9],
    [-20.1,19.3],[.9,27.9],[20.6,19.3],[28,-.1]];
  const root=k.at();
  root.slab(m.dark,plan,25.371,26.05);
  for(let i=0;i<plan.length;i++) {
    const [x,z]=plan[i], [u,v]=plan[(i+1)%plan.length];
    const w=Math.hypot(u-x,v-z);
    const { box,pane }=k.at((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x));
    box(m.stone,0,16.989,-.216,w,.819,.673);
    for(const [j,y] of [17.326,20.133].entries()) {
      pane(m.hotel,-w/2,w/2,y,y+2.854,-.401,12,1,i*17,j+9);
      box(m.stone,0,y+2.591,-.156,w,.496,.603);
      box(m.metal,0,y+2.321,-.184,w,.096,.539);
      for(const n of [-1,0,1]) box(m.dark,n*w*.199,y+1.21,-.276,.096,2.415,.314);
    }
    for(const n of [-.455,-.321,-.105,.105,.321,.455]) {
      box(m.stone,w*n,19.981,-.17,Math.abs(n)>.4?w*.091:w*.048,6.234,.831);
    }
    box(m.stone,0,24.382,-.135,w,3.198,.711);
    box(m.dark,0,24.672,.261,w-.093,1.743,.187);
    box(m.band,0,24.68,.374,w-.181,1.464,.12);
    box(m.metal,0,25.815,.179,w,.178,.554);
  }
}

export const guestAxis = 31.63;
export function podium(k: Plaza, font: Font) {
  const { m }=k;
  walkway(k);
  const wing=k.at(0,0,road);
  const arc: Plan=[];
  let id=0;
  for(const [start,end,bays] of [[backAngle,west-.123,10],[west-.123,west+.123,1],
    [west+.123,-doorway,6],[doorway,frontAngle,6]]) {
    for(let j=0;j<bays;j++,id++) {
      const a=start+(end-start)*j/bays, b=start+(end-start)*(j+1)/bays;
      const mid=(a+b)/2;
      const [x,z]=radial(mid,radius*Math.cos((b-a)/2));
      const w=2*radius*Math.sin((b-a)/2);
      arc.push(radial(a));
      if(j===bays-1 && end===-doorway) arc.push(radial(end));
      shop(k,k.at(x,z,-mid),w,id,id===10);
      const pier=k.at(...radial(a),-a);
      pier.box(m.pier,0,8.024,-.124,1.201,15.64,1.167);
      pier.box(m.dark,0,7.97,.468,.121,14.447,.031);
      pier.box(m.stone,0,15.74,.096,1.314,.221,.923);
    }
  }
  arc.push(radial(frontAngle));
  const east: Plan=[[wingLeft,nearJoin],[wingLeft,wingFront],[wingRight,wingFront],
    [wingRight,wingBack],[farJoin,wingBack]];
  const lower=[...arc,...east.slice(1,-1).map(([x,z])=>wing.point(x,z))];
  k.at().slab(m.cream,lower,atrium,16.58);
  wing.slab(m.paving,east,16.563,16.7);
  const fronts=[wingLeft,34.86,38.2,45.3,49.75,wingRight];
  id=30;
  for(let j=0;j<4;j++) {
    const [x,z]=east[j], [u,v]=east[j+1];
    const face=wing.sub(x,z,Math.atan2(v-z,u-x));
    const w=Math.hypot(u-x,v-z);
    const count=[2,5,6,4][j];
    for(let i=0;i<count;i++,id++) {
      const l=j===1?fronts[i]-x:i*w/count;
      const r=j===1?fronts[i+1]-x:(i+1)*w/count;
      shop(k,face.sub((l+r)/2,0),r-l,id,id===34,true);
      face.box(m.pier,l,8.218,-.177,.843,16.031,.993);
      face.box(m.band,l,8.179,.348,.132,15.752,.098);
    }
  }
  for(const x of [35.6,42.6,49.6]) {
    wing.box(m.roof,x,17.538,-4.31,4.32,1.671,5.981);
    for(const z of [-5.73,-2.89]) {
      wing.drum(m.metal,x,18.395,z,1.24,.147,1.22,12);
      wing.drum(m.dark,x,18.434,z,1.08,.132,1.04,12);
      for(let n=0;n<4;n++) wing.sub(x,z,n*quarter*.5).box(m.metal,0,18.518,0,2.113,.068,.069);
    }
    wing.box(m.metal,x,16.927,-.201,.634,.45,2.331);
  }
  wing.box(m.roof,42.5,16.944,.963,14.78,.481,.743);
  portico(k,font);
  collar(k);
}
