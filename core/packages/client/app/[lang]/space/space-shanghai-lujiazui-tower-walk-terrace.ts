import * as THREE from 'three';
import { between, offsetPoint, panel, ribbon, type Plan, type Point } from './space-shanghai-block';
import { elevation, measure, position, section, type WalkKit } from './space-shanghai-lujiazui-tower-walk-kit';
import { corner } from './space-shanghai-lujiazui-tower-walk-street';

// Jin Mao's south lawn turns twice, once at the volunteer camera position
// and again towards Dongtai Road. The existing trees remain in the lawn.
const arc = (p: Point,r:number,start:number,end:number,n:number):Plan =>
  Array.from({length:n+1},(_,j)=>{
    const a=(start+(end-start)*j/n)*Math.PI/180;
    return [p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r];
  });
const garden: Plan = [
  [245.88,1866.04],[248.49,1875.01],
  ...arc([255.05,1877.16],5.395,154,95,13),
  ...arc([260.464,1873.07],9.81,95,1.4,21),
  [270.705,1852.4],[271.02,1839.51],[271.45,1824.68],
];

function seat(k:WalkKit) {
  const {m,slab,g}=k;
  const {at,span,part}=measure(garden);
  slab(m.dark,section(garden,-.486,.161),-.121,.655);
  const count=Math.round(span/1.21);
  for (let i=0;i<count;i++) {
    const bay=part(span*i/count+.004,span*(i+1)/count-.004);
    const facing=section(bay,.118,.187);
    // The recess below the overhanging coping reads clearly at eye height.
    slab(m.stone,facing,.026,.258);
    slab(m.stone,facing,.267,.554);
    slab(m.stone,section(bay,-.559,.279),.591,.731);
    slab(m.stone,section(bay,-.551,.268),.73,.74);
  }
  // A planted shoulder returns to the existing +.072 turf. The narrow
  // end at the northern drive cannot take a full-width bank.
  const profile=(s:number,h:number) => garden.map((p,i)=>{
    const space=Math.min(1,Math.max(.53,(1853-p[1])/-23+.86));
    return position(offsetPoint(garden,i,-s*space),h);
  });
  const outside=garden.map((_,i)=>position(offsetPoint(garden,i,-.475),.689));
  const lip=profile(1.87,.668),toe=profile(3.71,.057);
  ribbon(g,lip,outside,m.lawn);
  ribbon(g,toe,lip,m.lawn);
  for(const end of [0,garden.length-1]) {
    const rim=[outside[end],lip[end],toe[end]];
    if(end===0)rim.reverse();
    ribbon(g,rim,rim.map(([x,,z])=>[x,.028,z]),m.lawn);
  }
  // Two clipped hedge runs leave the western camera spot and its view
  // to the hotel canopy open. The small crown variations follow the hedge.
  for (const [start,stop] of [[span-33.1,span-23.6],[span-22.9,span-2.41]]) {
    const path=part(start,stop), n=Math.round((stop-start)/.62);
    slab(m.hedge,section(path,-1.311,-.61),.483,1.479);
    for (let i=0;i<n;i++) {
      const run=part(start+(stop-start)*i/n, start+(stop-start)*(i+1)/n);
      slab(m.hedge,section(run,-1.29,-.613-.023*Math.sin(1.27*i)),1.457,1.54+.024*Math.cos(i*2.17));
    }
  }
  // Return the retaining edge to grade at each end.
  for (const [s,t] of [[.012,.108],[span-.113,span-.014]]) {
    const piece=[at(s),at(t)];
    slab(m.stone,section(piece,-1.73,-.438),.029,.681);
  }
}

function joints({m,inlay}: WalkKit) {
  // Narrow dark cross courses and staggered grey slabs run right up to
  // the polished stone. The underlying path remains the collision floor.
  const band=(a:Point,b:Point,w=.164,h=.041,mat=m.dark) =>
    inlay(mat,section([a,b],-w/2,w/2),h);
  for (let j=0;j<=80;j++) {
    const z=1824.91+j*.6;
    band([271.52-(z-1824.91)*.0245,z],[277.156,z+.107],j%3?.009:.171,j%3?.038:.043);
  }
  for (let i=0;i<10;i++) {
    const x=276.91-i*.585;
    band([x,1824.89],[x-.034,1873.05],.009,.037);
  }
  const south=(x:number) => 1886.83+(x-230)*.116;
  for(let i=0;i<50;i++) {
    const x=230.41+i*.6, z=south(x);
    const extent=z-(1881.73+(x-230)*.041);
    band([x,z],[x+.115*extent,z-extent],i%3?.009:.171,i%3?.038:.043);
  }
  band([231.02,1881.73],[259.66,1882.91],.126,.044);
  for (let i=0;i<8;i++) {
    const a=230.39,b=260.38;
    band([a,south(a)-i*.61],[b,south(b)-i*.61],.009,.037);
  }
  // The corner fans out. Radial joints continue the straight courses.
  const centre:Point=[260.464,1873.07];
  const bend=arc(centre,9.81,1.4,91.4,27);
  for(const [i,a] of bend.entries()) {
    // Finish each joint at the real kerb, including the radiused return.
    const dx=a[0]-centre[0],dz=a[1]-centre[1];
    for(let j=1;j<corner.length;j++){
      const p=corner[j-1],q=corner[j],ex=q[0]-p[0],ez=q[1]-p[1];
      const det=dx*ez-dz*ex,x=p[0]-centre[0],z=p[1]-centre[1];
      if(Math.abs(det)<1e-9)continue;
      const u=(x*dz-z*dx)/det,t=(x*ez-z*ex)/det;
      if(u<0||u>1||t<1)continue;
      band(a,between(centre,a,t-.014),i%3?.008:.164,i%3?.038:.043);
      break;
    }
  }
}

function manhole({m,g,rail,inlay}: WalkKit,p:Point) {
  for(const [r1,r2,y,mat] of [
    [0,.327,.051,m.iron],[.327,.347,.053,m.dark],[.347,.375,.055,m.metal],[.375,.39,.048,m.dark],
  ] as const) {
    const ring=r1?new THREE.RingGeometry(r1,r2,36):new THREE.CircleGeometry(r2,36);
    g.add(ring.rotateX(-Math.PI/2),mat,position(p,y));
  }
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++) {
    const a:Point=[p[0]+i*.051,p[1]+j*.051];
    if(i*i+j*j>31 || (Math.abs(i)===4 && Math.abs(j)<2))continue;
    inlay(m.dark,[[a[0]-.019,a[1]],[a[0],a[1]-.018],[a[0]+.019,a[1]],[a[0],a[1]+.018]],.054);
  }
  for(const x of [-.207,.207]) rail(m.dark,[p[0]+x,p[1]-.058],[p[0]+x,p[1]+.058],.055,.029,.004);
}

// Floor markers seen in the 2026 local press. The triangular phone pad
// has three paired footprints. Do not import the QR code or service text.
function photoPad({m,inlay,slab}:WalkKit,center:Point,yaw:number) {
  const at=(angle:number,r:number):Point=>[center[0]+r*Math.cos(angle+yaw),center[1]+r*Math.sin(angle+yaw)];
  const pad=(radius:number):Plan=>Array.from({length:36},(_,i)=>{
    const a=i*Math.PI/18;
    return at(a,radius*(1-.116*Math.cos(3*a)));
  });
  slab(m.dark,pad(.247),.021,.046);
  inlay(m.gold,pad(.242),.048);
  const oval=(a:number,u:number,v:number,w:number,d:number):Plan=>{
    const origin=at(a,0),c=Math.cos(a+yaw),s=Math.sin(a+yaw);
    return Array.from({length:16},(_,i)=>{
      const x=u+w*Math.cos(i*Math.PI/8),z=v+d*Math.sin(i*Math.PI/8);
      return [origin[0]+c*x-s*z,origin[1]+s*x+c*z];
    });
  };
  for(let j=0;j<6;j++){
    const a=j*Math.PI/3;
    if(j%2){
      inlay(m.blue,oval(a,.284,0,.059,.059),.05);
      inlay(m.kerb,oval(a,.284,0,.012,.012),.052);
      continue;
    }
    inlay(m.ivory,oval(a,.244,0,.067,.067),.05);
    inlay(m.blue,oval(a,.244,0,.063,.063),.052);
    for(const s of [-1,1]) {
      inlay(m.ivory,oval(a,.232,s*.016,.017,.011),.054);
      inlay(m.ivory,oval(a,.259,s*.018,.009,.008),.054);
    }
  }
  const phone=elevation(center,yaw+.26);
  const frame:Plan=[[-.084,-.046],[.084,-.046],[.084,.046],[-.084,.046]];
  const outline=frame.map(([x,z])=>{const [a,,b]=phone(x,0,z);const [cx,,cz]=phone(0,0);return [a-cx+center[0],b-cz+center[1]] as Point});
  inlay(m.ivory,outline,.055);
  inlay(m.gold,outline.map(p=>between(center,p,.84)),.057);
}

function floodlight({g,m,pole}:WalkKit,p:Point) {
  pole(m.dark,p,.037,3.185,.063);
  pole(m.iron,p,.672,.781,.216);
  for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2]) {
    const f=elevation(p,a);
    panel(g,f,[.291,.113,.263],[0,3.13,.324],m.dark);
    panel(g,f,[.224,.021,.189],[0,3.07,.335],m.light);
    panel(g,f,[.046,.076,.202],[0,3.128,.108],m.iron);
    panel(g,f,[.26,.052,.128],[0,3.206,.324],m.iron);
  }
}

export function terrace(k: WalkKit) {
  seat(k);
  joints(k);
  floodlight(k,[252.59,1880.16]);
  for (const p of [[273.66,1871.4],[258.6,1885.9],[304.23,1888.63]] as Plan) manhole(k,p);
  photoPad(k,[273.31,1875.83],.265);
  photoPad(k,[272.58,1878.27],.247);
  photoPad(k,[267.14,1886.25],1.16);
}
