import * as THREE from 'three';
import { front, panel, type Plan } from './space-shanghai-block';
import { L, axis, ellipse, field, pi, roofLine, tau, type OrbitKit } from './space-shanghai-west-orbit-kit';
import type { Vec3 } from './space-state';
import { shore } from './space-shanghai-west-orbit-sea';

const floor=L+.024, high=L+4.033;

function sailboat(k:OrbitKit){
  const {m,g,box,batch}=k;
  // A small gaff-rigged yacht on the white display shelf in the public
  // vestibule. Both sails and the bent sheer line are local geometry.
  const u=-17.773,v=-3.612;
  const shelf=ellipse(u,v,.624,1.665,28);
  g.extrude({points:shelf},floor+.742,.082,m.pearl);
  for(const side of [-1,1])k.drum(u,v+side*.94,floor,floor+.745,.063,m.brass,8);
  const y=floor+.824;
  for(const side of [-1,1])box(u,y+.082,v+side*.357,.233,.164,.048,m.bronze);
  // Keep a finite section right up to the bow and stern.
  const beam=(t:number)=>.057+.943*Math.sin(t*pi)**.58;
  const shell=(t:number,d:number):Vec3=>[
    u+d*.191*beam(t),y+.296+.153*(t-.5)**2+(d?0:-.178*beam(t)),v+(t-.5)*2.372];
  for(const side of [-1,1]){
    k.strip(m.walnut,16,t=>[shell(t,0),shell(t,side)],side<0);
    for(let j=0;j<16;j++)batch(m.brass).strut(shell(j/16,side),shell((j+1)/16,side),.017);
    const t=side>0?1:0;
    batch(m.walnut).triangle(shell(t,0),shell(t,side),shell(t,-side));
  }
  k.strip(m.hide,16,t=>[shell(t,-1),shell(t,1)],true);
  m.hide.side=THREE.DoubleSide;
  const p=(z:number,h:number,x=0):Vec3=>[u+x,y+h,v+z];
  batch(m.walnut).strut(p(.158,.281),p(.158,2.314),.037,6);
  batch(m.bronze).strut(p(-1.043,.744),p(.154,.571),.022);
  const sheets=[ [p(-1.001,.793),p(-.68,1.932),p(.126,2.221),p(.126,.636)],
    [p(.199,1.979),p(1.062,.427),p(.199,.599)] ];
  for(const sheet of sheets){
    const centre:Vec3=[u+.111,0,0];
    for(const q of sheet){centre[1]+=q[1]/sheet.length;centre[2]+=q[2]/sheet.length;}
    for(let i=0;i<sheet.length;i++) {
      const a=sheet[i],b=sheet[(i+1)%sheet.length];
      const cross=(a[1]-centre[1])*(b[2]-centre[2])-(a[2]-centre[2])*(b[1]-centre[1]);
      if(cross<0)batch(m.hide).triangle(centre,b,a);
      else batch(m.hide).triangle(centre,a,b);
      batch(m.brass).strut(a,b,.013);
    }
  }
  for(const side of [-1,1])batch(m.bronze).strut(p(.158,2.31),p(side*1.122,.339),.009);
}

// From the south stair an illuminated scroll bends past the model boat.
// The vestibule is offset west of the theatre, on the 202.5-degree bay.
function scroll(k:OrbitKit) {
  const {m,strip,batch}=k;
  const panel=(t:number,h:number,offset=0):Vec3=>[
    -15.32+.346*Math.cos(t*1.781*pi+.312)-offset,h,1.203-5.307*t];
  for(const [a,b,mat] of [[floor,floor+1.254,m.pearl],
    [floor+1.254,floor+1.554,m.scrim],[floor+1.554,high,m.pearl]] as const){
    strip(mat,30,t=>[panel(t,a),panel(t,b)]);
    if(mat===m.scrim)continue;
    for(let j=0;j<=8;j++){
      batch(m.hide).strut(panel(j/8,a,.018),panel(j/8,b,.018),.023);
    }
  }
  for(let i=0;i<25;i++){
    const t=(i+.246)/25;
    for(let line=0;line<3;line++) {
      const h=floor+1.352+.047*line;
      batch(m.brass).strut(panel(t,h,.023),panel(t+.024+.005*Math.cos(3.417*i+line),h,.023),.012);
    }
  }
  for(const d of [.694,1.381]){
    const line=(t:number,w:number,h:number)=>panel(t,high-h,d+w);
    strip(m.warm,27,t=>[line(t,0,.207),line(t,.149,.207)]);
    strip(m.pearl,27,t=>[line(t,.15,.22),line(t,.15,0)]);
    strip(m.mist,27,t=>[panel(t,floor+.013,d+.147),panel(t,floor+.013,d-.147)]);
  }
  for(const v of [-5.051,-2.187]){
    k.drum(-17.856,v,floor,high,.298,m.bronze,24);
    k.drum(-17.856,v,floor,floor+.041,.322,m.brass,16);
  }
  sailboat(k);
}

function whiteCliff(k:OrbitKit){
  const {m,strip,batch}=k;
  const u=-12.48,v=-4.623,heading=.249;
  const at=(x:number,z:number,y:number):Vec3=>[
    u+x*Math.cos(heading)-z*Math.sin(heading),y,v+x*Math.sin(heading)+z*Math.cos(heading)];
  k.drum(u,v,floor,floor+.004,.86,m.brass,40);
  k.band(m.mist,floor+.004,.862,1.493,40,u,v);
  k.drum(u,v,high-.167,high-.032,.835,m.light,40);
  const neck=(t:number,r:number,h:number)=>at(r*Math.cos(t*tau),r*Math.sin(t*tau),high-h);
  strip(m.pearl,40,t=>[neck(t,.828,.153),neck(t,1.308,.391)]);
  k.band(m.plaster,high-.391,1.308,2.196,40,u,v,true);
  for(const sign of [-1,1]){
    // Paired folded shells form niches either side of the round reveal.
    // The stone-clad wall has a continuous inner face and rounded ends.
    const fold=(profile:(t:number)=>[number,number],reverse:boolean)=>{
      const roll=(t:number,d:number,h:number)=>{
        const [x,z]=profile(t);
        return at(x,sign*(z+d),h);
      };
      strip(m.travertine,18,t=>[roll(t,0,floor),roll(t,0,high-.121)],reverse);
      strip(m.travertine,18,t=>[roll(t,.201,floor),roll(t,.201,high-.121)],!reverse);
      strip(m.warm,18,t=>[roll(t,-.033,high-.118),roll(t,.236,high-.118)],!reverse);
      for(const t of [0,1]){
        const [x,,z]=roll(t,.101,0);
        k.drum(x,z,floor,high-.113,.105,m.travertine,12);
      }
    };
    fold(t=>[-.657+1.708*t,1.896-.636*Math.sin(pi*t)],sign<0);
    fold(t=>[2.717-1.243*t*t,1.068+1.317*t],sign>0);
    const niche=(t:number,h:number)=>at(-1.615+2.707*t,
      sign*(2.482+.793*Math.sin(t*pi)),h);
    strip(m.travertine,18,t=>[niche(t,floor),niche(t,high)],sign<0);
    const [x,,z]=at(-.226,sign*2.478,0);
    k.drum(x,z,floor,floor+.083,.414,m.mist,20);
    if(sign<0){
      for(const side of [-1,1]){
        const [a,,b]=at(-.214+side*.204,-2.528,0);
        const form=(t:number,w:number,h:number):Vec3=>[
          a+Math.cos(t*tau)*w+Math.sin(h*3.11)*.049,floor+h,b+Math.sin(t*tau)*w];
        const profile=[[.092,.079],[.046,.56],[.141,1.422],[.061,1.51],[.089,1.613],[.019,1.717]];
        for(let i=1;i<profile.length;i++){
          const [a,h]=profile[i-1],[b,H]=profile[i];
          strip(side>0?m.dark:m.mist,9,t=>[form(t,a,h),form(t,b,H)]);
        }
      }
    }else {
      const thread=(f:number,n:number):Vec3=>{
        const a=f*tau*1.217+tau*n/19,r=.198+.157*Math.sin(f*pi)**2;
        return [x+r*Math.cos(a),floor+.082+f*(1.957+.184*Math.cos(n*1.328)),z+r*Math.sin(a)];
      };
      for(let i=0;i<19;i++){
        batch(i%4===0?m.light:m.silver).chain(field(9).map(j=>thread(j/8,i)),.008);
      }
    }
  }
  const cap=at(2.62,0,0);
  k.box(cap[0],floor+3.456,cap[2],.174,1.041,2.243,m.travertine,heading);
  for(const sign of [-1,1]){
    const p=at(2.644,sign*1.062,0);
    k.box(p[0],floor+1.488,p[2],.189,2.972,.065,m.bronze,heading);
  }
}

function salon(k:OrbitKit) {
  const {m,g,plate,strip,batch,box}=k;
  const u=15.279,v=1.612;
  plate(ellipse(u,v,3.188,2.659,40),floor+.012,m.fabric);
  plate(ellipse(u,v,2.61,2.183,36),floor+.019,m.hide);
  // A low sofa, in two interlocking curves opening onto the glazed entry.
  const lounge=(t:number,r:number,h:number):Vec3=>[
    u+Math.cos(.171+(pi-.342)*t)*r,floor+h,v+Math.sin(.171+(pi-.342)*t)*r*.869];
  for(const [i,o,h,H] of [[1.24,2.138,.039,.402],[1.985,2.191,.392,.879],[1.237,1.983,.407,.502]]){
    strip(m.hide,27,t=>[lounge(t,i,H),lounge(t,i,h)]);
    strip(m.hide,27,t=>[lounge(t,o,h),lounge(t,o,H)]);
    strip(m.hide,27,t=>[lounge(t,o,H),lounge(t,i,H)]);
    for(const t of [0,1]){
      const a=lounge(t,o,h),b=lounge(t,i,h),c=lounge(t,i,H),d=lounge(t,o,H);
      if(t)batch(m.hide).quad(b,a,d,c);
      else batch(m.hide).quad(a,b,c,d);
    }
  }
  for(let i=0;i<4;i++){
    const a=(i+.7)/4.42;
    g.add(new THREE.SphereGeometry(1,9,6).scale(.366,.239,.122).rotateY(-a*pi),m.pearl,lounge(a,1.787,.712));
  }
  const table=(offset:number,d:number,h:number,rx:number,rz:number)=>{
    k.drum(u+offset,v+d,floor+.019,floor+h-.049,.142,m.brass,10,.236);
    g.extrude({points:ellipse(u+offset,v+d,rx,rz,22)},floor+h-.05,.059,m.bronze);
    plate(ellipse(u+offset,v+d,rx*.939,rz*.909,22),floor+h+.011,m.moss);
  };
  table(.336,-.055,.44,.759,.428);
  table(-.472,.359,.369,.518,.402);
  const shade=front([10.71,4.722],[17.813,4.722]);
  panel(g,shade,[7.11,high-floor,.073],[0,(high+floor)/2,0],m.scrim);
  for(let i=0;i<=8;i++)panel(g,shade,[.067,high-floor,.062],[7.106*(i/8-.5),(high+floor)/2,.073],m.bronze);
  // A low slatted privacy screen between the lounge and the round table.
  const divider=(t:number,h:number):Vec3=>[
    u+Math.cos(pi*.78+.812*t)*2.582,floor+h,v+Math.sin(pi*.78+.812*t)*2.582];
  for(let i=0;i<=18;i++)batch(m.walnut).strut(divider(i/18,0),divider(i/18,1.982),.044);
  batch(m.walnut).chain(field(19).map(i=>divider(i/18,1.982)),.076);
  for(let j=0;j<3;j++){
    const returnEdge=(t:number,d:number,h:number):Vec3=>[
      u+5.785*(t-.5),high-h,v+(j-1)*1.895+d+.28*Math.cos(t*pi*1.376)];
    strip(m.plaster,16,t=>[returnEdge(t,-.814,.364),returnEdge(t,.814,.364)],true);
    strip(m.pearl,16,t=>[returnEdge(t,.814,.364),returnEdge(t,.814,.044)],true);
    for(let i=0;i<4;i++){
      const [x,,z]=returnEdge((i+.5)/4,.421,0);
      k.drum(x,z,high-.386,high-.359,.034,m.light,7);
    }
  }
  const tx=13.107,tz=6.728;
  k.drum(tx,tz,floor,floor+.712,.362,m.bronze,14);
  k.drum(tx,tz,floor+.709,floor+.775,.891,m.pearl,24);
  for(let i=0;i<6;i++){
    const a=tau*(i+.198)/6;
    const x=tx+Math.cos(a)*1.362,z=tz+Math.sin(a)*1.362;
    k.drum(x,z,floor,floor+.414,.211,m.bronze,9);
    k.drum(x,z,floor+.412,floor+.486,.286,m.hide,12);
    box(x+Math.cos(a)*.214,floor+.722,z+Math.sin(a)*.214,.11,.498,.469,m.hide,a);
  }
  for(let j=0;j<2;j++){
    const u=13.344+j*2.353;
    k.drum(u,-2.593,floor,floor+.508,.264,m.bronze,12,.365);
    g.add(new THREE.SphereGeometry(1,12,7).scale(.61,.207,.61),m.hide,[u,floor+.515,-2.593]);
  }
  box(14.419,floor+1.52,-4.914,2.193,1.418,.104,m.steel);
}

// The auxiliary rooms beyond the published public circuit have doors and
// enclosed volumes only. The outward side remains visible from the stairs.
function ancillary(k:OrbitKit){
  const {g,m,box,batch}=k;
  const zones=[
    [.693,1.16,11.573,12.982],[pi-1.161,pi-.639,14.1,14.1],
    [pi+.584,pi+1.191,14.933,12.573],[tau-1.161,tau-.463,12.88,12.804]
  ];
  for(const [a,b,r,s] of zones){
    const points:Plan=[axis(a,r),axis(a,roofLine(a)-.348),
      ...field(12).map(i=>{
        const u=a+(b-a)*(i+1)/12;
        return axis(u,roofLine(u)-.348);
      }),axis(b,s)];
    g.extrude({points},floor-.007,high-floor,m.groove);
    for(const t of [-1,1]){
      const face=front(points[t<0?0:points.length-2],points[t<0?1:points.length-1]);
      panel(g,face,[3.73,3.236,.068],[0,floor+1.618,.042],m.walnut);
      for(const x of [-.052,.052])
        panel(g,face,[.02,1.177,.064],[x,floor+1.498,.109],m.brass);
    }
  }
  // Screening room next to the entrance. Its enclosed outline follows
  // the plan without cutting through the central hall at the narrow neck.
  const theatre:Plan=ellipse(-13.563,4.651,3.948,3.819,40).map(([u,v])=>{
    const angle=Math.atan2(v,u);
    return axis(angle,Math.min(roofLine(angle)-.361,Math.max(shore(angle)+.21,Math.hypot(u,v))));
  });
  g.extrude({points:theatre},floor-.007,high-floor,m.travertine);
  const entry=front([-17.54,2.646],[-15.774,1.147]);
  panel(g,entry,[2.382,2.991,.149],[0,floor+1.495,0],m.bronze);
  for(const sign of [-1,1]){
    panel(g,entry,[1.132,2.938,.041],[sign*.589,floor+1.474,.104],m.walnut);
    panel(g,entry,[.025,1.571,.084],[sign*.097,floor+1.29,.149],m.brass);
  }
  const miter=front([-6.358,-12.035],[6.358,-12.035]);
  panel(g,miter,[12.714,high-floor,.164],[0,(floor+high)/2,0],m.bronze);
  for(const side of [-1,1]){
    box(side*6.234,(high+floor)/2,-14.28,.144,high-floor,4.688,m.bronze);
    for(let j=0;j<4;j++)batch(m.brass).strut([side*(2.779+j*.612),floor,-11.941],[side*(2.779+j*.612),high,-11.941],.061);
  }
}

export function orbitLobby(k:OrbitKit){
  ancillary(k);
  scroll(k);
  whiteCliff(k);
  salon(k);
}
