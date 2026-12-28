import * as THREE from 'three';
import { length, localFace, panel, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { deck, ferryEnd, ferryStart, ground, height, mix, river, stations, street, survey, value } from './space-shanghai-bund-riverside-south-survey';
import type { Quay } from './space-shanghai-bund-riverside-south-kit';
import { floodRail, handrail, lifesaver, streetRail, toe } from './space-shanghai-bund-riverside-south-rail';
import { lantern, seat } from './space-shanghai-bund-riverside-south-garden';

const floatTop=.61;
const floatPath:Plan=[
  [53.8,3133.4],[59.1,3139.9],[60.4,3141.6],[64.2,3146.7],[66.2,3149.4],
  [74,3160.2],[76,3162.9],[80,3168],[81.3,3169.7],[83.2,3172.2],[86.4,3176.4],
];
const spine=floatPath.map(survey);
const pontoon=(u:number)=>value(spine,u);
const headroom=2.87;

function crossing(q:Quay,a:Point,end:number) {
  const {m}=q;
  const b:Point=[end,pontoon(end)+1.91];
  const x=a[0], z=a[1];
  const p=(t:number,w:number,h:number):Vec3=>[
    mix(x,end,t)+w,mix(ground,floatTop,t)+h,mix(z+.24,b[1],t),
  ];
  m.slate.quad(p(0,-1.252,0),p(0,1.252,0),p(1,1.252,0),p(1,-1.252,0),0,0,2.504,length(a,b));
  for(const d of [-1,1]) {
    const v=d*1.211;
    m.iron.strut(p(0,v,-.12),p(1,v,-.12),.191,4,.316);
    m.iron.strut(p(0,v,headroom-.066),p(1,v,headroom-.066),.174);
    for (const h of [.356,.686,1.008]) m.stainless.strut(p(0,v,h),p(1,v,h),.064);
    for (let j=0;j<=5;j++) {
      const t=j/5;
      m.stainless.strut(p(t,v,-.051),p(t,v,headroom),.078);
      m.iron.strut(p(t,v,2.42),p(t,v*.61,headroom+.066),.051);
    }
    // Lower faces of the folded weather hood are independent of its top.
    const side=d*1.328;
    const l=d<0?0:1,r=1-l;
    m.zinc.quad(p(l,side,headroom),p(l,0,headroom+.234),
      p(r,0,headroom+.234),p(r,side,headroom));
    m.edge.quad(p(r,side,headroom-.036),p(r,0,headroom+.198),
      p(l,0,headroom+.198),p(l,side,headroom-.036));
    m.warm.strut(p(.06,v*.66,headroom-.033),p(.937,v*.66,headroom-.033),.03);
  }
  for(let i=0;i<=6;i++) {
    const t=i/6;
    m.stainless.chain([p(t,-1.315,headroom),p(t,0,headroom+.238),p(t,1.315,headroom)],.041);
  }
}

// Separate ferry float. Surveyed paths 850733209/210/219 form its spine.
// Use the six short links to the two ticket-gate halls for the covered ramps.
function ferryFloat(q:Quay,shore:Plan) {
  const {m}=q;
  const north=456.79,south=515.5;
  const pos=(x:number,v:number):Point=>[x,pontoon(x)+v];
  const hull=(width:number):Plan=>[
    pos(north,-width+.478),pos(north+.57,-width),...spine.map(([u])=>pos(u,-width)),
    pos(south-.57,-width),pos(south,-width+.478),pos(south,width-.478),pos(south-.57,width),
    ...spine.slice().reverse().map(([u])=>pos(u,width)),pos(north+.57,width),pos(north,width-.478),
  ];
  q.slab(m.iron,hull(1.999),floatTop-.158,-.493);
  q.slab(m.slate,hull(2.067),floatTop,floatTop-.167);
  const ends=[0,1,3,6,7,9].map(i=>spine[i][0]);
  ends.forEach((u,i)=>crossing(q,shore[i],u));
  const p=(u:number,v:number):Vec3=>[u,floatTop,pontoon(u)+v];
  let last=north+.49;
  for(const e of ends) {
    handrail(q,p(last,1.779),p(e-1.364,1.779));
    last=e+1.364;
  }
  handrail(q,p(last,1.779),p(south-.545,1.779));
  for (const u of [north+.48,south-.481]) handrail(q,p(u,-1.85),p(u,1.85));
  for (const [u,v] of [[457.281,461.34],[465.9,478.9],[483.79,490.47],[495.46,506.83],[511.28,515.019]])
    handrail(q,p(u,-1.838),p(v,-1.838));
  for(let j=0;j<13;j++) {
    const x=north+1.37+4.637*j;
    const z=pontoon(x)-2.098;
    q.box(m.iron,x,.329,z,.415,.811,.193);
    q.box(m.brass,x,.729,z,.399,.088,.211);
  }
  // The guide piles flank the two sets of three ramps. Their spacing is
  // independent of the fenders, to keep the sloping deck clear throughout.
  for (const x of [457.812,479.883,494.326,514.113]) {
    const d=pontoon(x)+2.468;
    q.g.add(new THREE.CylinderGeometry(.176,.202,3.81,10),m.iron.material,[x,1.273,d]);
    q.g.add(new THREE.CylinderGeometry(.188,.189,.211,10),m.edge.material,[x,3.042,d]);
    q.g.add(new THREE.CylinderGeometry(.115,.163,.113,10),m.warm.material,[x,3.229,d]);
  }
  lifesaver(q,486.29,pontoon(486.29)+1.463,floatTop);
  lifesaver(q,514.46,pontoon(514.46)+1.444,floatTop);
}

function forecourt(q:Quay,streetLine:Plan) {
  const {m}=q;
  const V=(u:number)=>value(streetLine,u);
  const edge=(u:number,d=0):Point=>[u,V(u)+d];
  const entries=[458.13,475.73,497.68,506.32];
  const cuts=stations(ferryStart,ferryEnd,[...streetLine.map(p=>p[0]),...entries.flatMap(x=>[x-2.39,x+2.39]),487,491]);
  for(let i=1;i<cuts.length;i++) {
    const a=cuts[i-1],b=cuts[i],u=(a+b)/2;
    const open=entries.some(x=>Math.abs(u-x)<2.39);
    const ticket=u>=487 && u<491;
    if (ticket) {
      q.wall(m.glass,edge(b,-.341),edge(a,-.341),1.067,2.528);
      q.wall(m.brick,edge(b,-.134),edge(a,-.134),ground,1.067);
      q.wall(m.brick,edge(b,-.134),edge(a,-.134),2.528,2.872);
      m.slate.strut([a,1.076,V(a)-.13],[b,1.076,V(b)-.13],.123,4,.363);
      q.box(m.iron,u,1.805,V(u)-.284,.081,1.455,.123);
      q.box(m.warm,u,2.501,V(u)-.258,b-a,.059,.134,.058);
      for(const side of [-1,1]) {
        const x=u+side*.998,z=V(x);
        q.box(m.iron,x,1.306,z-.684,.119,.478,.083);
        q.box(m.blue,x,1.531,z-.679,.779,.453,.12,.058);
        q.box(m.ash,x,1.076,z-.613,1.963,.092,.724,.058);
        q.box(m.slate,x,.623,z-.635,1.879,.844,.435,.058);
      }
    } else if (!open) {
      q.wall(m.brick,edge(b,-.123),edge(a,-.123),ground,2.871);
      q.wall(m.tile,edge(a,-.389),edge(b,-.389),ground,2.871);
      for(let k=1;k<15;k++) {
        const y=ground+k*.178;
        m.slate.quad([a,y,V(a)-.116],[b,y,V(b)-.116],[b,y+.015,V(b)-.116],[a,y+.015,V(a)-.116]);
      }
    }
    q.wall(open ? m.blue : m.brick,edge(b,-.073),edge(a,-.073),2.586+(open?0:.258),2.911);
    q.wall(m.slate,edge(a,-.34),edge(b,-.34),open?2.589:2.87,3.492);
    m.warm.strut([a,3.46,V(a)-1.911],[b,3.46,V(b)-1.911],.043);
  }
  for(const x of entries) {
    for (const side of [-1,1]) {
      const a=x+side*2.366;
      q.box(m.iron,a,1.472,V(a)-.237,.125,2.542,.479);
      q.box(m.red,a,1.91,V(a)+.009,.131,.107,.024);
    }
    for (const offset of [-1.77,-.815,.815,1.77]) {
      const u=x+offset,z=V(u)-1.271;
      q.box(m.stainless,u,.691,z,.183,.988,.87);
      q.box(m.blue,u,1.191,z,.188,.073,.92);
      q.box(m.warm,u,1.135,z+.449,.102,.033,.033);
    }
    const a=x-1.68,b=x+1.68;
    q.sign(m.white,'FERRY',edge(a,-.052),edge(b,-.052),2.738,.162);
  }
  for(const x of [458.13,475.73,506.32]) {
    const a=x-2.38,b=x+2.38;
    const slope=Math.atan2(V(b)-V(a),b-a);
    q.box(m.edge,x,3.951,V(x)+.108,5.052,1.374,.097,slope);
    q.sign(m.blue,'上海轮渡',edge(a,.187),edge(b,.187),4.125,.69);
    q.sign(m.blue,'SHANGHAI FERRY',edge(a,.187),edge(b,.187),3.529,.217);
    m.warm.strut([a,4.601,V(a)+.179],[b,4.601,V(b)+.179],.038);
    const u=x-3.458,z=V(u);
    const f=localFace(u,z,Math.atan2(V(u+1)-V(u-1),2));
    panel(q.g,f,[1.411,1.133,.111],[0,3.972,.156],m.edge.material);
    for (const d of [-1,1]) {
      m.red.strut(f(.591*d,4.189,.231),f(0,3.743,.231),.125);
      m.red.strut(f(0,4.174,.232),f(d*.546,4.174,.232),.125);
      m.blue.chain([f(0,3.56,.222),f(d*.291,3.639,.222),f(d*.554,3.56,.222)],.044);
    }
    m.red.strut(f(0,3.76,.226),f(0,4.409,.226),.097);
  }
}

function waterside(q:Quay,water:Plan,shore:Plan) {
  const {m}=q;
  const centres=shore.map(p=>p[0]);
  const sig=stations(ferryStart,ferryEnd,[...water.map(a=>a[0]),...centres.flatMap(x=>[x-1.358,x+1.358])]);
  for(let j=1;j<sig.length;j++) {
    const a=sig[j-1],b=sig[j];
    const open=centres.some(v=>Math.abs((a+b)*.5-v)<1.358);
    const start:Point=[a,value(water,a)],stop:Point=[b,value(water,b)];
    const sill=open?3.261:ground;
    q.wall(m.granite,start,stop,sill,deck-toe);
    q.wall(m.tile,[b,stop[1]+.164],[a,start[1]+.164],sill,deck-.346);
    if (!open) q.wall(m.iron,start,stop,-.326,ground);
    if (open) m.stainless.strut([a,sill,start[1]],[b,sill,stop[1]],.064);
  }
  for(const v of centres) {
    for (const side of [-1,1]) {
      const x=v+side*1.358,z=value(water,x);
      q.box(m.slate,x,1.739,z,.086,3.099,.206);
    }
  }
}

function accessStair(q:Quay) {
  const {m}=q;
  const left=525,right=530,n=19;
  const at=(u:number,i:number,y=0):Vec3=>[u,mix(height(u),ground,i/n)+y,street(u)+i*.249];
  for(let i=0;i<n;i++) {
    const a=at(left,i),b=at(right,i),c=at(left,i+1),d=at(right,i+1);
    const u:Vec3=[c[0],a[1],c[2]],v:Vec3=[d[0],b[1],d[2]];
    m.tile.quad(a,u,v,b,i,0,i+.249,5);
    m.granite.quad(c,d,v,u);
    for(const [x,z] of [[a,u],[b,v]]) {
      m.granite.quad(x,z,[z[0],ground-.042,z[2]],[x[0],ground-.042,x[2]]);
    }
  }
  for (const x of [left+.1,right-.1]) handrail(q,at(x,0),at(x,n));
  const p=at(left,n),r=at(right,n);
  q.slab(m.tile,[[p[0],p[2]],[r[0],r[2]],[r[0],r[2]+.444],[p[0],p[2]+.444]],ground,ground-.267);
}

export function fuxingStation(q:Quay) {
  const pts=q.ferryPlan;
  // Preserve the two surveyed halls and the transverse notch. Only the
  // outer coping is faired, linking them to the north and south roofs.
  const shore:Plan=[pts[16],pts[15],survey([47.7,3159.3]),pts[12],pts[11],pts[10]];
  const water:Plan=[[ferryStart,river(ferryStart)],pts[0],...shore.slice(0,3),
    [pts[14][0]-.15,pts[14][1]],[pts[13][0]+.15,pts[13][1]],
    ...shore.slice(3),pts[9],[ferryEnd,river(ferryEnd)]];
  const streetLine:Plan=[[ferryStart,street(ferryStart)],...pts.slice(1,9),[ferryEnd,street(ferryEnd)]];
  const plan:Plan=[...water,...streetLine.slice().reverse()];
  q.slab(q.m.walk,plan,deck);
  q.slab(q.m.tile,plan,deck-.506,'ceiling');
  const pavement:Plan=streetLine.map(([u,v])=>[u,v+(u>490?4.537:3.18)]);
  q.slab(q.m.tile,[...water,...pavement.slice().reverse()],ground);

  floodRail(q,water);
  streetRail(q,streetLine,true);
  forecourt(q,streetLine);
  waterside(q,water,shore);
  ferryFloat(q,shore);
  q.wall(q.m.tile,[ferryStart+.129,river(ferryStart)],[ferryStart+.129,street(ferryStart)],ground,deck-.506);
  // The ticket window belongs to the north room. The central return
  // separates the two banks of turnstiles, with a shared rear passage.
  const wall=491.688,v=value(water,wall)+.122,z=value(streetLine,wall)-.312;
  for(const [a,b] of [[v,v+2.272],[v+5.661,z]]) {
    q.box(q.m.ash,wall,1.851,(a+b)/2,.179,3.299,b-a);
    q.box(q.m.blue,wall,1.271,(a+b)/2,.203,.134,b-a);
  }
  q.box(q.m.slate,wall,3.144,(v+z)/2,.194,.691,z-v);
  seat(q,485.33,ground,19.062,4.176);
  seat(q,511.79,ground,15.36,3.778);
  q.wall(q.m.granite,[ferryEnd,street(ferryEnd)],[ferryEnd,river(ferryEnd)],ground,deck-.402);
  for (const u of [454,473,486,504]) {
    lantern(q,u,deck,value(streetLine,u)-1.3);
    seat(q,u+2.681,deck,value(streetLine,u+2.681)-1.219,2.659);
  }
  for(const u of [454.26,464.14,472,482.61,494.59,501.77,512.61]) {
    const v=value(water,u),w=value(streetLine,u);
    q.box(q.m.ash,u,1.884,(v+w)*.5,.339,3.351,.342);
    q.box(q.m.warm,u,3.45,(v+w)*.5,.109,.032,w-v-2.876);
  }
  accessStair(q);
}
