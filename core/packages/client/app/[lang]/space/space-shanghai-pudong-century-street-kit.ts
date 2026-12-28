import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, counterclockwise, length, offsetPoint, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import { plantMaterial } from './space-shanghai-planting';
import type { Vec3 } from './space-state';

// World XZ in metres, heights relative to the common site datum (-0.65).
// The northern continuation uses the same 135 mm kerb reveal above asphalt.
const origin: Point = [630, 1675];
export const walk = .145;
export const local = ([x, z]: Point): Point => [x-origin[0], z-origin[1]];
export const at = (p: Point, y: number): Vec3 => [p[0]-origin[0], y, p[1]-origin[1]];

export function course(line: Plan) {
  const chain = [0];
  for (let i=1; i<line.length; i++) chain.push(chain[i-1]+length(line[i-1],line[i]));
  const total = chain[chain.length-1];
  function segment(u: number) {
    let i = 1;
    while (i<chain.length-1 && chain[i]<u) i++;
    return i;
  }
  function pos(u: number, d=0): Point {
    const j = segment(u), t = (u-chain[j-1]) / (chain[j]-chain[j-1]);
    return between(offsetPoint(line,j-1,d),offsetPoint(line,j,d),t);
  }
  function yaw(u: number) {
    const j = segment(u), a = line[j-1], b = line[j];
    return Math.atan2(b[1]-a[1],b[0]-a[0]);
  }
  function slice(start: number, end: number, d=0) {
    return [start, ...chain.slice(1,-1).filter(u => u>start+.002 && u<end-.002), end].map(u => pos(u,d));
  }
  function band(start: number, end: number, lo: number, hi: number): Plan {
    return [...slice(start,end,lo),...slice(start,end,hi).reverse()];
  }
  return { line, chain, total, pos, yaw, band, slice };
}

export type Route = ReturnType<typeof course>;
type Paint = THREE.Material;
export function streetKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Century Avenue financial district streets',origin,lots,material);
  const { g, finish } = site;
  const m = {
    flags: exteriorFinish(finish('silver granite paving',0xb3b2a9,.055,.78,.075),'promenade'),
    kerb: finish('flamed kerb and nosing',0xcccabc,.045,.81,.036),
    granite: exteriorFinish(finish('honed edges',0x838681,.035,.84,.042),'square'),
    macadam: finish('crossing substrate',0x414746,.025,.93,.001),
    iron: finish('cast iron',0x343c3d,.47,.54,.024),
    silver: finish('anodised silver',0x959ea0,.56,.32,.046),
    powder: finish('dove white lighting columns',0xd4d7d4,.34,.41,.058),
    light: finish('warm opal lenses',0xffebc6,.05,.38,5.3),
    sign: finish('blue enamel',0x10468e,.25,.45,.092),
    paint: finish('reflective white',0xe0dfcc,.06,.74,.128),
    amber: finish('tactile paving',0xcda960,.035,.88,.055),
    ridges: finish('tactile ribs',0xe3c37b,.03,.85,.07),
    screen: architecturalGlass(finish('shelter screens',0x99b6b9,.136,.211,.004)),
    timber: exteriorFinish(finish('oiled bench slats',0x956749,.06,.56,.081),'timber'),
    bark: exteriorFinish(finish('trunks and root flare',0x635746,.02,.93,.018),'dash'),
    crown: plantMaterial(finish('street plane sprays',0xe0edcf,0,.85,.018)),
    evergreen: plantMaterial(finish('camphor sprays',0xaccdba,0,.83,.018)),
    fan: plantMaterial(finish('ginkgo sprays',0xf3f6ae,0,.83,.02)),
    privet: bedding(finish('clipped privet',0x426938,.015,.91,.033)),
    lime: bedding(finish('new growth',0x82a14b,.02,.89,.048)),
    scarlet: bedding(finish('scarlet bedding',0xcf483f,.02,.78,.115)),
    blush: bedding(finish('coral bedding',0xf69983,.02,.82,.097)),
  };

  // Only exposed faces. Thin inlays, tree grilles and kerb cuts share
  // position and UV conventions with the large, contiguous walking surfaces.
  const batches = new Map<Paint,{ xyz:number[]; uv:number[] }>();
  function tri(a: Vec3, b: Vec3, c: Vec3, paint: Paint) {
    let out = batches.get(paint);
    if (!out) { out={xyz:[],uv:[]}; batches.set(paint,out); }
    out.xyz.push(...a,...b,...c);
    out.uv.push(a[0],a[2]-a[1],b[0],b[2]-b[1],c[0],c[2]-c[1]);
  }
  function top(loop: Plan, y: number, paint: Paint) {
    const p = loop.map(([x,z]) => new THREE.Vector2(x,z));
    const points = loop.map(v => at(v,y));
    for (const [a,b,c] of THREE.ShapeUtils.triangulateShape(p,[])) {
      tri(points[a],points[c],points[b],paint);
    }
  }
  function rim(edge: Plan, bottom: number, high: number, paint: Paint, closed=false) {
    for (let i=0; i<edge.length-(closed?0:1); i++) {
      const a=edge[i], b=edge[(i+1)%edge.length];
      tri(at(a,bottom),at(a,high),at(b,bottom),paint);
      tri(at(b,bottom),at(a,high),at(b,high),paint);
    }
  }
  function slab(loop: Plan, base: number, high: number, paint: Paint, side=paint) {
    top(loop,high,paint);
    rim(counterclockwise(loop),base,high,side,true);
  }
  function pave(loop: Plan, y=walk) {
    slab(loop,-.368,y,m.flags,m.granite);
  }
  function run(r: Route, start: number, end: number, lo: number, hi: number, y: number, paint: Paint) {
    const a=r.slice(start,end,lo), b=r.slice(start,end,hi);
    for (let j=1; j<a.length; j++) {
      tri(at(a[j-1],y),at(b[j-1],y),at(a[j],y),paint);
      tri(at(a[j],y),at(b[j-1],y),at(b[j],y),paint);
    }
  }
  function kerb(r: Route, a: number, b: number, edge: number, inside: number, y=walk) {
    edge += .011*inside;
    const width = .194*inside;
    slab(r.band(a,b,edge,edge+width),y-.029,y+.015,m.kerb);
    const pieces=Math.max(1,Math.round((b-a)/1.21));
    for (let j=1; j<pieces; j++) {
      const t=a+(b-a)*j/pieces;
      run(r,t-.006,t+.006,Math.min(edge,edge+width),Math.max(edge,edge+width),y+.0165,m.granite);
    }
  }
  function guide(r: Route, a: number, b: number, centre: number, y=walk) {
    run(r,a,b,centre-.164,centre+.164,y+.006,m.amber);
    for (const k of [-.112,-.037,.037,.112]) {
      run(r,a,b,centre+k-.014,centre+k+.014,y+.011,m.ridges);
    }
    const n=Math.max(1,Math.round((b-a)/.6));
    for(let i=1;i<n;i++) {
      const s=a+(b-a)*i/n;
      run(r,s-.005,s+.005,centre-.164,centre+.164,y+.0125,m.granite);
    }
  }
  function warning(p: Point, angle: number, width=2.34, y=walk) {
    const c=Math.cos(angle),s=Math.sin(angle);
    const t=course([[p[0]-c*width/2,p[1]-s*width/2],[p[0]+c*width/2,p[1]+s*width/2]]);
    run(t,0,width,-.205,.205,y+.007,m.amber);
    const n=Math.round(width/.102);
    for(let j=0;j<n;j++) for(const k of [-.119,0,.119]) {
      const u=width*(j+.5)/n;
      run(t,u-.023,u+.023,k-.023,k+.023,y+.012,m.ridges);
    }
  }
  // Recess the actual edge of the walking polygon at every tactile landing.
  // The wings taper to the road. Nothing rises above the existing paint.
  function frontage(r: Route, start: number, end: number, edge: number, side: number, cuts: number[]=[]) {
    const points: Plan=[];
    let prev=start;
    for (const u of cuts) {
      const a=u-2.74, b=u+2.74;
      const front=[a,u-2.02,u+2.02,b].map(t=>r.pos(t,edge));
      const back=[u-2.02,u+2.02].map(t=>r.pos(t,edge+1.54*side));
      const [v,w]=back.map(p=>at(p,walk));
      const lip=front.map((p,i)=>at(p,i===0||i===3?walk:.035));
      const face=(x:Vec3,y:Vec3,z:Vec3)=>side>0?tri(x,y,z,m.flags):tri(x,z,y,m.flags);
      face(lip[0],v,lip[1]); face(lip[1],v,lip[2]);
      face(lip[2],v,w); face(lip[2],w,lip[3]);
      for(let j=0;j<3;j++) {
        face(at(front[j],-.368),lip[j],at(front[j+1],-.368));
        face(at(front[j+1],-.368),lip[j],lip[j+1]);
      }
      points.push(...r.slice(prev,a,edge),...back);
      if(a-prev>.54) kerb(r,prev+.026,a-.046,edge,side);
      warning(r.pos(u,edge+1.862*side),r.yaw(u),3.39);
      prev=b;
    }
    points.push(...r.slice(prev,end,edge));
    if(end-prev>.54) kerb(r,prev+.046,end-.026,edge,side);
    return points;
  }
  function finishGroup() {
    for (const [paint,{xyz,uv}] of batches) {
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geometry.computeVertexNormals();
      g.add(geometry,paint);
    }
    return site.group();
  }
  return { g, m, font, top, rim, slab, run, kerb, guide, warning, pave, frontage, finishGroup };
}
export type Street = ReturnType<typeof streetKit>;
