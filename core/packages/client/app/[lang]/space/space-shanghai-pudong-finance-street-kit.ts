import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, between, length, offsetPoint, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { civicFinishes } from './space-shanghai-civic-materials';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { shanghaiStreetMaterial } from './space-shanghai-streets';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Survey stations increase towards the south on the through streets, and
// east on Dongcheng and Yinzhou. Positive offsets are on the right. The OSM
// kinks are retained, including where the tunnel tracks diverge on the ring.
export type Road = ReturnType<typeof axis>;
export type Direction = 1 | -1;
export type Stop = [station: number, halfWidth: number];
export const pavement = .145, kerb = .16, flush = .019;
export const sides = [-1,1] as const;
export const along = ([x,z]: Point, heading: number, u: number, d = 0): Point =>
  [x+u*Math.cos(heading)-d*Math.sin(heading),z+u*Math.sin(heading)+d*Math.cos(heading)];
export const heading = (a: Point,b: Point) => Math.atan2(b[1]-a[1],b[0]-a[0]);

function axis(path: Plan,flow:number) {
  const knots=[0];
  for(let i=1;i<path.length;i++)knots.push(knots[i-1]+length(path[i-1],path[i]));
  const normals=path.map((p,i)=>{const q=offsetPoint(path,i,1);return [q[0]-p[0],q[1]-p[1]];});
  function segment(s:number) {
    let i=1;
    while(i<knots.length-1 && s>knots[i])i++;
    return i;
  }
  function at(s:number,d=0):Point {
    const i=segment(s),t=(s-knots[i-1])/(knots[i]-knots[i-1]);
    const p=between(path[i-1],path[i],t),a=normals[i-1],b=normals[i];
    return [p[0]+d*(a[0]+t*(b[0]-a[0])),p[1]+d*(a[1]+t*(b[1]-a[1]))];
  }
  const angle=(s:number)=>{const i=segment(s);return heading(path[i-1],path[i]);};
  const split=(a:number,b:number,extra:number[]=[])=>{
    const station=[a,...knots,...extra,b].filter(s=>s>=a && s<=b).sort((u,v)=>u-v);
    return station.filter((s,i)=>!i || s-station[i-1]>.001);
  };
  return {at,angle,split,knots,flow};
}

export function district(roads:ShanghaiRoad[]) {
  const map=new Map(roads.map(r=>[r.id,r]));
  function road(...ids:number[]) {
    const path:Plan=[];
    let flow:number | undefined;
    for(const id of ids) {
      const segment=map.get(Math.abs(id));
      if(!segment)throw Error('Missing Lujiazui street '+Math.abs(id));
      const {points,oneway}=segment;
      const direction=Math.sign(id)*(oneway??0);
      if(flow!==undefined && flow!==direction)throw Error('Mixed traffic directions on '+id);
      flow=direction;
      const pts=id>0?points:points.slice().reverse();
      if(path.length && length(path[path.length-1],pts[0])>.01)throw Error('Disconnected street '+id);
      path.push(...pts.slice(path.length?1:0));
    }
    return axis(path,flow??0);
  }
  return {
    ring:road(-166332793,-1298040499,-666886088), park:road(1298335697,40784465),
    yincheng:road(1108464058,1152808618,1192341088), link:road(965047370),
    dong:road(-1192341085,-10210595), jin:road(965047388,1192341086,40784652),
    upper:road(47283778), lower:road(47283779),
    pudong:road(1152808620,135838725), east:road(-1192417716,-49233711),
    huaxia:road(-965047386), eastDong:road(-135838741),
  };
}

export function streets(name:string,anchor:Point,lots:Lot,material:MaterialFactory,font:Font,roads:ShanghaiRoad[]) {
  const site=block(name,anchor,lots,material);
  const {g,finish}=site, surface=civicFinishes(finish);
  const civic={...site,surface,font};
  const batches=new Map<THREE.Material,Members>();
  function batch(paint:THREE.Material) {
    if(!batches.has(paint))batches.set(paint,new Members(g,paint));
    return batches.get(paint)!;
  }
  const bed=(role:string,colour:number)=>batch(bedding(finish(role,colour,.02,.897,.081)));
  const road=shanghaiStreetMaterial(material,false,true);
  road.name=name+' crossing aprons';
  road.userData.spaceShaderKey='pudong-bund-street-false-true';
  const m={
    flags:batch(exteriorFinish(finish('Band course',0xa6a699,.048,.79,.069),'terrace')),
    paving:batch(exteriorFinish(finish('Flamed granite',0xb3b2a9,.055,.78,.075),'promenade')),
    kerb:batch(exteriorFinish(finish('Pale kerbs',0xcac9c2,.033,.76,.107),'cladding')),
    seam:batch(exteriorFinish(finish('Flanks and drains',0x727778,.074,.807,.067),'cladding')),
    asphalt:batch(road),
    white:batch(finish('Cold applied paint',0xe0dfcc,.021,.81,.129)),
    yellow:batch(finish('Amber paint',0xcda960,.018,.83,.139)),
    frame:batch(surface('silver-grey-metal')), dark:batch(surface('charcoal')), led:batch(surface('warm-led')),
    silver:batch(finish('Stainless steel',0xc6c9c5,.55,.389,.15)),
    wood:batch(surface('dark-teak')), blue:batch(finish('Street enamel',0x10589b,.12,.466,.35)),
    ink:batch(finish('Reflective film',0xf3f3ed,.14,.446,.644)),
    bark:batch(exteriorFinish(finish('Mottled bark',0x6c5e4d,.008,.967,.047),'dash')),
    camphor:batch(surface('camphor-leaves')), maple:batch(surface('maple-leaves')),
    privet:batch(surface('privet-leaves')),
    soil:bed('Planting soil',0x524a36), grass:bed('Perennial verge',0x637843),
    shrub:bed('Hedge shade',0x365636),
    bloom:bed('Begonia',0xc34356), gold:bed('Coreopsis',0xfabc4a),
  };
  for(const b of [m.kerb,m.seam,m.bloom,m.gold,m.dark,m.wood,m.frame,m.silver,m.bark,m.ink])b.material.side=THREE.DoubleSide;
  const p=([x,z]:Point,y:number):Vec3=>[x-anchor[0],y,z-anchor[1]];
  const box=(b:Members,point:Point,a:number,y:number,w:number,h:number,d:number)=>{
    const base=(u:number,v:number,H:number)=>p(along(point,a,u*w*.5,v*d*.5),y+H*h*.5);
    const A=base(-1,-1,-1),B=base(1,-1,-1),C=base(1,1,-1),D=base(-1,1,-1);
    const E=base(-1,-1,1),F=base(1,-1,1),G=base(1,1,1),H=base(-1,1,1);
    b.quad(A,B,C,D); b.quad(E,H,G,F);
    b.quad(A,E,F,B); b.quad(B,F,G,C); b.quad(C,G,H,D); b.quad(D,H,E,A);
  };
  function triangle(b:Members,a:Vec3,c:Vec3,d:Vec3) {
    const det=(c[2]-a[2])*(d[0]-a[0])-(d[2]-a[2])*(c[0]-a[0]);
    if(Math.abs(det)<1e-7)return;
    if(det>0)b.triangle(a,c,d);else b.triangle(a,d,c);
  }
  function top(b:Members,a:Point,c:Point,d:Point,e:Point,y:number,y1=y) {
    triangle(b,p(a,y),p(c,y),p(d,y1));triangle(b,p(a,y),p(d,y1),p(e,y1));
  }
  function flat(b:Members,a:Point,c:Point,w:number,h:number){
    const angle=heading(a,c), r=w*.5;
    top(b,along(a,angle,0,-r),along(a,angle,0,r),along(c,angle,0,r),along(c,angle,0,-r),h);
  }
  function face(b:Members,u:Point,v:Point,low:number,hi:number,low1=low,hi1=hi) {
    b.quad(p(u,low),p(u,hi),p(v,hi1),p(v,low1));
  }
  // Loft across a two-tier granite lip or a tree pit, omitting the buried
  // underside. Side faces take their winding from the survey ring.
  function slab(b:Members,plan:Plan,bottom:number,h:number) {
    const ring=plan.map(q=>new THREE.Vector2(...q));
    const cw=THREE.ShapeUtils.isClockWise(ring);
    for(const [i,j,l] of THREE.ShapeUtils.triangulateShape(ring,[]))triangle(b,p(plan[i],h),p(plan[j],h),p(plan[l],h));
    for(let i=0;i<plan.length;i++){
      const a=plan[i],c=plan[(i+1)%plan.length];
      face(b,cw?c:a,cw?a:c,bottom,h);
    }
  }
  const group=()=>{
    for(const b of batches.values())b.flush();
    const root=site.group();
    for(const child of root.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      if([m.asphalt,m.white,m.yellow].some(r=>r.material===child.material))child.castShadow=false;
    }
    return root;
  };
  return {civic,g,m,p,font,box,triangle,top,flat,face,slab,group,...district(roads)};
}

export type Streets = ReturnType<typeof streets>;
