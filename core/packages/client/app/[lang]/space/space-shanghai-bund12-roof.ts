import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { eaves, eastBar, nave, run, span, westBar } from './space-shanghai-bund12-court';
import { floor, series, sides, type Kit, type Mat } from './space-shanghai-bund12-kit';

// The two large end pairs and the inner rows surround the 120 × 33 ft
// skylight. Its ridge is 13.2 m above the public floor, not above sea level.
const rise=floor+13.2-eaves;
const pieces=24;
const bay=run/8;
function point(x:number,t:number,offset=0):Vec3 {
  return [x,eaves+(rise+offset)*Math.sin(t),nave+(span+offset)*Math.cos(t)];
}

function rib(k:Kit,x:number,m:Mat,inner:number,outer:number,width:number) {
  const arc=(j:number,d:number)=>new THREE.Vector2(-(span+d)*Math.cos(j*Math.PI/pieces),(rise+d)*Math.sin(j*Math.PI/pieces));
  const shape=new THREE.Shape([...series(pieces+1).map(i=>arc(i,inner)),...series(pieces+1).map(i=>arc(pieces-i,outer))]);
  const geo=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false});
  k.g.add(geo.rotateY(Math.PI/2),m,[x-width/2,eaves,nave]);
}

function roofLight(k:Kit) {
  // Transparent central panes, alternating opal side fields, raised brass
  // diagonals and diamond medallions in the outer panes.
  const {m,g}=k, b=k.at();
  const surfaces=new Map<Mat,number[]>();
  const face=(mat:Mat,a:Vec3,b:Vec3,c:Vec3,d:Vec3) => {
    const arr=surfaces.get(mat)??[];
    // The lining is seen from below the barrel vault.
    arr.push(...a,...c,...b,...a,...d,...c);
    surfaces.set(mat,arr);
  };
  for(const i of series(16)) {
    const x=(i-8)*bay;
    for(let j=0;j<pieces;j++) {
      const start=j*Math.PI/pieces,end=(j+1)*Math.PI/pieces;
      const left=point(x,start),right=point(x+bay,start),upper=point(x+bay,end),other=point(x,end);
      const frosted=(j<3||j>=pieces-3||i===0||i===15);
      face(frosted?m.frost:m.glass,left,right,upper,other);
      const crossing=(i+j)%2===0;
      const lo=crossing?x:x+bay,hi=crossing?x+bay:x;
      face(m.edge,point(lo-.031,start,-.032),point(lo+.031,start,-.032),point(hi+.031,end,-.032),point(hi-.031,end,-.032));
      if(frosted) {
        const a=(end+start)/2, u=x+bay/2;
        face(m.ochre,point(u-.273,a,-.06),point(u,a-.041,-.06),point(u+.273,a,-.06),point(u,a+.041,-.06));
        face(m.deep,point(u-.136,a,-.078),point(u,a-.02,-.078),point(u+.136,a,-.078),point(u,a+.02,-.078));
      }
    }
  }
  for(const [mat,coords] of surfaces) {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(coords.length*2/3),2));
    geo.computeVertexNormals();
    g.add(geo,mat);
  }
  for (let i=0;i<=16;i++) {
    const x=(i-8)*bay;
    const truss=i%4===0;
    rib(k,x,truss?m.ivory:m.bronze,truss?-.231:-.099,.072,truss?.267:.071);
    if(truss)rib(k,x,m.edge,-.259,-.194,.091);
  }
  for (let j=1;j<pieces;j++) {
    const t=j*Math.PI/pieces;
    const size=j%4===0?.091:.051;
    const [,y,z]=point(0,t,-.047);
    b.add(j%4===0?m.bronze:m.edge,new THREE.BoxGeometry(2*run,size,size*.73).rotateX(t),0,y,z);
  }
  for(const z of [westBar,eastBar]){
    b.box(m.ivory,0,9.223,z,2*run+.09,.261,.428);
    b.box(m.edge,0,9.091,z,2*run+.11,.048,.471);
    b.box(m.ash,0,8.986,z,2*run+.03,.164,.382);
    b.box(m.ivory,0,8.882,z,2*run+.09,.062,.436);
    b.box(m.plaster,0,8.717,z,2*run+.072,.298,.366);
    for(let i=-55;i<=55;i++) b.box(m.ochre,i*.326,8.781,z,.154,.091,.409);
  }
}

function endLight(k:Kit,sign:number) {
  const {m}=k;
  const b=k.at(sign*run, nave, -sign*Math.PI/2);
  const glass=new THREE.CircleGeometry(1,pieces,0,Math.PI);
  b.add(m.glass,glass.scale(span,rise,1),0,eaves,.003);
  for(let j=1;j<12;j++){
    const a=Math.PI*j/12;
    b.beam(m.bronze,[0,eaves,0],[Math.cos(a)*span,eaves+Math.sin(a)*rise,0],.056,.08);
  }
  for(const ratio of [.33,.66]) {
    const geo=new THREE.RingGeometry(ratio-.009,ratio,pieces,1,0,Math.PI);
    b.add(m.edge,geo.scale(span,rise,1),0,eaves,.046);
  }
  b.add(m.frost,new THREE.CircleGeometry(.639,16,0,Math.PI),0,eaves,.062);
  b.add(m.edge,new THREE.RingGeometry(.631,.726,16,1,0,Math.PI),0,eaves,.082);
  b.box(m.ivory,0,9.219,.007,span*2+.292,.366,.523);
  b.box(m.deep,0,9.037,.006,span*2+.315,.065,.537);
  b.box(m.ivory,0,8.879,.007,span*2+.309,.255,.597);
  b.box(m.ash,0,8.657,0,span*2+.267,.192,.553);
  for(let i=-14;i<=14;i++)b.box(m.ochre,i*.345,8.851,.306,.175,.13,.033);
}

function coffers(k:Kit) {
  const {m}=k, b=k.at();
  // Limit the grid to the two side aisles, leaving the segmented
  // glass entirely clear. Four returns follow the sides of the drum.
  const field=(x:number,z:number,w:number,h:number,nx:number,nz:number)=>{
    const step=w/nx, deep=h/nz;
    for(let j=0;j<=nz;j++) {
      b.box(m.ivory,x,8.892,z+h/2-j*deep,w+.091,.249,.16);
      b.box(m.ochre,x,8.791,z+h/2-j*deep,w+.087,.071,.196);
    }
    for(let i=0;i<=nx;i++) {
      const u=x-w/2+i*step;
      b.box(m.ivory,u,8.891,z,.151,.251,h+.127);
      b.box(m.ochre,u,8.791,z,.194,.068,h+.092);
    }
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const u=x-w/2+(i+.5)*step,d=z+h/2-(j+.5)*deep;
      // The ceiling itself is one continuous solid. Only the lower
      // reveal and shadow lines need geometry inside each recess.
      b.box(m.ash,u,9.004,d,step-.163,.032,deep-.163);
      b.box(m.ivory,u,8.972,d,step-.401,.041,deep-.413);
      b.box(m.cream,u,8.937,d,step-.571,.041,deep-.581);
      b.add(m.ochre,new THREE.CylinderGeometry(.175,.155,.038,8,1,true),u,8.899,d);
      b.add(m.ivory,new THREE.CircleGeometry(.155,8).rotateX(Math.PI/2),u,8.88,d);
    }
  };
  field(0,-35.959,43.212,5.168,18,2);
  field(0,-21.587,36.036,2.192,15,1);
  for(const sign of sides) {
    field(sign*15.089,-14.643,13.635,11.107,6,5);
    field(sign*20.418,nave,3.496,9.71,2,4);
  }
}

export function glassVault(k:Kit) {
  roofLight(k);
  for(const sign of sides)endLight(k,sign);
  coffers(k);
}
