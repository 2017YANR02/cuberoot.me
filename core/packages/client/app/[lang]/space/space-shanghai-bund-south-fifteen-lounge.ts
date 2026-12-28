import { localFace, type Face } from './space-shanghai-block';
import { lobby as y, pair, pi, river, type Fifteen } from './space-shanghai-bund-south-fifteen-kit';

const ceiling=y+3.754;

function niche(k: Fifteen, f: Face, u: number) {
  const {m,rect,pane}=k;
  const spring=y+2.323, radius=.815;
  const arc=(i: number,r: number,z: number)=>f(u+Math.cos(pi*i/16)*r,spring+Math.sin(pi*i/16)*r,z);
  for (let i=0;i<16;i++) {
    m.wood.triangle(f(u,spring,.091),arc(i,radius,.091),arc(i+1,radius,.091));
    m.oak.strut(arc(i,radius,.134),arc(i+1,radius,.134),.114);
    m.globe.strut(arc(i,radius-.073,.148),arc(i+1,radius-.073,.148),.027);
    if (!(i%2) && i>0) m.brass.strut(f(u,spring,.14),arc(i,radius-.126,.14),.023);
  }
  pane(m.wood,f,u,y+1.159,.091,2*radius,2.325);
  for (const sign of pair) {
    rect(m.oak,f,u+sign*radius,y+1.157,.134,.108,2.349,.134);
    rect(m.globe,f,u+sign*(radius-.074),y+1.163,.148,.027,2.332,.037);
  }
  rect(m.brass,f,u,spring-.01,.125,1.561,.038,.071);
  if (!u) {
    k.print(m.neon,f,'UrCove',[0,y+1.922,.14],1.24,.281);
    k.print(m.neon,f,'by HYATT',[0,y+1.632,.141],.834,.129);
  } else {
    // Stepped relief, set inside the wood portrait panel.
    for (let j=-3;j<=3;j++) {
      const h=.496+.743*Math.cos(j*.46);
      rect(m.oak,f,u+j*.178,y+.932+h/2,.128,.132,h,.052);
      rect(m.brass,f,u+j*.178,y+.9+h/2,.159,.023,h*.701,.029);
    }
  }
}

function reception(k: Fifteen) {
  const {m,rect,box,lights,feet}=k;
  const f=localFace(12.396,-5.118,pi/2);
  for (const u of [-1.927,0,1.927]) niche(k,f,u);
  for (const t of pair) {
    // The two semi-private screens are glazed, the aisle between is open.
    rect(m.glass,f,t*3.307,y+1.448,1.559,.038,2.896,2.762);
    for (const d of [.217,2.926]) rect(m.brass,f,t*3.307,y+1.45,d,.086,2.914,.082);
    rect(m.brass,f,t*3.307,y+2.909,1.571,.075,.072,2.827);
    for (let i=0;i<11;i++) rect(m.oak,f,t*3.307,y+.911,.405+.229*i,.052,1.84,.041);
    const u=t*1.152;
    rect(m.dark,f,u,y+.089,2.05,1.836,.176,.755);
    rect(m.wood,f,u,y+.562,2.05,1.907,.817,.809);
    rect(m.marble,f,u,y+1.012,2.05,1.997,.087,.936);
    rect(m.globe,f,u,y+.944,2.467,1.873,.023,.059);
    for (let i=-10;i<=10;i++) rect(m.oak,f,u+i*.087,y+.558,2.473,.032,.726,.049);
    rect(m.brass,f,u,y+.148,2.456,1.923,.063,.078);
    rect(m.dark,f,u,y+1.091,2.011,.371,.048,.243);
    rect(m.frame,f,u,y+1.217,2.012,.055,.292,.066);
    rect(m.dark,f,u,y+1.388,2.025,.722,.439,.047);
    rect(m.ink,f,u,y+1.394,2.054,.674,.372,.018);
    k.print(m.ivory,f,'UrCove',[u,y+1.404,2.068],.44,.094);
    rect(m.dark,f,u-t*.639,y+1.158,2.326,.254,.223,.151);
    rect(m.globe,f,u-t*.639,y+1.164,2.405,.158,.065,.011);
    const z=-5.118+u;
    feet.push([10.346,y,z,.398,.937,.319]);
    box(m.brass,10.274,ceiling-.497,z,.036,.995,.035);
    k.drum(m.brass,10.274,ceiling-1.031,z,.232,.135,.14);
    k.oval(m.globe,10.274,ceiling-1.138,z,.396,.201,.396);
    lights.push([10.068,y+2.46,z,1.31]);
  }
  for (let i=-3;i<=3;i++) {
    for (let j=0;j<4;j++) {
      if ((i+j)%2) continue;
      box(m.dark,7.986+j*.853,y+.004,-5.119+i*.853,.845,.012,.845);
    }
  }
  for (const t of pair) box(m.brass,9.27,y+.006,-5.119+t*3.037,3.584,.014,.049);
  for (const x of [7.496,11.044]) box(m.dark,x,y+.005,-5.119,.054,.016,6.128);
}

function coffee(k: Fifteen) {
  const {m,rect,print,box,lights,feet,drum}=k;
  const f=localFace(-12.397,-5.385,-pi/2);
  rect(m.wood,f,0,y+1.736,.09,6.313,3.474,.212);
  for (let i=-3;i<=3;i++) rect(m.oak,f,i*1.012,y+1.712,.346,.05,3.431,.371);
  for (const h of [.187,.955,1.485,2.142,2.983]) {
    rect(m.oak,f,0,y+h,.372,6.276,.071,.427);
    rect(m.globe,f,0,y+h-.046,.552,6.173,.02,.044);
  }
  for (const j of [1,2]) {
    for (let i=-5;i<=5;i++) {
      const z=-5.385+i*.492;
      const h=.208+.127*Math.abs(Math.cos(i*1.52+j));
      drum(i%2?m.ink:m.clay,-12.019,y+(j===1?.992:1.522)+h/2,z,.094,h,.088,8);
      drum(m.brass,-12.019,y+(j===1?.992:1.522)+h,z,.101,.037,.099,8);
    }
  }
  rect(m.wood,f,0,y+2.562,.518,3.523,.771,.188);
  print(m.neon,f,'UrCove SPACE',[0,y+2.589,.628],2.819,.329);
  rect(m.marble,f,0,y+.526,2.218,5.434,1.044,.923);
  rect(m.dark,f,0,y+1.072,2.218,5.537,.084,1.013);
  rect(m.globe,f,0,y+.973,2.704,5.383,.034,.082);
  rect(m.brass,f,0,y+.112,2.686,5.463,.115,.031);
  rect(m.wood,f,0,y+.539,2.711,4.836,.638,.047);
  for (let j=0;j<20;j++) rect(m.oak,f,-2.287+j*.24,y+.539,2.74,.037,.64,.034);
  feet.push([-10.179,y,-5.385,.485,2.713,.42]);
  // Espresso group, hoppers, shot glasses and a recessed drip tray.
  rect(m.slate,f,0,y+1.472,2.024,1.21,.681,.301);
  rect(m.dark,f,0,y+1.758,2.224,1.276,.227,.565);
  rect(m.frame,f,0,y+1.154,2.214,1.224,.074,.57);
  for (const t of pair) {
    const z=-5.385+t*.362;
    drum(m.brass,-10.023,y+1.589,z,.076,.15,.094,8);
    drum(m.linen,-10.028,y+1.242,z,.057,.104,.065,9);
    drum(m.dark,-10.331,y+2.011,z,.098,.331,.158,9);
    drum(m.slate,-10.331,y+2.19,z,.154,.04,.156,9);
    box(m.dark,-9.952,y+1.53,z,.284,.034,.037);
    for (let j=0;j<4;j++) {
      const v=-5.385+t*(1.453+j*.205);
      drum(m.ivory,-10.238,y+1.217,v,.062,.208,.085,8);
      drum(m.clay,-10.238,y+1.216,v,.076,.079,.08,8);
      drum(m.dark,-10.238,y+1.323,v,.089,.025,.086,8);
    }
  }
  for (const z of [-7.114,-5.385,-3.656]) {
    drum(m.brass,-10.02,ceiling-.482,z,.022,.968);
    drum(m.ink,-10.02,ceiling-1.058,z,.233,.24,.117);
    drum(m.globe,-10.02,ceiling-1.181,z,.222,.036);
    lights.push([-9.916,ceiling-1.267,z,1.087]);
  }
}

function seating(k: Fifteen) {
  const {m,box,soft,drum,lights,feet}=k;
  for (const [x,z] of [[-5.198,-2.474],[.304,-2.586],[5.34,-2.457]]) {
    const tone=x>4?m.clay:m.ink;
    box(m.wood,x,y+.187,z+1.23,2.657,.371,.701);
    soft(m.textile,x,y+.449,z+1.23,2.652,.168,.747,.051);
    soft(tone,x,y+.748,z+1.521,2.656,.773,.193,.085,0,.097);
    feet.push([x,y,z+1.23,1.304,.368,.402]);
    drum(m.brass,x,y+.092,z,.328,.111,.243);
    drum(m.dark,x,y+.369,z,.082,.566,.075,8);
    drum(m.wood,x,y+.683,z,.608,.071,.608,18);
    feet.push([x,y,z,.215,.215,.362]);
    for (const t of pair) {
      const u=x+t*1.047,v=z-.562;
      box(m.wood,u,y+.204,v,.374,.394,.377);
      box(m.oak,u,y+.387,v,.591,.102,.578,t*.493);
      soft(tone,u,y+.488,v,.587,.132,.568,.063,t*.493);
      soft(tone,u+t*.144,y+.794,v-.254,.637,.506,.128,.052,t*.493,-.093);
      feet.push([u,y,v,.257,.266,.226]);
      box(m.clay,x+t*1.045,y+.775,z+1.079,.377,.404,.195,t*.212);
      drum(m.ivory,x+t*.24,y+.769,z,.064,.103,.069,9);
      drum(m.wood,x+t*.24,y+.823,z,.055,.004,.056,9);
    }
    box(m.brass,x,ceiling-.58,z,.039,1.168,.04);
    drum(m.brass,x,ceiling-1.248,z,.31,.207,.067,14);
    k.oval(m.globe,x,ceiling-1.365,z,.522,.227,.522);
    lights.push([x,ceiling-1.517,z,1.132]);
  }
  for (const x of [-7.47,7.011]) {
    const z=-2.37;
    drum(m.dark,x,y+.371,z,.272,.738,.367);
    drum(m.wood,x,y+.737,z,.331,.031,.331);
    feet.push([x,y,z,.32,.32,.28]);
    for (let j=0;j<13;j++) {
      const a=2.39996*j, h=1.79+.48*Math.cos(j*.972), r=.54+.27*Math.sin(j*.641);
      const p=(t: number,side=0)=>river(x+Math.sin(a)*r*t+Math.cos(a)*side,y+.74+h*(1.52*t-.72*t*t),z+Math.cos(a)*r*t-Math.sin(a)*side);
      m.leaves.strut(p(0),p(.35),.023);
      m.leaves.triangle(p(.35),p(.62,-.093),p(.62,.093));
      m.leaves.quad(p(.62,-.093),p(.88,-.057),p(.88,.057),p(.62,.093));
      m.leaves.triangle(p(.88,-.057),p(1),p(.88,.057));
    }
  }
}

export function lounge(k: Fifteen) {
  const {m,span,box,floor,lights}=k;
  floor(m.marble,-12.492,12.492,-10,-.274,y,.184,.535);
  span(m.ivory,-12.535,12.535,ceiling,ceiling+.143,-10,-.264);
  for (const x of [-7.514,7.409]) {
    box(m.ivory,x,ceiling-.141,-5.176,1.436,.297,9.617);
    for (const t of pair) {
      box(m.globe,x+t*.698,ceiling-.308,-5.168,.059,.032,9.599);
    }
  }
  for (const t of pair) {
    box(m.ivory,t*12.496,y+1.877,-5.143,.184,3.754,9.727);
    box(m.ivory,t*9.978,ceiling-.074,-5.176,4.946,.169,9.657);
    box(m.ivory,t*7.686,y+1.876,-1.175,.438,3.752,.547);
    box(m.wood,t*7.684,y+1.513,-1.173,.477,3.031,.588);
    box(m.brass,t*7.684,y+3.047,-1.174,.495,.061,.61);
    for (let i=0;i<9;i++) box(m.oak,t*7.675,ceiling-.185,-1.411-i*.947,8.09,.136,.08);
  }
  for (const z of [-7.932,-5.966]) for (const x of [-5.42,-.21,4.683]) {
    box(m.globe,x,ceiling-.027,z,1.694,.069,.089);
    lights.push([x,ceiling-.291,z,1.44]);
  }
  for (const z of [-7.783,-4.034]) {
    box(m.dark,-.464,y+.001,z,15.642,.009,.044);
    box(m.brass,-.456,y+.004,z+.056,15.645,.011,.025);
  }
  reception(k);
  coffee(k);
  seating(k);
}

