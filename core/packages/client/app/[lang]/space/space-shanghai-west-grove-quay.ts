import { between, length, offsetPoint, type Plan } from './space-shanghai-block';
import { heading } from './space-xuhui-survey';
import { offset, ring as circle, tau } from './space-xuhui-kit';
import { back, bank, direction, end, join, laneJoin, level, point, up } from './space-shanghai-west-grove-survey';
import type { Grove } from './space-shanghai-west-grove-kit';

// A single mitred profile follows all four river edges and three short
// returns into Longhua Creek. The first station inherits Beipiao's skew.
function guard(p:Grove) {
  const shore:Plan=[...bank,...back];
  const pt=(i:number,d:number)=>i===0?join(d):offsetPoint(shore,i,d);
  for(let i=1;i<shore.length;i++) {
    const span=length(shore[i-1],shore[i]), count=Math.ceil(span/2.252);
    // Short, uncapped bays keep the diagonals out of unrelated walk cells.
    const bays=Math.ceil(span/13);
    const row=(t:number,d:number,h:number)=>up(between(pt(i-1,d),pt(i,d),t),h);
    const layer=(key:string,d0:number,y0:number,d1:number,y1:number)=>{
      for(let j=0;j<bays;j++) {
        const a=j/bays,b=(j+1)/bays;
        p.quad(key,row(a,d0,y0),row(a,d1,y1),row(b,d1,y1),row(b,d0,y0));
      }
    };
    layer('tide stone',-.043,-1.41,-.043,.17);
    layer('corten',-.051,.17,-.051,.236);
    layer('tide stone',-.053,.236,-.053,.362);
    layer('precast',-.053,.362,.648,.362);
    layer('precast',.648,.362,.648,.189);
    for(const [d,h,w] of [[.342,1.421,.073],[.38,1.197,.025],[.439,1.002,.026],
      [.517,.809,.03],[.551,.644,.031],[.481,.466,.045]]) {
      for(let j=0;j<bays;j++) p.beam('steel',row(j/bays,d,h),row((j+1)/bays,d,h),w,6);
    }
    for(let j=0;j<count;j++) {
      const t=(j+.118)/count;
      const mid=row(t,.571,.69);
      p.beam('posts',row(t,.461,.353),mid,.066,4,.088);
      p.beam('posts',mid,row(t,.34,1.42),.066,4,.088);
      if(j%8===3) {
        p.beam('amber',row(t-.64/span,.391,1.374),row(t+.64/span,.391,1.374),.036);
        p.light.lamp(row(t,1.44,1.36),3.32,.374);
      }
    }
    if (i>=4) for(let j=0;j<bays;j++)
      p.beam('amber',row((j+.004)/bays,-.059,.342),row((j+.996)/bays,-.059,.342),.035);
  }
}

// The blocks are retained outside the railing. Each twin bitt has a shoe,
// narrower necks, projecting flanges and a pair of rusted cheek plates.
function bitt(p:Grove,s:number) {
  const base=point(s,-.169),a=direction(s);
  const at=(d:number,u:number)=>offset(...base,a,u,d);
  p.box('tide stone',base[0],.084,base[1],1.173,.435,.708,a);
  p.box('ink',base[0],.349,base[1],.95,.114,.539,a);
  for(const sign of [-1,1]) {
    const [x,z]=at(0,sign*.228);
    p.lathe('ink',x,z,[[.134,.401],[.133,.467],[.103,.514],[.106,.68],
      [.154,.718],[.153,.756],[.12,.771]],10);
    p.cap('ink',circle(x,z,.12,10),.771);
    const foot=at(-.373,sign*.36);
    p.box('corten',foot[0],.128,foot[1],.106,.38,.041,a);
    for(const side of [-1,1]) {
      const [bx,bz]=at(side*.183,sign*.393);
      p.box('steel',bx,.424,bz,.041,.036,.041,a);
    }
  }
}

function ring(p:Grove,s:number) {
  const base=point(s,1.035),a=direction(s);
  const pos=(u:number,d:number,y:number)=>up(offset(...base,a,u,d),y);
  for(const sign of [-1,1])p.beam('posts',pos(sign*.32,0,level),pos(sign*.32,0,1.521),.061);
  p.box('posts',base[0],1.033,base[1],.839,.872,.116,a);
  p.box('lifering',base[0],1.5,base[1],.914,.065,.279,a);
  const at=(i:number,r:number,d:number)=>pos(r*Math.cos(i*tau/24),d,1.042+r*Math.sin(i*tau/24));
  for(let i=0;i<24;i++) {
    p.beam((i+1)%6<2?'line':'lifering',at(i,.301,.122),at(i+1,.301,.122),.108,6);
    p.beam('line',at(i,.383,.128),at(i+1,.383,.128),.012);
    if(i%6===0)p.beam('line',at(i,.343,.128),at(i,.382,.128),.022);
  }
  p.light.shade(up(base,level),.78,.47,a);
}

function riverside(p:Grove) {
  const planks=[bank[0],bank[1],bank[2],bank[3]];
  p.ribbon('plank',planks,.224,2.04,1.68,laneJoin);
  p.ribbon('asphalt',[bank[0],bank[1],bank[2],point(218.6,0)],.222,3.044,4.257,laneJoin);
  for(const d of [5.95,6.04,6.13,6.22]) {
    p.ribbon('tide stone',[bank[0],bank[1],bank[2],point(207.7,0)],.236,.053,d,laneJoin);
  }
  for(let s=12.1;s<end-4.5;s+=29.3)bitt(p,s);
  for(const s of [44.9,143.3,224.3,291.4])ring(p,s);
  // On the open forecourt the low stone landings turn into smaller
  // paired seats, leaving the route along the river clear.
  for(const [s,d] of [[6.2,13.41],[24,13.22],[42,13.18],[74,12.97],[102,12.29],
    [130,11.98],[151,12.85],[186,12.18],[218.2,19.1],[248,8.77],[283.9,9.72],[305.1,22.13]]) {
    p.lantern(point(s,d));
  }
  for(const [s,w] of [[8,3.94],[15,3.94],[22,3.94],[66,3.94],[73,3.94],[80,3.94]]) {
    p.seat(point(s,15.2),direction(s),w);
  }
  for(const s of [32,93,110,134,154,176,197,234,246,258,278,289,301]) {
    // On the pier, 793718846 comes as close as 3.85 m to the rail.
    const pt=point(s,s<225?11.19:2.84), a=direction(s);
    if(s<225) p.seat(pt,a,2.68);
    else {
      p.box('posts',pt[0],.398,pt[1],1.881,.352,.468,a);
      p.box('precast',pt[0],.622,pt[1],2.12,.121,.602,a);
      p.light.shade(up(pt,level),1.54,.799,a);
    }
  }
  // Actual plank end seams and the short rain slots beside the long
  // stone promenade make the walking surface readable at eye height.
  for(let s=1.265;s<224;s+=1.693) {
    const a=point(s,.682),b=point(s,2.68);
    p.stick('ink',a,b,.225,.009,.014);
  }
  for(let s=4.17;s<201;s+=12.4) {
    const a=point(s,5.956),t=heading(point(s-1,0),point(s+1,0));
    p.box('ink',a[0],.229,a[1],.876,.016,.427,t);
    for(let i=-4;i<=4;i++) {
      const [x,z]=offset(...a,t,i*.091,0);
      p.box('posts',x,.244,z,.054,.018,.394,t);
    }
  }
}

export function quay(p:Grove) {
  guard(p);
  riverside(p);
}
