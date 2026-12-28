import * as THREE from 'three';
import { block, counterclockwise, type Plan, type Point } from './space-shanghai-block';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { reflectivePool } from './space-shanghai-glass';
import { axis, local, perimeter, soffit, wet } from './space-shanghai-w-hotel-kit';
import { magnoliaWestGarden } from './space-shanghai-magnolia-mall-plan';

// The host already owns the continuous deck, the ceiling, the colonnade and
// both terraces. Work in hotel axes, relative to the gallery timber finish.
export const west = 11.575;
export const floorY = wet + .027;
export const ceiling = soffit - .112 - floorY;
export const poolY = 1.563;
export const spaY = 2.675;
export const endFit = 63.21;
export const endPool = 82.19;
export const head = 43.08;
export const both = [-1, 1] as const;
export const rect = (x1:number,z1:number,x2:number,z2:number):Plan =>
  [[x1,z1],[x2,z1],[x2,z2],[x1,z2]];
export const rounded = (w:number,d:number,r:number,n=4):Plan =>
  Array.from({length:4*(n+1)},(_,i):Point=>{
    const q=Math.floor(i/(n+1)),a=(q+(i%(n+1))/n)*Math.PI*.5;
    return [(q===0||q===3?1:-1)*(w*.5-r)+r*Math.cos(a),
      (q<2?1:-1)*(d*.5-r)+r*Math.sin(a)];
  });

export function wellness(site: ReturnType<typeof block>) {
  const { finish, group } = site;
  const s = studio(site);
  const m = {
    ...s.m,
    wall: regentFinish(finish('Indigo silk',0x262338,.04,.64,.181),'linen'),
    carbon: regentFinish(finish('Graphite rubber',0x35363c,.047,.76,.207),'soot'),
    pool: regentFinish(finish('Lagoon mosaic',0x1e98bc,.162,.264,.397),'mosaic'),
    lemon: regentFinish(finish('Citron mosaic',0xf7ca42,.145,.28,.455),'mosaic'),
    towel: regentFinish(finish('Pool linen',0x148ec1,.02,.77,.381),'cloth'),
    tangerine: regentFinish(finish('Amber lightwell',0xff7025,.32,.211,.558),'shade'),
    orange: regentFinish(finish('Vermilion soffit',0xd83617,.328,.204,.34),'solid'),
    blue: regentFinish(finish('Blue opal',0x75baff,.114,.208,.784),'shade'),
    water: reflectivePool(finish('Indoor water',0x19839d,.094,.162,.19)),
  };
  // Keep the shared pool tag for BundWalk. Alpha exposes the tiled bed.
  m.water.transparent=true;
  m.water.depthWrite=false;
  m.water.opacity=.364;
  const [x,,z]=axis(0,0,0),[u,,v]=axis(1,0,0);
  const yaw=Math.atan2(v-z,u-x),c=Math.cos(yaw),sn=Math.sin(yaw);
  const toLocal=([a,b]:Point):Point=>[(a-x)*c+(b-z)*sn,(b-z)*c-(a-x)*sn];
  const garden=magnoliaWestGarden.map(local);
  const glass=perimeter(garden,-.073).map(toLocal);
  const part=glass.slice(30,51);
  // Slice the same piecewise linear curtain as gallery(), including the
  // reverse curve at the whirlpool. No guessed straight outer walls.
  function limit(z:number):Point {
    const i=part.findIndex(p=>p[1]>=z);
    const a=part[i-1],b=part[i];
    return [a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]),z];
  }
  const run=(a:number,b:number):Plan=>[limit(a),...part.filter(([,z])=>z>a&&z<b),limit(b)];
  const plan=(a:number,b:number):Plan=>[[west,a],...run(a,b),[west,b]];
  const spa:Plan=[[west,endPool], ...run(endPool,95.661),[west,95.734]];
  const bar=(material:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,
    tilt=0,roll=0)=>{
    const shape=new THREE.BoxGeometry(w,h,d);
    if(tilt)shape.rotateX(tilt);
    if(roll)shape.rotateZ(roll);
    s.add(material,shape,x,y,z);
  };
  const coin=(material:THREE.Material,x:number,y:number,z:number,r:number,h:number,n=12,b=r)=>
    s.add(material,new THREE.CylinderGeometry(r,b,h,n),x,y,z);
  const wheel=(material:THREE.Material,x:number,y:number,z:number,r:number,w:number,n=12)=>
    s.add(material,new THREE.CylinderGeometry(r,r,w,n).rotateZ(Math.PI*.5),x,y,z);
  const panel=(material:THREE.Material,x:number,y:number,z:number,w:number,h:number,level=false)=>
    s.add(material,new THREE.PlaneGeometry(w,h).rotateX(level?-Math.PI*.5:0),x,y,z);
  const spot=(x:number,z:number,y=ceiling)=>{
    coin(m.piano,x,y-.016,z,.087,.031,10);
    coin(m.wick,x,y-.034,z,.062,.009,10);
  };
  // Keep holes oppositely wound even when ExtrudeGeometry does not need to
  // reverse the outline, otherwise a stairwell can acquire an invisible cap.
  const slab=(mat:THREE.Material,points:Plan,y:number,h:number,holes:Plan[]=[]) =>
    s.slab(mat,counterclockwise(points),y,h,holes.map(h=>counterclockwise(h).slice().reverse()));
  const edge=(mat:THREE.Material,a:Point,b:Point,y:number,h:number,d:number,out=0) =>
    s.span(a,b,w=>bar(mat,0,y+h*.5,out,w,h,d));
  function done() {
    const result=group();
    for (const obj of result.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      const {geometry,material}=obj;
      if(material===m.water)obj.castShadow=false;
      if(material!==m.glass&&material!==m.water) {
        // In the shared finish shader UV0 encodes sky exposure and local bounce.
        const {position:p,normal:n,uv}=geometry.attributes;
        for(let i=0;i<p.count;i++){
          const u=p.getX(i),v=p.getZ(i),y=p.getY(i);
          const upper=v>=endPool&&y>=spaY-.03;
          const rel=y-(upper?spaY:v>=endFit&&v<endPool?poolY:0);
          const sky=Math.min(1,Math.max(0,Math.max((u-19)/20,(v-71)/21)));
          const facing=n.getY(i),lit=Math.min(1,Math.max(0,rel*2.1));
          uv.setXY(i,(.716+.123*lit+.101*sky+.061*facing)*uv.getX(i),
            .091+.076*lit+.092*sky+.044*facing);
        }
      }
      geometry.rotateY(-yaw);
      geometry.translate(x,floorY,z);
    }
    return result;
  }
  return {...s,m,glass,limit,run,plan,spa,bar,coin,wheel,panel,spot,slab,edge,done};
}
export type Wellness=ReturnType<typeof wellness>;
