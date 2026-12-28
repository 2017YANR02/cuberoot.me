import * as THREE from 'three';
import { front, length, localFace, onFace, scaled, sides, type Face } from './space-shanghai-block';
import { base, centre, hall, pair, pi, xDoor, type Bright } from './space-shanghai-bund-bright-kit';
import { bankName } from './space-shanghai-bund-bright-tower';

export const mainBank = (k: Bright): Face => (u,y,out) => k.bank(u-1.64,y,out);
const spring = 9.154, belt = 10.58, sill = 14.93, rail = 23.18, parapet = 26.61;

function pier(k: Bright, f: Face, a: number, b: number) {
  const { m, rect } = k;
  const u=(a+b)/2, w=b-a;
  if (w<=0) return;
  rect(m.limestone,f,u,belt/2,-.323,w,belt,.621);
  rect(m.trim,f,u,.523,-.063,w+.06,.758,.58);
  const split = w>2.872 ? 2 : 1;
  for (let i=0;i<split;i++) {
    const x = a+(i+.5)*w/split;
    const depth = w>2.87 && i===0 ? .103 : .041;
    rect(m.trim,f,x,5.641,depth,w/split-.028,9.32,.178);
    for (let j=0;j<12;j++) {
      const h = 1.02+j*.798;
      rect(m.limestone,f,x,h,depth+.106,w/split-.011,.063,.102);
    }
  }
}

function arch(k: Bright, f: Face, x: number, half: number, entrance: boolean, bank: boolean) {
  const { m, rect, pane } = k;
  const rise = entrance?.574:.486;
  const top = (i: number) => spring+rise*(1-(i/6-1)**2);
  const left = x-half, right = x+half;
  const door = entrance ? 4.482 : 1.041;
  const transom = 5.14;
  for (let i=0;i<12;i++) {
    const a = left+2*half*i/12, b = left+2*half*(i+1)/12;
    const y = top(i), t = top(i+1);
    m.limestone.quad(f(a,y,0),f(a,belt,0),f(b,belt,0),f(b,t,0));
    m.shadow.quad(f(a,y,.078),f(a,y,-.447),f(b,t,-.447),f(b,t,.078));
    m.trim.quad(f(a,y+.026,.163),f(a,y+.269,.163),f(b,t+.269,.163),f(b,t+.026,.163));
    m.trim.quad(f(a,y+.269,.163),f(a,y+.269,-.026),f(b,t+.269,-.026),f(b,t+.269,.163));
    m.bronze.quad(f(a,y-.089,-.31),f(a,y,-.31),f(b,t,-.31),f(b,t-.089,-.31));
    m.window.quad(f(b,spring-.106,-.386),f(b,t,-.386),f(a,y,-.386),f(a,spring-.106,-.386),
      8+i/6,4,8+(i+1)/6,4.63);
  }
  const crown = top(6);
  m.trim.quad(f(x-.163,crown-.177,.228),f(x-.326,crown+.566,.228),
    f(x+.326,crown+.566,.228),f(x+.163,crown-.177,.228));
  rect(m.trim,f,x,crown+.34,.085,.508,.526,.242);
  for (const s of pair) {
    const u = x+s*half;
    rect(m.trim,f,u+s*.125,5.008,.064,.253,8.333,.212);
    rect(m.bronze,f,u-s*.053,(spring+door)*.5,-.327,.108,spring-door,.132);
  }
  if (!entrance) {
    rect(m.limestone,f,x,.524,-.14,half*2,1.045,.418);
    rect(m.trim,f,x,1.017,-.111,half*2+.26,.214,.614);
    pane(m.clear,f,left,right,door,transom,-.389);
  } else {
    rect(m.trim,f,x,4.731,-.281,2*half,.568,.431);
    if (bank) {
      rect(m.bronze,f,x,3.795,-.376,2*half,1.379,.199);
      rect(m.white,f,x,3.427,-.206,2*half-.37,.574,.133);
      k.print(m.vermilion,f,'24',[x-.581,3.491,-.132],.461,.318);
      k.print(m.ink,f,'小时银行',[x+.238,3.491,-.132],1.026,.221);
      k.print(m.ink,f,'ICBC ATM',[x-.131,3.247,-.132],1.096,.104);
    }
  }
  pane(m.window,f,left,right,transom,spring-.103,-.387,x+12,6,2,3);
  for (const y of [door+.043,5.091,6.441,7.819,spring-.074]) {
    rect(m.bronze,f,x,y,-.317,2*half,.109,.17);
  }
  if (!entrance) {
    for (const y of [2.427,3.832]) rect(m.bronze,f,x,y,-.331,2*half,.119,.17);
  }
  rect(m.bronze,f,x,(door+spring)/2,-.29,.091,spring-door,.143);
  if (entrance) {
    for (const s of pair) rect(m.bronze,f,x+1.167*s,7.041,-.287,.088,4.126,.149);
  }
}

// A pierced drum over each door. The deep inner moulding catches the
// reflected sky around the circular window and is visible from below.
function oculus(k: Bright, f: Face) {
  const {m, rect, g} = k;
  const h = (sill+belt)*.5;
  const surround = new THREE.Shape();
  surround.moveTo(-4.019,belt).lineTo(4.019,belt).lineTo(4.019,sill).lineTo(-4.019,sill).closePath();
  const hole = new THREE.Path();
  hole.absarc(0,h,1.064,0,2*pi,true);
  surround.holes.push(hole);
  onFace(g,f,new THREE.ExtrudeGeometry(surround,{depth:.529,bevelEnabled:false,curveSegments:16})
    .translate(0,0,-.381),m.limestone.material);
  for (const [radius,wire,depth] of [[1.124,.104,.141],[1.026,.052,.046],[.965,.075,-.22]]) {
    onFace(g,f,new THREE.TorusGeometry(radius,wire,5,28).translate(0,h,depth),m.trim.material);
  }
  k.disc(m.blue,f,[0,h,-.326],1.012,.064,24);
  onFace(g,f,new THREE.TorusGeometry(.781,.042,4,20).translate(0,h,-.246),m.bronze.material);
  for (const s of pair) for (const q of pair) {
    m.bronze.strut(f(s*.527,h+.557*q,-.24),f(s*.687,h+.721*q,-.24),.059);
  }
  rect(m.trim,f,0,sill-.171,.07,8.47,.34,.971);
  rect(m.sill,f,0,sill+.048,.117,8.802,.12,1.179);
}

function gallery(k: Bright, f: Face, a: number, b: number, y: number, count: number) {
  const {m, pane, rect} = k;
  const w=b-a, u=(a+b)/2, step=(rail-y)/count;
  pane(m.blue,f,a,b,y,rail,-.315,15+Math.floor(a),24,3,count);
  const inset = Math.min(w*.22,.54);
  for (const x of [a,a+inset,b-inset,b]) rect(m.bronze,f,x,(y+rail)*.5,-.26,.084,rail-y,.183);
  for (let i=0;i<=count;i++) {
    rect(m.bronze,f,u,y+i*step,-.26,w,.101,.129);
    if (i<count) {
      for (const x of [a+inset/2,b-inset/2]) {
        rect(m.bronze,f,x,y+(i+.5)*step,-.242,inset,.063,.13);
      }
    }
  }
}

function flute(k: Bright, f: Face, a: number, b: number, y: number) {
  const {m, rect} = k;
  const w=b-a, u=(a+b)/2, top=rail+.315;
  rect(m.limestone,f,u,(top+y)/2,-.13,w,top-y,.654);
  for (const h of [y+.262,top-.281]) {
    rect(m.trim,f,u,h,.156,w+.147,.251,.419);
    rect(m.sill,f,u,h+.139,.218,w+.192,.082,.43);
  }
  const n = Math.max(3,Math.floor(w/.194));
  for (let i=1;i<n;i++) {
    const x = a+w*i/n;
    m.shadow.strut(f(x,y+.888,.204),f(x,top-.639,.204),.029);
  }
  for (const s of [-1,0,1]) rect(m.trim,f,u+.27*w*s,y+.65,.234,.224,.361,.217);
}

function bandWindow(k: Bright, f: Face, x: number, width: number) {
  const {m, rect, pane} = k;
  rect(m.trim,f,x,24.896,-.013,width+.34,1.873,.446);
  rect(m.shadow,f,x,24.9,.203,width+.124,1.656,.087);
  pane(m.window,f,x-width/2,x+width/2,24.176,25.588,.251,x+23,12,2,1);
  rect(m.sill,f,x,24.19,.219,width+.476,.143,.324);
}

function entranceFront(k: Bright, f: Face, bank: boolean) {
  const {m, rect, pane} = k;
  for (const s of pair) {
    const a=s<0?-10.983:9.364, b=s<0?-9.364:10.983;
    pier(k,f,a,b);
    pier(k,f,s<0?-6.518:2.53,s<0?-2.53:6.518);
    arch(k,f,s*7.941,1.423,false,bank);
    gallery(k,f,s*7.941-1.534,s*7.941+1.534,belt,7);
    flute(k,f,s*10.227-.75,s*10.227+.75,belt);
    flute(k,f,s*5.589-.808,s*5.589+.808,belt);
    flute(k,f,s*3.395-.614,s*3.395+.614,sill);
    pane(m.blue,f,s*4.396-.416,s*4.396+.416,belt,rail,-.224,12+s,6,1,7);
    rect(m.bronze,f,s*4.393,16.86,-.183,.077,12.637,.086);
    rect(m.trim,f,s*7.416,belt-.043,.135,7.113,.293,.732);
    rect(m.sill,f,s*7.416,belt-.272,.111,7.113,.124,.597);
  }
  arch(k,f,0,2.53,true,bank);
  gallery(k,f,-2.787,2.787,sill,5);
  oculus(k,f);
  rect(m.limestone,f,0,(parapet+rail)/2,-.387,21.966,parapet-rail,.676);
  for (const x of [-7.94,-4.39,0,4.39,7.94]) bandWindow(k,f,x,1.52);
  if (bank) bankName(k,f,0,10.134,.51,.807);
}

function westWing(k: Bright, left: number) {
  const { m, door:f, pane, rect } = k;
  const width = -10.983-left, mid=left+width/2;
  const w = width/4;
  rect(m.limestone,f,mid,belt/2,-.342,width,belt,.641);
  rect(m.shadow,f,mid,2.162,-.034,7.12,3.918,.14);
  rect(m.bronze,f,mid,2.22,.041,6.93,3.766,.034);
  for (let i=0;i<9;i++) rect(m.sill,f,mid,.51+i*.315,.061,6.916,.279,.046);
  rect(m.trim,f,mid,4.461,.097,7.84,.346,.517);
  for (let i=0;i<4;i++) {
    const u=left+w*(i+.5);
    pane(m.window,f,u-.808,u+.808,6.2,9.243,.015,i,0,2,2);
    rect(m.trim,f,u,6.13,.041,1.818,.168,.281);
    gallery(k,f,u-w*.332,u+w*.332,belt,7);
    flute(k,f,u-w*.5,u-w*.332,belt);
    flute(k,f,u+w*.332,u+w*.5,belt);
    bandWindow(k,f,u,1.18);
  }
  rect(m.limestone,f,mid,(parapet+rail)/2,-.439,width,parapet-rail,.739);
  rect(m.trim,f,mid,belt-.027,.109,width,.374,.717);
  rect(m.sill,f,mid,belt-.34,.091,width,.166,.576);
}

function service(k: Bright, f: Face, width: number, primary: boolean) {
  const {m,rect,pane} = k;
  const n = Math.floor(width/(primary?5.7:4.33)), step=width/n;
  rect(m.limestone,f,0,parapet/2,-.46,width,parapet,.773);
  rect(m.trim,f,0,belt,.109,width,.339,.674);
  rect(m.sill,f,0,belt-.32,.071,width,.18,.419);
  for (let i=0;i<n;i++) {
    const x=(i+.5)*step-width/2;
    const w = step*.578;
    pane(m.window,f,x-w/2,x+w/2,1.38,9.536,-.052,i+37,5,2,4);
    pane(m.blue,f,x-w/2,x+w/2,belt+.322,rail,-.052,i+37,9,3,7);
    for (const s of pair) {
      const u=x+s*w/2;
      m.bronze.strut(f(u,1.38,0),f(u,9.557,0),.107);
      rect(m.trim,f,u+.174*s,16.949,.011,.32,12.194,.373);
      m.bronze.strut(f(u,belt+.131,0),f(u,rail,0),.109);
    }
    rect(m.trim,f,x,1.326,.032,w+.425,.273,.357);
    rect(m.trim,f,x,9.617,.033,w+.454,.213,.382);
    bandWindow(k,f,x,1.527);
  }
}

function oriel(k: Bright) {
  const {m, podium, bank, rect} = k;
  // One more bay facing the river and a flat north-east return, with
  // projecting glass supported by stone corbels above the ground floor.
  const extra = length(podium[2],podium[3])/2;
  const left = 10.983-1.64;
  const side = front(podium[1],podium[2]);
  const half = length(podium[1],podium[2])/2;
  for (const [f,a,b] of [[bank,left,extra],[side,-half,half]] as const) {
    const x=(a+b)/2, w=b-a, aperture=Math.min(1.11,w*.315);
    pier(k,f,a,x-aperture);
    pier(k,f,x+aperture,b);
    arch(k,f,x,aperture,false,false);
    rect(m.trim,f,x,belt-.114,.047,w,.359,.668);
    rect(m.limestone,f,x,11.936,-.187,w,2.926,.373);
    for (let j=0;j<7;j++) {
      const d=.214+j*.19;
      rect(m.trim,f,x,10.932+j*.34,d*.5,w+d*.531,.355,d);
    }
    rect(m.sill,f,x,13.319,.484,w+.741,.292,1.923);
    const protrudes: Face = (u,y,z=0) => f(u,y,z+1.597);
    gallery(k,protrudes,a-.382,b+.382,13.466,7);
    rect(m.limestone,f,x,24.895,.114,w+.93,3.421,2.638);
    bandWindow(k,protrudes,x,1.323);
  }
  const a = bank(left,0), b = bank(left-.371,0,1.279);
  const c = side(half+.373,0,1.279), d = side(half,0);
  for (const [p,q] of [[b,a],[d,c]]) {
    const f = front([p[0],p[2]],[q[0],q[2]]);
    const w = Math.hypot(p[0]-q[0],p[2]-q[2]);
    gallery(k,(x,y,z=0)=>f(x,y,z+.315),-w/2,w/2,13.469,7);
  }
}

export function brightPodium(k: Bright) {
  const { podium, door, bank, m, shape, rect } = k;
  const plan=localFace(0,0,0);
  k.slab(m.marble,podium,hall,hall-.013,[
    [plan,-1.366,16.983,5.073,12.724], [plan,6.093,10.24,-6.966,4.988],
    [mainBank(k),-.368,10.612,-7.932,-1.173],
  ]);
  shape(m.white,scaled(podium,.983,centre),5.081,.129);
  entranceFront(k,door,false);
  entranceFront(k,mainBank(k),true);
  westWing(k,podium[4][0]-xDoor);
  oriel(k);
  const lip = length(podium[2],podium[3])/2-10.983-1.64;
  rect(m.limestone,bank,-12.623-lip/2,parapet/2,-.327,lip,parapet,.644);
  const stop = podium[3][0]-xDoor-10.983;
  rect(m.limestone,door,10.983+stop/2,parapet/2,-.307,stop,parapet,.616);
  sides(podium,(a,b,index,w)=>{
    const f=front(a,b);
    if (index===0 || index>=4) service(k,f,w,index===0);
    rect(m.limestone,f,0,26.478,.006,w+.164,.335,.719);
    rect(m.trim,f,0,26.793,.044,w+.335,.386,.929);
    rect(m.shadow,f,0,27.148,.071,w+.487,.379,1.123);
    for (let i=0;i<Math.round(w/.927);i++) {
      const x=(i+.5)*w/Math.round(w/.927)-w/2;
      rect(m.trim,f,x,27.146,.563,.364,.394,.346);
    }
  });
  shape(m.trim,scaled(podium,1.042,centre),27.313,.357);
  shape(m.shadow,scaled(podium,1.037,centre),27.657,base-27.657);
}
