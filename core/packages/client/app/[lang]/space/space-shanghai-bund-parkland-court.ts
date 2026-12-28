import * as THREE from 'three';
import { localFace, offsetPoint, panel, type Plan, type Point } from './space-shanghai-block';
import { curve, lawnY, oval, seq, signs, tau, up, type Paint, type Park } from './space-shanghai-bund-parkland-kit';
import type { Plants } from './space-shanghai-bund-parkland-planting';
import type { Vec3 } from './space-state';

// Seven clear half-domes along the curved exhibition wall at the foot of
// the steps. Hulls, masts and funnels stand behind the acrylic, not decals.
function waveWall(k:Park,ocean:Paint) {
  const {m,batch,g}=k;
  const wall=curve([[37.89,20.84],[43.65,21.61],[49.73,20.29],[53.79,17.53],[54.83,13.43]],36);
  const profile=(i:number)=>{
    const t=i/36;
    return [.106,.777+.216*Math.sin(9*t),1.052+.18*Math.sin(9*t),
      2.088+.27*Math.sin(9*t-.827),2.541+.331*Math.sin(9*t-.301)];
  };
  const point=(i:number,j:number,depth=0)=>up(offsetPoint(wall,i,depth),profile(i)[j]);
  const paint=[ocean,m.blue,m.white,ocean];
  for(let i=1;i<wall.length;i++) {
    for(let j=0;j<4;j++) {
      const a=point(i-1,j),b=point(i-1,j+1),c=point(i,j+1),d=point(i,j);
      batch(paint[j]).quad(a,b,c,d);
      if(j>0) {
        const y=j===1?.042:.029;
        const p=point(i-1,j,-.019),q=point(i,j,-.019);
        batch(j===1?m.blue:m.lamp).quad(p,[p[0],p[1]+y,p[2]],[q[0],q[1]+y,q[2]],q);
      }
    }
    batch(m.dark).quad(point(i-1,0,.439),point(i,0,.439),point(i,4,.439),point(i-1,4,.439));
    batch(m.alloy).quad(point(i-1,4),point(i-1,4,.439),point(i,4,.439),point(i,4));
  }
  for(const i of [0,36])batch(m.alloy).quad(point(i,0),point(i,4),point(i,4,.439),point(i,0,.439));
  for(const [j,i] of [3,8,13,18,23,28,33].entries()) {
    const [x,z]=wall[i],p=wall[i-1],q=wall[i+1];
    const y=(profile(i)[2]+profile(i)[3])*.5;
    const a=Math.atan2(q[1]-p[1],q[0]-p[0]),f=localFace(x,z,a);
    const r=j%3===1?.451:.346;
    const glass=new THREE.SphereGeometry(r,14,6,0,tau,0,Math.PI*.5).rotateX(-Math.PI*.5).rotateY(-a);
    g.add(glass,m.glass,f(0,y,-.037));
    const rim=seq(18).map(t=>f(r*Math.cos(t*tau/18),y+r*Math.sin(t*tau/18),-.044));
    batch(m.lamp).chain(rim,.034,4,true);
    const point=(u:number,v:number)=>f(u*r,y+v*r,-.125);
    batch(m.oak).quad(point(-.604,-.329),point(-.79,-.063),point(.809,-.063),point(.576,-.329));
    if(j<=2) {
      for(let t=0;t<=j;t++) {
        const u=(t-j*.5)*.43;
        batch(m.dark).strut(point(u,-.063),point(u,.625),.019);
        batch(ocean).triangle(point(u+.035,.049),point(u+.035,.578),point(u+.377,.049));
      }
    } else {
      panel(g,f,[.881*r,.153*r,.159],[0,y+.012,-.141],m.alloy);
      for(let l=0;l<j-2;l++)panel(g,f,[.107*r,.192*r,.098],
        [(.343-.219*l)*r,y+.183*r,-.138],m.dark);
    }
    for(let l=0;l<3;l++) {
      const h=y+.067-l*.067;
      batch(m.dark).strut(f(.586,h,-.034),f(1.395-l*.138,h,-.034),.016,4,.024);
    }
  }
}

function charts(k:Park) {
  const {m,batch,surface}=k;
  // Large circular navigation chart with meridians, an inlaid coastline,
  // and ten brass ports. The smaller constellations are pin lights in stone.
  const x=49.14,z=.32,r=3.55;
  surface(oval(x,z,r+.49,r+.49,40),.214,m.ink);
  surface(oval(x,z,r,r,40),.217,m.slab);
  const ink=batch(m.dark);
  const chart=(u:number,v:number,y=.223):Vec3=>[x+r*u,y,z+r*v];
  for(let i=-2;i<=2;i++) {
    const u=.306*i,h=Math.sqrt(.869-u*u);
    const p=chart(-h,u),q=chart(h,u);
    ink.quad(p,[p[0],p[1],p[2]+.018],[q[0],p[1],p[2]+.018],q);
    const line=seq(13).map((j):Point=>{
      const t=(j-6)/6;
      return [x+r*u*(1-.913*t*t),z+r*t*.93];
    });
    k.strip(line,-.012,.012,.222,m.dark);
  }
  const continents:Plan[]=[
    [[-.85,-.23],[-.46,-.617],[-.108,-.762],[.34,-.658],[.52,-.398],[.34,-.21],[.476,-.029],
      [.283,.071],[.24,.375],[.129,.253],[.132,.089],[-.084,.026],[-.236,.289],[-.384,.055],[-.71,-.058]],
    [[-.74,.066],[-.444,.19],[-.579,.458],[-.679,.361]],
    [[.315,.622],[.451,.417],[.686,.389],[.576,.593],[.482,.726]],
    [[.629,-.388],[.701,-.321],[.598,-.101],[.529,-.123]],
  ];
  for(const ring of continents)surface(ring.map(([u,v])=>[x+r*u,z+r*v]),.23,m.alloy);
  for(const [u,v] of [[-.712,-.074],[-.463,.039],[-.251,.249],[.116,.101],[.234,.36],
    [.317,.088],[.417,-.1],[.366,-.201],[.608,-.211],[.599,.53]]) {
    const p=chart(u,v);
    surface(oval(p[0],p[2],.057,.057,8),.234,m.lamp);
  }
  for(const [x,z,r] of [[41.8,12.62,2.74],[47.18,14.69,2.086],[51.393,10.312,1.772],
    [38.032,16.82,1.536],[45.08,8.02,1.871]]) {
    for(const radius of [r,r*.851])
      surface(oval(x,z,radius,radius,28),.215,m.slab,[oval(x,z,radius-.095,radius-.095,28)]);
    for(let i=0;i<8;i++) {
      const d=(.429+.28*Math.sin(x+i*3.78))*r,t=i*2.4;
      surface(oval(x+d*Math.cos(t),z+d*Math.sin(t),.058,.058,7),.216,m.lamp);
    }
  }
}

function play(k:Park,ocean:Paint) {
  const {m,batch}=k;
  const ochre=k.finish('sand rubber',0xdf9c35,.023,.792,.131);
  const line=curve([[68.62,-13.656],[62.75,-9.72],[57.18,-4.73],[59.69,.215],
    [64.91,2.39],[65.89,5.624],[61.49,9.102],[58.746,13.091],[58.44,17.925],[61.72,20.579]],44);
  k.path(line,3.75,.218,ocean,.13);
  // The inside radius tightens through the hairpin. Cut the offset back
  // to its tangent intersection so the coloured inlay cannot fold over.
  const inner=line.map((_,i)=>offsetPoint(line,i,3.702));
  inner.splice(20,10,[60.45,4.732]);
  const lip=line.map((_,i)=>offsetPoint(line,i,1.81));
  k.surface([...lip,...inner.reverse()],.222,ochre);
  for(let i=1;i<line.length;i+=4) {
    const [x,z]=offsetPoint(line,i,.64);
    const star:Plan=seq(10).map(j=>{
      const r=j%2?.139:.317;
      return [x+r*Math.cos(j*tau/10),z+r*Math.sin(j*tau/10)];
    });
    k.surface(star,.223,m.white);
  }
  // A low rubber climbing mound by the tree line, with a contrasting belly.
  const f=localFace(66.989,14.953,-.377);
  const at=(i:number,j:number):Vec3=>{
    const t=i*tau/28,u=j*Math.PI/16;
    const x=Math.cos(u)*Math.cos(t);
    const width=2.971+.168*x-1.477*Math.max(0,-x);
    return f(5.88*x,.182+(1.331+.417*x)*Math.sin(u),width*Math.cos(u)*Math.sin(t));
  };
  for(let i=0;i<28;i++)for(let j=0;j<8;j++) {
    const b=batch(i<14&&j<3?ochre:ocean);
    if(j===7)b.triangle(at(i,j),at(i,j+1),at(i+1,j));
    else b.quad(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j));
  }
  // The flukes meet the narrow end of the mound at the rubber surface.
  for(const side of signs) {
    const part:Plan=[[-4.792,.091],[-5.476,.569],[-5.693,1.283],[-6.224,1.874],
      [-7.39,2.096],[-7.063,1.691],[-6.898,.639],[-6.434,.026]];
    k.slab(part.map(([x,z])=>{
      const p=f(x,0,side*z);
      return [p[0],p[2]];
    }),.426,.248,ocean);
    const eye=at(side===1?4:24,3);
    k.g.add(new THREE.SphereGeometry(.166,10,7),m.white,eye);
    k.g.add(new THREE.SphereGeometry(.093,8,6),m.dark,
      [eye[0]+.061+.041*side,eye[1]+.039,eye[2]+.112*side]);
  }
}

export function eastCourt(k:Park) {
  const {m}=k;
  const plaza:Plan=[
    [43.38,-8.16],[56.31,-9.99],[69.42,-13.11],[69.1,-6.74],[65.8,-2.4],[65.21,1.6],
    [72.74,7.89],[74.739,16.67],[72.24,22.239],[64.541,23.276],
    [54.171,22.769],[50.97,21.66],[38.041,21.92],[30.22,27.518],[25.79,22.44],
  ];
  k.slab(plaza,.193,.173,m.ink);
  const ocean=k.finish('marine blue',0x0d72aa,.07,.555,.285);
  play(k,ocean);
  waveWall(k,ocean);
  charts(k);
  k.bench(72.9,17.72,1.669,3.57,.193);
  k.bench(68.15,21.516,-.23,3.57,.193);
  k.beacon(72.726,7.97,4.107,.193);
  k.beacon(55.44,20.557,4.107,.193);
}

export function westPavilion(k:Park) {
  const {m,box,batch}=k;
  // The long green roof south of the observation building spans a clear
  // passage at its Taiping Road end. Keep the terminal garden unobstructed.
  const x=-138.512,z=38.93;
  box(x,.127,z,40.62,.154,12.37,m.slab);
  box(x,4.327,z,39.62,.417,10.92,m.dark);
  box(x,4.522,z,39.45,.086,10.751,m.alloy);
  box(x,4.626,z,39.26,.139,10.466,m.lawn);
  for(const side of signs) {
    const v=z+side*4.556;
    box(x,4.083,v,39.21,.24,.333,m.alloy);
    box(x,3.954,v,38.92,.042,.139,m.lamp);
    for(const u of [-157.211,-148.119,-143.614,-139.109,-134.604,-130.099,-125.594,-121.089]) {
      box(u,2.112,v,.24,3.916,.216,m.alloy);
      box(u,.33,v,.406,.392,.392,m.ink);
    }
    for(let i=0;i<12;i++) {
      if(i===1||i===2||i===8)continue;
      const u=-148.12+i*2.252;
      box(u+1.126,2.19,v,2.249,3.498,.068,m.pane);
      box(u,2.147,v,.077,3.818,.105,m.dark);
      box(u+1.126,3.396,v,2.25,.068,.091,m.dark);
      box(u+1.126,1.018,v,2.25,.061,.099,m.dark);
      box(u+1.126,.289,v,2.25,.244,.103,m.alloy);
    }
  }
  for(const u of [-148.114,-121.093]) {
    box(u,2.165,z,.126,3.898,9.046,m.pane);
    for(let j=-1;j<=1;j++)box(u,2.188,z+j*2.275,.166,3.874,.089,m.alloy);
  }
  for(let i=0;i<12;i++) {
    const u=-155.45+i*2.996;
    box(u,4.045,z,.118,.157,9.356,m.alloy);
    if(i%2===0)box(u,3.918,z,.079,.061,7.211,m.lamp);
  }
  for(const u of [-141.47,-137.61,-134.039,-125.481]) {
    k.bench(u,z-.384,0,2.71,.204);
    k.light.lamp([u,.204,z],4.393,.62);
  }
  for(const u of [-145.868,-141.364,-130.105,-127.853])for(const side of signs)
    batch(m.dark).strut([u,.212,z+4.556*side],[u,3.981,z+4.556*side],.105);
}

// The timber seat and curved metal shell share the same elliptical edge.
export function skiff(k:Park,x:number,z:number,a:number) {
  const {batch,m}=k;
  const f=localFace(x,z,a);
  const at=(i:number,r:number,b:number)=>f(r*1.914*Math.cos(i*tau/20),lawnY+b,.601*r*Math.sin(i*tau/20));
  for(let i=0;i<20;i++) {
    const s=(r:number,y:number)=>at(i,r,y),t=(r:number,y:number)=>at(i+1,r,y);
    batch(m.alloy).quad(s(.24,.073),s(1,.486),t(1,.486),t(.24,.073));
    batch(m.oak).triangle(s(1,.488),f(0,lawnY+.488,0),t(1,.488));
    if(i>=11&&i<19) {
      const h=(j:number)=>.488+.318*Math.sin((j-10.5)*Math.PI/9);
      batch(m.oak).quad(s(.97,.484),t(.97,.484),t(.97,h(i+1)),s(.97,h(i)));
      batch(m.oak).quad(s(.97,h(i)),t(.97,h(i+1)),t(1,.481),s(1,.481));
    }
  }
  for(const side of signs)panel(k.g,f,[.116,.394,.274],[side*.851,lawnY+.141,0],m.dark);
  k.light.shade(f(0,lawnY),1.841,.927,a);
}

export function entrance(k:Park,p:Plants) {
  const {m,box}=k;
  for(let i=0;i<3;i++)box(26.89,.051+i*.072,-94.018+i*.641,6.92,.099,.652,m.slab,-.037);
  const rim=curve([[30.16,-94.31],[29.87,-91.28],[29.58,-88.96],[28.92,-85.81],[27.571,-82.64]],12);
  for(const sign of signs) {
    const b=rim.map(([x,z]):Point=>[x+(sign===1?0:-6.562),z]);
    k.path(b,.589,.486,m.white,0);
    if(sign===1)p.ribbonBed(b.map(([x,z])=>[x+.84,z]),.648,.571,[m.rose,m.lime]);
  }
  p.ribbonBed(curve([[30.6,-90.71],[35.28,-90.27],[40.73,-90.64]],23),.748,.53,[m.rose,m.rose,m.lime]);
  for(const x of [31.64,34.71,37.78])k.light.lamp([x,lawnY,-90.93],3.07,.768);
  p.ribbonBed(curve([[-11.29,-81.77],[-5.14,-82.94],[1.11,-80.85],[7.87,-80.73],[15.32,-83.16]],27),
    1.183,.659,[m.rose,m.sun,m.lime]);
}
