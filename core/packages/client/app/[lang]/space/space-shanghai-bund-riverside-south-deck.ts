import { between, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { floodRail, handrail, lifesaver, streetRail, toe } from './space-shanghai-bund-riverside-south-rail';
import {
  approachSouth, bank, changes, deck, end, ferryEnd, ferryStart, ground, height, landing,
  mix, ports, ramp, river, roadStart, southFoot, stations, street, survey,
} from './space-shanghai-bund-riverside-south-survey';
import type { Quay } from './space-shanghai-bund-riverside-south-kit';
import { roofSpans } from './space-shanghai-bund-riverside-south-eye';

// At grade the three gangways meet the riverside walk directly. There
// is no floodwall across a boarding gate, even below the level of the rail.
function northLanding(q:Quay) {
  const {m}=q;
  const cuts=ports.slice(0,3), path:Plan=[];
  for(let i=0;i<bank.length-1 && bank[i][0]<ramp[0];i++) {
    const p=bank[i],d=bank[i+1];
    path.push(p);
    for(const u of cuts.flat()) if(p[0]<u && u<d[0]) path.push(between(p,d,(u-p[0])/(d[0]-p[0])));
  }
  const first=ramp[0];
  path.push([first,river(first)]);
  floodRail(q,path,cuts,true);
  for(let j=1;j<path.length;j++) q.wall(m.granite,path[j-1],path[j],-.417,ground-toe);
  for (const [a,b] of cuts) {
    // Sills are lower than the adjacent stone parapet.
    const point=(u:number)=>path.find(p=>Math.abs(p[0]-u)<1e-6)!;
    q.wall(m.slate,point(a),point(b),ground-toe,ground);
  }
  const perimeter:Plan=[
    ...path,[first,street(first)],[-20,street(-20)],[-5,street(-5)],[2.5,street(2.5)],
    [15,street(15)],[24,street(24)],[roadStart,street(roadStart)],[roadStart,street(roadStart)+3.18],
    [24,40.73],[16.56,55.81],[-8.16,56.026],[-53.79,59.84],[-72.71,61.78],[-83.33,65.15],
    [-87.73,53.21],[-93.3,52.64],[-95.57,56.26],[-91.47,93.19],[-120.42,93.66],[-149.25,94.21],
    survey([-454.80158349,2700]),survey([-393.967647,2700]),survey([-379.238806,2700]),
  ];
  q.slab(m.walk,perimeter,ground);
  for(let j=path.length+7;j<perimeter.length-3;j++)
    q.wall(m.granite,perimeter[j-1],perimeter[j],-.11,ground);
  // Reinstate the two joints along the lane. The paving laps the
  // existing Indigo apron by a hand's breadth, below its surface.
  for (const d of [0,.35]) {
    const pts:Plan=[[-188.4,91.42],[-151,91.52],[-121,91.45],[-92.11,91.4]];
    m.slate.chain(pts.map(([x,z])=>[x,ground+.005,z+d]),.061,4,false,.012);
  }
  const joints:Plan[]=[
    [[-161.5,75.98],[-130.01,70.75],[-98.71,69.19]],
    [[-81.93,47.24],[-66.44,46.23],[-53.2,46.11],[-37.55,44.48],[-22.26,44.09],[-7.59,44.33]],
  ];
  for(const line of joints) {
    for(const side of [-1,1]) {
      m.slate.chain(line.map(([u,v])=>[u,ground+.002,v+side*.105]),.044,4,false,.007);
    }
  }
  for(const u of [-116.13,-60.8]) {
    const d=path.findIndex(p=>p[0]>u),a=path[d-1],b=path[d];
    lifesaver(q,u,mix(a[1],b[1],(u-a[0])/(b[0]-a[0]))+1.19);
  }
}

function approachSteps(q:Quay) {
  const {m}=q;
  const top=street(-1.25), lo=-4.5,hi=2;
  const gap=(landing-ground)/12;
  let z=top;
  for(let j=0;j<12;j++) {
    const y=landing-gap*j;
    const v=z+(j===0?3.33:j===6?2.415:.437);
    m.tile.quad([lo,y,z],[lo,y,v],[hi,y,v],[hi,y,z],lo,z,hi,v);
    m.ash.quad([lo,y-gap,v],[hi,y-gap,v],[hi,y,v],[lo,y,v]);
    m.brass.strut([lo,y-.021,v+.002],[hi,y-.021,v+.002],.014);
    q.wall(m.granite,[lo,v],[lo,z],ground-.032,y);
    q.wall(m.granite,[hi,z],[hi,v],ground-.032,y);
    z=v;
  }
  for(const u of [lo+.1,hi-.1]) {
    handrail(q,[u,landing,top],[u,landing,top+3.18]);
    handrail(q,[u,landing,top+3.18],[u,landing-6*gap,top+5.677]);
    handrail(q,[u,landing-6*gap,top+5.677],[u,landing-6*gap,top+7.69]);
    handrail(q,[u,landing-6*gap,top+7.69],[u,ground,z+.15]);
  }
  for (const [u,v] of [[lo-.76,24.67],[hi+.76,24.67],[lo-.76,28.02],[hi+.76,28.02]]) {
    q.box(m.granite,u,ground+.46,v,.81,.91,.87);
    q.box(m.warm,u,ground+.934,v,.685,.063,.756);
    q.box(m.ash,u,ground+.991,v,.862,.062,.919);
  }
}

// The rear row of rooflights sits between structural bays. The glass spans
// actual apertures in both the roof and the waiting room soffit.
const rooflights:Plan=[
  [146.6,152.35],[166,170.92],[186.5,192.23],[206.42,212.27],[226.84,231.9],[245.11,250.53],
];
function pavement(q:Quay,a:number,b:number) {
  const {m}=q;
  const x=river(a),z=river(b), w=street(a),d=street(b);
  const y=height(a),h=height(b);
  const slot=rooflights.find(([l,r])=>l<=a && b<=r);
  const near=5.59, far=3.93;
  const setback=slot?near:0;
  const join=(v:number,t:number):[Vec3,Vec3]=>[[a,y,v],[b,h,t]];
  // Paving fields meet at actual edges. The dry joints and darker bands
  // use the same grade as the broad flags, including both ramp landings.
  const tracks=[join(x,z),join(x+.846,z+.846),join(x+1.14,z+1.14),
    join(x+1.25,z+1.25),join(x+6.35,z+6.35),join(x+6.526,z+6.526),join(w-setback,d-setback)];
  const paint=[m.granite,m.tile,m.slate,m.walk,m.slate,m.walk];
  for(let j=0;j<paint.length;j++) {
    const [l,r]=tracks[j],[p,t]=tracks[j+1];
    paint[j].quad(l,p,t,r,a,l[2],b,p[2]);
  }
  if (a>=roadStart && b<=ferryStart) {
    const bottom=deck-.38;
    m.tile.quad([a,bottom,x],[b,bottom,z],[b,bottom,d-setback],[a,bottom,w-setback],a,x,b,w-setback);
    if (slot) {
      const p=(u:number,y:number,v:number):Vec3=>[u,y,street(u)-v];
      m.walk.quad(p(a,y,far),p(a,y,0),p(b,y,0),p(b,y,far),a,w-far,b,w);
      m.tile.quad(p(a,bottom,far),p(b,bottom,far),p(b,bottom,0),p(a,bottom,0),a,w-far,b,w);
      m.glass.quad(p(a,y,near),p(a,y,far),p(b,y,far),p(b,y,near));
      for (const v of [near,far]) {
        const l=v===near?b:a,r=l===b?a:b;
        m.ash.quad(p(l,bottom,v),p(l,y,v),p(r,y,v),p(r,bottom,v));
        m.iron.strut(p(a,y,v),p(b,y,v),.063);
        m.warm.strut(p(a,bottom+.016,v),p(b,bottom+.016,v),.041);
      }
      for(const u of slot) if (a===u||b===u) {
        const v=u===a?near:far,k=v===near?far:near;
        m.ash.quad(p(u,bottom,v),p(u,y,v),p(u,y,k),p(u,bottom,k));
      }
      for (let j=0;j<=5;j++) {
        const u=mix(slot[0],slot[1],j/5);
        if(u>=a && (u<b || j===5 && b===slot[1])) m.iron.strut(p(u,y,near),p(u,y,far),.048);
      }
    }
    m.granite.quad([a,bottom,x],[a,y-toe,x],[b,h-toe,z],[b,bottom,z]);
    m.granite.quad([a,bottom,w],[b,bottom,d],[b,h-.107,d],[a,y-.107,w]);
    m.tile.quad([a,ground,x],[a,ground,w+3.18],[b,ground,d+3.18],[b,ground,z],a,x,b,w+3.18);
    q.wall(m.granite,[b,d+3.18],[a,w+3.18],-.093,ground);
  } else {
    m.granite.quad([a,-.312,x],[a,y-toe,x],[b,h-toe,z],[b,-.312,z]);
    m.granite.quad([a,-.11,w],[b,-.11,d],[b,h-.015,d],[a,y-.015,w]);
  }
}

function run(q:Quay,start:number,stop:number,gaps:Plan) {
  const chain=stations(start,stop,[...changes,...gaps.flat()],9.81);
  const slabs=stations(start,stop,[...chain,...rooflights.flat()]);
  for(let i=1;i<slabs.length;i++) pavement(q,slabs[i-1],slabs[i]);
  floodRail(q,chain.map(u=>[u,river(u)]));
  const guard:Plan=[];
  for (const u of chain) {
    if (!gaps.some(([a,b])=>u>a && u<b)) guard.push([u,street(u)]);
    if (gaps.some(([a])=>u===a)) {
      streetRail(q,guard);
      guard.length=0;
    }
  }
  if (guard.length>1) streetRail(q,guard);
}

// Relief stair on the Waimā Road side. way/1434592081 continues beyond
// the landing; turn onto the existing sidewalk instead of blocking it.
function southStair(q:Quay) {
  const {m}=q;
  const a=403,b=409,d=3.03,n=23;
  const step=(deck-ground)/n;
  const cuts=[a,b];
  for(let j=1;j<n;j++) cuts.push(cuts[cuts.length-1]+(j%8===0?2.18:.393));
  const point=(x:number,y:number,v:number):Vec3=>[x,y,street(x)+v];
  for(let j=0;j<n;j++) {
    const x=cuts[j],u=cuts[j+1],h=deck-j*step;
    m.tile.quad(point(x,h,0),point(x,h,d),point(u,h,d),point(u,h,0),x,0,u,d);
    m.granite.quad(point(x,ground-.04,d),point(u,ground-.04,d),point(u,h,d),point(x,h,d));
    m.ash.quad(point(u,h-step,0),point(u,h,0),point(u,h,d),point(u,h-step,d));
    if(j%2===0) m.amber.strut(point(u+.005,h-.05,.239),point(u+.005,h-.05,d-.221),.02);
    m.stainless.strut(point(x,h,d-.099),point(x,h+.96,d-.099),.044);
    m.stainless.strut(point(x,h+.96,d-.099),point(u,h+.96-step,d-.099),.055);
  }
  q.wall(m.slate,[a,street(a)+d],[a,street(a)],ground,deck);
  handrail(q,point(a,deck,0),point(a,deck,d));
  handrail(q,point(a,deck,d-.099),point(b,deck,d-.099),.48);
}

export function walkway(q:Quay) {
  northLanding(q);
  run(q,ramp[0],ferryStart,[[-4.5,2],...roofSpans,[403,409]]);
  q.wall(q.m.granite,[roadStart,river(roadStart)],[roadStart,street(roadStart)],ground,deck-.38);
  approachSteps(q);
  southStair(q);
  for (const u of [23,141,232,339,425]) lifesaver(q,u,river(u)+1.03,height(u));

  run(q,ferryEnd,southFoot,[[525,530],[581,southFoot]]);
  const coast=stations(southFoot,end,changes).map((u):Point=>[u,river(u)]);
  q.slab(q.m.walk,[...coast,approachSouth,[southFoot,street(southFoot)]],ground);
  floodRail(q,coast,[],false,true);
  for(let i=1;i<coast.length;i++) q.wall(q.m.granite,coast[i-1],coast[i],-.246,ground-toe);
  q.wall(q.m.granite,approachSouth,[southFoot,street(southFoot)],-.094,ground);
}
