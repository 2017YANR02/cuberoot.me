import * as T from 'three';
import type { Vec3 } from './space-state';
import type { block } from './space-shanghai-block';
import { studio, pi } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { reflectivePool } from './space-shanghai-glass';

export const floor = .18;
export const lo = 6.2, hi = lo + 25, centre = (lo + hi) / 2;
export const front = 8.59, back = 16.69, axis = (front + back) / 2;
export const surface = -.042, bed = surface - 1.4;
export const south = 6.19, north = 20.76, end = 33.45;
export const high = 3.326, header = 2.848;
export const left = 18.58, right = 20.87;
export function poolStudio(site: ReturnType<typeof block>) {
  const k = studio(site);
  const coat = (role: Parameters<typeof regentFinish>[1], name: string, color: number,
    light = .37, rough = .49, metal = 0) => regentFinish(site.finish(name,color,metal,rough,light),role);
  const water = reflectivePool(site.finish('Recessed water',0x258bab,.146,.145,.295));
  water.transparent = true;
  water.depthWrite = false;
  water.opacity = .519;
  const m = {
    water,
    plaster:k.m.plaster, bronze:k.m.bronze, brass:k.m.gold, steel:k.m.silver, pearl:k.m.satin,
    walnut:k.m.walnut, oak:k.m.oak, dark:k.m.wenge, mirror:k.m.mirror, frost:k.m.frost,
    glow:k.m.glow, towel:k.m.silk, sand:k.m.linen,
    shell:coat('calacatta','Shell limestone',0xd8c2a4,.37,.45),
    amber:coat('jade','Amber onyx',0xcc965e,.435,.37),
    deck:coat('calacatta','Fossil limestone',0x826750,.34,.49),
    mat:coat('cloth','Graphite mat',0x695f55,.3,.72),
    tile:coat('tile','Turquoise tiles',0x368ca1,.49,.28),
    pale:coat('solid','Pale celadon',0x9fd8d8,.55,.31),
    teal:coat('velvet','Lagoon',0x228b90,.42,.68),
    lime:coat('cloth','Lime',0xaabf3e,.44,.64),
    orange:coat('solid','Rescue orange',0xef5222,.38,.45),
    yellow:coat('solid','Yellow floats',0xffce42,.46,.46),
    blue:coat('solid','Cobalt blue',0x165b9e,.4,.36)
  };
  function box(mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number,
    edge = 0, tilt = 0, roll = 0) {
    if (edge > 0) return k.box(mat,x,y,z,w,h,d,edge,tilt,roll);
    const geo = new T.BoxGeometry(w,h,d);
    if (tilt) geo.rotateX(tilt);
    if (roll) geo.rotateZ(roll);
    k.add(mat,geo,x,y,z);
  }
  // Grid only visible broad surfaces. Store exposure in UV0 for the common
  // baked shader. All trims, battens and chair rails stay in rigid batches.
  function patch(mat: T.Material, nx: number, ny: number, at: (u:number,v:number) => Vec3, flip = false) {
    const p: number[] = [], indices: number[] = [], uv: number[] = [];
    for (let j = 0; j <= ny; ++j) for (let i = 0; i <= nx; ++i) {
      p.push(...at(i/nx,j/ny));
      uv.push(i/nx,j/ny);
      if (i === nx || j === ny) continue;
      const a = j*(nx+1)+i, b = a+nx+1;
      if (flip) indices.push(a,b,a+1,a+1,b,b+1);
      else indices.push(a,a+1,b,a+1,b+1,b);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    k.add(mat,geo);
  }
  function plane(mat: T.Material, x0: number,z0: number,x1: number,z1: number, y: number, up = true, pitch = .76) {
    patch(mat,Math.ceil((x1-x0)/pitch),Math.ceil((z1-z0)/pitch),
      (u,v)=>[x0+(x1-x0)*u,y,z0+(z1-z0)*v],up);
  }
  function wall(mat:T.Material, x0:number,x1:number, z:number, y0:number,y1:number, forward=true, pitch=.65) {
    patch(mat,Math.ceil((x1-x0)/pitch),Math.ceil((y1-y0)/pitch),
      (u,v)=>[x0+(x1-x0)*u,y0+(y1-y0)*v,z],!forward);
  }
  function spot(x:number, y:number, z:number, r=.065) {
    k.add(m.bronze,new T.RingGeometry(.66*r,r,9).rotateX(pi/2),x,y-.009,z);
    k.add(m.glow,new T.CircleGeometry(.665*r,9).rotateX(pi/2),x,y-.007,z);
  }
  return { ...k, m, box, patch, plane, wall, spot };
}
export type Pool = ReturnType<typeof poolStudio>;
