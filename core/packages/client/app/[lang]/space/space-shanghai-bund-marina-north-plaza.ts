import { between, length, localFace, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import { tree } from './space-shanghai-planting';
import { box, local, plaza, point, rear, stairHead as head, street, type Site } from './space-shanghai-bund-marina-north-kit';

// OSM 442978948, survey points 22 through 28 then 0 and 1. The adjoining
// marina owns the first 3.30 m. Keep a 6 mm joint, including at the jog
// under the cantilever. The eastern side meets the JIC plaza at station 24.
const northBank: Plan = [
  [555.5,130.1],[523.4,134.2],[520.9,117.3],[493.7,122.5],
  [492.8,117.8],[471.8,124.5],[464.1,136.2],[450.9,141.9],[457,178.1],
];
const land = [2,3,4,5,6,7].map(i=>{
  const [x,z]=offsetPoint(northBank,i,3.306);
  return local([i===2?x-.005:x,z]);
});
// The first segment meets the separate Jiayu podium at a 5 mm joint.
const corner = local([519.995,66]), toe = local([519.995,58.2]);
const cutL=27.4, cutR=36.9;
const rim=-7.2;

function platform({m,floor}: Site) {
  const west: Point=[rim,rear], a: Point=[cutL,rear], b: Point=[cutR,rear];
  const edge: Plan=[corner,...land,[7.5,16.9],[rim,16.9],west];
  const outline: Plan=[west,a,[cutL,head],[cutR,head],b,...edge.slice(0,-1)];
  floor(outline,plaza,m.deck);
  const returnWall=(p:Point,q:Point,h:number,k=h)=>{
    m.stone.quad(point(p,0),point(p,h),point(q,k),point(q,0));
  };
  for (let i=1;i<edge.length;i++) returnWall(edge[i-1],edge[i],plaza);

  // The north service lane (1222957370) and the marina are at different
  // heights in the shared city. Split the slope at the street lobby so the
  // central steps actually lead down to an opening, rather than into paving.
  const side: Point=[rim,-39.43];
  const start=between(side,toe,(cutL-rim)/(toe[0]-rim));
  const end=between(side,toe,(cutR-rim)/(toe[0]-rim));
  const r0=point(side,street),r1=point(start,street),r2=point(end,street),r3=point(toe,street);
  m.deck.quad(r0,point(west,plaza),point(a,plaza),r1);
  m.deck.quad(r2,point(b,plaza),point(corner,plaza),r3);
  floor([start,end,[cutR,head+0.002],[cutL,head+0.002]],street,m.deck);
  returnWall(west,side,plaza,street);
  returnWall(side,toe,street);
  returnWall(toe,corner,street,plaza);
  m.stone.triangle(r1,point(a,plaza),point(a,street));
  m.stone.triangle(r2,point(b,street),point(b,plaza));

  // Two runs and a landing below the glazed atrium. Plaza to road is
  // compressed to 1.03 m here, matching the two surveyed neighbours.
  const rise=(plaza-street)/6, run=.377;
  const middle=head-3*run-3.1, first=middle-3*run;
  floor([[cutL,rear+.208],[cutR,rear+.208],[cutR,first],[cutL,first]],street+.009,m.tile);
  const stair=(x0:number,x1:number,edgeZ:number)=>{
    for(let i=0;i<6;i++) {
      const z=edgeZ-(run*i+(i<3?0:3.1)), next=z-run;
      const y=plaza-(i+1)*rise;
      const shade=i===5?street+.009:y;
      m.marble.quad([x0,shade,next],[x0,shade,z],[x1,shade,z],[x1,shade,next]);
      m.stone.quad([x0,y+rise,z],[x1,y+rise,z],[x1,shade,z],[x0,shade,z]);
      box(m.nickel,x0,x1,shade+.001,shade+.004,next,next+.038);
      // Two recessed edge lights, facing people ascending the stair.
      for(const x of [x0+.55,x1-.55]) {
        box(m.steel,x-.133,x+.133,shade+.032,shade+.118,z-.008,z+.005);
        box(m.lamp,x-.091,x+.091,shade+.057,shade+.073,z-.013,z-.007);
      }
    }
  };
  stair(cutL,cutR,head);
  floor([[cutL,middle],[cutR,middle],[cutR,middle+3.1],[cutL,middle+3.1]],plaza-rise*3,m.marble);
  for (const side of [-1,1]) {
    const x=side<0?cutL:cutR;
    const near=side<0?cutL+.34:cutR-.34;
    box(m.marble,x-.114,x+.114,street+.002,plaza+.076,rear+.04,head+.56);
    const rail=(z:number,y:number)=>point([near,z],y);
    for (const dz of [0,-.39]) {
      m.nickel.chain([rail(head+.534,plaza+.942+dz),rail(head,plaza+.942+dz),
        rail(middle+3.1,plaza-3*rise+.942+dz),rail(middle,plaza-3*rise+.942+dz),
        rail(first,street+.942+dz),rail(first-.53,street+.942+dz)],.052,8);
    }
    for(const [z,y] of [[head+.25,plaza],[middle+2.53,plaza-3*rise],[middle+.5,plaza-3*rise],[first-.22,street]])
      m.nickel.strut(rail(z,y),rail(z,y+.942),.062,8);
    const lo=rear+.32, hi=middle+2.92;
    m.clear.quad([x,plaza+.052,lo],[x,plaza+1.088,lo],[x,plaza+1.088,hi],[x,plaza+.052,hi]);
    for(let i=0;i<=8;i++) {
      const z=lo+(hi-lo)*i/8;
      m.silver.strut([x,plaza+.036,z],[x,plaza+1.105,z],.04);
    }
    m.nickel.strut([x,plaza+1.1,lo],[x,plaza+1.1,hi],.065,6);
  }

  // Six exterior risers at the return toward the rounded office building.
  for (let i=0;i<6;i++) {
    const y=plaza-i*rise, z=16.902+.409*i;
    box(m.deck,rim,7.5,.022,y,z,z+.407);
    box(m.stone,rim,7.5,y+.002,y+.006,z+.347,z+.396);
  }
  box(m.deck,rim,7.5,.018,street,19.356,20.413);
}

// The timber seat and the raised granite bed share the same rounded nose.
// Sweep the boards separately so each reveals its thickness from below.
function seat(site:Site, cx:number,cz:number,half:number,r:number,side=1) {
  const {g,m}=site;
  const outline=(d:number):Plan=>Array.from({length:4},(_,j)=>
    Array.from({length:5},(_,i):Point=>{
      const a=(j+i/4)*Math.PI/2;
      return [cx+(j===0||j===3?1:-1)*(half-r)+Math.cos(a)*(r+d),
        cz+(j<2?1:-1)*.46+Math.sin(a)*(r+d)];
    })).flat();
  g.extrude({points:outline(-.088)},plaza-.013,.64,m.stone.material);
  g.extrude({points:outline(-.24)},plaza+.61,.343,m.hedge.material);
  // Break up the profile of the clipped shrubs with short sprays using
  // the atlas already carried by the waterfront trees.
  const hedge=outline(-.35);
  for(let j=0;j<hedge.length;j++) {
    const a=hedge[j], b=hedge[(j+1)%hedge.length];
    const n=Math.ceil(length(a,b)/.189);
    for(let i=0;i<n;i++) {
      const [x,z]=between(a,b,(i+.5)/n);
      const v=i*3.775+j*1.24;
      for(const ang of [v,v+1.32]) {
        const dx=Math.sin(ang)*.154, dz=Math.cos(ang)*.154;
        const y=plaza+.861, high=y+.278+.054*Math.sin(ang*2.74);
        m.leaves.quad([x-dx,y,z-dz],[x-dx+dz*.31,high,z-dz-dx*.31],
          [x+dx+dz*.31,high,z+dz-dx*.31],[x+dx,y,z+dz],.002,.995,.445,.005);
      }
    }
  }
  const band=(low:number,high:number,inset:number,out:number)=>{
    const strip=(d:number):Plan=>outline(d).slice(0,10).map(([x,z])=>
      [cx+side*(x-cx),cz+side*(z-cz)]);
    const p=strip(out), q=strip(inset);
    for(let i=1;i<p.length;i++){
      const a=p[i-1],b=p[i],c=q[i],d=q[i-1];
      m.wood.quad(point(a,low),point(a,high),point(b,high),point(b,low));
      m.wood.quad(point(d,low),point(a,low),point(b,low),point(c,low));
      m.wood.quad(point(a,high),point(d,high),point(c,high),point(b,high));
      m.wood.quad(point(c,low),point(c,high),point(d,high),point(d,low));
    }
    for (const i of [0,p.length-1]){
      const a=i?p[i]:q[i],b=i?q[i]:p[i];
      m.wood.quad(point(a,low),point(a,high),point(b,high),point(b,low));
    }
  };
  for(let i=0;i<5;i++) band(plaza+(i===4?.379:.402),plaza+.458,-.043+i*.099,.05+i*.099);
  band(plaza+.823,plaza+.852,-.171,-.029);
  for(let i=0;i<4;i++) band(plaza+.461+i*.093,plaza+.545+i*.093,-.09-i*.007,-.022-i*.007);
  for(const d of [-.76,-.38,0,.38,.76])
    box(m.steel,cx+half*d-.036,cx+half*d+.036,plaza+.298,plaza+.408,
      cz+side*(r+.541)-.301,cz+side*(r+.541)+.301);
}

export function forecourt(site:Site) {
  const {m,g}=site;
  platform(site);
  seat(site,11.4,2.97,12.65,1.32);
  seat(site,26.94,9.57,3.88,.91,-1);
  for(const [x,z,h,r] of [[.43,3.05,7.19,2.95],[6.9,3.04,6.78,2.46],
    [17.8,3.12,7.08,2.79],[25.9,9.51,4.86,1.97],[28.1,9.44,3.78,1.53]])
    tree(g,[x,plaza+.947,z],h,r,m.bark.material,m.leaves.material);

  // Pocket garden between the vessel ramp and the east wall, behind
  // the public path. A diagonal chamfer keeps the corner unobstructed.
  const garden:Plan=[[72,-25],[76.6,-25],[77.4,-1.4],[74.3,1.8],[72,1.8]];
  g.extrude({points:garden},plaza-.016,.389,m.stone.material);
  g.extrude({points:garden.map(([x,z])=>[74.4+(x-74.4)*.934,-12+(z+12)*.97])},
    plaza+.329,.383,m.hedge.material);
  for(const [z,h] of [[-22,6.4],[-10,7.2],[-2.9,6.35]])
    tree(g,[74.2,plaza+.63,z],h,2.77,m.bark.material,m.leaves.material);

  // Drain slots follow the actual paving bends, short of the quay seam.
  for(let i=1;i<land.length;i++){
    const a=land[i-1],b=land[i],d=length(a,b), [x,z]=between(a,b,.5);
    const f=localFace(x,z,Math.atan2(a[1]-b[1],a[0]-b[0]));
    box(m.stone,-d/2+.16,d/2-.16,plaza+.003,plaza+.01,-.31,-.206,f);
    for(const w of [-.28,-.241]) box(m.charcoal,-d/2+.18,d/2-.18,plaza+.01,plaza+.015,w-.008,w+.008,f);
  }
}
