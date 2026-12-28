import * as THREE from 'three';
import type { Face, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Gallery } from './space-shanghai-bund-29-gallery-kit';

// Fine, branched seams on the actual dark stone. Coordinates stay within
// the cut panel. The prominent veins split into thinner calcite branches.
export function veins(k:Gallery,f:Face,centre:Vec3,w:number,h:number,seed:number,horizontal=false) {
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  const nx=w/2-.015,ny=h/2-.018;
  const finish=[k.m.quartz,k.m.calcite];
  const data=finish.map(()=>({xyz:[] as number[],uv:[] as number[],index:[] as number[]}));
  let layer=0;
  function trace(a:Point,b:Point,scale:number,branches:boolean,role:number) {
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
    if(len<.074)return;
    const {xyz,uv,index}=data[role];
    const n=Math.max(6,Math.ceil(len/.057)),depth=.0007+.00012*(layer++%7);
    const children:[Point,Point][]=[];
    for(let i=0;i<=n;i++) {
      const t=i/n,off=(.029*Math.sin(7.95*t)+.054*(random()-.5))*Math.sin(t*Math.PI);
      const x=a[0]+t*dx-dy/len*off,y=a[1]+t*dy+dx/len*off;
      const r=scale*(.31+.82*random())*(.121+Math.sin(t*Math.PI)**.51);
      const q=xyz.length/3;
      for(const s of [-1,1]) {
        const u=x-s*r*dy/len,v=y+s*r*dx/len;
        xyz.push(u,v,depth);
        uv.push(u,v);
      }
      if(i)index.push(q-2,q,q-1,q-1,q,q+1);
      if(branches && i>1 && i<n-1 && random()<.238) {
        const t=.235+.32*random(),u=(random()-.5)*.39;
        const ex=x+t*dx-dy*u,ey=y+t*dy+dx*u;
        if(Math.abs(ex)<nx-.05 && Math.abs(ey)<ny-.051)
          children.push([[x,y],[ex,ey]]);
      }
    }
    for(const [p,q] of children)trace(p,q,scale*.43,false,1-role);
  }
  const n=horizontal?13:11;
  for(let i=0;i<n;i++) {
    const x=(horizontal?2*random()-1:2*(i+.13+.75*random())/n-1)*(nx-.119);
    const end=Math.max(-nx+.119,Math.min(nx-.119,x+(random()-.39)*h*(horizontal?.977:.577)));
    trace([x,-ny+.045],[end,ny-.045],(horizontal?.011:.0044)*(.52+random()),true,i%3?0:1);
  }
  for(let i=0;i<10;i++) {
    const x=(2*random()-1)*(nx-.65),y=(2*random()-1)*(ny-.131);
    trace([x-.576,y],[x+.561,y+.07],horizontal?.0024:.0032,true,0);
  }
  for(const [j,{xyz,uv,index}] of data.entries()) {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    if(horizontal)geometry.rotateX(-Math.PI/2);
    k.place(f,geometry,centre,finish[j]);
  }
}
