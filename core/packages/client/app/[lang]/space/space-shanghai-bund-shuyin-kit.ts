import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, localFace, removeCollinearCaps, type Lot, type Plan, type Point } from './space-shanghai-block';
import { reflectivePool, regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export const RIGHT = Math.PI / 2;
type M = THREE.Material;
type Surface = Parameters<typeof heritageFinish>[1];

// Coordinates follow the western fire wall. The retaining slab alone uses
// the complete skew footprint, including the returning lane to Tiandeng Lane.
export function shuyinKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Shuyin Lou', [-654, 3564], lots, material);
  const { g, finish } = site;
  const plot = site.outline(495772385);
  const [x0,z0] = plot[0], [x7,z7] = plot[7];
  const az = Math.atan2(x0-x7,z7-z0);
  const origin = localFace(x0, z0, az);
  const footprint: Plan = plot.map(([x,z]) => [
    (x-x0)*Math.cos(az)+(z-z0)*Math.sin(az),
    (z-z0)*Math.cos(az)-(x-x0)*Math.sin(az),
  ]);
  const make = (label:string, hex:number, surface:Surface, rough=.84, glow=.004, metal=.015) =>
    heritageFinish(finish(label,hex,metal,rough,glow),surface);
  const m = {
    brick: make('Fired grey brick',0x797d7a,'brick'),
    lime: make('Weathered lime',0xd6cebc,'granite',.94),
    sill: make('Planed jambs',0xb0a895,'granite',.76),
    dark: make('Honed stone',0x595959,'granite'),
    walk: make('Courtyard bonds',0x969389,'paving',.89),
    floor: make('Dressed flags',0xa69a85,'ashlar',.71,.014),
    tile: make('Creased pan tiles',0x4b5153,'slate'),
    cap: make('Roll courses',0x616568,'granite'),
    frame: make('Old nanmu posts',0x563728,'wood',.72,.014),
    wood: make('Honey ginkgo',0x956340,'wood',.67,.022),
    strip: make('Carved panels',0x734529,'wood',.7,.02),
    deck: make('Galleries',0x876348,'deck',.74,.014),
    ink: make('Black lacquer',0x302728,'wood',.49,.01),
    metal: make('Old brass',0xb48b51,'bronze',.57,.029,.48),
    iron: make('Forged straps',0x343836,'bronze',.64,.003,.4),
    brickFace: make('Gauged relief brick',0x999689,'granite'),
    paper: finish('Xuan paper',0xe1d3b1,.01,.88,.076),
    blue: finish('Indigo binding',0x334657,.01,.85,.026),
    lamp: finish('Silk diffusers',0xffe3ae,.01,.65,1.28),
    leaf: finish('Loquat and climber',0x405732,.01,.84,.008),
    tip: finish('Young foliage',0x72843b,.01,.83,.011),
    lake: reflectivePool(finish('Lotus water',0x314c43,.24,.21,.006)),
    glass: regentGlass(finish('Old window lights',0x9ea69d,.05,.28,.004)),
    jade: make('Celadon',0x377970,'granite',.28,.03,.05),
    red: finish('Cinnabar',0x843b2b,.015,.69,.022),
  };
  m.leaf.side = m.tip.side = THREE.DoubleSide;

  // The regional timber finish expects U along each board in real metres.
  // Use the local long axis also on posts, rails and short lattice battens.
  function grain(geo: THREE.BufferGeometry, mat:M, direction:'x'|'y'|'z', arc?:number, h?:number) {
    if (![m.wood,m.deck,m.frame,m.strip,m.ink].includes(mat)) return;
    const {position:p,normal:n,uv} = geo.attributes;
    for (let i=0; i<p.count; i++) {
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      if (arc && h && Math.abs(n.getY(i))<.99) uv.setXY(i,uv.getY(i)*h,uv.getX(i)*arc);
      else if (direction==='x' && Math.abs(n.getX(i))>.99) uv.setXY(i,z,y);
      else if (direction==='y' && Math.abs(n.getY(i))>.99) uv.setXY(i,x,z);
      else if (direction==='z' && Math.abs(n.getZ(i))>.99) uv.setXY(i,x,y);
      else if (direction==='x') uv.setXY(i,x,Math.abs(n.getZ(i))>.5 ? y : z);
      else if (direction==='z') uv.setXY(i,z,Math.abs(n.getX(i))>.5 ? y : x);
      else uv.setXY(i,y,Math.abs(n.getX(i))>.5 ? z : x);
    }
  }

  // A frame reads left to right looking into a room, with positive out
  // towards the observer. Transform vertices only, never the site group.
  function frame(x=0, z=0, angle=0) {
    const [ox,,oz] = origin(x,0,z);
    const at = localFace(ox,oz,az+angle);
    const add = (mat:M,geo:THREE.BufferGeometry,u:number,y:number,v:number) =>
      g.add(geo.rotateY(-az-angle),mat,at(u,y,v));
    function box(mat:M, u:number, y:number, v:number, w:number, h:number, d:number) {
      const geo=new THREE.BoxGeometry(w,h,d);
      grain(geo,mat,w>=h && w>=d ? 'x' : h>=d ? 'y' : 'z');
      add(mat,geo,u,y,v);
    }
    function slab(mat:M, a:number,b:number, bottom:number,top:number, front:number,back:number) {
      box(mat,(a+b)/2,(bottom+top)/2,(front+back)/2,Math.abs(b-a),top-bottom,Math.abs(back-front));
    }
    function beam(mat:M, a:Vec3,b:Vec3, w:number,d=w,round=false) {
      const p = new THREE.Vector3(...at(...a)), q = new THREE.Vector3(...at(...b));
      const axis = q.clone().sub(p), h = axis.length();
      const geo = round ? new THREE.CylinderGeometry(w/2,w/2,h,8) : new THREE.BoxGeometry(w,h,d);
      grain(geo,mat,'y',round?Math.PI*w:undefined,h);
      g.add(geo,mat,p.lerp(q,.5).toArray(),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize()));
    }
    function cylinder(mat:M,u:number,v:number,lo:number,hi:number,base:number,top=base,n=10) {
      const geo=new THREE.CylinderGeometry(top,base,hi-lo,n);
      grain(geo,mat,'y',Math.PI*(base+top),hi-lo);
      add(mat,geo,u,(lo+hi)/2,v);
    }
    // Profiles in elevation. Recesses and through-openings share the same
    // extrusion so their reveals are solid even in oblique close-ups.
    function elevation(mat:M, outer:Plan, start:number, depth:number, holes:Plan[]=[]) {
      const path=(points:Plan)=>points.map(p=>new THREE.Vector2(...p));
      const shape=new THREE.Shape(path(outer));
      shape.holes=holes.map(points=>new THREE.Path(path(points)));
      const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,steps:1});
      // Two aligned octagonal windows can generate a collinear cap along
      // their sill. Strip the empty face before rotating into the site.
      removeCollinearCaps(geo);
      add(mat,geo,0,0,start);
    }
    function sub(u:number,v:number,turn=0) {
      const c=Math.cos(angle),s=Math.sin(angle);
      return frame(x+c*u-s*v,z+s*u+c*v,angle+turn);
    }
    return { g, m, font, at, add, box, slab, beam, cylinder, elevation, sub };
  }

  const floor=(points:Plan,low:number,high:number,mat:M,holes:Plan[]=[])=>{
    const transform=(p:Plan):Plan=>p.map(([x,z])=>{
      const [u,,v]=origin(x,0,z);
      return [u,v];
    });
    g.extrude({points:transform(points),holes:holes.map(transform)},low,high-low,mat);
  };
  return { frame, floor, footprint, m, group:site.group };
}

export type CourtFrame = ReturnType<ReturnType<typeof shuyinKit>['frame']>;
export type Courtyard = ReturnType<typeof shuyinKit>;

export function oval(x:number,y:number,w:number,h:number,n=20):Plan {
  return Array.from({length:n},(_,i):Point=>{
    const a=(i+.5)*Math.PI*2/n;
    return [x+w*Math.cos(a),y+h*Math.sin(a)];
  });
}
