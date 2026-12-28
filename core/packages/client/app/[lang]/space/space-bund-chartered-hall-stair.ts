import * as THREE from 'three';
import { across, along, foyerWall, series, sides, slab, soffit, vitrineBack,
  type HallKit } from './space-bund-chartered-hall-kit';
import type { Vec3 } from './space-state';

// The Kokaistudios section shows three flights around an open rectangular
// well. Keep the landing and the gallery at the same elevation. All twenty
// treads are individual top faces suitable for the walker's floor queries.
const rise=slab/20;
const near=6.676, far=4.716;
const right=-5.691, left=-7.431;
const flightWidth=1.414;

function banister(k:HallKit,a:Vec3,b:Vec3,bays:number) {
  const {g,m}=k;
  const p=(t:number,h:number):Vec3=>[
    a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])+h,a[2]+t*(b[2]-a[2]),
  ];
  g.beam(p(-.009,.939),p(1.009,.939),.078,m.wood,.068);
  g.beam(p(-.008,.972),p(1.008,.972),.061,m.wood,.061,true);
  for(const h of [.102,.577,.893])g.beam(p(-.008,h),p(1.008,h),.023,m.iron);
  for(let i=0;i<bays;i++) {
    const u=i/bays, v=(i+1)/bays;
    const gap=.078/bays;
    for(const j of [u+gap,v-gap])g.beam(p(j,.081),p(j,.923),.021,m.iron);
    for(const j of [u+gap*1.61,v-gap*1.61])g.beam(p(j,.143),p(j,.528),.013,m.iron);
    const lo=u+gap*1.61,hi=v-gap*1.61;
    for(const y of [.143,.528,.63,.849])g.beam(p(lo,y),p(hi,y),.015,m.iron);
    for(const j of [lo,hi])g.beam(p(j,.63),p(j,.849),.014,m.iron);
    g.beam(p(lo,.145),p(hi,.528),.013,m.iron);
    g.beam(p(hi,.145),p(lo,.528),.013,m.iron);
    if(i>0) {
      for(const y of [.308,.745])g.beam(p(u-gap,y),p(u+gap,y),.021,m.iron);
    }
  }
  for(let i=0;i<=bays;i++) {
    const t=i/bays;
    g.beam(p(t,-.071),p(t,.946),.027,m.iron);
    const [x,y,z]=p(t,.882);
    k.round(x,y,z,.024,.057,m.brass,.024,6);
  }
}

function flights(k:HallKit) {
  const {g,m,box,light}=k;
  const landing=(x:number,y:number)=>{
    const z=far-flightWidth/2;
    box(x,y-.115,z,flightWidth+.002,.23,flightWidth+.001,m.marble,.348);
  };
  const flight=(start:Vec3,dx:number,dz:number,count:number,out:number) => {
    const [x0,y0,z0]=start;
    const run=Math.hypot(dx,dz);
    const nx=out*dz/run,nz=-out*dx/run;
    const point=(t:number,offset:number,h:number):Vec3=>[
      x0+t*dx+nx*offset,y0+t*rise+h,z0+t*dz+nz*offset,
    ];
    const width=flightWidth;
    for(const i of series(count)) {
      const [x,y,z]=point(i+.5,0,.5*rise);
      box(x,y-.109,z,dx?run:.002+width,.218,dz?run:width,m.marble);
      box(...point(i+.019,0,rise-.019),dx?.014:width-.008,.032,dz?.014:width-.008,m.ebony);
      box(...point(i+.49,width/2-.009,rise+.124),dx?.092:.021,.081,dx?.021:.092,m.brass);
      box(...point(i+.49,width/2-.024,rise+.124),dx?.067:.014,.056,dx?.014:.067,m.flame);
      light(...point(i+.49,width/2-.114,rise+.174),.116);
    }
    // Keep the sloping soffit below every horizontal tread, including the
    // last few centimetres in front of the next riser.
    const offset=-.1355*Math.hypot(rise,run)/run-.019;
    g.beam(point(0,0,offset),point(count,0,offset),dx?.271:width,m.lime,dx?width:.271);
    // Slim raking parapet conceals the cut ends of the treads on the void.
    g.beam(point(0,-width/2,-.034),point(count,-width/2,-.034),dx?.223:.077,m.lime,dx?.077:.223);
  };
  const east=right+flightWidth/2,west=left-flightWidth/2;
  flight([east,0,near],0,(far-near)/7,7,-1);
  landing(east,7*rise);
  flight([right,7*rise,far-flightWidth/2],(left-right)/6,0,6,-1);
  landing(west,13*rise);
  flight([west,13*rise,far],0,(near-far)/7,7,-1);
  const a:Vec3=[right+.021,rise*.47,near-.054],b:Vec3=[right+.021,7*rise,far+.106];
  const c:Vec3=[right-.106,7*rise,far-.021],d:Vec3=[left+.106,13*rise,far-.021];
  const e:Vec3=[left-.021,13*rise,far+.106],f:Vec3=[left-.021,slab,near-.033];
  banister(k,a,b,2);
  banister(k,c,d,2);
  banister(k,e,f,2);
  banister(k,[left+.109,slab,near+.083],[-4.256,slab,near+.083],3);
  for(const [p,q] of [[b,c],[d,e],[f,[left+.109,slab,near+.083]]] as [Vec3,Vec3][]) {
    const midX=p===d?q[0]:p[0],midZ=p===d?p[2]:q[2];
    for(const h of [.102,.577,.893,.951]) {
      const center:Vec3=[midX*.746+.127*(p[0]+q[0]),p[1]+h,midZ*.746+.127*(p[2]+q[2])];
      k.tube([[p[0],p[1]+h,p[2]],center,[q[0],q[1]+h,q[2]]],h>.94?.043:.014,h>.94?m.wood:m.iron,6,6);
    }
  }
}

function lifts(k:HallKit,base:number) {
  const {m,panel,sheet,inscription,spot,light}=k;
  const wall=along(-9.446);
  for(const z of [7.421,9.235]) {
    const u=-z;
    panel(wall,u,base+1.213,.078,1.382,2.432,.179,m.black);
    for(const s of sides) {
      panel(wall,u+.318*s,base+1.134,.181,.619,2.259,.05,m.scarlet);
      panel(wall,u+.019*s,base+1.128,.21,.021,2.246,.013,m.metal);
    }
    for(let i=0;i<6;i++)panel(wall,u,base+.036+i*.443,.21,1.28,.016,.014,m.silk);
    panel(wall,u,base+2.246,.211,1.229,.032,.016,m.flame);
    spot(-8.922,base?soffit:slab-.263,z,.068,false,.562);
    light(-8.782,base+1.918,z,.292);
  }
  panel(wall,-8.328,base+1.211,.071,.431,2.427,.162,m.black);
  inscription(wall,base?'2':'1',-8.328,base+1.917,.157,.2,.366,m.scarlet);
  sheet(wall,-8.328,base+1.182,.158,.138,.328,m.brass);
  for(const dy of [-.061,.061])panel(wall,-8.328,base+1.182+dy,.173,.038,.027,.012,m.silk);
}

export function stairHall(k:HallKit) {
  const {g,m,box,deck,sheet,panel,light}=k;
  deck(-9.45,-4.27,3.288,near,0,m.marble,false,.334);
  deck(-9.45,-3,near,10,0,m.mosaic,false,.278);
  box(-6.221,slab-.131,(near+10)/2,6.48,.263,10-near,m.lime,.664);
  // Separate finish plane and soffit, with a real opening over all flights.
  deck(-9.45,-2.98,near,10,slab+.002,m.mosaic,false,.35);
  deck(-9.47,-4.261,3.289,5.033,4.889,m.lime,true);
  deck(-9.47,-4.26,5.033,near,soffit,m.lime,true);
  deck(-9.47,-3,near,10,soffit,m.lime,true);
  box(-6.875,5.532,5.024,5.222,1.305,.046,m.lime);
  box(-6.864,2.451,3.243,5.204,4.905,.119,m.lime,.466);
  box(-4.207,2.452,4.984,.139,4.908,3.418,m.lime,.429);
  box(-4.207,5.541,5.847,.139,1.308,1.692,m.lime);
  // Turn into the back of the shared cabinet without coming through its
  // velvet lining. Above the case the clerestory has its own stone return.
  const end=-foyerWall-vitrineBack/2+.006, start=right+flightWidth-.006;
  box((end+start)/2,3.094,6.739,end-start,6.222,.137,m.lime,.423);
  box(-9.502,2.433,6.658,.125,4.944,6.821,m.lime,.647);
  box(-9.502,5.54,7.535,.125,1.29,5.068,m.lime,.692);
  // The lift doors sit in a recess behind the wall of the last flight.
  const outer=left-flightWidth;
  box((outer-9.461)/2,2.448,4.985,9.461+outer,4.916,3.404,m.lime,.472);
  box((outer-9.461)/2,5.547,5.841,9.461+outer,1.284,1.68,m.lime);
  box(-7.486,3.083,10.047,4.091,6.202,.131,m.lime,.515);
  for(const base of [0,slab]) {
    lifts(k,base);
    box(-7.534,base+.117,9.956,3.912,.242,.083,m.shade);
  }
  // Wall lamps and the tall, black, subdivided light over the turn.
  const wall=across(3.308);
  panel(wall,-6.56,3.338,.029,1.43,2.419,.094,m.iron);
  sheet(wall,-6.56,3.338,.081,1.283,2.298,m.frost);
  for(const dx of [-.344,.332])panel(wall,-6.56+dx,3.318,.112,.024,2.321,.039,m.iron);
  for(const y of [2.828,3.771])panel(wall,-6.56,y,.116,1.386,.036,.04,m.iron);
  light(-6.563,3.694,3.689,.986);
  for(const [x,y,z] of [[-4.978,3.154,3.417],[-8.335,4.11,3.417],[-6.293,2.227,9.872],[-6.293,5.374,9.872]]) {
    box(x,y,z,.109,.354,.124,m.brass);
    g.add(new THREE.CylinderGeometry(.114,.037,.284,9),m.silk,[x,y,z+(z<6?.073:-.073)]);
    light(x,y+.115,z+(z<6?.247:-.247),.829);
  }
  flights(k);
}
