import { CylinderGeometry, TorusGeometry } from 'three';

import { between, length, localFace, planPoint, type Face, type Point } from './space-shanghai-block';
import { at, box, deck, edge, pontoon, quay, water, type Basin } from './space-shanghai-bund-marina-kit';
import { vessel } from './space-shanghai-bund-marina-boats';

// The published 37 is a capacity, not an inventory. The west and north
// rows are stern-to. The long southern float lies parallel to the bank.
// Offset the east arm to leave a clear fairway to the two sailing berths.
const west = localFace(-62.4,-33.24,-Math.PI/2);
const northwest = localFace(-31.33,-78.06,-.095);
const north = localFace(5.1,-64.21,-.034);
const east = localFace(151.11,-88.18,Math.atan2(68.77,-8.93));
const south = localFace(29.4,-13.893,.0152);

export const gates = [
  {edge:0,t:.413, end:planPoint(west,17.1)},
  {edge:26,t:.365,end:planPoint(northwest,.79)},
  {edge:22,t:.496,end:planPoint(north,16.03)},
  {edge:13,t:.229,end:planPoint(east,.25)},
  {edge:7,t:.829,end:planPoint(south,-.19)},
];

// A white aluminium gangway with a grating, two trussed sides and a
// pivot at the landward end. The opening is cut from the actual rails.
function ramp({m}:Basin, i:number, t:number, end:Point) {
  const a=edge[i],b=edge[(i+1)%edge.length];
  const p=between(a,b,t), l=length(a,b);
  p[0]+=(a[1]-b[1])*.358/l;
  p[1]+=(b[0]-a[0])*.358/l;
  const run=length(p,end);
  const f=localFace(p[0],p[1],Math.atan2(end[1]-p[1],end[0]-p[0]));
  const point=(u:number,y:number,d:number)=>f(run*u,quay+(pontoon-quay)*u+.034+y,d);
  const line=(d:number)=>[point(0,0,d),point(1,0,d)];
  deck(m.steel,line(-.797),line(.797),.133);
  const segments=Math.max(2,Math.ceil(run/1.37));
  for(let j=1;j<segments*5;j++) {
    const t=j/(segments*5);
    m.zinc.strut(point(t,.011,-.746),point(t,.011,.746),.028,4,.015);
  }
  // Keep the handrail ends out of the centre of each pontoon. The toe
  // plate continues beyond them so both directions have a flat landing.
  const rail=1-.41/run;
  for(const d of [-.781,.781]) {
    for(const h of [.096,.586,1.029]) m.porcelain.strut(point(0,h,d),point(rail,h,d),h===.586?.032:.062);
    for(let j=0;j<=segments;j++) {
      const t=rail*j/segments;
      m.porcelain.strut(point(t,-.029,d),point(t,1.046,d),.058);
      if(j) m.porcelain.strut(point(t,j%2?.179:.98,d),point(rail*(j-1)/segments,j%2?.98:.179,d),.052);
    }
    m.frame.strut(point(0,-.005,d-.135),point(0,-.005,d+.135),.161,7);
    m.light.strut(point(.783*rail,.19,d),point(.988*rail,.19,d),.027);
  }
}

function float(site:Basin, f:Face, start:number, end:number, width:number) {
  const {m}=site, u=(start+end)/2, len=end-start;
  box(m.rubber,[len-.047,.45,width-.11],[u,pontoon-.344,0],f);
  box(m.steel,[len,.125,width],[u,pontoon-.119,0],f);
  box(m.teak,[len-.049,.074,width-.114],[u,pontoon-.037,0],f);
  for(const side of [-1,1]) {
    const v=side*(width*.5-.007);
    m.steel.strut(f(start,pontoon-.016,v),f(end,pontoon-.016,v),.063,4,.052);
    m.frame.strut(f(start,pontoon-.167,v),f(end,pontoon-.167,v),.089,4,.066);
  }
  for(let s=start+4.52;s<end-.2;s+=4.52) {
    m.steel.strut(f(s,pontoon+.003,-width*.493),f(s,pontoon+.003,width*.493),.026,4,.012);
  }
}

// Guide piles have light conical caps, twin collars and a rubber fender
// below the waler. The blue-grey service columns are separate from them.
function pile({g,m}:Basin, p:Point) {
  const h=2.378;
  g.add(new CylinderGeometry(.223,.223,h+.152,10),m.zinc.material,at(p,(h-.152)*.5));
  g.add(new CylinderGeometry(.026,.235,.423,10),m.porcelain.material,at(p,h+.204));
  m.steel.strut(at(p,h-.079),at(p,h+.011),.472,10);
  m.rubber.strut(at(p,water+.008),at(p,pontoon-.04),.525,9);
}

function pedestal({m}:Basin,f:Face,u:number,d:number) {
  box(m.zinc,[.282,1.013,.276],[u,pontoon+.504,d],f);
  box(m.steel,[.32,.096,.303],[u,pontoon+.979,d],f);
  box(m.light,[.28,.062,.274],[u,pontoon+1.051,d],f);
  for(const y of [.436,.666]) for(const side of [-1,1]) {
    m.navy.strut(f(u+side*.127,pontoon+y,d),f(u+side*.18,pontoon+y,d),.129,7);
  }
}

export function lifeRing({m,g}:Basin,f:Face,u:number,y:number,d:number,support=d-.119) {
  const a=f(u,y,d), tangent=f(u+1,y,d);
  const yaw=-Math.atan2(tangent[2]-a[2],tangent[0]-a[0]);
  // The four reflective bands replace the corresponding torus segments,
  // sharing their smooth normals without a second floating shell.
  const ring=new TorusGeometry(.284,.066,6,20).rotateY(yaw);
  const ix=ring.getIndex()!, stripe:number[]=[], rest:number[]=[];
  for(let j=0;j<ix.count;j+=6) {
    const batch=(j/6)%5===2?stripe:rest;
    for(let i=j;i<j+6;i++)batch.push(ix.getX(i));
  }
  g.add(ring.clone().setIndex(stripe),m.porcelain.material,a);
  g.add(ring.setIndex(rest),m.orange.material,a);
  m.steel.strut(f(u,y+.284,d),f(u,y+.284,support),.048);
  m.cable.chain([f(u-.231,y+.153,d),f(u-.28,y-.292,d),f(u-.153,y-.433,d),
    f(u+.211,y-.417,d),f(u+.288,y-.237,d),f(u+.231,y+.153,d)],.023);
}

type Model = Parameters<typeof vessel>[1]['model'];
type Fit = [number,number,Model,boolean?] | null;

// The tapered triangular fillets brace the fingers, leaving the central
// spine fully walkable. Each centreline shares one pitch with its berths.
function comb(site:Basin,f:Face,spacing:number,reachAt:(j:number)=>number,fits:Fit[]) {
  const {m}=site;
  const count=fits.length/2;
  float(site,f,-.724,count*spacing+.724,2.16);
  const p=f(0,0,0),q=f(0,0,1),theta=Math.atan2(q[2]-p[2],q[0]-p[0]);
  for(let j=0;j<=count;j++) {
    const u=spacing*j, reach=reachAt(j);
    const finger:Face=(x,y,d=0)=>f(u-d,y,x);
    float(site,finger,1.086,reach,1.31);
    for(const side of [-1,1]) {
      if((j===0&&side<0)||(j===count&&side>0)) continue;
      const tri:Point[]=[[.622,1.035],[2.384,1.035],[.622,3.221]];
      site.g.extrude({points:tri.map(([a,b])=>planPoint(f,u+side*a,b))},pontoon-.224,.214,m.teak.material);
      m.steel.strut(f(u+side*2.38,pontoon-.02,1.088),f(u+side*.642,pontoon-.02,3.227),.064,4,.077);
    }
    pile(site,planPoint(f,u,reach-.315));
    pedestal(site,f,u,2.461);
    m.light.strut(f(u-.346,pontoon+.004,reach-.794),f(u+.346,pontoon+.004,reach-.794),.051,4,.018);
  }
  for(const [i,fit] of fits.entries()) {
    if(!fit)continue;
    const [length,beam,model,navy]=fit;
    vessel(site,{stern:planPoint(f,spacing*(i+.5)/2,2.686),heading:theta,length,beam,model,navy,
      cleat:(i%2?-1:1)*(spacing*.25-.656),reach:reachAt(Math.floor((i+1)/2))-3.817});
  }
}

export function piers(site:Basin) {
  comb(site,west,14.46,()=>15.94,[
    [15.58,4.22,'sedan'],[13.74,3.92,'express',true],[17.08,4.46,'hardtop'],[14.72,4.3,'sedan'],
  ]);
  comb(site,northwest,15.04,()=>17.6,[
    [18.22,4.72,'flybridge'],null,[16.98,4.32,'sedan'],[19.48,4.94,'hardtop'],
  ]);
  // Two short fingers preserve the 45 m turning circle upstream of the
  // bascule bridge. The long cruisers occupy the perimeter, not its centre.
  comb(site,north,15.64,j=>[10.91,12.063,17.1][j],[
    [8.224,2.987,'express'],[8.404,3.262,'express',true],[11.815,3.686,'sedan'],[15.029,4.11,'hardtop'],
  ]);
  // Diagonal slips on the narrow eastern return. Two vacant bays open
  // up the view of the shore-power outlets, chains and guide piles.
  const {m,g}=site;
  float(site,east,-.89,60.77,2.028);
  for(const u of [4.45,16.31,28.17]) {
    const f:Face=(x,y,d=0)=>east(u+.449*x-d,y,1.026+x);
    const pt=(x:number,d:number)=>planPoint(f,x,d);
    const points=[pt(.022,-.628),pt(8.63,-.628),pt(8.63,.628),pt(2.763,.628),pt(.022,2.983)];
    g.extrude({points},pontoon-.411,.342,m.frame.material);
    g.extrude({points},pontoon-.071,.071,m.teak.material);
    m.steel.chain(points.map(p=>at(p,pontoon-.019)),.065,4,true,.083);
    pedestal(site,east,u-1.059,1.609);
    pile(site,pt(8.162,0));
  }
  // Moor along the two existing edges, never across the river entrance.
  const line=(f:Face,u:number,length:number,beam:number,model:Model,navy=false)=>{
    const d=beam*.5+1.708, sign=f===east?1:-1;
    const stern=planPoint(f,u,sign*d), bow=planPoint(f,u-length,sign*d);
    vessel(site,{stern,heading:Math.atan2(bow[1]-stern[1],bow[0]-stern[0]),length,beam,model,navy,
      cleat:sign*(d-(f===east?1.014:1.08)),reach:length+.41});
  };
  line(east,58.51,15.52,6.38,'sail');
  float(site,south,-1.299,113.6,2.16);
  for(let i=0;i<8;i++) {
    const u=5.655+i*14.857;
    pedestal(site,south,u,.686);
    if(i%2===0) pile(site,planPoint(south,u+4.413,.976));
    if(i===3||i===7) lifeRing(site,south,u,pontoon+.617,.449,.593);
  }
  line(south,27.87,24.8,5.624,'sedan');
  line(south,52.73,18.6,4.723,'flybridge');
  line(south,80.42,21.7,5.316,'hardtop');
  line(south,107.22,17.45,7.067,'sail');
  for(const gate of gates) ramp(site,gate.edge,gate.t,gate.end);
}
