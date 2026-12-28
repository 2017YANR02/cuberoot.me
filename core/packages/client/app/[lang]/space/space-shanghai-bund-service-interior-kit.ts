import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { block, length, type Lot, type Plan, type Point } from './space-shanghai-block';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import { heritageFinish } from './space-bund-heritage-finish';
import { peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import { pavement, way } from './space-bund-service-kit';
import type { Vec3 } from './space-state';

type Mat = THREE.Material;
export type Foyer = ReturnType<typeof foyerKit>;
export type Frame = Foyer['east'];
export const sides = [-1, 1] as const;
export const floor = .021;
export const drum = 5.74;
export const pi = Math.PI;

// The finish build-up, glazing pivots and wall returns follow the existing
// 15-1 stair landing. Local +x is north along the frontage, +z faces the river.
export function foyerKit(lots: Lot, material: MaterialFactory) {
  const { points } = lots.get(way)!;
  const a = points[6], b = points[7];
  const anchor: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const { g, group, finish } = block('Bund International Foyer', anchor, lots, material);
  const bearing = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const cx = Math.cos(bearing), cz = Math.sin(bearing);
  const datum = -.44 - g.group.position.y - pavement;
  const plan = points.map(([x,z]): Point => [
    (x-anchor[0])*cx + (z-anchor[1])*cz, (x-anchor[0])*cz - (z-anchor[1])*cx,
  ]);
  const [corner, , , , , inset, , river] = plan;
  const northAt = (depth: number) => river[0] + (corner[0]-river[0])*depth/corner[1];
  const side: Point = [northAt(drum), drum];
  const rear: Point = [northAt(inset[1]), inset[1]];
  const pitch = length(side, rear) / 8;
  // Exactly halfway between the two existing rear pairs of doors.
  const axis = inset[0] + (rear[0]-inset[0]-6.018)*5/9;
  const wall = inset[1]-1.78;
  const inside = (role: PeaceInteriorRole, name: string, color: number, metal=.025, rough=.58, glow=.112) =>
    peaceInteriorFinish(finish(name, color, metal, rough, glow), role);
  const grain = (name: string, color: number) => heritageFinish(finish(name,color,.04,.8,.06),'granite');
  const m = {
    stone: inside('marble','Cream limestone',0xf1e5d5,.047,.29,.22),
    pearl: inside('marble','Pearl inlay',0xfff4e1,.066,.21,.2),
    dark: inside('nero','Dark stone borders',0x3f3733,.109,.234),
    plaster: inside('plaster','Warm plaster',0xfff7ed),
    umber: inside('brass','Bronze reveals',0x604b3c,.425,.35),
    gold: inside('brass','Brushed brass',0xc69b5c,.62,.284,.147),
    ink: inside('plaster','Oxidised metal',0x242227,.407,.26),
    chrome: inside('brass','Bright nickel',0xbfb8b0,.756,.232),
    diode: inside('opal','Warm white diffusers',0xffe9cd,.03,.36,1.17),
    glass: architecturalGlass(finish('Pivot door glass',0x8097a2,.25,.185,.005)),
    wool: inside('silk','Sand upholstery',0xc8b49d,.03,.766),
    leather: inside('silk','Cognac hide',0xa37b59,.036,.44),
    linen: inside('silk','Linen cushions',0xe5d8c7,.021,.843),
    china: inside('plaster','Glazed earthenware',0xf6f5ef,.062,.291),
    pine: inside('plaster','Leaf undersides',0x224535,.01,.63),
    green: inside('plaster','Waxed broad leaves',0x476131,.023,.57),
    shoots: inside('plaster','Spring foliage',0x829646,.014,.58),
    flags: grain('Honed court flags',0xb3b3af),
    rust: grain('Aggregate pots',0x9f8b78),
    sill: grain('Basalt edging',0x787976),
    blush: inside('marble','Rose wash',0xffd3bb,.08,.37,.35),
    coral: inside('marble','Coral wash',0xf7ab90,.083,.41,.284),
    sienna: inside('silk','Russet strokes',0xe78162,.05,.53,.219),
    plum: inside('silk','Plum strokes',0x9e5955,.039,.55,.186),
    celadon: inside('marble','Celadon wash',0x99b6ae,.074,.353,.301),
  };
  for (const mat of [m.green,m.pine,m.shoots]) mat.side = THREE.DoubleSide;

  // Use one local transform for rigid furniture and for each swung door.
  // All vertices are baked to the host's axes before material batching.
  function frame(x: number, y: number, z: number, heading: number) {
    const c = Math.cos(heading), s = Math.sin(heading);
    const at = (u: number, h: number, v: number): Vec3 => [x+c*u-s*v,y+h,z+s*u+c*v];
    const place = (u: number, h: number, v: number, turn=0) => frame(...at(u,h,v), heading+turn);
    function add(mat: Mat, geo: THREE.BufferGeometry, u=0, h=0, v=0) {
      g.add(geo.rotateY(-heading), mat, at(u,h,v));
    }
    function box(mat: Mat, u: number, h: number, v: number, w: number, high: number, d: number, r=0) {
      const geo = r ? new RoundedBoxGeometry(w, high, d, 1, r) : new THREE.BoxGeometry(w, high, d);
      add(mat, geo, u, h, v);
    }
    function slab(mat: Mat, polygon: Plan, low: number, top: number) {
      const geo = new THREE.ExtrudeGeometry(shanghaiShape({ points: polygon }), { depth: top-low, bevelEnabled:false });
      add(mat,geo.rotateX(-pi/2),0,low);
    }
    function bar(mat: Mat, a: Vec3, b: Vec3, width: number, circular=true) {
      g.beam(at(...a),at(...b),width,mat,width,circular);
    }
    function tube(mat: Mat, path: Vec3[], r: number, segments=12, closed=false, n=5) {
      const curve = new THREE.CatmullRomCurve3(path.map(v => new THREE.Vector3(...v)),closed);
      add(mat,new THREE.TubeGeometry(curve,segments,r,n,closed));
    }
    function disc(mat: Mat, u: number, h: number, v: number, r: number, high: number, n=12, top=r) {
      add(mat,new THREE.CylinderGeometry(top,r,high,n),u,h,v);
    }
    function lathe(mat: Mat, u: number, v: number, path: Plan, n=16) {
      add(mat,new THREE.LatheGeometry(path.map(([r,h]) => new THREE.Vector2(r,h)),n),u,0,v);
    }
    function oval(mat: Mat, u: number, h: number, v: number, rx: number, ry: number, rz: number, n=10) {
      add(mat,new THREE.SphereGeometry(1,n,Math.ceil(n/2)).scale(rx,ry,rz),u,h,v);
    }
    return { at,place,add,box,slab,bar,tube,disc,lathe,oval };
  }
  const east = frame(0,datum,0,bearing);
  const court = east.place(side[0],0,-drum,Math.atan2(drum-corner[1],corner[0]-side[0]));
  const gallery = east.place(axis,floor,-wall);
  const contacts: [number,number,number,number][] = [];
  function contact(point: Vec3, rx: number, rz: number) {
    contacts.push([point[0]*cx+point[2]*cz,point[0]*cz-point[2]*cx,1/(rx*rx),1/(rz*rz)]);
  }

  // The shared interior program expects sky exposure and warm bounce in UV.
  // Neither channel adds a dynamic light. Keep the two original glass walls
  // cooler than the art niche and the perimeter ceiling slots.
  function complete() {
    const foyer = group();
    for (const mesh of foyer.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      if (!mesh.material.userData.spaceShaderKey?.startsWith('bund-peace-interior-')) continue;
      const { position:p, normal:n, uv } = mesh.geometry.attributes;
      for (let i=0; i<p.count; i++) {
        const u = p.getX(i)*cx+p.getZ(i)*cz, d = p.getX(i)*cz-p.getZ(i)*cx, h = p.getY(i)-datum;
        const up = n.getY(i), out = n.getZ(i)*cx-n.getX(i)*cz, lateral = n.getZ(i)*cz+n.getX(i)*cx;
        const sideLight = Math.max(0,1-(northAt(d)-u)*.108), riverLight = Math.max(0,1-(d-drum)*.131);
        let open = .704+.172*up+.071*out+.052*lateral+riverLight*.083+sideLight*.12;
        let glow = .042 + .056*Math.max(0,up);
        if (h>7.64) glow += .279*Math.max(0,1-Math.abs(h-9.17)*1.04);
        if (Math.abs(h-floor)<.003 && up>.94) {
          let occlusion = 0;
          for (const [x,z,a,b] of contacts) {
            const r = (u-x)**2*a+(d-z)**2*b;
            if (r<2.3) occlusion = Math.max(occlusion,.53*Math.max(0,1-.55*r));
          }
          open *= 1-occlusion;
          glow += Math.max(0,.126-.039*Math.abs(d-wall)-.076*Math.abs(u-axis));
        }
        if (h<.34 && Math.abs(up)<.7) open *= .81 + h*.49;
        if (Math.abs(d-wall)<.13 && Math.abs(u-axis)<1.57) {
          open = .986;
          glow = .273 + .113*Math.min(1,Math.abs(h-4.4)/4.4);
        }
        uv.setXY(i, Math.max(.16,Math.min(1,open)), Math.min(.51,glow));
      }
    }
    return foyer;
  }
  return { m, east, court, gallery, contact, axis, wall, pitch, northAt, rear, inset, complete };
}
