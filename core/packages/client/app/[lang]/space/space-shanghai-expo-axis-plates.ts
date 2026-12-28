import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { high } from './space-shanghai-expo-axis-cables';
import { openings, rectPlan, strips, wayThrough, type Gallery } from './space-shanghai-expo-axis-gallery';
import { concourse, drum, grade, lower, mix, promenade, rect } from './space-shanghai-expo-axis-kit';
import { bank } from './space-shanghai-expo-axis-stairs';

// Deck boards run north-south. Joint positions clear every stair, light
// well and column head. Invisible end faces are omitted between segments.
const joints = [55,101,135,168,211,251,304,350,381,440,487,546,583,647,690,742,790,842];
const end=878.33;
const crown:Plan=[
  [-49.157,20.27],[-49.267,-5.285],[-53.874,-5.128],[-53.575,-41.593],
  [-36.523,-42.477],[-14.792,-30.28],[18.042,-30.15],[40.069,-40.787],
  [53.7,-40.785],[53.909,-5.954],[49.929,-5.884],[49.867,20.046],
];
const wall=38.36, rampHalfWidth=4.06;
export const doors=[55,86,233,378,523,564,715,795,835];
const deckPlan=(w:number,s:number):Plan=>[
  [-w,20.27],...crown,[w,20.046],[w,s],[-w,s],
];
function slab(k:Gallery,from:number,to:number,y:number,w:number,depth:number) {
  const spans=[from,...joints.filter(z=>z>from+.7&&z<to-.7),to];
  for(let i=1;i<spans.length;i++) {
    const n=spans[i-1],s=spans[i];
    const plan=n===-42 ? deckPlan(w,s):rectPlan(-w,w,n,s);
    const {contours,holes}=y===lower ? {contours:[],holes:[]}:openings(y,n,s);
    k.plate(plan,holes,y,depth,y===promenade?k.m.plaza:k.m.paving,i>1?n:undefined,s<to?s:undefined);
    for (const hole of contours) k.surround(hole,y);
  }
}
function parapet(k:Gallery,a:Vec3,b:Vec3,n:number,skipStart=false) {
  k.guard(a,b,1.19);
  for(let i=skipStart?1:0;i<n;i++) {
    const [x,y,z]=mix(a,b,i/n);
    k.m.trim.strut([x,y+.091,z],[x,y+1.19,z],.082);
  }
}
function promenadeEdge(k:Gallery) {
  const {m}=k, outline=deckPlan(40,end);
  outline.forEach(([x,z],i)=>{
    const [u,v]=outline[(i+1)%outline.length], span=Math.hypot(x-u,z-v);
    const divisions=Math.ceil(span/32);
    for(let p=0;p<divisions;p++){
      const a:Vec3=[x,promenade,z],b:Vec3=[u,promenade,v];
      const start=mix(a,b,p/divisions),stop=mix(a,b,(p+1)/divisions);
      parapet(k,start,stop,Math.ceil(span/divisions/3.3));
      const edge=(y:number):[Vec3,Vec3]=>[[start[0],promenade+y,start[2]],[stop[0],promenade+y,stop[2]]];
      m.pearl.strut(...edge(-.244),.208,4,.542);
      m.trim.strut(...edge(-.539),.22,4,.084);
      m.warm.strut(...edge(-.594),.159,4,.037);
    }
  });
}

// Projected centres of the divided carriageways are 128-.265*x and
// 140-.265*x, and 329-.208*x on Bocheng Road. Keep the piers and their
// bases on either side rather than inserting a regular bay in the street.
function supports({m}:Gallery) {
  for (const hand of [-1,1]) {
    const x=hand*35.63;
    const piers=[-31,-12,2,19,36,66,99,115-.265*x,153-.265*x,172,191,211,248,265,
      282,301,317-.208*x,341-.208*x,358,393,410,427,444,461,478,495,509,539,552,577,
      594,611,628,645,691,730,745,761,776,811,849,865,876];
    for (const z of piers) {
      const y=piersOnGround(z)?-.395:grade;
      drum(m.trim,x,z,[[y,.624],[grade+.28,.631],[grade+.442,.481]],8);
      drum(m.pearl,x,z,[[grade+.436,.468],[promenade-.862,.468],[promenade-.371,.79]],8);
      drum(m.warm,x,z,[[promenade-.984,.482],[promenade-.858,.482]],8);
    }
    const side=hand*46.2;
    for(const z of [-35,-18,-1,15]) {
      // Side fins frame the two wings of the river overlook.
      rect(m.pearl,side,grade+2.75,z,1.16,5.51,.924,'none');
      rect(m.bronze,side+hand*.586,grade+2.75,z,.064,5.51,.705,'none');
    }
    for(const z of [-24,-8]) for(const a of [8,23]) {
      drum(m.trim,hand*a,z,[[grade,.55],[promenade-.92,.55],[promenade-.37,.94]],10);
    }
  }
}
function piersOnGround(z:number) {
  return z>0&&!strips.some(([n,s])=>z>n&&z<s);
}

function breast(k:Gallery,sign:number,n:number,s:number) {
  const {m}=k;
  const width=s-n;
  const point=(x:number,y:number,z:number):Vec3=>[x*sign,y,z];
  // Terraced planting climbs from the open shopping street to pavement.
  const ledges=[
    [43.96,concourse-.025],[44.12,concourse+.533],[46.4,concourse+.69],
    [47.3,concourse+1.86],[49.4,concourse+2.21],[50.1,concourse+3.24],
    [52.2,concourse+3.73],[52.6,concourse+4.51],[55.32,-.312],
  ];
  for (let i=1;i<ledges.length;i++){
    const [a,y]=ledges[i-1],[b,h]=ledges[i];
    const face=i%2?m.tile:m.turf;
    face.quad(point(a,y,n),point(a,y,s),point(b,h,s),point(b,h,n),0,n,Math.hypot(b-a,h-y),s);
  }
  const hedge=Math.ceil(width/5);
  for(let j=0;j<hedge;j++) {
    const z=n+(j+.5)*width/hedge;
    for(const level of [2,4,6,8]) {
      const [a,y]=ledges[level-1],[b,h]=ledges[level];
      const x=(b+a)*.5, r=(b-a)*.454,d=(width/hedge)*.61;
      // Only the upper hedge reaches the bridge deck. Keep its whole
      // crown clear of each ramp, including the ends at street level.
      if (level===ledges.length-1 && doors.some(door=>Math.abs(door-z)<rampHalfWidth+d)) continue;
      const centre=point(x,h+.497+.123*Math.sin(2*z+level),z);
      const mat=(j+level/2)%4?m.moss:m.lime;
      const path=[point(x-r,y-.156,z),point(x,y-.182,z-d),point(x+r,y-.16,z),point(x,y-.123,z+d)];
      for(let i=0;i<4;i++) mat.triangle(path[i],centre,path[(i+1)%4]);
    }
  }
}
function ramp(k:Gallery,sign:number,z:number){
  const {m}=k, d=rampHalfWidth;
  const start=sign*wall, stop=sign*55.65;
  const l=sign>0?start:stop,r=sign>0?stop:start;
  const level=(x:number)=>x===start?grade:-.28;
  const a:Vec3=[l,level(l),z-d],b:Vec3=[r,level(r),z-d],c:Vec3=[r,level(r),z+d],e:Vec3=[l,level(l),z+d];
  m.plaza.quad(a,e,c,b,z-d,l,z+d,r);
  m.pearl.quad([l,a[1]-.264,z-d],[r,b[1]-.264,z-d],[r,b[1]-.264,z+d],[l,a[1]-.264,z+d]);
  for (const [u,v] of [[a,b],[e,c]]) {
    parapet(k,u,v,7,u===e&&sign>0);
    m.trim.quad([u[0],u[1]-.27,u[2]],u,v,[v[0],v[1]-.27,v[2]]);
  }
}

function shoulders(k:Gallery) {
  const {m}=k;
  for (const [n,s] of strips) {
    for(const sign of [-1,1]) {
      const min=n<0?20.27:n;
      const run=(a:number,b:number)=>{
        if(b<=a)return;
        parapet(k,[sign*wall,grade,a],[sign*wall,grade,b],Math.ceil((b-a)/3.2));
      };
      let before=min;
      for(const centre of doors.filter(z=>z>min&&z<s)) {
        run(before,centre-rampHalfWidth);
        ramp(k,sign,centre);
        before=centre+rampHalfWidth;
      }
      run(before,s);
      breast(k,sign,n,s);
      for (const z of [n,s]) {
        // Retaining walls below street bridges leave B1 continuous.
        const a=sign*43.95,b=sign*55.4;
        m.tile.quad([a,concourse,z],[a,-.32,z],[b,-.32,z],[b,concourse,z]);
      }
    }
  }
  for (const [x,,z] of high) {
    if (piersOnGround(z)) continue;
    rect(m.tile,Math.sign(x)*42.46,(grade+concourse-.54)*.5,z,1.51,grade-concourse-.54,1.52,'none');
  }
}

export function exteriorSlabs(k:Gallery) {
  slab(k,-42,end,promenade,40,.432);
  const [first,...rest]=strips;
  slab(k,-42,first[1],grade,wall,.357);
  for (const [n,s] of rest) slab(k,n,s,grade,wall,.357);
  for(let i=0;i<wayThrough.length;i++)bank(k,i,promenade);
  promenadeEdge(k);
  shoulders(k);
  supports(k);
}

export function basementSlabs(k:Gallery) {
  const {m}=k;
  slab(k,-2,877,concourse,44,.42);
  slab(k,-2,877,lower,44,.46);
  for (let i=0;i<wayThrough.length;i++) for(const level of [concourse,grade])bank(k,i,level);
  for(const z of [-2,877]) {
    m.tile.quad([-44,lower,z],[-44,grade-.357,z],[44,grade-.357,z],[44,lower,z]);
    for(const hand of [-1,1]) {
      m.warm.strut([hand*.39,concourse+3.48,z],[hand*42,concourse+3.48,z],.123);
    }
  }
  for(const sign of [-1,1]) {
    for (let i=1;i<strips.length;i++) {
      const n=strips[i-1][1],s=strips[i][0],x=sign*44;
      if(sign===1){
        m.pearl.quad([-44,-.959,n],[44,-.959,n],[44,-.959,s],[-44,-.959,s],-44,n,44,s);
        for(const z of [n,s]) m.tile.quad([-44,-.96,z],[-44,-.109,z],[44,-.109,z],[44,-.96,z]);
      }
      m.tile.quad([x,concourse,n],[x,-.369,n],[x,-.369,s],[x,concourse,s]);
    }
    for(const [i,n] of [-2,...joints].entries()) {
      const s=joints[i]??877, x=sign*44;
      m.tile.quad([x,lower,n],[x,concourse-.416,n],[x,concourse-.416,s],[x,lower,s]);
    }
  }
}
