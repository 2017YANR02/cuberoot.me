import * as THREE from 'three';
import type { Vec3 } from './space-state';
import type { Surface, Terrace } from './space-shanghai-bund07-terrace-kit';

// Batches of folded leaves avoid thousands of small temporary meshes.
export function foliage(k:Terrace) {
  const {m,g}=k;
  const surfaces=new Map<Surface,{xyz:number[],uv:number[]}>();
  const axis=new THREE.Vector3(0,1,0);
  function twig(a:Vec3,b:Vec3,r:number,top=r*.65) {
    const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b);
    const d=to.clone().sub(from);
    const tube=new THREE.CylinderGeometry(top,r,d.length(),r>.009?7:5,1,true);
    g.add(tube,m.bark,from.lerp(to,.5).toArray(),new THREE.Quaternion().setFromUnitVectors(axis,d.normalize()));
    return b;
  }
  function blade(p:Vec3,a:number,span:number,w:number,h:number,bow:number,mat:Surface,stripe=false) {
    const n=stripe?7:3,c=Math.cos(a),s=Math.sin(a);
    const row=(side:number)=>Array.from({length:n+1},(_,i):Vec3=>{
      const t=i/n,curve=Math.sin(Math.PI*t);
      const l=span*(stripe?t*(.49+.51*t):t);
      const breadth=w*(stripe?1-.91*t*t:.061+.982*curve*(1.19-.44*t));
      const offset=breadth*side+.21*w*curve*Math.sin(a*4.2+t*6.28);
      const y=h*t+bow*curve+breadth*(.27*curve*(1-Math.abs(side))+.285*side*Math.sin(a*7.5+t*2.15));
      return [p[0]+l*c-offset*s,p[1]+y,p[2]+l*s+offset*c];
    });
    const strip=(left:Vec3[],right:Vec3[],surface:Surface) => {
      let batch=surfaces.get(surface);
      if(!batch) {
        batch={xyz:[],uv:[]};
        surfaces.set(surface,batch);
      }
      const {xyz,uv}=batch;
      for(let i=1;i<=n;i++) {
        xyz.push(...left[i-1],...right[i-1],...left[i],...left[i],...right[i-1],...right[i]);
        const t=(i-1)/n,u=i/n;
        uv.push(t,0,t,1,u,0,u,0,t,1,u,1);
      }
    };
    const l=row(-1),mid=row(0),r=row(1);
    if(stripe) {
      const l1=row(-.72),r1=row(.72);
      strip(l,l1,m.stripe);
      strip(l1,mid,mat);
      strip(mid,r1,mat);
      strip(r1,r,m.stripe);
    } else {
      strip(l,mid,mat);
      strip(mid,r,mat);
    }
  }
  function flush() {
    for(const [mat,{xyz,uv}] of surfaces) {
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.computeVertexNormals();
      g.add(geo,mat);
    }
    surfaces.clear();
  }
  return {twig,blade,flush};
}
