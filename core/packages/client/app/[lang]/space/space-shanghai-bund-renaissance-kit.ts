import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, counterclockwise, localFace, panel, type Face, type Lot, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { reflectivePool, regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import { heritageFinish } from './space-bund-heritage-finish';
import { peaceInteriorFinish, peaceInteriorRole, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import type { Vec3 } from './space-state';

// Metres from the centre of way/369237839, with +z toward the entrance
// lane. All openings, stairs, lift halls and windows use the same levels.
// L is the fourth floor. The river-view sample is on the north return.
export const pi = Math.PI;
export const signs = [-1, 1] as const;
export const level = (floor: number) => floor <= 4 ? 4.2 * (floor - 1) : 12.6 + 3.4 * (floor - 4);
export const lobby = level(4), lounge = level(17), room = level(19), pool = level(21);
export const terrace = pool + 5, high = 79.65;
export const east = localFace(0, 0, -pi/2), south = localFace(0, 0, 0);
export const west = localFace(0, 0, pi/2), north = localFace(0, 0, pi);
export const rectangle = (a: number, b: number, c: number, d: number): Plan =>
  [[a,c],[b,c],[b,d],[a,d]];
export const stairOpening = rectangle(-15,-11.15,-5.5,1.65);
export const guestLeft = 10.7, guestRight = 15.2;
export const split = 4.7;
export const eastGlass = 25.45;
export const waterOpening = rectangle(5.8,19.8,7.25,13.75);
export const spaOpening = rectangle(20.44,23.32,10.61,13.49);
export const glassStair = rectangle(4.96,12.14,-3.25,-1.35);

// A single chamfer has 6 faces, 12 bevels and eight triangular corners.
// Keep the normal of each flat face at both ends of the bevel so the
// cotton and upholstery read as curved, with only 44 triangles per pad.
function upholstery([w,h,d]:Vec3,r:number) {
  const size=[w/2,h/2,d/2];
  const p:THREE.Vector3[]=[], n:number[]=[], uv:number[]=[], index:number[]=[];
  const sign=(mask:number,i:number)=>mask&(1<<i)?1:-1;
  for(let mask=0;mask<8;mask++) for(let i=0;i<3;i++) {
    const v=new THREE.Vector3();
    for(let a=0;a<3;a++) {
      v.setComponent(a,sign(mask,a)*(size[a]-(i===a?0:r)));
      n.push(i===a?sign(mask,a):0);
    }
    uv.push(v.x,v.z);
    p.push(v);
  }
  const face=(a:number,b:number,c:number,d?:number)=>{
    const axis=p[b].clone().sub(p[a]).cross(p[c].clone().sub(p[a]));
    if (axis.dot(p[a])>0) {
      index.push(a,b,c);
      if(d!==undefined) index.push(a,c,d);
    } else {
      index.push(a,c,b);
      if(d!==undefined) index.push(a,d,c);
    }
  };
  for(let i=0;i<3;i++) {
    const j=(i+1)%3,t=(i+2)%3;
    const a=3*(1<<i),b=3*(1<<j),c=3*(1<<t);
    for (const k of [0,a]) {
      face(k+i,k+b+i,k+b+c+i,k+c+i);
      for (const l of [k,k+b]) face(l+i,l+j,l+c+j,l+c+i);
    }
  }
  for(let i=0;i<24;i+=3) face(i,i+1,i+2);
  const geo=new THREE.BufferGeometry().setFromPoints(p);
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  return geo.setIndex(index);
}

export function atelier(lots: Lot, material: MaterialFactory, font: Font) {
  const p = lots.get('way/369237839')!.points;
  const site = block('Renaissance Shanghai Yu Garden Hotel',
    [(p[0][0]+p[2][0])/2,(p[0][1]+p[2][1])/2],lots,material);
  const heading = Math.atan2(p[1][1]-p[0][1],p[1][0]-p[0][0]);
  const { g, finish } = site;
  const batch = (mat: THREE.Material) => new Members(g,mat);
  const inside = (name:string, role:PeaceInteriorRole, color:number, metal = .024, rough = .65) =>
    batch(peaceInteriorFinish(finish(name,color,metal,rough,.078),role));
  const m = {
    stone: batch(exteriorFinish(finish('Pale panel walls',0xe0dad3,.08,.61,.068),'cladding')),
    bronze: batch(heritageFinish(finish('Bronzed aluminium',0x514b48,.51,.32,.066),'bronze')),
    steel: batch(finish('Brushed steel',0xb8c4ca,.68,.23,.235)),
    black: batch(heritageFinish(finish('Polished basalt',0x282329,.14,.265,.135),'granite')),
    vents: batch(exteriorFinish(finish('Vent screens',0x57585b,.27,.57,.054),'louvre')),
    paving: batch(heritageFinish(finish('Granite pavement',0xb9ac9d,.025,.75,.069),'paving')),
    guest: batch(curtain(finish('Folded vision glass',0x426272,.32,.23,.004),'guestbay')),
    shop: batch(curtain(finish('Podium glazing',0x35434c,.29,.205,.012),'entrance')),
    clear: batch(regentGlass(finish('Clear panes',0x95b9bd,.115,.161,.015))),
    water: batch(reflectivePool(finish('Spa water',0x48abad,.26,.103,.274))),
    wall: inside('Ivory wall panels','plaster',0xefe5d5),
    marble: inside('Cream travertine','marble',0xf4e7d4,.115,.238),
    oak: inside('Pale maple','walnut',0xd69f6a,.03,.439),
    wood: inside('Wenge veneer','walnut',0x5a3528,.036,.42),
    leather: inside('Mocha leather','silk',0x754738,.034,.475),
    linen: inside('Cotton satin','silk',0xfffaf4,.012,.81),
    wine: inside('Wine velvet','silk',0xaf4662),
    rose: inside('Rose wool','silk',0xf17a9d),
    blue: inside('Ink blue velvet','silk',0x203e6b),
    cyan: inside('Blue wool','silk',0x2784b0),
    jade: inside('Pool mosaic','marble',0x42b5ac,.135,.26),
    orange: inside('Persimmon lounger pads','silk',0xf27839),
    leaf: batch(finish('Garden foliage',0x476c38,.012,.76,.173)),
    gold: inside('Champagne metal','brass',0xd9aa61,.48,.284),
    opal: inside('Opal diffusers','opal',0xfff1d5,.015,.37),
    glow: inside('Honey onyx','opal',0xffbd65,.018,.352),
    letters: batch(finish('Channel letters',0x433f43,.22,.33,14)),
    mint: batch(finish('Aquamarine uplights',0x93f3cd,.078,.31,1.61)),
  };
  m.leaf.material.side = THREE.DoubleSide;
  function box(a:Members, x:number, y:number, z:number, w:number, h:number, d:number, angle=0) {
    if (angle) g.add(new THREE.BoxGeometry(w,h,d).rotateY(-angle),a.material,[x,y,z]);
    else g.box([w,h,d],[x,y,z],a.material);
  }
  function span(a:Members, x0:number, x1:number, y0:number, y1:number, z0:number, z1:number) {
    box(a,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0);
  }
  function part(a:Members, f:Face, size:Vec3, at:Vec3) {
    panel(g,f,size,at,a.material);
  }
  function pane(a:Members, f:Face, l:number, r:number, b:number, t:number, d:number,
    u=0, v=0, w=1, h=1) {
    a.quad(f(r,b,d),f(r,t,d),f(l,t,d),f(l,b,d),u+.006,v+.005,u+w-.006,v+h-.005);
  }
  function mat(a:Members, x0:number, x1:number, z0:number, z1:number, y:number) {
    a.quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],x0,z0,x1,z1);
  }
  function slab(a:Members, outline:Plan, y:number, thickness:number, holes?:Plan[]) {
    // Hole corners also place stairs and pool fittings. Keep the source
    // order even when counterclockwise returns its input array.
    g.extrude({points:counterclockwise(outline),holes:holes?.map(h=>counterclockwise(h).slice().reverse())},
      y-thickness,thickness,a.material);
  }
  function drum(a:Members, at:Vec3, r:number, h:number, n=12, top=r, open=false) {
    g.add(new THREE.CylinderGeometry(top,r,h,n,1,open),a.material,at);
  }
  function bead(a:Members, at:Vec3, rx:number, ry:number, rz:number, angle=0, detail=0) {
    g.add(new THREE.IcosahedronGeometry(1,detail).scale(rx,ry,rz).rotateY(-angle),a.material,at);
  }
  function soft(a:Members, f:Face, size:Vec3, at:Vec3, radius:number, lean=0, roll=0) {
    const p=f(0,0), q=f(1,0);
    const geo = upholstery(size,Math.min(radius,Math.min(...size)*.46));
    geo.rotateX(lean).rotateZ(roll).rotateY(-Math.atan2(q[2]-p[2],q[0]-p[0]));
    g.add(geo,a.material,f(...at));
  }
  function disk(a:Members, [x,y,z]:Vec3, rx:number, rz=rx, n=12, down=false) {
    const rim = (i:number):Vec3 => [x+rx*Math.cos(2*pi*i/n),y,z+rz*Math.sin(2*pi*i/n)];
    for (let i=0;i<n;i++) a.triangle([x,y,z],rim(down?i:i+1),rim(down?i+1:i));
  }
  const lights: Vec3[] = [];
  const downlight = (x:number,y:number,z:number,r=.089) => {
    disk(m.bronze,[x,y-.001,z],r*1.25,r*1.25,10,true);
    disk(m.opal,[x,y-.006,z],r,r,10,true);
    lights.push([x,y-.33,z]);
  };
  function group() {
    for (const a of Object.values(m)) a.flush();
    const result = site.group();
    // The shared indoor finishes read two UV channels for ambient and
    // bounce. Keep the façade grid and water coordinates untouched.
    const grid = new Map<number,Vec3[]>();
    for (const lamp of lights) {
      const key=Math.floor(lamp[1]/3);
      for (const k of [key-1,key,key+1]) {
        const list=grid.get(k)??[];
        list.push(lamp); grid.set(k,list);
      }
    }
    const floors=[terrace,pool,room,level(18),lounge,lobby,0];
    const base=(v:number)=>floors.find(t=>v>=t-.025)??0;
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      const geo = mesh.geometry;
      const role = peaceInteriorRole(mesh.material.userData.spaceShaderKey);
      if (role) {
        const { position, normal, uv }=geo.attributes;
        for (let i=0;i<position.count;i++) {
          const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
          const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
          const roomEdge = Math.max(x-19,-z-11,z-11,0);
          const floor=base(y);
          const leg=Math.max(0,.43-(y-floor))*.524;
          const incoming=floor===room?-nz:floor===pool?.85*nz+.15*nx:floor===0?nz:nx;
          const sky = Math.min(1,.698+.162*ny+.081*incoming+.036*roomEdge)
            *(1-leg*(1-Math.max(0,ny)));
          let bounce = .018;
          for (const [u,v,w] of grid.get(Math.floor(y/3))??[]) {
            const dx=u-x,dy=v-y,dz=w-z,d=dx*dx+dy*dy+dz*dz;
            if (d>13) continue;
            bounce+=Math.max(0,dx*nx+dy*ny+dz*nz)*(.33-.025*d)/((.53+d)*Math.sqrt(.13+d));
          }
          uv.setXY(i,sky, Math.min(.52,bounce));
        }
      }
      geo.rotateY(-heading).translate(0,.21,0);
    }
    return result;
  }
  return { g, m, font, box, span, part, pane, mat, slab, drum, bead, soft, disk, lights, downlight, group };
}
export type Hotel = ReturnType<typeof atelier>;
