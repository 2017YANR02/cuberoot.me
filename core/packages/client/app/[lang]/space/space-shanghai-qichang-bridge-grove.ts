import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { tree } from './space-shanghai-planting';
import { member, spanDeck } from './space-shanghai-walkway';
import type { Crossing } from './space-shanghai-qichang-bridge-kit';
import { mix } from './space-shanghai-qichang-bridge-kit';
import { stairFrames } from './space-shanghai-qichang-bridge-stairs';
import { origin } from './space-shanghai-qichang-bridge-line';

// The two narrow groups of running bamboo have different heights and
// setbacks. Their light branch cards reuse the resident Shanghai foliage.
export function grove({g,m}:Crossing) {
  const line=stairFrames(true);
  const pos:number[]=[],uv:number[]=[];
  let seed=711085249;
  const next=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const spray=(x:number,y:number,z:number,h:number,w:number,a:number)=>{
    const dx=w*Math.cos(a),dz=w*Math.sin(a);
    const p=(u:number,v:number)=>{
      pos.push(x+dx*u-dz*.43*v,y+h*v,z+dz*u+dx*.43*v);
      uv.push(u<0?.003:.443,v?.004:.993);
    };
    p(-1,0);p(1,0);p(-1,1);p(-1,1);p(1,0);p(1,1);
  };
  for(const sign of [1,-1]){
    const inner:Vec3[]=[],outer:Vec3[]=[];
    for(const index of [0,1,2,8,9,16,22]){
      const {l,r}=line[index];
      const point=(dist:number):Vec3=>{
        const [x,,z]=mix(l,r,.5+sign*dist/2.36);
        return [x,.104,z];
      };
      inner.push(point(1.44));outer.push(point(sign>0?2.86:2.57));
    }
    if(sign>0)spanDeck(g,m.hedge,inner,outer,.273);
    else spanDeck(g,m.hedge,outer,inner,.273);
    for(let j=1;j<inner.length;j++){
      const a=inner[j-1],b=inner[j];
      const span=Math.hypot(a[0]-b[0],a[2]-b[2]);
      const n=Math.ceil(span/.382);
      const edge=(f:number,y:number,d:number):Vec3=>{
        const [x,,z]=mix(mix(a,b,f),mix(outer[j-1],outer[j],f),d);
        return [x,y,z];
      };
      member(g,m.base,edge(0,.085,-.034),edge(1,.085,-.034),.094,.122);
      member(g,m.bark,edge(0,1.22,.24),edge(1,1.22,.24),.043,.048);
      const stayCount=Math.ceil(span/2.8);
      for(let i=0;i<stayCount;i++){
        const u=i/stayCount;
        member(g,m.bark,edge(u,.061,.225),edge(u,1.327,.225),.061,.061);
        member(g,m.bark,edge(u,.127,.77),edge(u,1.203,.24),.045,.045);
      }
      for(let i=0;i<n;i++){
        const f=(i+.12+next()*.76)/n;
        const [x,,z]=edge(f,0,next()*.82+.105);
        const h=2.58+2.07*next(),dx=sign*(next()-.29)*.546,dz=(next()-.5)*.762;
        const r=.016+.013*next();
        const stalk=new THREE.CylinderGeometry(r*.41,r,h,5,1,true);
        const points=stalk.attributes.position;
        for(let v=0;v<points.count;v++){
          const t=points.getY(v)/h+.5;
          points.setX(v,points.getX(v)+t*dx);
          points.setZ(v,points.getZ(v)+t*dz);
        }
        stalk.computeVertexNormals();
        g.add(stalk,m.bamboo,[x,h/2+.095,z]);
        for(let v=0;v<6;v++) {
          const u=.33+.097*v+next()*.09;
          spray(x+u*dx,h*u+.095,z+u*dz,h*(.162+next()*.161),.22+next()*.235,next()*6.283);
        }
      }
    }
  }
  const leaves=new THREE.BufferGeometry();
  leaves.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  leaves.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  leaves.computeVertexNormals();
  g.add(leaves,m.sprays);
  for(const [x,z,h,r] of [[1491.3,778.2,5.6,1.8],[1492.7,765.9,6.36,1.82],[1500.98,768.9,5.31,1.72]]){
    tree(g,[x-origin[0],-.12,z-origin[1]],h,r,m.bark,m.maple);
  }
}
