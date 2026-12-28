import * as THREE from 'three';
import { between, block, length, localFace, type Face, type Lot, type Plan } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { huangpuParkFinish } from './space-bund-huangpu-park-finish';
import { newsFinish } from './space-bund-news-finish';
import { architecturalGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// The original paver at 35.501 is measured from newsBuilding's -.44.
// Use the existing surface for walking. The garden has no second slab.
export const roofDatum = 35.501 - .44;
export const sides = [-1,1] as const;
export const steps = (n:number) => Array.from({length:n}, (_,i)=>i);
export const tau = 2*Math.PI;
export type Material = THREE.Material;
export type Roof = ReturnType<typeof newsRoofKit>;
export type Side = typeof sides[number];

export function newsRoofKit(lots:Lot, material:MaterialFactory) {
  const [nw,sw,se,ne] = lots.get('way/1196704497')!.points;
  const {g,group,finish} = block('Bund 17 AIA Roof',between(se,ne,.5),lots,material);
  const angle = Math.atan2(se[1]-ne[1],se[0]-ne[0]);
  const half = length(se,ne)*.5;
  // x points to the south lantern and positive z runs inland. The two
  // intersecting sides have different skews. Measure each inset separately
  // on the same edge as the extant 5.417 x 3.911 m rooftop service room.
  function planterAt(side:Side) {
    const p=side===1?se:ne, q=side===1?sw:nw;
    const along=Math.atan2(q[1]-p[1],q[0]-p[0])-angle;
    const f=localFace(side*half,0,along+(side===1?0:Math.PI));
    const [x,,z]=f(side*7.79,0,5.035);
    return localFace(x,z,along+(side===1?0:Math.PI));
  }
  const metal=(name:string,color:number,rough:number,night=.037) =>
    heritageFinish(finish(name,color,.46,rough,night),'bronze');
  const leaf=(name:string,color:number) => {
    const mat=finish(name,color,.018,.76,.045);
    mat.side=THREE.DoubleSide;
    return mat;
  };
  const m={
    stone: newsFinish(finish('honed coping',0xc9b99f,.05,.735,.052),'dressed'),
    base: heritageFinish(finish('granite beds',0x948675,.055,.73,.046),'granite'),
    iron: metal('blackened rails',0x393b38,.41),
    brass: metal('satin caps',0xb59160,.344,.089),
    bronze: metal('planter rims',0x785438,.481),
    glass: architecturalGlass(finish('parapet glass',0xbacfcd,.098,.138,.004)),
    teak: heritageFinish(finish('teak slats',0xa56f4c,.059,.46,.052),'wood'),
    teakLight: heritageFinish(finish('teak edge',0xb7845d,.055,.513,.053),'wood'),
    clay: heritageFinish(finish('glazed clay',0x884d39,.092,.42,.051),'granite'),
    soil: finish('soil',0x3a2d22,.018,.922,.02),
    shadow: huangpuParkFinish(finish('clipped green',0x496136,.013,.827,.047),'shrub'),
    middle: huangpuParkFinish(finish('young green',0x7a8f48,.015,.79,.053),'shrub'),
    bark: finish('stems',0x674c33,.018,.878,.036),
    deep: leaf('deep leaves',0x345234),
    green: leaf('leaf green',0x5b803b),
    fresh: leaf('emerging leaves',0x98ac59),
    pale: leaf('grass',0xc2bd77),
    copper: leaf('russet tips',0xb4573b),
    ivory: leaf('cream flowers',0xffedcd),
    ochre: finish('flower centres',0xd9923e,.019,.61,.057),
    light: finish('recessed lights',0xffd4a6,.113,.367,1.259),
  };
  const beam=(mat:Material,a:Vec3,b:Vec3,width:number,round=false) =>
    g.beam(a,b,width,mat,width,round);
  const drum=(mat:Material,x:number,y:number,z:number,r:number,h:number,top=r,n=12)=>
    g.add(new THREE.CylinderGeometry(top,r,h,n),mat,[x,y,z]);
  const lathe=(mat:Material,x:number,z:number,curve:Plan,n=24)=>
    g.add(new THREE.LatheGeometry(curve.map(([r,y])=>new THREE.Vector2(r,y)),n),mat,[x,0,z]);
  function frame(f:Face) {
    const p=f(0,0), q=f(1,0);
    const turn=-Math.atan2(q[2]-p[2],q[0]-p[0]);
    const add=(mat:Material,u:number,y:number,d:number,geometry:THREE.BufferGeometry) =>
      g.add(geometry.rotateY(turn),mat,f(u,y,d));
    const box=(mat:Material,u:number,y:number,d:number,w:number,h:number,z:number) =>
      add(mat,u,y,d,new THREE.BoxGeometry(w,h,z));
    return {add,box};
  }
  function complete() {
    const garden=group();
    for(const mesh of garden.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      const geo=mesh.geometry;
      geo.rotateY(-angle).translate(0,roofDatum-garden.position.y,0);
      geo.computeBoundingSphere();
      if(mesh.material===m.light || mesh.material===m.glass) mesh.castShadow=false;
    }
    return garden;
  }
  return {g,m,frame,planterAt,drum,lathe,beam,complete};
}
