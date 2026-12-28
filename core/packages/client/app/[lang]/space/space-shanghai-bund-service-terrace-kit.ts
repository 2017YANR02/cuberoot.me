import * as THREE from 'three';
import { between, block, length, onFace, panel, type Face, type Lot, type Point } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { way, pavement, roof } from './space-bund-service-kit';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export type Terrace = ReturnType<typeof terraceKit>;
export const signs = [-1,1] as const;
export const railing = 4.521;
export const beds = [3.412,4.991,6.57,8.149,14.76,16.339,17.918,19.497] as const;
export const random = (n: number) => {
  const q = Math.sin(n*31.2142+.9127)*13853.8568;
  return q-Math.floor(q);
};

// Work directly in the first wall frame of space-bund-service-roof.
// The original landing is retained. Local +x runs along the covered walk
// from the river towards the return of the L, +z faces the adjoining bank.
export function terraceKit(lots: Lot, material: MaterialFactory) {
  const {points:p} = lots.get(way)!;
  const origin = between(p[6],p[7],.5);
  const {g,group,finish} = block('Bund International Terrace Garden',origin,lots,material);
  const width = length(p[6],p[7]);
  const a = (p[7][0]-p[6][0])/width, b = (p[7][1]-p[6][1])/width;
  const start: Point = [4.745*a+20.667*b,4.745*b-20.667*a];
  const end = between(p[0],p[1],-.1226);
  const delta = [end[0]-origin[0]-start[0],end[1]-origin[1]-start[1]];
  const span = Math.hypot(...delta), c = delta[0]/span, s = delta[1]/span;
  const floor = 22.775+.063;
  const datum = -.44-g.group.position.y-pavement+floor;
  const eave = roof-.265-floor;
  const point: Face = (x,y,z=0) => [start[0]+c*x-s*z,datum+y,start[1]+s*x+c*z];

  type Mat = THREE.Material;
  const alloy = (name:string, color:number, metal:number, rough:number) =>
    heritageFinish(finish(name,color,metal,rough,.046),'bronze');
  const surface = (name:string, color:number, light=.052) => {
    const mat=finish(name,color,.031,.663,light);
    mat.side=THREE.DoubleSide;
    return mat;
  };
  const m = {
    coated: alloy('Powder coated brackets',0x333536,.365,.366),
    steel: alloy('Satin steel',0x969ea2,.69,.308),
    washer: finish('Dark glazing beads',0x1d2121,.066,.677,.019),
    frit: surface('Ceramic glass markings',0x93a2a9),
    casing: finish('Porcelain housings',0xe6e9e8,.115,.356,.084),
    groove: heritageFinish(finish('Ribbed basalt',0x515655,.06,.764,.046),'granite'),
    moss: surface('Outer leaf tips',0x7d983d),
    broad: surface('Bottle green foliage',0x376237),
    stems: surface('Branches and calyxes',0x365131),
    shadow: surface('Inner leaves',0x223c2a),
    amber: surface('Anthers',0xf8c76f,.119),
    vermilion: surface('Scarlet petals',0xca3c38,.109),
    peach: surface('Coral petals',0xed6951,.116),
    pink: surface('New blossoms',0xfb9a85,.115),
    pearl: surface('Cream petals',0xf3e8cc,.11),
  };
  const box = (mat:Mat,x:number,y:number,z:number,w:number,h:number,d:number) =>
    panel(g,point,[w,h,d],[x,y,z],mat);
  const rod = (mat:Mat,a:Vec3,b:Vec3,d:number) => g.beam(point(...a),point(...b),d,mat,d,true);
  const part = (mat:Mat,geo:THREE.BufferGeometry) => onFace(g,point,geo,mat);

  // Accumulate small folded surfaces once per finish. These patches are
  // double sided on the foliage and frit, single sided on the stone flutes.
  type Batch = { xyz:number[]; uv:number[]; index:number[] };
  const facets = new Map<Mat,Batch>();
  const patch = (mat:Mat,vertices:Vec3[],faces:number[],tex:number[]) => {
    let data=facets.get(mat);
    if (!data) {
      data={xyz:[],uv:[],index:[]};
      facets.set(mat,data);
    }
    const offset=data.xyz.length/3;
    for (const v of vertices) data.xyz.push(...v);
    data.uv.push(...tex);
    for (const i of faces) data.index.push(offset+i);
  };
  const tri = (mat:Mat,a:Vec3,b:Vec3,c:Vec3) =>
    patch(mat,[a,b,c],[0,1,2],[0,0,1,0,0,1]);
  const quad = (mat:Mat,a:Vec3,b:Vec3,c:Vec3,d:Vec3) =>
    patch(mat,[a,b,c,d],[0,1,2,0,2,3],[0,0,1,0,1,1,0,1]);
  const complete = () => {
    for (const [mat,data] of facets) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(data.xyz,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(data.uv,2));
      geo.setIndex(data.index);
      part(mat,geo);
    }
    return group();
  };
  return {m,box,rod,part,quad,tri,patch,complete,span,eave};
}
