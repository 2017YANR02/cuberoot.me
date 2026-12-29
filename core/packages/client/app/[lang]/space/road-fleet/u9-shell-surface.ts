import type * as THREE from 'three';
import { bead, samples, skin } from '../cybercab/shell-surface';
import type { XYZ } from './kit';
import { lid, mix, noseLip } from './u9-shell-profile';

export const up:XYZ=[0,1,0];
export const out:XYZ=[1,0,0];
export const down:XYZ=[0,-1,0];
export const steps=(n:number)=>samples(0,1,n);
export type Surface=(u:number,t:number)=>XYZ;
export type Curve=(t:number)=>XYZ;
export const between=(a:XYZ,b:XYZ,t:number):XYZ=>
  [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
export const offset=([x,y,z]:XYZ,dx:number,dy=0,dz=0):XYZ=>[x+dx,y+dy,z+dz];

// The return beside the headlamp belongs to the wing. Sample its free edge
// at the exact heights of both fascia panels, including the grille break.
export function noseCorner(ride:boolean) {
  const bottom=.165, breakY=.362, top=noseLip(.948);
  const lower=ride?5:12, upper=ride?4:9;
  const split=(breakY-bottom)/(top-bottom);
  return {bottom,breakY,lower,upper,rows:[...steps(lower).map(t=>split*t),
    ...steps(upper).slice(1).map(t=>mix(split,1,t))]};
}

export const valanceHeight=(u:number)=>.01+.031*u+.016*Math.sin(Math.PI*u);

// Ease the highlight around the outer corner of the C-shaped lens. Use
// the same tangent on both detachable panels and at the bonnet's tip.
export function rollNose(geometry:THREE.BufferGeometry,edge:'fascia'|'wing'|'bonnet') {
  const {position,normal,uv}=geometry.attributes;
  for (let i=0;i<position.count;i++) {
    if ((edge==='wing'&&uv.getX(i)!==1)||(edge==='bonnet'&&uv.getY(i)!==0)) continue;
    const x=position.getX(i), y=position.getY(i);
    const r=Math.abs(x)/.948;
    const t=Math.max(0,Math.min(1,(Math.abs(x)-.836)/.112));
    const crest=edge==='bonnet'||(edge==='fascia'&&Math.abs(y-noseLip(x))<1e-5);
    if (!t&&!crest) continue;
    const blend=t*t*(3-2*t);
    const h=Math.max(0,1-(noseLip(.948)-y)/.095);
    const brow=crest&&Math.abs(x)>.378;
    const turn=Math.min(1,Math.max(0,(Math.abs(x)-.378)/.144));
    const across=brow?Math.sign(x)*r*r*.55:normal.getX(i);
    const up=brow?.32+.40*turn:normal.getY(i);
    const forward=brow?-.94+.27*turn:normal.getZ(i);
    const dx=mix(across,Math.sign(x)*.71,blend);
    const dy=mix(up,.15*(y-.4)+.7*h*h,blend);
    const dz=mix(forward,-.5+.26*h*h,blend);
    const scale=1/Math.hypot(dx,dy,dz);
    normal.setXYZ(i,dx*scale,dy*scale,dz*scale);
  }
}

// The bonnet and fenders detach independently. Give the two boundaries
// the same rolling normal without welding them together or smoothing the
// intentional creases at the air ducts and the edge of the doors.
export function rollShoulder(geometry:THREE.BufferGeometry,front:boolean,wing:boolean) {
  const {position,normal,uv}=geometry.attributes;
  const start=lid(front,1,0)[2], length=lid(front,1,1)[2]-start;
  for (let i=0;i<position.count;i++) {
    if ((wing?uv.getY(i):uv.getX(i))!==1) continue;
    const t=(position.getZ(i)-start)/length;
    const a=lid(front,1,t-.001), b=lid(front,1,t+.001);
    const dz=(a[0]-b[0]+1.04*(a[1]-b[1]))/(.002*length);
    const scale=1/Math.hypot(1,1.04,dz);
    normal.setXYZ(i,Math.sign(position.getX(i))*scale,1.04*scale,dz*scale);
  }
}

// At hub height the circular grid turns vertical. Its triangles become too
// narrow to estimate the paint normal reliably on either side of the join.
export function rollArch(geometry:THREE.BufferGeometry,flare:(z:number,y:number)=>XYZ,edgeOnly=false) {
  const {position,normal,uv}=geometry.attributes;
  const d=.0001;
  for (let i=0;i<position.count;i++) {
    if (uv.getY(i)===1 || (edgeOnly&&uv.getX(i)!==0)) continue;
    const y=position.getY(i),z=position.getZ(i);
    const dy=flare(z,y-d)[0]-flare(z,y+d)[0];
    const dz=flare(z-d,y)[0]-flare(z+d,y)[0];
    const scale=1/Math.hypot(2*d,dy,dz);
    normal.setXYZ(i,Math.sign(position.getX(i))*2*d*scale,dy*scale,dz*scale);
  }
}

// Build both hands with positive transforms so rigid leaves can be merged.
// Explicit station lists keep gaps, edges and rolling highlights in register.
export function tooling(parent:THREE.Group,side:number) {
  const place=([x,y,z]:XYZ):XYZ=>[side*x,y,z];
  const patch=(material:THREE.Material,dir:XYZ,
    cols:number|number[],rows:number|number[],surface:Surface)=>{
    const u=typeof cols==='number'?steps(cols):cols, v=typeof rows==='number'?steps(rows):rows;
    skin(parent,material,v.map(t=>u.map(s=>place(surface(s,t)))),place(dir));
    return (parent.children[parent.children.length-1] as THREE.Mesh).geometry;
  };
  const strip=(material:THREE.Material,dir:XYZ,rows:number|number[],a:Curve,b:Curve)=>
    patch(material,dir,1,rows,(u,t)=>u===0?a(t):b(t));
  const rail=(material:THREE.Material,n:number,curve:Curve,r:number,sides=6)=>
    bead(parent,material,steps(n).map(t=>place(curve(t))),r,sides);
  return {patch,strip,rail};
}
