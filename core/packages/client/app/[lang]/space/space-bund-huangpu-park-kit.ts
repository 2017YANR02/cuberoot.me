import * as THREE from 'three';
import { block, localFace, panel, type Face, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { plantMaterial } from './space-shanghai-planting';
import type { Vec3 } from './space-state';
import { heritageFinish } from './space-bund-heritage-finish';
import { huangpuParkFinish } from './space-bund-huangpu-park-finish';
import { riverFinish } from './space-bund-river-finish';
import { bundPlazaY } from './space-bund-promenade-grade';
import { QuayLight } from './space-bund-quay-light';

// Control points use the same X/Z metres as the park ways and neighbouring
// stairs. All vertices, including the trees, are local to this one origin.
const origin: Point = [-1220,1090];
export const xy = (x:number,z:number):Point => [x-origin[0],z-origin[1]];
export const at = (x:number,y:number,z:number):Vec3 => [x-origin[0],y,z-origin[1]];
export const frame = (x:number,z:number,a=0) => localFace(...xy(x,z),a);
export const tau = 2*Math.PI;
export function seed(value:number) {
  let n = value;
  return () => (n = (Math.imul(1664525,n)+1013904223) >>> 0)/4294967296;
}

export function parkKit(lots:Lot, material:MaterialFactory) {
  const {g,finish,group} = block('Huangpu Park',origin,lots,material);
  g.group.position.y = bundPlazaY;
  const light = new QuayLight();
  const paving = riverFinish(finish('garden avenues',0xc1bdb0,.026,.84,.052),'esplanade');
  const pale = heritageFinish(finish('cut granite',0xc3c0b2,.039,.74,.071),'granite');
  const slate = heritageFinish(finish('grey paving',0x87867d,.03,.81,.054),'paving');
  const stone = huangpuParkFinish(finish('rockery',0x948979,.019,.88,.042),'rock');
  const soil = riverFinish(finish('grass',0x7b923e,.017,.88,.041),'grass');
  const hedge = huangpuParkFinish(finish('clipped azaleas',0x4e6824,.01,.91,.053),'shrub');
  const moss = huangpuParkFinish(finish('evergreen',0x324d27,.016,.88,.043),'shrub');
  const bark = finish('branches',0x685340,.018,.91,.031);
  const leaf = plantMaterial(finish('foliage',0x608141,.011,.91,.007));
  const dark = heritageFinish(finish('painted iron',0x333936,.36,.54,.077),'bronze');
  const metal = heritageFinish(finish('satin steel',0xadae9d,.55,.46,.096),'bronze');
  const glow = finish('garden lights',0xffe3ad,.026,.43,2.34);
  const oak = heritageFinish(finish('oiled oak',0x604230,.052,.66,.09),'wood');
  const seat = heritageFinish(finish('bench slats',0xaa6436,.041,.67,.09),'wood');
  const deck = huangpuParkFinish(finish('timber deck',0x886348,.046,.77,.077),'timber');

  function box(f:Face,u:number,y:number,v:number,w:number,h:number,d:number,m:THREE.Material) {
    panel(g,f,[w,h,d],[u,y,v],m);
  }

  // A horizontal board, including the raking timbers on the circular
  // pergola. Preserve the grain direction at each change of tangent.
  function rail(a:Vec3,b:Vec3,w:number,h:number,m:THREE.Material,extra=0,mortised=false) {
    const dx=b[0]-a[0],dz=b[2]-a[2],dy=b[1]-a[1];
    const span=Math.hypot(dx,dz,dy)+extra;
    const piece=new THREE.BoxGeometry(span,h,w);
    // The two end faces of the lattice strips disappear into the stiles.
    if(mortised)piece.setIndex(new THREE.Uint16BufferAttribute(piece.index!.array.slice(12),1));
    const p=piece.attributes.position,n=piece.attributes.normal,uv=piece.attributes.uv;
    for(let i=0;i<p.count;i++) {
      const top=Math.abs(n.getY(i))>.5;
      uv.setXY(i,Math.abs(n.getX(i))>.5?p.getZ(i):p.getX(i),top?p.getZ(i)+w/2:p.getY(i)+h/2);
    }
    piece.rotateZ(Math.atan2(dy,Math.hypot(dx,dz))).rotateY(-Math.atan2(dz,dx));
    g.add(piece,m,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]);
  }

  function post(p:Vec3,r:number,h:number,m:THREE.Material,top=r,n=8) {
    const geo=new THREE.CylinderGeometry(top,r,h,n);
    const uv=geo.attributes.uv;
    for(let j=0;j<uv.count;j++) uv.setXY(j,uv.getY(j)*h,uv.getX(j)*r*tau);
    g.add(geo,m,[p[0],p[1]+h/2,p[2]]);
  }

  function bench(f:Face,y:number,w:number) {
    for(const s of [-1,1]) {
      const u=(w/2-.211)*s;
      box(f,u,y+.199,0,.082,.433,.394,dark);
      rail(f(u,y+.419,-.241),f(u,y+.419,.249),.094,.061,dark);
      g.beam(f(u,y+.397,-.19),f(u,y+.938,-.275),.058,dark);
    }
    for(let i=0;i<4;i++) {
      const z=.2-i*.119;
      rail(f(-w/2,y+.461,z),f(w/2,y+.461,z),.103,.054,seat);
    }
    for(let i=0;i<3;i++) {
      const z=-.178-i*.022,level=y+.603+i*.135;
      rail(f(-w/2,level,z),f(w/2,level,z),.056,.112,seat);
    }
  }

  const random=seed(7809);
  // Rounded shrubs have a buried skirt, so their outline remains continuous
  // along an irregular edge without imposing a uniform row of spheres.
  function bush(p:Vec3,w:number,h:number,d:number,m:THREE.Material=hedge) {
    const geom=new THREE.SphereGeometry(1,6,h>1.6?5:3,0,tau,0,1.76);
    const v=geom.attributes.position;
    for(let i=0;i<v.count;i++) {
      const x=v.getX(i), y=v.getY(i), z=v.getZ(i);
      const f=1+.072*Math.sin(x*7+p[0]*2.3)*Math.sin(z*5+p[2]*1.3);
      v.setXYZ(i,x*w*f,y*h*f,z*d*f);
    }
    g.add(geom,m===hedge&&random()<.19?moss:m,p);
  }

  // Use the existing tree atlas for the low sprays and for the overhanging
  // vines. UVs occupy the same atlas rectangle as space-shanghai-planting.
  const xyz:number[]=[],uv:number[]=[],normals:number[]=[];
  function spray(p:Vec3,angle:number,lift:number,size:number) {
    const c=Math.cos(angle),s=Math.sin(angle),l=Math.sin(lift),v=Math.cos(lift);
    const normal=new THREE.Vector3(c*l,.857,s*l).normalize();
    for(const [i,j] of [[-1,0],[1,0],[-1,1],[-1,1],[1,0],[1,1]]) {
      const x=.227*size*i, d=v*size*j;
      xyz.push(p[0]+d*c-s*x,p[1]+l*size*j,p[2]+d*s+c*x);
      uv.push(i>0?.445:.002,j?.005:.995);
      normals.push(normal.x,normal.y,normal.z);
    }
  }

  function assemble() {
    const crown=new THREE.BufferGeometry();
    crown.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    crown.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    crown.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    g.add(crown,leaf);
    const result=group();
    // The park has long, open paths. Use the same baked lamp/seat field
    // as the quay without subdividing the ground beneath every tree.
    light.bake(result,paving,3);
    return result;
  }
  return {g,finish,paving,pale,slate,stone,soil,hedge,moss,bark,leaf,dark,metal,glow,oak,seat,deck,
    box,post,rail,bench,bush,spray,light,assemble};
}

export type ParkKit = ReturnType<typeof parkKit>;
