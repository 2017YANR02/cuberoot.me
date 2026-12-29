import { between, length, type Plan, type Point } from './space-shanghai-block';
import { at, blend, ground, type Surface, type V, type Venue } from './space-shanghai-oriental-sports-kit';

// huangpu.json water ways 447994700 (vertices 12–16) and 447994701
// (vertices 0–3), projected into the axes of the existing natatorium.
// The island box is smaller than the actual stone apron. The gap between
// the water polygons is the bridge to the Crown in gmp's 2249_01 plan.
// https://www.gmp.de/cn/projects/506/shanghai-oriental-sports-center
// Marcus Bredt's view across the lake shows a light under the stepped kerb.
// https://oss.gooood.cn/uploads/2011/07/010-shanghai-oriental-sports-center-gmp-960x640.jpg
const west: Plan = [
  [-59.84697,66.51628], [-113.49164,67.17183], [-114.19846,-68.12991], [7.03294,-66.54641],
];
const east: Plan = [[23.34187,-65.77263], [126.15411,-65.65349], [125.00743,-34.73837]];
const left: Point = [5.16938,-127.25865];
// Use the exported forecourt's endpoint here. Its map point differs by
// 0.25 mm at this distance from the city origin.
const right: Point = [21.293225,-121.806433];
const forecourtEnd: Point = [10.675023,-166.677428];

type Finish = { paving: Surface; coping: Surface; light: Surface; steel: Surface; slot: Surface; tread: Surface };

// Measure towards the island at the same offset on each adjacent edge.
// A common mitre keeps the three visible steps continuous around the bend.
function frames(bank: Plan) {
  const normals = bank.slice(1).map(([x,z],i): Point => {
    const a=bank[i], w=length(a,bank[i+1]);
    return [(a[1]-z)/w,(x-a[0])/w];
  });
  return bank.map(([x,z],i)=>{
    const a=normals[i-1] ?? normals[0], b=normals[i] ?? a;
    const d=1+a[0]*b[0]+a[1]*b[1];
    return (u: number,h: number)=>at([x+(a[0]+b[0])*u/d,z+(a[1]+b[1])*u/d],ground+h);
  });
}

function edgeLight(k: Venue, m: Finish, bank: Plan) {
  // Julia Ackermann, WES, photo 10: three light lines descend into the
  // basin, with a separate run of drain covers behind the top tread.
  // The stone island is fixed 60 mm above the water in this scene, so the
  // step heights are compressed and the inner paving rolls back to grade.
  // https://www.wes-la.de/en/projects/2940/2011_Oriental_Sports_Center_Shanghai
  const section: Point[] = [
    [.025,0],[.025,.039],[.32,.039],[.348,.099],[.65,.099],[.678,.159],
    [.98,.159],[1.008,.219],[1.33,.219],[1.63,.189],[1.86,.166],[3.5,0],
  ];
  const profiles=frames(bank).map(f=>section.map(([u,h])=>f(u,h)));
  for (let i=1;i<profiles.length;i++) {
    const a=profiles[i-1], b=profiles[i];
    for (let j=0;j<9;j++) {
      const glow=j===2 || j===4 || j===6;
      if (j===1 || j===3 || j===5) {
        k.quad(m.tread,a[j],a[j+1],b[j+1],b[j],[[1.26,.5],[.08,.5],[.08,.5],[1.26,.5]]);
      } else k.quad(glow?m.light:j===8?m.paving:m.coping,a[j],a[j+1],b[j+1],b[j]);
    }
    const run=length(bank[i-1],bank[i]), count=Math.max(1,Math.round(run/5.8));
    for (let j=0;j<count;j++) {
      const cover=(l: number,r: number,s: Surface)=>k.quad(s,
        blend(a[9],b[9],l),blend(a[10],b[10],l),blend(a[10],b[10],r),blend(a[9],b[9],r),
        [[0,0],[1,0],[1,run*(r-l)],[0,run*(r-l)]]);
      cover(j/count,(j+.88)/count,m.slot);
      cover((j+.88)/count,(j+1)/count,m.paving);
    }
    k.quad(m.paving,a[10],a[11],b[11],b[10]);
  }
  for (const p of [profiles[0],profiles[profiles.length-1]]) {
    const below=(a: V): V=>[a[0],ground,a[2]];
    for (let j=1;j<section.length-2;j++) {
      k.quad(m.coping,below(p[j]),p[j],p[j+1],below(p[j+1]));
    }
    k.tri(m.coping,below(p[10]),p[10],p[11]);
  }
}

function bridgeRail(k: Venue, m: Finish, a: Point, b: Point, side: number) {
  const span=length(a,b);
  const dx=(b[0]-a[0])/span, dz=(b[1]-a[1])/span;
  const point=(u: number,h: number,v=0)=>at([
    a[0]+dx*u-dz*(.254*side+v), a[1]+dz*u+dx*(.254*side+v),
  ],ground+h);
  const step=.52, end=span-step, n=Math.ceil((end-step)/2.4);
  const plinth=[point(step-.09,0,-.195),point(step-.09,0,.195),
    point(end+.09,0,.195),point(end+.09,0,-.195)];
  for (let j=0;j<4;j++) k.band(m.coping,plinth[j],plinth[(j+1)%4],[0,.134,0]);
  k.quad(m.coping,point(step-.09,.134,-.195),point(step-.09,.134,.195),
    point(end+.09,.134,.195),point(end+.09,.134,-.195));
  const lip=(u: number)=>[point(u,.03,-side*.195),point(u,.07,-side*.226),point(u,.101,-side*.195)];
  const x=lip(step), y=lip(end);
  k.quad(m.light,x[0],x[1],y[1],y[0]);
  k.quad(m.light,x[1],x[2],y[2],y[1]);
  k.tri(m.coping,x[0],x[1],x[2]);
  k.tri(m.coping,y[0],y[2],y[1]);
  k.stick(m.steel,point(step-.076,1.13),point(end+.076,1.13),.084,.072);
  for (let j=0;j<=n;j++) {
    const spacing=(end-step)/n, centre=step+j*spacing;
    const l=centre-.034, r=centre+.034;
    const p=[point(l,.134,-.035),point(l,.134,.035),point(r,.134,.035),point(r,.134,-.035)];
    for (let i=0;i<4;i++) k.band(m.steel,p[i],p[(i+1)%4],[0,.96,0]);
    if (j===n) break;
    for (let row=0;row<6;row++) {
      const h=.248+.143*row;
      k.quad(m.steel,point(r,h),point(l+spacing,h),point(l+spacing,h+.024,.014),point(r,h+.024,.014));
    }
  }
}

export function magnoliaLake(k: Venue, m: Finish, halfWidth: number, halfDepth: number) {
  const a=west[west.length-1], b=east[0];
  const toe=-1.03-k.g.group.position.y;
  const eastEnd: Point=[halfWidth,east[2][1]], southEnd: Point=[west[0][0],halfDepth];
  const apron: Plan = [
    ...west,...east,eastEnd,[halfWidth,-halfDepth],
    [-halfWidth,-halfDepth],[-halfWidth,halfDepth],southEnd,
  ];
  k.plate(m.paving,apron,ground);
  k.quad(m.paving,at(a,ground),at(b,ground),at(right,ground),at(left,ground));
  for (const bank of [west,east]) {
    edgeLight(k,m,bank);
    for (let i=1;i<bank.length;i++) {
      k.band(m.coping,at(bank[i-1],ground),at(bank[i],ground),[0,toe-ground,0]);
    }
  }
  for (const [p,q] of [[a,left],[b,right],[east[2],eastEnd],[southEnd,west[0]]]) {
    k.band(m.coping,at(p,ground),at(q,ground),[0,toe-ground,0]);
  }
  bridgeRail(k,m,a,left,1);
  bridgeRail(k,m,b,right,-1);

  // Land on the open edge of the existing forecourt and grade out towards
  // the city ground. The westernmost point is vertex 11 of water way 447994700.
  const join=between(right,forecourtEnd,.31);
  const u: Point=[-10.30741,-131.34264], v: Point=[-7.1,-141.2];
  const city=-.9985-k.g.group.position.y;
  k.tri(m.paving,at(left,ground),at(right,ground),at(join,ground));
  k.quad(m.paving,at(left,ground),at(join,ground),at(v,city),at(u,city));
  for (const [p,q] of [[left,u],[join,v]]) {
    k.quad(m.coping,at(p,ground),at(q,city),at(q,toe),at(p,toe));
  }
}
