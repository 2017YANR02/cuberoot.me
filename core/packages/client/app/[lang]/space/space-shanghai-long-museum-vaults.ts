import * as THREE from 'three';
import { vec, roof, upper, type Axis, type Finish, type Museum, type Opening } from './space-shanghai-long-museum-kit';
import type { Vec3 } from './space-state';

// One continuous wall between doors. A head and a sill can belong to
// different floors. Break at opening edges, not at arbitrary room centres.
export function spine(k:Museum,b:Finish,axis:Axis,s:number,a:number,d:number,width:number,y:number,h:number,voids:Opening[]=[]) {
  if(voids.some(([u,v,y0,y1])=>u<a || v>d || y0<y || y1>h || u>=v || y0>=y1)) throw Error('Check Long Museum wall opening');
  const ticks=[...new Set([a,d,...voids.flatMap(([u,v])=>[u,v])])].sort((p,q)=>p-q);
  for(let i=1;i<ticks.length;i++) {
    const l=ticks[i-1],r=ticks[i];
    let low=y;
    for(const [u,v,bottom,top] of voids) {
      if(r<=u || l>=v)continue;
      if(bottom>low)k.panel(b,axis,l+.001,r-.001,s,width,low,bottom);
      low=top;
    }
    if(low<h)k.panel(b,axis,l+.001,r-.001,s,width,low,h);
  }
}

// Under an umbrella the soffit turns continuously into the shear wall.
// Its convex outer edge, the curved interior and the two cast end faces
// all use the same section. The flat tip extends beyond the tangent.
type Sample = [t:number,h:number,n:number,y:number];
export function spread(distance:number,reach:number,rise:number) {
  const q=1-Math.min(1,Math.max(0,distance/reach));
  return rise*(1-Math.sqrt(1-q*q));
}
function vault(k:Museum,axis:Axis,a:number,d:number,s0:number,s1:number,stem:number,
  voids:Opening[]=[],bottom=0,top=roof) {
  const {g,box,slab,m}=k;
  const tall=top===roof;
  const half=.36, rise=tall?2.78:2.27;
  const clear=top-(tall?.65:.57);
  const spring=clear-rise, face=axis==='u'?1:-1;
  // A narrow reveal separates neighbouring independent cantilevers.
  const lo=a+.021,hi=d-.021,front=s0+.021,back=s1-.021;
  const p=(t:number,h:number,s:number)=>vec(axis,t,h,s);
  const solid=(a:Vec3,b:Vec3,c:Vec3,d:Vec3)=>{
    if (face>0) m.cast.quad(a,b,c,d);
    else m.cast.quad(d,c,b,a);
  };
  const wallAxis=axis==='u'?'v':'u';
  spine(k,m.cast,wallAxis,stem,front,back,half*2,bottom,spring,voids);
  const positions:number[]=[], normals:number[]=[], uv:number[]=[];
  const add=([t,h,n,y]:Sample,s:number)=>{
    positions.push(...p(t,h,s)); normals.push(...p(n,y,0)); uv.push(t,s);
  };
  const cap=([t,h]:Sample,[u,y]:Sample)=>{
    solid(p(t,h,front),p(t,top,front),p(u,top,front),p(u,y,front));
    solid(p(t,h,back),p(u,y,back),p(u,top,back),p(t,top,back));
  };
  for(const side of [-1,1]) {
    const tip=side>0?hi:lo;
    const foot=stem+side*half;
    const reach=Math.min(tall?4.76:4.04,Math.abs(tip-foot)-.145);
    const arc:Sample[]=[];
    for(let i=0;i<=12;i++) {
      const angle=Math.PI*i/24;
      const c=Math.cos(angle),s=Math.sin(angle),mag=Math.hypot(rise*c,reach*s);
      arc.push([foot+side*reach*(1-c),spring+rise*s,side*rise*c/mag,-reach*s/mag]);
    }
    arc.push([tip,clear,0,-1]);
    if(side<0)arc.reverse();
    for(let i=1;i<arc.length;i++) {
      const L=arc[i-1],R=arc[i];
      const A=face>0?L:R,B=face>0?R:L;
      add(A,front);add(B,front);add(B,back);
      add(A,front);add(B,back);add(A,back);
      cap(L,R);
    }
  }
  cap([stem-half,spring,0,0],[stem+half,spring,0,0]);
  solid(p(lo,clear,front),p(lo,clear,back),p(lo,top,back),p(lo,top,front));
  solid(p(hi,clear,back),p(hi,clear,front),p(hi,top,front),p(hi,top,back));
  solid(p(lo,top,front),p(lo,top,back),p(hi,top,back),p(hi,top,front));
  const surface=new THREE.BufferGeometry();
  surface.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  surface.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  surface.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.add(surface,m.cast.material);

  if(!tall)return;
  const [x,z]=axis==='u'?[lo,front]:[front,lo], [u,v]=axis==='u'?[hi,back]:[back,hi];
  // The 2019 orthophoto shows a patchwork of separately planted roofs,
  // with metal edges, a gravel strip and a drain along each wall line.
  slab(m.ash,x+.08,u-.08,z+.08,v-.08,roof+.032,.033);
  for (const [p,q] of [[lo+.317,stem-.128],[stem+.128,hi-.317]]) {
    if(axis==='u')slab(m.grass,p,q,front+.315,back-.315,roof+.144,.117);
    else slab(m.grass,front+.315,back-.315,p,q,roof+.144,.117);
  }
  for(const t of [x+.13,u-.13]) box(m.cast,t-.079,t+.079,z+.06,v-.06,roof+.01,roof+.20);
  for(const s of [z+.13,v-.13]) box(m.cast,x+.212,u-.212,s-.079,s+.079,roof+.01,roof+.20);
  k.panel(m.zinc,wallAxis,front+.26,back-.26,stem,.09,roof+.036,roof+.136);
}

export function museumVaults(k:Museum) {
  const {m,box,slab}=k;
  // Deshaus structural plan. Two longitudinal pairs and two transverse
  // groups let the walls turn at right angles inside the exhibition hall.
  vault(k,'v',0,16.6,0,16.24,8.3,[[9.8,13.7,0,4.44],[9.8,13.7,upper,9.11]]);
  vault(k,'u',0,16.24,16.6,41.5,8.12,[[36.3,39.4,0,3.62],[19.8,23.4,upper,9.214]]);
  vault(k,'v',41.5,56.3,0,16.24,49.4);
  vault(k,'u',16.24,32.48,0,16.6,24.36,[[3.04,6.6,0,4.2],[3.04,6.6,upper,9.18]]);
  vault(k,'v',16.6,33.2,16.24,32.48,24.9);
  vault(k,'v',33.2,49.4,16.24,32.48,41.5,[[27.24,30.82,upper,9.1]]);
  vault(k,'v',0,16.6,32.48,56.84,8.3,[[38.7,42.5,0,4.2],[52.93,56.2,upper,9.20]]);
  vault(k,'u',32.48,48.72,16.6,41.5,40.6,[[27.14,30.8,0,4.6],[17.24,20.48,upper,9.1],[35.37,39.11,upper,9.1]]);
  vault(k,'v',41.5,56.35,40.6,56.84,49.4);
  vault(k,'u',56.84,73.1,0,16.6,64.96,[[4.54,7.64,0,3.34],[10.23,14.27,upper,9.28]]);
  vault(k,'u',56.84,73.1,16.6,33.2,64.96,[[19.34,23.3,0,4.4],[27.24,30.71,upper,9.21]]);
  vault(k,'u',56.84,73.1,33.2,49.4,64.96,[[37.33,41.12,0,4.4],[40.06,44.26,upper,9.17]]);

  // Across the old coal viaduct, two shorter wings stand either side
  // of the open portico under the second-floor terrace.
  vault(k,'v',64.7,77.8,0,16.24,71.3);
  vault(k,'u',0,16.24,77.8,85.7,8.12,[[79.7,82.6,0,3.44]]);
  vault(k,'u',16.24,32.48,71.3,85.7,24.36,[[77.26,80.82,upper,9.12]],upper);
  vault(k,'u',40.6,56.84,71.3,85.7,48.72,[[73.28,76.33,0,3.55],[73.28,76.33,upper,9.12]]);
  vault(k,'u',56.84,73.1,71.3,85.7,64.96,[[74.44,77.56,0,3.55]]);

  // Lower paired umbrellas carry the terrace, restaurant and central
  // passage. The stone wall at v=57.8 carries the entrance inscription.
  vault(k,'v',49.4,65.15,18.26,31.83,57.8,[],0,upper);
  vault(k,'u',16.24,32.48,71.3,85.7,24.36,[[74.64,77.6,0,3.2]],0,upper);
  vault(k,'u',32.48,47.99,77.93,85.7,40.6,[],0,upper);
  vault(k,'v',40.87,56.34,32.48,40.6,49.4,[[34.38,38.86,0,3.54]],0,upper);
  // A sheltered return toward the water opens up into a daylight court.
  slab(m.cast,48.72,56.84,16.6,41.5,upper-.068,.51);
  slab(m.deck,48.72,56.84,16.6,41.5,upper,.069);
  // Walls around this well stop at the underside of the membrane.
  for (const u of [48.72,56.84]) box(m.zinc,u-.05,u+.05,16.6,41.5,12.108,12.28);
  for (const v of [16.6,41.5]) box(m.zinc,48.784,56.78,v-.06,v+.06,12.118,12.25);

  // Narrow skylights are visible between the patches of grass. The
  // individual light bars mechanically bridge the joints over the hall.
  for (const [axis,a,d,s] of [
    ['v',0,16.6,16.24],['v',16.6,41.5,32.48],['u',0,48.72,16.6],
    ['v',16.6,41.5,16.24],['u',0,40.6,41.5],['u',16.24,32.48,33.2],
    ['v',0,16.6,32.48],['v',0,16.6,56.84],['u',56.84,73.1,33.2],
  ] as [Axis,number,number,number][]) {
    k.panel(m.frit,axis,a+.043,d-.043,s,.128,12.22,12.4);
    k.panel(m.glass,axis,a+.09,d-.09,s,.22,12.76,12.84);
    const n=Math.floor((d-a)/2.08);
    for(let i=1;i<n;i++) {
      const t=a+(d-a)*i/n;
      k.panel(m.zinc,axis,t-.022,t+.022,s,.263,12.792,12.91);
    }
  }
}
