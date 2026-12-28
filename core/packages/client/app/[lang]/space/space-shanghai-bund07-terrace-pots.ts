import * as THREE from 'three';
import { ribbon, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Surface, Terrace } from './space-shanghai-bund07-terrace-kit';

const foot:Point[]=[[.63,0],[.65,.045],[.634,.083],[.746,.166],[.912,.811],
  [.951,.816],[.953,.867],[.98,.882],[1,.934],[.988,.979],[.958,1],[.869,.986],[.836,.947],[.81,.861]];
const tall:Point[]=[[.661,0],[.684,.041],[.68,.094],[.751,.222],[.899,.615],
  [.961,.843],[.958,.93],[.989,.952],[1,.979],[.982,1],[.9,.995],[.871,.965],[.857,.9]];
const bowl:Point[]=[[.172,0],[.179,.009],[.181,.03],[.218,.052],[.266,.095],
  [.305,.175],[.322,.237],[.325,.268],[.314,.307],[.326,.32],[.328,.331],
  [.321,.344],[.303,.345],[.293,.334],[.292,.308],[.3,.278]];

function compost(k:Terrace,p:Vec3,r:number,n:number){
  k.g.add(new THREE.CircleGeometry(r,n).rotateX(-Math.PI*.5),k.m.soil,p);
  return p;
}

export function pot(k:Terrace,x:number,z:number,r:number,h:number,mat:Surface):Vec3 {
  const high=h>2.31*r;
  const profile=high?tall:foot;
  k.turn([x,0,z],profile.map(([u,y])=>[u*r,y*h]),mat);
  return compost(k,[x,(high?.922:.903)*h,z],(high?.873:.845)*r,20);
}

// The large southern planter has a white rim and blue ornament. The two
// bands and a scrolling stem follow the actual curved ceramic surface.
export function porcelainBasin(k:Terrace,x:number,z:number):Vec3 {
  const {g,m}=k;
  k.turn([x,0,z],bowl,m.porcelain,40);
  const blue=(a:number,y:number):Vec3=>{
    const j=bowl.findIndex(p=>p[1]>y);
    const [r0,h0]=bowl[j-1],[r1,h1]=bowl[j];
    const r=.0017+r0+(r1-r0)*(y-h0)/(h1-h0);
    return [x+r*Math.cos(a),y,z+r*Math.sin(a)];
  };
  const tau=Math.PI*2;
  for(const [h,w] of [[.063,.006],[.078,.003],[.262,.009],[.279,.003],[.323,.003]]) {
    const edge=(y:number)=>Array.from({length:41},(_,i)=>blue(tau*i/40,y));
    ribbon(g,edge(h-w),edge(h+w),m.cobalt);
  }
  const wave=(y:number)=>Array.from({length:121},(_,i)=>{
    const a=tau*i/120;
    return blue(a,y+.039*Math.sin(a*10));
  });
  ribbon(g,wave(.161),wave(.171),m.cobalt);
  for(let i=0;i<20;i++) {
    const a=tau*i/20,dir=i%2?1:-1;
    const leaf=(s:number)=>Array.from({length:7},(_,j)=>{
      const t=j/6;
      return blue(a+.031+.237*t,.166-dir*(.009+.052*t)+s*(.001+.014*Math.sin(t*Math.PI)));
    });
    ribbon(g,leaf(-1),leaf(1),m.cobalt);
  }
  return compost(k,[x,.289,z],.301,40);
}
