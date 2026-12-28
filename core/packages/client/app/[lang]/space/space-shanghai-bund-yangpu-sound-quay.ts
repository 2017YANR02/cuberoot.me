import * as THREE from 'three';
import { localFace, type Plan, type Point } from './space-shanghai-block';
import { anchor, bearing, both, cafe, east, rect, street, type Lounge } from './space-shanghai-bund-yangpu-sound-kit';
import type { Vec3 } from './space-state';

// The old crane track passes this site and continues into the neighbouring
// plots. Set it out independently of the small rotation of the coffee house.
const world=(x:number,z:number):Point=>{
  const u=x-anchor[0],v=z-anchor[1];
  return [Math.cos(bearing)*u+Math.sin(bearing)*v,Math.cos(bearing)*v-Math.sin(bearing)*u];
};
const quay=localFace(0,0,-bearing);
const line=(a:number,b:number):Plan=>[world(1808,a),world(1848,a),world(1848,b),world(1808,b)];

export function outside(k:Lounge) {
  const {m,box,slab,plate,bar,foliage}=k;
  slab(m.stone,line(227,246.649),street,.64);
  slab(m.stone,line(246.951,249.7),street,.64);
  slab(m.dark,line(246.64,246.96),street-.047,.553);
  const cx=1828-anchor[0],cz=246.8-anchor[1];
  // Three unequal sections give the rail its rolled head, web and foot.
  plate(m.rust,quay,cx,street-.041,cz,39.999,.037,.194);
  plate(m.iron,quay,cx,street-.014,cz,39.998,.061,.044);
  plate(m.rust,quay,cx,street+.002,cz,39.996,.032,.078);
  for(const s of both)plate(m.silver,quay,cx,street-.01,cz+s*.147,39.998,.032,.024);
  for(let i=0;i<40;i++){
    for(const s of both){
      const x=cx-19.643+i;
      plate(m.iron,quay,x,street-.035,cz+s*.093,.119,.042,.07);
      bar(m.rust,quay(x,street-.065,cz+s*.093),quay(x,street-.008,cz+s*.093),.037,6);
    }
  }
  // There are two low steps under the glass doors. The north end of the
  // apron tapers to grade at about 1:12 as an alternative to the steps.
  slab(m.concrete,rect(-12.59,11.832,-5.252,5.216),cafe-.15,.175);
  slab(m.tile,rect(-12.251,11.464,-4.906,4.833),cafe-.002,.152,[rect(-9.328,9.298,-4.378,3.128)]);
  for(const z of [5.18,4.798])box(m.silver,-.352,z>5?.423:.571,z,24.011,.009,.026);
  for(const x of [11.437,11.804]) box(m.silver,x,x>11.5?.424:.571,-.082,.025,.01,9.658);
  // A shallow ramp leading along the east wall. The lower return remains
  // clear of the open outward leaves of the glazed entrance.
  const p0=-4.877,p1=-8.61,w=1.647,x=10.472;
  const slope=Math.atan2(cafe-street,p0-p1);
  const mat=new THREE.BoxGeometry(w,.103,Math.hypot(p0-p1,cafe-street));
  mat.rotateX(-slope);
  k.g.add(mat,m.stone,[x,(cafe+street)/2-.052,(p0+p1)/2]);
  for(const side of both){
    const u=x+side*(w/2-.027);
    bar(m.silver,[u,street+.019,p1],[u,cafe+.019,p0],.043);
    bar(m.silver,[u,street+.919,p1],[u,cafe+.919,p0],.046,8);
    for(let i=0;i<=3;i++){
      const y=street+i*(cafe-street)/3,z=p1+i*(p0-p1)/3;
      bar(m.silver,[u,y-.019,z],[u,y+.911,z],.038,6);
    }
  }
  // The low orange blocks in the south elevation frame the two steps.
  for(const x of [-10.73,-7.073,-2.817,1.189,5.383,9.625]) {
    box(m.rust,x,.395,5.362,.78,.256,.611);
    box(m.deck,x,.547,5.368,.846,.065,.62);
    for(const d of [-.172,0,.172])box(m.umber,x,.582,5.367+d,.831,.006,.009);
  }
  // The west opening is the foot of the stair. Leave a gap in the bed.
  for(const [a,b] of [[-11.426,-8.986],[-7.161,-4.586]]){
    const d=b-a;
    box(m.chalk,(a+b)/2,.755,3.517,d,.381,.767);
    box(m.iron,(a+b)/2,.95,3.519,d-.116,.031,.648);
    for(let i=0;i<7;i++)foliage(a+.18+i*(d-.36)/6,.963,3.489+.072*Math.cos(i*7.61),.318,.426+.31*Math.cos(i*1.11)**2,10);
  }
  // Wall graphic curves drawn as narrow bent lines, not a photo texture.
  for(let i=0;i<18;i++){
    const p=(t:number):Vec3=>[-6.877+2.261*t*t,1.023+2.088*t,3.027];
    bar(m.sky,p(i/18),p((i+1)/18),.018);
  }
  // The east threshold has a blue half-round bench, with an open centre.
  const disc=new THREE.Shape().moveTo(-.839,0).absarc(0,0,.839,Math.PI,0,true)
    .lineTo(.427,0).absarc(0,0,.427,0,Math.PI,false).closePath();
  const fin=new THREE.ExtrudeGeometry(disc,{depth:.499,bevelEnabled:false,curveSegments:16});
  fin.rotateY(Math.PI/2);
  k.g.add(fin,m.sky,[9.472,cafe+.156,2.048]);
  box(m.sky,10.316,.639,2.021,2.018,.149,2.214);
  box(m.sky,10.852,.753,2.079,.91,.116,1.928);
  // The outer feet bear on the lower step. At the north end the handrail
  // starts east of the ramp centreline, leaving room to turn at the door.
  for(const z of [3.376,-2.883]){
    const a=z<0?10.941:10.52,b=11.621;
    for(const x of [a,b]){
      const base=x===b?cafe-.15:cafe-.002;
      bar(m.silver,[x,base,z],[x,cafe+.776,z],.055,8);
      box(m.gun,x,base+.015,z,.147,.031,.147);
    }
    bar(m.silver,[a,cafe+.788,z],[b,cafe+.788,z],.064,8);
  }
  for(const y of [.689,.822,.953])plate(m.sky,east,-1.881,y,9.347,1.956,.043,.018);
  flowerMast(k,-4.24,8.831);
}

function flowerMast(k:Lounge,x:number,z:number) {
  const {m,box,bar,batch}=k;
  const p=(dx:number,h:number,dz:number):Vec3=>[x+dx,street+h,z+dz];
  box(m.silver,x,.686,z,.816,.837,.816);
  box(m.gun,x,.313,z,.918,.098,.92);
  for(const u of both)for(const v of both) {
    bar(m.silver,p(u*.252,.693,v*.252),p(u*.252,6.216,v*.252),.08);
    for(const y of [.026,6.191])box(m.gun,x+u*.25,street+y,z+v*.25,.094,.059,.094);
  }
  // The mast is open above and below the wrapped section.
  for(let side=0;side<4;side++){
    const f=localFace(x,z,Math.PI*side/2);
    const sidePt=(u:number,y:number,d=.276)=>f(u,street+y,d);
    for(const base of [.79,4.687,5.416]){
      bar(m.silver,sidePt(-.25,base),sidePt(.25,base+.739),.038);
      bar(m.silver,sidePt(.25,base),sidePt(-.25,base+.739),.039);
      bar(m.silver,sidePt(-.26,base),sidePt(.26,base),.041);
    }
    for(let i=0;i<39;i++)for(let j=0;j<9;j++){
      const u=-.418+j*.0935;
      const y=1.433+i*.08535;
      const t=1.621*y-(u+side*.842)*1.184;
      const petals=batch(t-Math.floor(t)<.5?m.crimson:m.lilac);
      const a=sidePt(u,y,.401),b=sidePt(u+.094,y,.401),c=sidePt(u+.094,y+.086,.401),d=sidePt(u,y+.086,.401);
      const bud=sidePt(u+.041+.009*Math.sin(2*j*y),y+.044,.424+.047*Math.cos(i*j+2*i));
      petals.triangle(a,b,bud);petals.triangle(b,c,bud);petals.triangle(c,d,bud);petals.triangle(d,a,bud);
    }
  }
  for(const y of [1.433,4.764])box(m.gun,x,street+y,z,.833,.026,.833);
  box(m.opal,x,street+6.443,z,.635,.657,.631);
  for(const y of [6.113,6.79])box(m.silver,x,street+y,z,.661,.04,.669);
  for(const u of both)for(const v of both)bar(m.gun,p(u*.311,6.09,v*.311),p(u*.311,6.785,v*.311),.018);
}
