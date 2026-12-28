import { between, length, type Plan } from './space-shanghai-block';
import { offset } from './space-xuhui-kit';
import { heading } from './space-xuhui-survey';
import { back, bank, join, laneJoin, level, line, local, point, southRamp, stations, up, west } from './space-shanghai-west-grove-survey';
import type { Grove } from './space-shanghai-west-grove-kit';

// Two long cut-outs flank footway 694647239. Their position and taper
// come from the aerial views between the maritime tower and Beipiao.
const northBasin=line([[239.8,13.1],[265.15,12.58],[265.15,25.1],[247.16,25.74]]);
const southBasin=line([[271.1,12.44],[299.33,11.99],[296.2,24.7],[271.1,24.97]]);

function paving(p:Grove) {
  const seam=stations[3];
  const turning=between(back[0],back[1],.62);
  const landward=[join(38),point(stations[1],38),point(stations[2],35),point(seam,32.44)];
  // Split the long apron by station before sampling light. Only adjacent
  // cross-sections meet along the new and the retained museum pavement.
  for(let j=1;j<=3;j++) {
    const n=Math.ceil((stations[j]-stations[j-1])/13);
    const outer=(i:number)=>between(bank[j-1],bank[j],i/n);
    const inner=(i:number)=>between(landward[j-1],landward[j],i/n);
    for(let i=1;i<=n;i++) {
      const pt=(k:number,t:number)=>up(between(outer(k),inner(k),t),level);
      for(const d of [0,.5])p.quad('esplanade',pt(i-1,d),pt(i-1,d+.5),pt(i,d+.5),pt(i,d));
    }
  }
  const front=[bank[3],bank[4],back[0],turning,landward[3]];
  p.cap('esplanade',front,level,[northBasin,southBasin]);
  p.cap('flags',[...landward,turning,back[1],...west.slice().reverse()],level);
  for(let i=1;i<west.length;i++) {
    const a=west[i-1],b=west[i];
    const n=Math.ceil(length(a,b)/13);
    for(let j=0;j<n;j++) {
      const u=between(a,b,j/n),v=between(a,b,(j+1)/n);
      p.quad('precast',up(u,level),up(u,-.14),up(v,-.14),up(v,level));
    }
  }
  // The timber paths follow a continuous, flush, dark edge around the pools.
  p.cap('boardwalk',line([[212,6.53],[223.9,5.31],[247.9,28.2],
                          [268.2,27.91],[268.2,32.2],[246.42,32.44]]),.227);
  p.cap('boardwalk',line([[268.2,27.91],[298.44,27.21],[306.99,.84],
                          [307.42,17.2],[304.06,31.56],[268.2,32.2]]),.227);
  p.cap('boardwalk',line([[210.7,11.01],[213.25,13.01],[223.7,5.944],
                          [232.44,4.776],[228.86,2.06],[223.14,2.574]]),.223);
  p.cap('boardwalk',line([[223.31,2.661],[303.18,1.112],[302.3,3.994],[226.22,5.1]]),.221);
}

// Keep both sides of the cross-bridge open. At the corners each post
// belongs to the outgoing edge so no paired posts coincide.
function basin(p:Grove,rim:Plan) {
  const floor=.039, cap=.305;
  p.cap('water',rim,floor);
  p.surround('ink',rim,-.049,.236,true);
  for(let j=0;j<rim.length;j++) {
    const a=rim[j],b=rim[(j+1)%rim.length];
    const at=(d:number,h:number)=>up(between(a,b,d),h);
    const n=Math.ceil(length(a,b)/2.11);
    p.stick('corten',a,b,.155,.231,.193);
    p.stick('boardwalk',a,b,cap-.033,.066,.254);
    // Thin horizontal cables let the water show through the old iron frames.
    for(const h of [.474,.657,.84,1.023,1.206])
      p.beam('steel',at(0,h),at(1,h),.015);
    p.stick('plank',a,b,1.352,.073,.094);
    p.beam('amber',at(0,.267),at(1,.267),.018,4,.209);
    for(let i=0;i<n;i++) {
      const t=i/n;
      p.beam('posts',at(t,.27),at(t,1.33),.058,4,.067);
      if(i%3===1) p.beam('ink',at(t,.056),at(t,.275),.14,6);
    }
  }
}

function crosswalk(p:Grove) {
  // Way 694647239, accurately pinned at the two intersections with 793718846.
  const a=local(-3860.7,8052.3),b=local(-3836.5,8061.2);
  const t=heading(a,b), span=length(a,b);
  const start=offset(...a,t,4.88,0), stop=offset(...b,t,-6.99,0);
  const n=Math.ceil(length(start,stop)/.186);
  for(let i=0;i<n;i++) {
    const x=between(start,stop,(i+.5)/n);
    p.box(i%11===4?'plank':'boardwalk',x[0],.227,x[1],length(start,stop)/n-.005,.048,5.131,t);
  }
  for(const d of [-2.57,2.57]) {
    const edge=(x:number)=>offset(...a,t,x,d);
    p.stick('ink',edge(4.86),edge(span-6.96),.211,.092,.106);
    p.beam('amber',up(edge(5.36),.26),up(edge(span-7.45),.26),.021);
  }
  for(const [s,d] of [[238,28.6],[260,33.57],[276,32.75],[293,32.9]])p.lantern(point(s,d),true);
}

// Round the turns into the mapped 694647237 and 694647204 paths. Each
// straight and its bends share the same offset frames for both lane lines.
function eased(points:Plan) {
  const path:Plan=[points[0]];
  for(let i=1;i<points.length-1;i++) {
    const a=points[i-1],b=points[i],c=points[i+1];
    const r=Math.min(6,length(a,b)*.39,length(b,c)*.39);
    const u=between(b,a,r/length(a,b)),v=between(b,c,r/length(b,c));
    for(let k=0;k<=6;k++) {
      const t=k/6;
      path.push(between(between(u,b,t),between(b,v,t),t));
    }
  }
  path.push(points[points.length-1]);
  return path;
}

function running(p:Grove) {
  const from=local(-3890.5,8059);
  const {high,low}=southRamp(from,local(-3908.1,8051.9));
  const axis=eased([
    point(0,8.18), point(stations[1],8.18), point(stations[2],8.18), point(196,8.38),
    local(-3822.1,8003.4),local(-3831.1,8023.3),local(-3854,8034.5),local(-3859.4,8048.5),
    local(-3876,8042.8),local(-3882.8,8061.1),from,high(0),
  ]);
  const first=(d:number)=>laneJoin(d+8.18);
  p.ribbon('track',axis,.234,2.89,0,first,high);
  for(const side of [-1,1])p.ribbon('line',axis,.245,.064,side*1.39,first,high);
  const cumulative=[0];
  for(let j=1;j<axis.length;j++)cumulative.push(cumulative[j-1]+length(axis[j-1],axis[j]));
  const frame=(s:number) => {
    const i=cumulative.findIndex(d=>d>s);
    const t=(s-cumulative[i-1])/(cumulative[i]-cumulative[i-1]);
    const angle=heading(axis[i-1],axis[i]);
    const pt=between(axis[i-1],axis[i],t);
    return (u:number,v:number)=>offset(...pt,angle,u,v);
  };
  const span=cumulative[cumulative.length-1];
  for(let s=1.08;s<span-1;s+=2.18) {
    const at=frame(s);
    p.ribbon('line',[at(-.39,0),at(.39,0)],.247,.052);
  }
  for(const s of [26.5,75.5,124.5,173.5,219.9,261,290]) {
    const at=frame(s);
    for(const sign of [-1,1])p.ribbon('line',[
      at(0,sign*.682-.239),at(.57*sign,sign*.682),at(0,sign*.682+.239),
    ],.251,.061);
  }
  // Ramp to the ground path underneath the upper deck of Longhua Bridge.
  p.ramp('track',2.89,high,low,.234,.025);
}

export function terraces(p:Grove) {
  paving(p);
  basin(p,northBasin);
  basin(p,southBasin);
  crosswalk(p);
  running(p);
}
