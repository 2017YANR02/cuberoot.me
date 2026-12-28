import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { localFace, onFace, type Lot, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { reflectivePool, regentGlass } from './space-shanghai-glass';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { axisKit, grade, lift, lower, rim, tau, worldXZ } from './space-shanghai-expo-axis-kit';
import { profile, valleys } from './space-shanghai-expo-axis-sun';

// Open the slab separately between surface streets. A single shared
// cut for each length includes the daylight wells and planted slopes.
export const strips = [[-2,101],[168,304],[350,647],[690,877]] as const;
export const wayThrough = [62,226,461,558,712,821] as const;
export const galleryRuns = [[1,101],[168,304],[350,647],[690,777],[813,877]] as const;
export const rectPlan = (l:number, r:number, n:number, s:number):Plan => [[l,n],[r,n],[r,s],[l,s]];
export const expoAxisCourts: Plan[] = strips.map(([n,s])=>rectPlan(-55.2,55.2,n,s).map(worldXZ));
export const wellPlan=(x:number,z:number,rx:number,rz:number,n=32):Plan =>
  Array.from({length:n},(_,i)=>[x+rx*Math.cos(tau*i/n),z+rz*Math.sin(tau*i/n)]);

// The guard is concentric with each flare, leaving room between the
// edge of the concrete and the outer face of the three-dimensional grid.
export function wells(y:number): Plan[] {
  const t=1-Math.sqrt(1-(y-lower)/(rim-lower));
  return valleys.map(v=>{
    const q=profile(v,t);
    return wellPlan(q.x,q.z,q.rx+2.75,q.rz+2.75);
  });
}

export function publicKit(name:string,lots:Lot,material:MaterialFactory,font:Font) {
  const kit=axisKit(name,lots,material);
  const {g,finish,batch}=kit;
  const m={
    plaza:batch(exteriorFinish(finish('Pale plaza stone',0xc8c1b3,.065,.59,.085),'terrace')),
    tile:batch(exteriorFinish(finish('Travertine courses',0xb9ab99,.12,.42,.152),'cladding')),
    paving:batch(exteriorFinish(finish('Honed sand stone',0xd9cdbc,.074,.53,.184),'square')),
    dark:batch(finish('Basalt nosing',0x4f5355,.18,.48,.09)),
    pearl:batch(exteriorFinish(finish('Pearl soffit',0xdcd9d2,.32,.47,.128),'aluminium')),
    trim:batch(finish('Brushed aluminium',0xb6bdc1,.61,.29,.128)),
    metal:batch(finish('Graphite joints',0x373f46,.49,.34,.044)),
    bronze:batch(finish('Champagne fascia',0xc29d68,.57,.32,.212)),
    timber:batch(exteriorFinish(finish('Iroko seating',0x9d6947,.034,.55,.124),'timber')),
    ink:batch(finish('Shop recesses',0x282831,.08,.73,.046)),
    glass:batch(regentGlass(finish('Clear glass',0xacc8d4,.174,.13,.003))),
    shop:batch(curtain(finish('Retail windows',0x648089,.25,.197,.023),'boutique')),
    table:batch(curtain(finish('Estuary dining',0x607783,.245,.196,.02),'dining')),
    warm:batch(finish('Warm cove',0xffca88,.043,.28,1.52)),
    light:batch(finish('White signage',0xfff3df,.044,.31,1.29)),
    cyan:batch(finish('Blue accents',0x4db9cc,.144,.347,.95)),
    scarlet:batch(finish('Garnet',0xb4473e,.088,.61,.256)),
    gold:batch(finish('Saffron',0xe8a64a,.15,.46,.228)),
    moss:batch(bedding(finish('Garden leaf',0x3d633a,.023,.76,.089))),
    lime:batch(bedding(finish('Bright fern',0x819651,.025,.77,.084))),
    trunk:batch(finish('Palms',0x605240,.027,.82,.061)),
    turf:batch(finish('Planted bank',0x73834a,.013,.86,.063)),
    sea:batch(finish('Aquarium depths',0x164359,.047,.36,.72)),
    water:batch(reflectivePool(finish('Cascade pool',0x4b9196,.164,.22,.09))),
    foam:batch(finish('Water jets',0xb4d7d7,.097,.37,.417)),
  };
  function label(text:string, at:Vec3, yaw:number, w:number, h:number, surface=m.light) {
    const shape=new THREE.ShapeGeometry(font.generateShapes(text,1),2);
    shape.computeBoundingBox();
    const bounds=shape.boundingBox!, size=bounds.getSize(new THREE.Vector3()), c=bounds.getCenter(new THREE.Vector3());
    shape.translate(-c.x,-c.y,0).scale(w/size.x,h/size.y,1);
    const p=shape.getAttribute('position'), ix=shape.index!.array,keep:number[]=[];
    for (let i=0;i<ix.length;i+=3) {
      const a=ix[i],b=ix[i+1],d=ix[i+2], x=p.getX(a), y=p.getY(a);
      const cross=(p.getX(b)-x)*(p.getY(d)-y)-(p.getY(b)-y)*(p.getX(d)-x);
      if (Math.abs(cross)>2e-7) keep.push(a,b,d);
    }
    shape.setIndex(keep);
    onFace(g,localFace(at[0],at[2],yaw),shape.translate(0,at[1],0),surface.material);
  }
  function guard(a:Vec3,b:Vec3,h=1.15) {
    m.glass.quad(lift(a,.115),lift(a,h-.041),lift(b,h-.041),lift(b,.115));
    m.dark.quad(a,lift(a,.137),lift(b,.137),b);
    m.trim.strut(lift(a,h),lift(b,h),.084,4,.064);
  }
  function surround(plan:Plan,y:number) {
    plan.forEach(([x,z],i)=>{
      const [u,v]=plan[(i+1)%plan.length];
      guard([x,y,z],[u,y,v]);
      if (!(i%2)) m.trim.strut([x,y+.11,z],[x,y+1.158,z],.055);
    });
  }
  function plate(plan:Plan,holes:Plan[],y:number,depth:number,part:Members=m.paving,
    seamN?:number,seamS?:number) {
    // A separate soffit keeps the upper surface physically open through
    // the spine. Only one batch owns the edge walls between the two.
    const vectors=(path:Plan)=>path.map(([x,z])=>new THREE.Vector2(x,z));
    const points=plan.concat(...holes);
    const corner=(i:number):Vec3=>[points[i][0],y,points[i][1]];
    for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(vectors(plan),holes.map(vectors))) {
      const p=corner(a),q=corner(b),r=corner(c);
      part.triangle(r,q,p,r[0],r[2],q[0],q[2],p[0],p[2]);
      m.pearl.triangle(lift(p,-depth),lift(q,-depth),lift(r,-depth),p[0],p[2],q[0],q[2],r[0],r[2]);
    }
    for (const path of [plan,...holes]) {
      path.forEach(([x,z],i)=>{
        const [u,v]=path[(i+1)%path.length];
        if (v===z&&(v===seamN||v===seamS)) return;
        const pitch=Math.hypot(x-u,z-v);
        m.tile.quad([x,y-depth,z],[x,y,z],[u,y,v],[u,y-depth,v],0,y-depth,pitch,y);
      });
    }
  }
  return {...kit,m,label,guard,surround,plate};
}
export type Gallery = ReturnType<typeof publicKit>;

export const flightLength=13.06;
export function stairwell(i:number,y:number) {
  const z=wayThrough[i];
  const x=y===grade?4.2:-4.2;
  return rectPlan(x-3.24,x+3.24,z,z+flightLength);
}

export function openings(y:number,n:number,s:number) {
  const contours=wells(y).filter(path=>path[0][1]>n && path[0][1]<s);
  // The three-storey cascade in Zone 3 is separate from Sun Valley 4.
  if (n<519 && s>519) contours.push(wellPlan(0,519,10.1,15.3));
  const stairs=wayThrough.flatMap((z,i)=>z>n&&z+flightLength<s?[stairwell(i,y)]:[]);
  return {contours,holes:[...contours,...stairs]};
}
