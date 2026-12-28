import * as THREE from 'three';
import { between, length, localFace, offsetPoint, planPoint, ribbon, type Plan, type Point } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { frame, seed, tau, type ParkKit } from './space-bund-huangpu-park-kit';
import { huangpuParkFinish } from './space-bund-huangpu-park-finish';

// The west garden lies below the back wall of the creek terrace. The
// pond, gazebo, arched timber span and zigzag bridge form one walk.
const pond=frame(-1248.3,1002.76,.112);
const footprint:Plan=[
  [-10.37,-2.683],[-8.97,-3.74],[-6.11,-3.12],[-3.79,-3.97],[-1.47,-4.274],
  [1.06,-3.376],[3.07,-3.903],[5.911,-3.782],[6.817,-2.438],[7.286,-.401],
  [8.558,.457],[8.914,2.046],[7.762,2.612],[6.331,2.84],[4.019,3.938],
  [1.761,4.156],[.693,3.643],[-.921,4.21],[-2.897,3.416],[-5.441,3.226],
  [-7.923,3.739],[-9.716,2.665],[-10.416,1.193],[-10.054,-1.327],
];
export const pondRim=footprint.map(([x,z])=>planPoint(pond,x,z));
const landing=.148;
const pavilionX=8.77;
const pavilionZ=1.24;
const radius=2.37;
const apothem=radius*Math.cos(Math.PI/6);

// Recesses and ledges of the pale rockwork on the bank. The same angular
// limestone appears in the central seat of the wisteria gallery.
export function rock(k:ParkKit,p:Vec3,width:number,height:number,depth:number,coarse=false) {
  const geo=new THREE.IcosahedronGeometry(1,coarse?0:1);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
    const t=Math.sin(6.32*x+1.14*y+p[0])*.144+Math.cos(4.86*z-3.08*y+p[2])*.114;
    const cut=1.047+t;
    pos.setXYZ(i,(x*cut+.127*y)*width,(Math.min(y,.833)*cut-.072*x)*height,(z*cut+.098*y)*depth);
  }
  geo.computeVertexNormals();
  k.g.add(geo,k.stone,p);
}

function gazebo(k:ParkKit) {
  const {g,rail,box,post,oak,deck,glow,seat,light}=k;
  const p=planPoint(pond,pavilionX,pavilionZ);
  const base=localFace(...p,.112);
  const ring=(i:number,r:number,y:number)=>base(r*Math.cos(Math.PI/6+i*tau/6),y,r*Math.sin(Math.PI/6+i*tau/6));
  const frustum=(r:number,top:number,y:number,h:number,m:THREE.Material,open=true)=>{
    const geom=new THREE.CylinderGeometry(top,r,h,6,1,open).rotateY(-.112);
    const uv=geom.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*r*6,uv.getY(j)*Math.hypot(top-r,h));
    g.add(geom,m,base(0,y+h/2));
  };
  frustum(2.483,2.483,-.171,.283,oak,false);
  frustum(2.508,2.508,.109,landing-.109,deck,false);
  frustum(2.616,2.616,3.114,.167,oak,false);
  frustum(2.578,2.795,3.234,.022,oak);
  frustum(2.795,2.793,3.249,.079,deck);
  // Overlapping courses throw a small shadow under each shingle run.
  for(let i=0;i<18;i++) {
    const r=2.821-i*.149;
    frustum(r,r-.179,3.303+.074*i,.084,deck);
    frustum(r-.032,r,3.292+.074*i,.012,oak);
  }
  post(base(0,4.567),.167,.174,oak,.124);
  post(base(0,4.719),.126,.21,oak,.037);
  post(base(0,2.946),.193,.232,oak,.286);
  post(base(0,2.846),.112,.122,glow,.144);
  light.lamp(base(0,0),4.25,.387);
  for(let i=0;i<6;i++) {
    const a=ring(i,radius,0), b=ring(i+1,radius,0);
    const f=localFace((a[0]+b[0])/2,(a[2]+b[2])/2,Math.atan2(b[2]-a[2],b[0]-a[0]));
    post(ring(i,radius,.141),.113,3.052,oak,.11,10);
    post(ring(i,radius,.124),.139,.111,oak,.139,10);
    g.beam(ring(i,2.831,3.313),ring(i,.143,4.671),.069,oak,.079);
    rail(f(-radius/2,3.083),f(radius/2,3.083),.158,.196,oak);
    const inner=radius/2-.071;
    const arch=(u:number)=>2.386+.46*Math.sqrt(Math.max(0,1-(u/inner)**2));
    for(let j=0;j<12;j++) {
      const lo=-inner*Math.cos(j*Math.PI/12),hi=-inner*Math.cos((j+1)*Math.PI/12);
      rail(f(lo,arch(lo)),f(hi,arch(hi)),.092,.083,oak,.025);
    }
    // Saw each diagonal of the diamond lattice off against the curved rail.
    for(const dir of [-1,1]) for(let j=0;j<13;j++) {
      const x=(j-6)*.168;
      let end=0;
      for(let t=.011;t<.666;t+=.011) {
        const u=x+t*dir;
        if(Math.abs(u)>inner||3.027-t<arch(u))break;
        end=t;
      }
      if(end>.038)g.beam(f(x,3.027,dir*.012),f(x+dir*end,3.027-end,dir*.012),.03,oak);
    }
    // The west opening is directly over the arched bridge, the opposite
    // one leads out to the path. Only the other four sides carry benches.
    if(i===2 || i===5)continue;
    for(const y of [.25,1.077]) rail(f(-inner,y),f(inner,y),.112,.087,oak);
    for(let j=-4;j<=4;j++) {
      const u=j*.216;
      box(f,u,.666,0,.069,.771,.068,oak);
      box(f,u,.78,0,.092,.237,.083,oak);
      box(f,u,.922,0,.098,.048,.088,oak);
    }
    rail(f(-.914,.581,.261),f(.914,.581,.261),.393,.066,seat);
    for(const side of [-1,1])box(f,side*.731,.365,.294,.094,.418,.264,oak);
  }
  // A short open trellis continues beyond the pavilion.
  for(const side of [-1,1]) {
    const z=pavilionZ+side*1.185;
    for(const u of [13.59,16.19]) post(pond(u,-.072,z),.116,2.874,oak);
    for(const y of [2.35,2.544,2.74]) rail(pond(10.85,y,z),pond(16.32,y,z),.089,.083,oak);
    for(let j=0;j<27;j++) {
      const u=11.026+j*.183;
      for(const d of [-1,1])g.beam(pond(u,2.351,z+.012*d),pond(u+.381*d,2.738,z+.012*d),.026,oak);
    }
  }
  for(let i=0;i<17;i++) {
    const u=11.681+i*.292;
    rail(pond(u,2.861,pavilionZ-1.413),pond(u,2.861,pavilionZ+1.413),.107,.168,oak);
  }
}

function bridges(k:ParkKit) {
  const {g,box,rail,post,pale,slate,oak,deck}=k;
  const spine:Plan=[[-11.722,-1.4],[-5.81,-1.4],[-5.81,1.24],[.44,1.24],[.44,-1.8],[5.56,-1.8],[5.56,-5.663]];
  const side=(offset:number)=>spine.map((_,i)=>offsetPoint(spine,i,offset));
  const path=[...side(.928),...side(-.928).reverse()].map(([u,v])=>planPoint(pond,u,v));
  g.extrude({points:path},-.128,.233,pale);
  g.extrude({points:path},.1,landing-.1,slate);
  for(const [u,v] of spine.slice(1,-1)) {
    box(pond,u,-.286,v,1.38,.373,1.38,k.stone);
  }
  function square(p:Point,major:boolean) {
    const [u,v]=p;
    box(pond,u,.407,v,major?.142:.101,major?.556:.392,major?.142:.101,pale);
    if(!major)return;
    box(pond,u,.187,v,.195,.096,.195,pale);
    box(pond,u,.638,v,.168,.084,.168,pale);
    box(pond,u,.686,v,.155,.025,.155,slate);
    box(pond,u,.749,v,.187,.104,.187,pale);
    post(pond(u,.793,v),.132,.042,pale,.081,4);
  }
  for(const s of [-1,1]) {
    const line=side(.824*s);
    for(let i=0;i+1<line.length;i++) {
      const a=line[i],b=line[i+1];
      if(i===3 && s===1) a[1]-=1.738;
      square(a,true);
      // This short return meets the wooden rail rather than closing the
      // bridge mouth. Preserve the entire 1.6 m opening at the junction.
      const end=i===2&&s===1?[1.264,2.064] as Point:b;
      const w=length(a,end);
      if(w>.282) {
        rail(pond(a[0],.579,a[1]),pond(end[0],.579,end[1]),.125,.094,pale);
        const count=Math.ceil(w/1.296);
        for(let j=1;j<count;j++)square(between(a,end,j/count),j%2===0);
      }
      if(i===2&&s===1)square(end,true);
      if(i+2===line.length)square(b,true);
    }
  }
  const start=1.257,end=pavilionX-apothem+.05;
  const arch=(t:number,h:number,v:number)=>pond(start+(end-start)*t,landing+h+1.24*t*(1-t),pavilionZ+v);
  const edge=(h:number,v:number)=>Array.from({length:17},(_,i)=>arch(i/16,h,v));
  ribbon(g,edge(0,-.887),edge(0,.887),deck);
  ribbon(g,edge(-.18,.886),edge(-.18,-.886),oak);
  for(const s of [-1,1]) {
    const a=edge(0,.887*s),b=edge(-.18,.886*s);
    ribbon(g,s>0?a:b,s>0?b:a,oak);
    for(let i=1;i<16;i++) {
      const t=i/16,major=i%4===0;
      const p=arch(t,-.028,.813*s);
      post(p,major?.069:.042,major?.763:.589,oak,.052,major?8:5);
      if(major) {
        box(pond,start+(end-start)*t,p[1]+.634,pavilionZ+.813*s,.151,.05,.153,oak);
        g.add(new THREE.SphereGeometry(.086,7,5),oak,arch(t,.715,.813*s));
      }
    }
    for(let i=0;i<8;i++)rail(arch(i/8,.556,.813*s),arch((i+1)/8,.556,.813*s),.082,.072,oak,.018);
  }
}

export function westernPond(k:ParkKit) {
  const {g,finish,post,spray,bush,hedge,soil}=k;
  const water=huangpuParkFinish(finish('garden pool',0x274732,.252,.279,.042),'pond');
  const rill=finish('aerated water',0x95aaa1,.251,.169,.193);
  rill.side=THREE.DoubleSide;
  const waterY=-.292;
  const rand=seed(1122);
  g.add(new THREE.ShapeGeometry(shanghaiShape({points:pondRim})).rotateX(-Math.PI/2),water,[0,waterY,0]);
  // Break up the shoreline, leaving the two paths and the steps to the
  // pavilion clear. Low stones conceal the perimeter of the basin.
  for(let i=0;i<footprint.length;i++) {
    const a=footprint[i],b=footprint[(i+1)%footprint.length];
    const count=Math.ceil(length(a,b)/.85);
    for(let j=0;j<count;j++) {
      const [u,v]=between(a,b,j/count);
      if(u<-8&&Math.abs(v+1.4)<1.34 || v<-2.2&&Math.abs(u-5.56)<1.45 || u>6&&v<2.87)continue;
      const h=.276+rand()*.299;
      rock(k,pond(u,-.091,v),.479+rand()*.44,h,.53+rand()*.146,j%2===0);
      if(j%2===1) continue;
      bush(pond(u,h*.3,v*1.178),.92,.73,.76,rand()>.4?hedge:soil);
      for(let a=0;a<12;a++)spray(pond(u,h*.597,v*1.09),a*2.41,rand()*.816,.478+rand()*.333);
    }
  }
  // The short cascade follows a cleft in the bank. The stones step out
  // on alternate sides, leaving a continuous channel to the pool.
  for(const [u,y,v,w,h,d] of [
    [-4.799,.105,-4.176,1.343,.663,.936],[-4.122,.516,-4.528,1.214,.909,1.091],
    [-4.754,1.33,-4.851,.704,.884,.667],[-4.188,.838,-3.943,.539,.765,.747],
    [-2.554,.677,-4.348,1.155,.645,.875],[-2.99,.268,-3.821,1.044,.647,.779],
    [-2.663,.28,-4.856,1.513,.981,1.077],[-1.833,.379,-4.177,.653,.759,1.035],
    [-1.661,.172,-3.621,.728,.486,.987],[-.965,.123,-4.788,.553,.651,.872],
    [-3.912,.096,-3.392,.62,.557,.781],
  ]) {
    rock(k,pond(u,y,v),w,h,d);
    for(let i=0;i<5;i++)spray(pond(u-.434*w,y+.529*h,v-.438*d),i*2.4,.644,.713);
  }
  for(let i=0;i<9;i++) {
    const u=-3.244+i*.116;
    const levels=(x:number)=>[[1.223,-3.737],[1.166,-3.491],[.943,-3.384],[.682,-3.25],
      [.66,-2.988],[.467,-2.94],[.083,-2.814],[waterY,-2.617]]
      .map(([y,v],j)=>pond(x+.021*j,y,v+rand()*.077));
    ribbon(g,levels(u),levels(u+.096),rill);
  }
  // A shallow bubbler and broken glints on its ripples.
  for(const [u,v] of [[-2.69,-2.857],[3.827,.046],[-7.996,1.659]]) {
    post(pond(u,waterY,v),.052,.162,k.dark);
    for(let i=0;i<12;i++) {
      const a=tau*i/12,d=.263+rand()*.158;
      const pts=(angle:number)=>Array.from({length:5},(_,j)=>{
        const t=j/4;
        const span=.032+d*t;
        return pond(u+span*Math.cos(angle),waterY+.164+.382*t-.567*t*t,v+span*Math.sin(angle));
      });
      ribbon(g,pts(a),pts(a+.171+rand()*.14),rill);
    }
    for(let i=0;i<8;i++) {
      const r=.43+i*.104;
      const arc=new THREE.RingGeometry(r,r+.007+rand()*.017,12,1,rand()*tau,1.007+rand()*1.929);
      g.add(arc.rotateX(-Math.PI/2),rill,pond(u,waterY+.014,v));
    }
  }
  gazebo(k);
  bridges(k);
}
