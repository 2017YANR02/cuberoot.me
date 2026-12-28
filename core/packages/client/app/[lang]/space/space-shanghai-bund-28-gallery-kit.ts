import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { block, counterclockwise, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { bakePeaceInterior, peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import type { Source } from './space-bund-regent-interiors-light';
import type { Vec3 } from './space-state';

export const pi = Math.PI;
export const pair = [-1,1] as const;
export const planOrigin: Point = [-4.53,-4.5495]; // from Glen Line, mid-way between the two NE lights
export const deck = 21.16;
export const halfX = 3.45, halfZ = 3.815, cornice = 3.386;
export const eastWall = -3.75, westWall = -5.61, galleryX = (eastWall+westWall)*.5;
export const start = -3.714, threshold = 8.831, end = 11.706;
export const doorOffset = 2.246, doorRadius = .566;
export type Gallery = ReturnType<typeof galleryKit>;
export type Frame = ReturnType<Gallery['frame']>;
export type Mat = THREE.Material;
export const sequence = (n:number,a:number,b:number) => Array.from({length:n},(_,i)=>a+(b-a)*i/(n-1));
export const rectangle = (x:number,y:number,w:number,h:number):Plan =>
  [[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]];

// All parts are authored at the walking datum for the shared interior bake.
// The last translation puts that datum 43 mm above Glen Line's sixth floor.
export function galleryKit(lots:Lot, material:MaterialFactory) {
  const site = block('Glen Line east gallery',[-1281.8+planOrigin[0],1177.45+planOrigin[1]],lots,material);
  const paint = (name:string,role:PeaceInteriorRole,color:number,metal=.032,rough=.56,night=.075) =>
    peaceInteriorFinish(site.finish(name,color,metal,rough,night),role);
  const m = {
    ivory: paint('ceiling plaster','plaster',0xfaf5e9),
    plaster: paint('lime plaster','plaster',0xebdecc),
    marble: paint('ivory mosaic','marble',0xf1dabc,.045,.35),
    black: paint('ebony mosaic','nero',0x2c2425,.065,.309),
    teak: paint('teak panels','walnut',0x714030,.071,.332),
    carving: paint('raised teak','walnut',0x965d3e,.075,.311),
    shade: paint('teak shadows','walnut',0x46271e,.069,.36),
    oak: paint('quartered parquet','walnut',0xc27648,.063,.201),
    parquet: paint('warm parquet','walnut',0xad5832,.065,.211),
    brass: paint('gilt metal','brass',0xc49556,.702,.229),
    bronze: paint('antique bronze','brass',0x79513b,.636,.298),
    lead: paint('dark metal','plaster',0x252529,.436,.289),
    garnet: paint('glazed brick','plaster',0x84322a,.053,.185),
    cloth: paint('upholstery','silk',0xf1dfc9,.019,.67),
    indigo: paint('blue silk','silk',0x1e3959,.029,.565),
    lilac: paint('draped silk','silk',0x8b92ac,.029,.497),
    ochre: paint('ochre velvet','silk',0xb07843,.035,.76),
    carpet: paint('woven rug','carpet',0x34475d,.014,.83),
    amber: paint('amber glass','opal',0xffc035,.052,.28,.27),
    milk: paint('reeded glass','frosted',0xe7dcaf,.033,.34,.16),
    opal: paint('opal bowls','opal',0xfff1de,.047,.242,1.19),
    crystal: paint('chandelier drops','opal',0xd3e3ec,.094,.143,.45),
    leaves: paint('aloe leaves','plaster',0x476432,.01,.57,.041),
    clear: regentGlass(site.finish('river windows',0xb6c6d0,.09,.128,.001)),
  };
  const sources:Source[] = [];
  const light = (x:number,y:number,z:number,power:number) => { sources.push({x,y,z,power}); };
  // Buffer small pieces sharing one finish together. This avoids keeping an
  // individual Three geometry alive for each parquet slat and piece of lead.
  const batches = new Map<Mat,number[]>();
  function tri(mat:Mat,a:Vec3,b:Vec3,c:Vec3) {
    let list = batches.get(mat);
    if(!list) { list=[]; batches.set(mat,list); }
    list.push(...a,...b,...c);
  }
  function frame(x=0,y=0,z=0,yaw=0) {
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const point = (u:number,h:number,d:number):Vec3 => [x+c*u-s*d,y+h,z+s*u+c*d];
    const at = (u:number,h:number,d:number,a=0) => frame(...point(u,h,d),yaw+a);
    function facet(mat:Mat,a:Vec3,b:Vec3,p:Vec3) { tri(mat,point(...a),point(...b),point(...p)); }
    function quad(mat:Mat,a:Vec3,b:Vec3,p:Vec3,q:Vec3) {
      const v=point(...a),w=point(...p);
      tri(mat,v,point(...b),w); tri(mat,v,w,point(...q));
    }
    function join(mat:Mat,a:Vec3[],b:Vec3[],closed=true) {
      for(let i=0;i<a.length-(closed?0:1);++i) {
        const j=(i+1)%a.length;
        quad(mat,a[i],a[j],b[j],b[i]);
      }
    }
    function plate(mat:Mat,plan:Plan,d:number,back?:number) {
      const outline=counterclockwise(plan);
      const top=outline.map(([u,h]):Vec3=>[u,h,d]);
      const faces=THREE.ShapeUtils.triangulateShape(outline.map(([u,h])=>new THREE.Vector2(u,h)),[]);
      for (const [i,j,k] of faces) facet(mat,top[i],top[j],top[k]);
      if (back!==undefined) join(mat,outline.map(([u,h]):Vec3=>[u,h,back]),top);
    }
    function wall(mat:Mat,u:number,h:number,d:number,w:number,height:number,step=Infinity) {
      const xs=sequence(Math.max(1,Math.ceil(w/step))+1,u-w/2,u+w/2);
      const ys=sequence(Math.max(1,Math.ceil(height/step))+1,h-height/2,h+height/2);
      for (let i=1;i<xs.length;i++) for (let j=1;j<ys.length;j++) {
        quad(mat,[xs[i-1],ys[j-1],d],[xs[i],ys[j-1],d],[xs[i],ys[j],d],[xs[i-1],ys[j],d]);
      }
    }
    function flat(mat:Mat,u:number,h:number,d:number,w:number,depth:number,step=Infinity,down=false) {
      const xs=sequence(Math.max(1,Math.ceil(w/step))+1,u-w/2,u+w/2);
      const zs=sequence(Math.max(1,Math.ceil(depth/step))+1,d-depth/2,d+depth/2);
      for (let i=1;i<xs.length;i++) for (let j=1;j<zs.length;j++) {
        const a=zs[down?j-1:j],b=zs[down?j:j-1];
        quad(mat,[xs[i-1],h,a],[xs[i],h,a],[xs[i],h,b],[xs[i-1],h,b]);
      }
    }
    function bevel(mat:Mat,u:number,h:number,d:number,w:number,height:number,width:number,depth:number) {
      const row=(inset:number,out:number):Vec3[]=>rectangle(u,h,w-inset*2,height-inset*2).map(([a,b])=>[a,b,out]);
      join(mat,row(0,d),row(width,d+depth));
    }
    function box(mat:Mat,u:number,h:number,d:number,w:number,height:number,depth:number,open=false) {
      const row=(out:number):Vec3[]=>rectangle(u,h,w,height).map(([a,b])=>[a,b,out]);
      const a=row(d-depth/2),b=row(d+depth/2);
      if (!open) quad(mat,a[3],a[2],a[1],a[0]);
      join(mat,a,b);
      quad(mat,b[0],b[1],b[2],b[3]);
    }
    function spin(mat:Mat,u:number,h:number,d:number,profile:Plan,n=12) {
      const ring=([r,v]:Point):Vec3[]=>Array.from({length:n},(_,i)=>[
        u+r*Math.sin(2*pi*i/n),h+v,d+r*Math.cos(2*pi*i/n),
      ]);
      let row=ring(profile[0]);
      for (const p of profile.slice(1)) { const next=ring(p);join(mat,row,next);row=next; }
    }
    // Parallel sections. The first normal remains stable along the curved
    // arms of a chair or the opening flower of the gramophone horn.
    function tube(mat:Mat,path:Vec3[],r:number|number[],n=6,cap=true,normal?:Vec3) {
      const points=path.map(p=>new THREE.Vector3(...p));
      const axis=points[1].clone().sub(points[0]).normalize();
      const pole:Vec3=normal??(Math.abs(axis.z)<.86?[0,0,1]:[1,0,0]);
      const reference=new THREE.Vector3(...pole);
      let u=axis.clone().cross(reference).normalize(), previous:Vec3[]=[];
      for (const [i,p] of points.entries()) {
        const slope=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize();
        const v=slope.clone().cross(u).normalize();
        u=v.clone().cross(slope).normalize();
        const rad=typeof r==='number'?r:r[i];
        const ring=Array.from({length:n},(_,j):Vec3=>p.clone()
          .addScaledVector(u,rad*Math.cos(2*pi*j/n)).addScaledVector(v,rad*Math.sin(2*pi*j/n)).toArray());
        if(i)join(mat,previous,ring);
        if(cap&&(i===0||i===path.length-1)) for(let j=1;j<n-1;j++) {
          if(i)facet(mat,ring[0],ring[j],ring[j+1]);
          else facet(mat,ring[0],ring[j+1],ring[j]);
        }
        previous=ring;
      }
    }
    return {point,at,facet,quad,join,plate,wall,flat,bevel,box,spin,tube};
  }
  function complete() {
    const soft = new Set<Mat>([m.cloth,m.lilac,m.indigo,m.ochre,m.opal]);
    for(const [mat,list] of batches) {
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(list,3));
      geometry.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(list.length/3*2),2));
      if(soft.has(mat)) toCreasedNormals(geometry,pi*.392);
      else geometry.computeVertexNormals();
      site.g.add(geometry,mat);
      batches.delete(mat);
    }
    const group=site.group();
    bakePeaceInterior(group,sources);
    for (const mesh of group.children as THREE.Mesh[]) mesh.geometry.translate(0,deck,0);
    return group;
  }
  return {m,frame,light,complete};
}
