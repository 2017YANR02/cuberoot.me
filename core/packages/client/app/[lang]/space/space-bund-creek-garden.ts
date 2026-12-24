import * as THREE from 'three';
import { between, block, length, localFace, offsetPoint, panel, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import { gardenLanding } from './space-bund-waibaidu-grade';
import type { QuayLight } from './space-bund-quay-light';
import type { Vec3 } from './space-state';

type Mat=THREE.Material;
type Materials=Record<'paving'|'stone'|'lime'|'trim'|'dark'|'bronze'|'lamp'|'leaf'|'stem'|'lawn'|'wood',Mat>;
type Finish=ReturnType<typeof block>['finish'];
const seq=(n:number)=>Array.from({length:n},(_,i)=>i);
const bank:Plan=[[-1443.1,866.7],[-1407.7,878.4],[-1402,880.3],[-1361.4,896.2],
  [-1340.7,904.7],[-1326.7,913.5],[-1317.7,923.6],[-1309.7,936.3],[-1298.8,942.5],[-1293,946.8]];
const top=.291, soil=-.615, width=5.586;

// The old garden is part of the Consulate estate, across South Suzhou Road.
// Keep its mature trees, flower borders and winding white seats intact.
// Bank and crossing alignments follow the shoreline and paths in huangpu.json.
export function westGarden(g:CityGeometry,xy:(x:number,z:number)=>Point,light:QuayLight,
  lampPost:(p:Vec3)=>void,finish:Finish,m:Materials) {
  const {stone,paving,lime,trim,bronze,dark,lamp,wood}=m;
  const world=(x:number,y:number,z:number):Vec3=>{const [u,v]=xy(x,z);return [u,y,v];};
  const face=(a:Point,b:Point)=>localFace(...xy(...between(a,b,.5)),Math.atan2(b[1]-a[1],b[0]-a[0]));
  const box=(f:Face,u:number,y:number,v:number,w:number,h:number,d:number,mat:Mat)=>panel(g,f,[w,h,d],[u,y,v],mat);
  const slab=(plan:Plan,from:number,to:number,mat:Mat)=>g.extrude({points:plan.map(p=>xy(...p))},from,to-from,mat);
  const edge=(d:number,y:number)=>bank.map((_,i)=>{
    const [x,z]=offsetPoint(bank,i,d);
    return world(x,y,z);
  });
  const strip=(d:number,y:number,d1:number,y1:number,mat:Mat)=>ribbon(g,edge(d,y),edge(d1,y1),mat);
  strip(0,-1.14,0,top,stone);
  strip(0,top,width,top,paving);
  strip(-.07,top-.217,-.07,top-.056,trim);
  strip(-.07,top-.056,0,top-.056,lime);
  strip(-.069,top,-.069,top+.16,stone);
  strip(-.069,top+.16,.53,top+.16,lime);
  strip(.53,top+.16,.53,top,trim);
  strip(.751,top+.008,.969,top+.008,dark);
  strip(width-.43,top+.009,width-.236,top+.009,trim);
  // Five broad steps down to the original lawn and the street crossing.
  const rise=(top-soil)/6;
  for (const i of seq(6)) {
    const d=width+i*.365,y=top-i*rise;
    strip(d,y,d,y-rise,stone);
    strip(d,y-rise,d+.365,y-rise,lime);
    strip(d+.291,y-rise+.004,d+.334,y-rise+.004,trim);
  }
  strip(width+2.19,soil,width+2.19,-.842,stone);
  for (const i of [0,bank.length-1]) {
    const a=edge(0,top)[i],b=edge(width,top)[i];
    const c:Vec3=[a[0],-.84,a[2]],d:Vec3=[b[0],-.84,b[2]];
    if(!i)ribbon(g,[a,b],[c,d],stone);
    else ribbon(g,[b,a],[d,c],stone);
  }
  for(let i=1;i<bank.length;i++) {
    const a=bank[i-1],b=bank[i],f=face(a,b),span=length(a,b);
    const n=Math.ceil(span/2.031);
    const place=(j:number,y:number)=>{
      const d=.347-.168*y;
      const [x,z]=between(offsetPoint(bank,i-1,d),offsetPoint(bank,i,d),j/n);
      return world(x,top+y,z);
    };
    for(const h of [.341,.514,.69,.87,1.113])
      g.beam(place(0,h),place(n,h),h>1?.055:.023,h>1?wood:dark,h>1?.088:.023,h<=1);
    for(let j=0;j<n;j++) {
      const u=span*(j/n-.5);
      g.beam(place(j,.135),place(j,1.123),.061,dark,.092);
      const [x,y,z]=place(j,.181);
      g.box([.185,.069,.198],[x,y,z],bronze);
      if(j%2===0) {
        g.beam(place(j+.052,.982),place(j+.948,.982),.036,lamp,.039);
        light.lamp(f(u+span/n*.5,top,.37),2.587,.216);
      }
      if(j%3===2) {
        box(f,u,top-.557,-.136,.396,.961,.236,trim);
        for(const h of [.134,.887])box(f,u,top-h,-.132,.474,.082,.327,bronze);
      }
    }
    for (let j=0;j<span/.173;j++)box(f,-span/2+j*.173,top+.013,.861,.031,.012,.221,trim);
    // Keep a clear walk on the garden side of each light.
    const count=Math.floor((span+4.3)/15.86);
    for(const j of seq(count))lampPost(f(span*((j+.5)/count-.5),top,1.324));
  }

  // Splayed stairs descend away from the traffic. Each flight has eleven
  // equal risers. The transverse joints share their z values with the ramp.
  const {x,deck,north,south}=gardenLanding;
  const mid=(north+south)/2;
  const depth=(south-north)/2;
  const r=(deck-top)/33;
  const stair=(t:number,h:number,d:number)=>world(x-1.847-13.18*t,h,mid-10.006*t+d);
  const flat=(a:Vec3,b:Vec3,c:Vec3,d:Vec3,mat:Mat)=>ribbon(g,[a,b],[c,d],mat);
  const col=(t:number,y:number,d:number)=>t<0?world(x,y,mid+d):stair(t,y,d);
  const side=(t:number,e:number,d:number)=>{
    g.beam(col(t,e-.041,d),col(t,e+1.142,d),.072,dark,.097);
    g.beam(col(t,e-.024,d),col(t,e+.091,d),.14,bronze,.197);
    g.beam(col(t,e+.952,d),col(t,e+1.014,d),.129,bronze,.114);
  };
  function tread(t:number,u:number,y:number,y1:number,step:boolean) {
    // Westbound: the southern edge is on the left.
    flat(col(t,y1,depth),col(u,y1,depth),col(t,y1,-depth),col(u,y1,-depth),step?lime:paving);
    if(step){
      flat(col(t,y,depth),col(t,y,-depth),col(t,y1,depth),col(t,y1,-depth),stone);
      const z=THREE.MathUtils.lerp(t,u,.793);
      flat(col(z,y1+.004,depth),col(u,y1+.004,depth),col(z,y1+.004,-depth),col(u,y1+.004,-depth),trim);
    }
    for(const s of [-1,1]) {
      const v=s*depth,d=s*(depth-.113);
      const start=col(t,y1,v),end=col(u,y1,v),bottom=col(t,-.808,v),stop=col(u,-.808,v);
      if(s>0)flat(end,start,stop,bottom,stone);else flat(start,end,bottom,stop,stone);
      for(const h of [.213,.503,.787,1.119])g.beam(col(t,y+h,d),col(u,y1+h,d),h>1?.078:.032,h>1?wood:dark,.057,h>1);
      if(!step) {
        side(t,y,d);
        g.beam(col(t,y+.38,d),col(u,y1+.38,d),.041,lamp,.044);
      } else {
        g.beam(col(t,y-.349,v),col(u,y1-.349,v),.16,trim,.084);
      }
    }
    if(!step)light.lamp(col(t,y,0),3.127,.419);
  }
  tread(-1,0,deck,deck,false);
  for(const i of seq(3)) {
    const start=i*.358;
    for(const j of seq(11)){
      const t=start+j*.284/11,y=deck-(i*11+j)*r;
      tread(t,t+.284/11,y,y-r,true);
      if(j%3===0)for(const s of [-1,1])side(t,y,s*(depth-.113));
    }
    const y=deck-(i+1)*11*r;
    if(i<2)tread(start+.284,start+.358,y,y,false);
    else for(const s of [-1,1])side(1,top,s*(depth-.113));
  }
  // Lap both edges over their supporting surfaces. At the bend the
  // ordinary coping stairs are already three treads below the landing.
  slab([[-1320.237,928.196],[-1313.42,937.368],[-1314.318,941.687],[-1314.318,947.12],
    [-1317.881,947.721],[-1320.078,943.691]],-.815,top+.019,paving);
  // A low garden walk meets the street at its mapped crossing to Union Church.
  slab([[-1445.338,872.815],[-1441.03,874.169],[-1450.572,892.428],[-1453.989,890.846]],-.74,-.594,paving);
  const zebra=face([-1451.4,890.5],[-1455.2,901.85]);
  box(zebra,0,-.646,0,12.287,.134,3.646,trim);
  for(const i of seq(12))box(zebra,-4.391+i*.749,-.578,0,.395,.024,3.58,lime);
  slab([[-1457.548,899.838],[-1450.98,902.167],[-1451.603,903.687],[-1457.885,901.685]],-.792,-.571,paving);
  // Irregular paddles set flush in a warm gravel path through the existing beds.
  const path=new THREE.CatmullRomCurve3([[-1325.38,926.31],[-1324.39,931.68],
    [-1327.519,937.83],[-1324.033,943.91],[-1324.719,949.788],[-1321.272,956.173],
    [-1316.713,963.832]].map(([x,z])=>new THREE.Vector3(x,0,z)));
  const size=Math.ceil(path.getLength()/.838);
  const verge=(i:number,d:number):Point=>{
    const p=path.getPointAt(i/size),v=path.getTangentAt(i/size);
    return [p.x-v.z*d,p.z+v.x*d];
  };
  const vergeAt=(d:number)=>seq(size+1).map(i=>verge(i,d));
  slab([...vergeAt(-1.143),...vergeAt(1.143).reverse()],-.706,-.565,stone);
  const saffron=finish('golden daisy',0xffc218,.036,.724,.233);
  const pink=finish('verbena',0xb34687,.014,.854,.173);
  const centre=finish('seed heads',0x643424,.026,.804,.06);
  for(const i of seq(size)) {
    const p=path.getPointAt((i+.5)/size),v=path.getTangentAt((i+.5)/size);
    const f=localFace(...xy(p.x,p.z),Math.atan2(v.z,v.x));
    const rim:Plan=seq(10).map(j=>{
      const a=j*Math.PI/5;
      return [p.x+v.x*.351*Math.cos(a)-v.z*(.73*Math.sin(a)+.146*Math.cos(i)),
        p.z+v.z*.351*Math.cos(a)+v.x*(.73*Math.sin(a)+.146*Math.cos(i))];
    });
    slab(rim,-.571,-.532,i%4?lime:trim);
    if(i<4||i>size-5||i%13>8)continue;
    const side=(i%13<5?1:-1);
    for(const s of [side,-side]){
      const d=s*(1.781+.147*Math.cos(i*3.74));
      g.add(new THREE.SphereGeometry(.515,8,5).scale(1.12,.72,1),m.leaf,f(0,-.458,d));
      for(const j of seq(5)){
        const u=.302*Math.cos(j*2.4+i),out=d+.283*Math.sin(j*2.4+i);
        const h=.21+.173*Math.cos(i+j*3.2);
        g.beam(f(u*.68,-.332,d),f(u,h,out),.019,m.leaf);
        const bloom=f(u,h,out);
        const yaw=i*.84+j*1.49;
        const turn=new THREE.Quaternion().setFromEuler(new THREE.Euler(.914,yaw,0,'YXZ'));
        const centreAt=new THREE.Vector3(...bloom);
        const shift=(a:number,r:number,y:number):Vec3=>new THREE.Vector3(r*Math.cos(a),y,r*Math.sin(a))
          .applyQuaternion(turn).add(centreAt).toArray();
        g.add(new THREE.SphereGeometry(.053,7,4).scale(1,.578,1),centre,bloom,turn);
        // Two folded facets for each petal, with the centre facing up.
        const vertices:number[]=[];
        for(const k of seq(12)){
          const a=k*Math.PI/6;
          const tip=shift(a,.142,.049),left=shift(a-.289,.074,.024),right=shift(a+.289,.074,.024);
          vertices.push(...bloom,...right,...tip,...bloom,...tip,...left);
        }
        const flower=new THREE.BufferGeometry();
        flower.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
        flower.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(vertices.length*2/3),2));
        flower.computeVertexNormals();
        g.add(flower,s>0?saffron:pink);
      }
    }
  }
}
