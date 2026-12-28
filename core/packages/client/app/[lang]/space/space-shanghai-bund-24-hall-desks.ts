import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { FaceKit } from './space-bund-yokohama-kit';
import type { Vec3 } from './space-state';
import labels from './space-shanghai-inscriptions.json';
import { axis, counters, middle, pi, piers, pitch, sides, type Hall, type Mat }
  from './space-shanghai-bund-24-hall-kit';

// Low bronze bowls and folded leaves make the small islands in the centre
// aisle. The planted bowls in the side lobbies are deeper and taller.
export function planter(k:Hall,x:number,d:number,scale:number,tall=false,flowers=false) {
  const {m,lathe,surfaceStrip}=k;
  const height=tall?.78:.448;
  const width=tall?.32:.49;
  const r=width*scale, h=height*scale;
  lathe(x,d,[[.47*r,.006],[.61*r,.031*h],[.61*r,.092*h],[.55*r,.12*h],
    [.77*r,.26*h],[.97*r,.69*h],[r,.88*h],[.948*r,h],[.832*r,.999*h],[.78*r,.78*h]],m.pot,12);
  lathe(x,d,[[r*.997,h*.875],[1.004*r,h*.917],[r*.966,h*.961]],m.bronze,12);
  lathe(x,d,[[r*.873,h*.884],[.008,h*.876]],m.ebony,12);
  for (let j=0;j<(tall?27:23);j++) {
    const t=j*2.39996+d*.63, c=Math.cos(t), s=Math.sin(t);
    const high=(j%7)/6;
    const reach=(.69-.331*high+.064*Math.sin(j*5.1))*scale;
    const lift=(tall?1.85:1)*scale*(.341+.455*high);
    const bend = (tall?.19:.253)*scale*(1.07-.54*high);
    const rib:Vec3[]=[],left:Vec3[]=[],right:Vec3[]=[];
    for(const u of [0,.366,.762,1]) {
      const cut=(u>.8?.028:u>.67?.101:u>.1?.119:.018)*scale;
      const radius=.093*scale+reach*u*(.543+.457*u);
      const y=h*.875+u*lift+Math.sin(u*pi)*.19*scale-u*u*u*bend;
      const a=x+c*radius, b=d+s*radius;
      rib.push([a,y,b]);
      left.push([a+s*cut,y-cut*.52,b-c*cut]);
      right.push([a-s*cut,y-cut*.48,b+c*cut]);
    }
    surfaceStrip(left,rib,j%3===2?m.darkLeaf:m.leaf);
    surfaceStrip(rib,right,m.darkLeaf);
  }
  if(flowers) for(let j=0;j<7;j++) {
    const t=j*2.4;
    const tip:Vec3=[x+.213*scale*Math.cos(t),h+scale*(.69+.061*(j%3)),d+.197*scale*Math.sin(t)];
    k.beam([x,h*.894,d],tip,.011,m.leaf);
    const head = k.station(tip[0],tip[2],t);
    head.bead(0,tip[1],0,.057*scale,.087*scale,.032*scale,m.red,6);
    head.bar([0,tip[1],.024],[.016,tip[1]+.091,.063],.015,m.brass);
  }
}

function globe(k:Hall,e:FaceKit,u:number,h:number,z:number) {
  const {m}=k;
  e.lathe(u,z,[[.102,h],[.114,h+.028],[.083,h+.041],[.052,h+.053],
    [.037,h+.11],[.018,h+.144],[.017,h+.346],[.059,h+.383],[.072,h+.403]],m.bronze,8);
  e.lathe(u,z,[[.017,h+.217],[.028,h+.23],[.028,h+.261],[.018,h+.271]],m.brass,8);
  e.bead(u,h+.492,z,.101,.117,.101,m.bulb,10);
  e.bead(u,h+.611,z,.019,.026,.019,m.brass,6);
}

function emblem(e:FaceKit,m:Hall['m'],x:number,y:number,z:number,r:number) {
  e.ring(x,y,z,r,r,.117*r,.008,m.red,16);
  for (const s of sides) {
    e.box(x,y+s*.39*r,z+.004,r*.79,.14*r,.008,m.red);
    e.box(x+s*.69*r,y,z+.004,.476*r,.15*r,.008,m.red);
  }
  e.box(x,y,z+.005,.161*r,r*.721,.009,m.red);
}

function cushion(e:FaceKit, x:number,y:number,d:number,w:number,h:number,a:number,
  r:number,mat:Mat,tilt=0) {
  e.pointGeo(new RoundedBoxGeometry(w,h,a,1,r).rotateX(tilt),x,y,d,mat);
}

function seats(k:Hall,d:number,s:number) {
  const {m}=k;
  const e=k.station(s*.031,d,s*pi/2);
  const {box}=e;
  box(0,.254,.314,2.059,.304,.486,m.ebony);
  box(0,.331,.328,2.167,.115,.612,m.black);
  box(0,.377,.622,2.161,.019,.044,m.brass);
  for(const i of [-1,0,1]) {
    const u=i*.69;
    cushion(e,u,.444,.381,.675,.131,.553,.056,m.leather);
    cushion(e,u,.701,.116,.674,.496,.118,.051,m.leather,-.124);
    box(u,.565,.049,.648,.036,.132,m.bronze);
    for (const t of sides) box(u+t*.254,.701,.17,.012,.311,.026,m.bronze);
  }
  for (const t of sides) {
    const v=t*1.055;
    box(v,.196,.287,.071,.391,.348,m.bronze);
    box(v,.499,.348,.061,.309,.095,m.black);
    cushion(e,v,.669,.352,.077,.052,.525,.021,m.oak);
  }
}

function screen(k:Hall,e:FaceKit,u:number,y:number,z:number) {
  const {m}=k;
  const {box}=e;
  box(u,y+.015,z,.282,.031,.178,m.black);
  box(u,y+.133,z,.047,.224,.048,m.bronze);
  box(u,y+.293,z,.452,.299,.046,m.black);
  e.pane(u,y+.294,z+.024,.411,.249,m.screen);
  e.pane(u,y+.385,z+.025,.409,.058,m.red);
  e.pane(u-.10,y+.386,z+.026,.157,.011,m.paper);
  for(let j=0;j<3;j++) {
    e.pane(u-.062,y+.307-.041*j,z+.026,.223-j*.041,.006,m.frost);
    e.pane(u+.124,y+.307-.041*j,z+.027,.069,.009,m.opal);
  }
}

function stationery(k:Hall,e:FaceKit,u:number,y:number) {
  const {m}=k;
  e.box(u,y+.014,.308,.407,.023,.285,m.leather);
  e.box(u-.029,y+.027,.298,.233,.009,.162,m.paper);
  for(let i=0;i<3;i++) e.box(u-.046,y+.032,.249+i*.024,.168-i*.024,.002,.004,m.blue);
  e.box(u+.127,y+.038,.309,.014,.014,.186,m.black);
  e.box(u+.127,y+.039,.358,.016,.017,.024,m.brass);
  e.box(u-.292,y+.031,.29,.081,.062,.067,m.bronze);
  e.bar([u-.292,y+.056,.289],[u-.333,y+.21,.261],.014,m.black);
  // A narrow bent-metal holder keeps three different folded forms upright.
  e.box(u-.557,y+.055,.341,.243,.114,.042,m.ebony);
  for(let j=0;j<3;j++) {
    const x=u-.627+j*.069, h=.184+.041*(j%2);
    e.box(x,y+h/2,.327,.06,h,.027,m.paper);
    e.pane(x,y+h-.026,.344,.059,.04,j===1?m.red:m.blue);
  }
}

// The surviving photograph shows broad, open, panelled counters. Leave
// the spaces behind them free of conjectural office or secure-room detail.
function counter(k:Hall,s:number,d:number,low:boolean) {
  const {m}=k;
  const e=k.station(s*5.214,d,s*pi/2);
  const {box, rim}=e;
  const width=pitch-1.548, h=low?.789:1.003;
  box(0,.076,0,width-.081,.158,.746,m.black);
  box(0,.141,.377,width,.028,.046,m.brass);
  box(0,.479*h+.034,0,width-.048,h-.136,.818,m.ebony);
  box(0,h-.092,0,width+.026,.088,.916,m.bronze);
  box(0,h-.038,0,width+.058,.076,1.031,m.ink);
  box(0,h-.067,.506,width+.026,.011,.043,m.brass);
  for (let j=-2;j<=2;j++) {
    const u=j*1.08;
    box(u,h*.521,.413,1.036,h-.356,.021,m.oak);
    rim(u,h*.522,.42,.981,h-.409,.039,.043,m.ebony);
    for (const t of sides) {
      e.pane(u+.457*t,h*.522,.467,.016,h-.45,m.bronze);
      e.pane(u,h*.522+t*(h-.466)/2,.467,.898,.016,m.bronze);
    }
    if (j%2) for (let q=-3;q<=3;q++) e.pane(u+.098*q,h*.52,.439,.019,h-.562,m.ebony);
  }
  for (const t of sides) {
    box(t*(width/2-.069),h*.47,.46,.089,h-.18,.098,m.ebony);
    for(const n of [-1,1]) box(t*(width/2-.065),h*.51,n*.421,.168,h-.134,.115,m.black);
    const u=t*1.41;
    globe(k,e,u,h,.205);
    screen(k,e,u-.413,h,-.187);
    stationery(k,e,u+.246,h);
    // Sloped brass number stand, with a small chamfer at the top.
    const tag=u-.526;
    e.box(tag,h+.056,.373,.184,.112,.039,m.bronze);
    e.box(tag,h+.118,.371,.191,.022,.05,m.brass);
    const number=1+(s===1?6:0)+2*counters.indexOf(d)+(t===1?1:0);
    k.print(e.f,String(number),tag,h+.062,.395,number>9?.089:.047,.065,m.paper);
  }
  box(0,h+.033,-.096,.591,.071,.289,m.ebony);
  box(0,h+.187,-.089,.522,.261,.049,m.paper);
  emblem(e,m,-.159,h+.19,-.06,.067);
  k.print(e.f,labels.icbc0,.069,h+.19,-.058,.215,.073,m.black);
  if(low) for (const i of [-1,1]) {
    const seat = k.station(s*3.917,d+s*i*1.332,-s*pi/2);
    for(const p of sides) for (const q of sides)
      seat.bar([.212*p,.0,.21*q],[.182*p,.417,.184*q],.039,m.bronze);
    cushion(seat,0,.44,0,.514,.107,.488,.047,m.leather);
    cushion(seat,0,.689,-.199,.477,.351,.069,.024,m.leather,-.114);
    for (const p of sides) seat.box(.179*p,.627,-.232,.033,.471,.042,m.bronze);
  }
}

function information(k:Hall) {
  const {m}=k;
  const x=-4.968,d=7.783,angle=.38;
  const e=k.station(x,d,angle);
  e.box(0,.044,0,1.539,.098,.738,m.black);
  e.box(0,.521,0,1.421,.934,.663,m.oak);
  e.box(0,.987,0,1.612,.099,.882,m.ink);
  e.box(0,.499,0,1.586,.039,.715,m.brass);
  e.box(0,.686,-.334,1.136,.338,.049,m.paper);
  const front=k.station(x,d,angle+pi);
  emblem(front,m,-.43,.689,.367,.101);
  k.print(front.f,'中国工商银行',.112,.686,.368,.745,.117,m.black);
  globe(k,e,-.53,1.036,.048);
  screen(k,front,-.033,1.036,-.144);
  const sign=k.station(-5.73,6.714,.531+pi);
  sign.box(0,.041,0,.576,.082,.491,m.bronze);
  sign.box(0,.644,0,.042,1.177,.042,m.black);
  sign.box(0,1.404,0,.663,.484,.059,m.bronze);
  sign.pane(0,1.404,.031,.617,.436,m.paper);
  k.print(sign.f,'EXCHANGE',0,1.49,.034,.438,.063,m.black);
  k.print(sign.f,labels.bundCurrencyExchange,0,1.362,.035,.324,.079,m.black);
  sign.box(0,1.248,.034,.487,.018,.009,m.red);
}

export function desks(k:Hall) {
  for(const s of sides) {
    for(const d of counters) counter(k,s,d,d===middle);
    for(const d of [piers[1],piers[2]]) seats(k,d,s);
    planter(k,s*axis,13.198,1.071,true);
    planter(k,s*axis,38.706,1.139,true);
    planter(k,s*2.447,49.325,.96,true);
    planter(k,s*4.171,piers[0]-.866,.742);
  }
  for(const d of counters) planter(k,0,d,1.142,false,d!==middle);
  information(k);
}
